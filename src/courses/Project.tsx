import { useState } from 'react'
import type { CourseDefinition } from './catalog'
import { projects } from './projects'

export function Project({ course, completedLessons }: {
  course: CourseDefinition
  completedLessons: number
}) {
  const project = projects[course.id]
  const storageKey = `codekarke.${course.id}.project.v1`
  const [checked, setChecked] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
      return Array.isArray(saved)
        ? project.milestones.map(([id]) => id).filter((id) => saved.includes(id))
        : []
    } catch {
      return []
    }
  })
  const [storageError, setStorageError] = useState(false)
  const count = project.milestones.length
  const courseComplete = completedLessons === course.lessons.length && checked.length === count

  function toggle(id: string) {
    const next = checked.includes(id) ? checked.filter((item) => item !== id) : [...checked, id]
    setChecked(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }

  return (
    <>
      <section className="lesson-section" aria-labelledby="project-milestones">
        <h2 id="project-milestones">Project milestones</h2>
        <p role="status">{courseComplete ? 'Course and project complete.' : `${checked.length} of ${count} milestones completed.`}</p>
        <progress aria-label="Project progress" value={checked.length} max={count} />
        <div className="project-checklist">
          {project.milestones.map(([id, description]) => (
            <label key={id} className="choice">
              <input type="checkbox" checked={checked.includes(id)} onChange={() => toggle(id)} />
              {description}
            </label>
          ))}
        </div>
        {storageError && <p role="alert">Project progress could not be saved in this browser.</p>}
      </section>
      <section className="lesson-section">
        <h2>Verify your work</h2>
        <p>{project.checks}</p>
      </section>
    </>
  )
}
