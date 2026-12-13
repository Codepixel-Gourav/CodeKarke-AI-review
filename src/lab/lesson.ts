import { catalog, type CourseDefinition } from '../courses/catalog'
import { javaProgram } from '../java/types'
import { topicHref } from '../java/routes'

type Language = 'Java' | 'Python' | 'SQL' | 'JavaScript'
const languages = new Map<string, Language>([
  ['core-java','Java'], ['java','Java'], ['python','Python'], ['sql','SQL'], ['javascript','JavaScript'],
])

export function lessonCode(course: CourseDefinition, lesson: CourseDefinition['lessons'][number]) {
  if (course.id === 'spring-boot' ||
      (course.id === 'core-java' && ['jdbc','threads','jdk-jre-jvm'].includes(lesson.id)) ||
      (course.id === 'javascript' && lesson.id === 'async') ||
      (course.id === 'python' && lesson.id === 'files')) return null

  const language = languages.get(course.id) ?? languages.get(course.language.toLowerCase())
  if (!language) return null
  let code = typeof lesson.example === 'string'
    ? lesson.example : javaProgram(lesson.example.lines.map(([line]) => line).join('\n'))
  if (course.id === 'sql' && ['joins','transactions','aggregates'].includes(lesson.id)) {
    const setup = course.lessons.find(item => item.id === 'select')?.example
    if (typeof setup === 'string') code = setup.split('SELECT title')[0] + code
  }
  return {
    language, code, title: lesson.title, back: topicHref(course.id,lesson.id),
    href: '#/lab?' + new URLSearchParams({ course: course.id, lesson: lesson.id }),
  }
}

export function selectedExample(hash: string) {
  const params = new URLSearchParams(hash.split('?')[1])
  const course = catalog.find(c => c.id === params.get('course'))
  const lesson = course?.lessons.find(l => l.id === params.get('lesson'))
  return course && lesson ? lessonCode(course, lesson) : null
}
