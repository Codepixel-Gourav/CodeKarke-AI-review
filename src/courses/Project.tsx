import { Challenge } from './Challenge'
import { progressStorage } from '../account/storage'
import { useState } from 'react'
import type { CourseDefinition } from './catalog'
import { projectStorageKey, readProjectProgress } from './project-progress'
import type { ProjectDefinition } from './projects'

export function Project({ course, completedLessons, project, translated:hi }: {
  course: CourseDefinition
  project:ProjectDefinition
  translated:boolean
  completedLessons: number
}) {
  const [checked, setChecked] = useState(() => readProjectProgress(course.id))
  const [storageError, setStorageError] = useState(false)
  const count = project.milestones.length
  const courseComplete = completedLessons === course.lessons.length && checked.length === count

  function toggle(id: string) {
    const next = checked.includes(id) ? checked.filter((item) => item !== id) : [...checked, id]
    setChecked(next)
    try {
      progressStorage().setItem(projectStorageKey(course.id), JSON.stringify(next))
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }

  return (
    <>
      <section className="lesson-section" aria-labelledby="project-milestones">
        <h2 id="project-milestones">{hi?'प्रोजेक्ट के चरण':'Project milestones'}</h2>
        <p role="status">{hi ? (courseComplete?'कोर्स और प्रोजेक्ट पूरे हुए।':`${count} में से ${checked.length} चरण पूरे हुए।`) : courseComplete ? 'Course and project complete.' : `${checked.length} of ${count} milestones completed.`}</p>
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
        <h2>{hi?'अपना काम जाँचें':'Verify your work'}</h2>
        <p>{project.checks}</p>
      </section>
      <Challenge course={course} translated={hi} />
    </>
  )
}
