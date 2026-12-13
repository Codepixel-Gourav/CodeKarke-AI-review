import { catalog, type CourseDefinition } from './catalog'
import { projects, type ProjectDefinition } from './projects'
import type { GuidedLesson } from './guided'

export type CourseDocument = Omit<CourseDefinition, 'lessons'> & { lessons: GuidedLesson[], project: ProjectDefinition }
const originals = structuredClone(catalog)

export function documentFor(course: CourseDefinition): CourseDocument {
  const lessons = course.lessons.map(item => {
    if (!('objectives' in item)) return item
    return {
      id: item.id, title: item.title, explanation: item.what,
      example: item.example.lines.map(([code]) => code).join('\n'),
      walkthrough: item.example.output || item.how, assignment: item.assignment, quiz: item.quiz,
    }
  })
  return structuredClone({ ...course, lessons, project: projects[course.id] })
}

export function install(course: CourseDocument) {
  const { project, ...fields } = course
  const original = originals.find(item => item.id === course.id)
  const lessons = fields.lessons.map(lesson => {
    const base = original?.lessons.find(item => item.id === lesson.id)
    if (!base || !('objectives' in base)) return lesson
    const lines = lesson.example.split('\n').map((code, index): [string, string] => {
      const old = base.example.lines[index]
      return [code, old?.[0] === code ? old[1] : '']
    })
    return { ...base, title: lesson.title, what: lesson.explanation, assignment: lesson.assignment,
      quiz: lesson.quiz, example: { lines, output: lesson.walkthrough } }
  })
  const existing = catalog.find(item => item.id === course.id)
  if (existing) Object.assign(existing, fields, { lessons })
  else catalog.push({ ...fields, lessons })
  projects[course.id] = project
}

export async function loadEditions() {
  if (import.meta.env.BASE_URL !== '/') return
  try {
    const response = await fetch('/api/courses', { cache: 'no-store', signal: AbortSignal.timeout(5000) })
    if (!response.ok) return
    const published: CourseDocument[] = await response.json()
    published.forEach(install)
  } catch {
    // The bundled library remains available without a server.
  }
}
