import { useContext, useEffect, useState } from 'react'
import { Student } from '../account/Session'
import { account } from '../account/client'
import { catalog, categories, levels } from '../courses/catalog'
import { documentFor, install, type CourseDocument } from '../courses/editions'
import type { GuidedLesson } from '../courses/guided'
import './studio.css'

type Edition = { slug: string, revision: string, course: CourseDocument, published: boolean }
const blankQuiz = (): GuidedLesson['quiz'][number] => ['', ['', ''], 0, '']
const blankLesson = (): GuidedLesson => ({
  id: 'lesson-' + crypto.randomUUID(), title: '', explanation: '', example: '', walkthrough: '', assignment: '', quiz: [blankQuiz()],
})

function fresh(): CourseDocument {
  return {
    id: '', title: '', description: '', level: 'Beginner', category: 'Programming', language: 'text',
    lessons: [blankLesson()], project: { title: '', goal: '', checks: '', milestones: [['start','']] },
  }
}

function move<T>(items: T[], index: number, delta: number) {
  const [item] = items.splice(index, 1)
  items.splice(index + delta, 0, item)
}

type AuditEvent = { actor: string, slug: string, operation: string, occurredAt: string }

function CourseHistory({ learner, editions }: { learner: string, editions: Edition[] }) {
  const [open, toggle] = useState(false)
  const [events, show] = useState<AuditEvent[] | null>()
  useEffect(() => {
    if (!open) return
    let active = true
    show(undefined)
    account<AuditEvent[]>('/courses/history', {}, learner).then(
      result => { if (active) show(result) },
      () => { if (active) show(null) },
    )
    return () => { active = false }
  }, [open, learner, editions])
  return <details className="course-history" onToggle={event => toggle(event.currentTarget.open)}>
    <summary>Course activity · Last 50 changes</summary>
    {open && (events === undefined ? <p>Loading activity…</p> :
      events === null ? <p>Could not load activity. Close and reopen to retry.</p> :
      !events.length ? <p>No changes recorded yet.</p> :
      <ol>{events.map((event,index) => <li key={index}>
        <strong>{event.slug}</strong> · {event.operation} · <time dateTime={event.occurredAt}>{new Date(event.occurredAt).toLocaleString()}</time>
        <div>Admin · {event.actor === learner ? 'You' : event.actor}</div>
      </li>)}</ol>)}
  </details>
}

type Version = { id: number, archivedAt: string }

function Versions({ learner, slug, busy, load }: {
  learner: string, slug: string, busy: boolean, load: (id: number) => void
}) {
  const [open, toggle] = useState(false)
  const [versions, show] = useState<Version[] | null>()
  useEffect(() => {
    if (!open) return
    let active = true
    show(undefined)
    account<Version[]>('/courses/versions/' + slug, {}, learner).then(
      result => { if (active) show(result) },
      () => { if (active) show(null) },
    )
    return () => { active = false }
  }, [open, learner, slug])
  return <details className="course-history" onToggle={event => toggle(event.currentTarget.open)}>
    <summary>Previous published versions · {slug}</summary>
    {open && (versions === undefined ? <p>Loading versions…</p> :
      versions === null ? <p>Could not load versions. Close and reopen to retry.</p> :
      !versions.length ? <p>No previous publications archived yet.</p> :
      <>
        <p>Open a copy in the editor. Save it as a draft or publish after review. Up to 20 versions are kept.</p>
        <ol>{versions.map(version => <li key={version.id}>
          <button disabled={busy} onClick={() => load(version.id)}>Open version #{version.id}</button>
          Archived <time dateTime={version.archivedAt}>{new Date(version.archivedAt).toLocaleString()}</time>
        </li>)}</ol>
      </>)}
  </details>
}

export default function Studio() {
  const user = useContext(Student)?.snapshot.profile
  const [editions, list] = useState<Edition[]>()
  const [course, set] = useState(fresh)
  const [selected, choose] = useState('')
  const [index, select] = useState(0)
  const [dirty, mark] = useState(false)
  const [busy, wait] = useState(false)
  const [message, notify] = useState('')
  const edition = editions?.find(e => e.slug === selected)
  const lesson = course.lessons[index]
  const project = course.project
  useEffect(() => {
    if (!user) return
    account<Edition[]>('/courses/list', {}, user.id).then(list).catch(() => notify('Administrator access required.'))
  }, [user])
  useEffect(() => {
    const guard = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault() }
    window.addEventListener('beforeunload', guard)
    return () => window.removeEventListener('beforeunload', guard)
  }, [dirty])

  function open(slug: string) {
    if (dirty && !confirm('Discard your unsaved edits?')) return
    const draft = editions?.find(e => e.slug === slug)
    const builtIn = catalog.find(c => c.id === slug)
    set(draft ? structuredClone(draft.course) : builtIn ? documentFor(builtIn) : fresh())
    choose(slug)
    select(0)
    mark(false)
    notify('')
  }

  function change(update: () => void) {
    // The editor owns a private copy. Published lessons stay unchanged until publication.
    update()
    set({ ...course })
    mark(true)
    notify('')
  }
  function field(label: string, value: string, update: (value: string) => void, rows = 0) {
    return <label>{label}{rows
      ? <textarea rows={rows} value={value} onChange={e => change(() => update(e.target.value))} />
      : <input value={value} onChange={e => change(() => update(e.target.value))} />}</label>
  }
  async function loadVersion(id: number) {
    if (!user || !edition || busy) return
    if (dirty && !confirm('Discard unsaved edits and open this version?')) return
    wait(true)
    try {
      const copy = await account<CourseDocument>('/courses/versions/' + edition.slug + '/' + id, {}, user.id)
      set(copy)
      select(0)
      mark(true)
      notify('Opened version #' + id + ' for review. Saved draft and live course are unchanged.')
    } catch {
      notify('Could not open this version. Refresh the version list and try again.')
    } finally { wait(false) }
  }

  async function save(action: string) {
    if (!user || !editions) return
    if (!selected && (catalog.some(c => c.id === course.id) || editions.some(e => e.slug === course.id))) {
      notify('This course ID already exists. Select it above to edit it.')
      return
    }
    if (['remove','unpublish'].includes(action) &&
        !confirm(action === 'remove'
          ? 'Delete this edition, its draft and all archived versions? This cannot be undone.'
          : 'Withdraw this edition? Built-in courses return to their bundled version. Unsaved edits will be lost.')) return
    wait(true)
    try {
      const result = await account<Edition[]>('/courses/' + action, {
        slug: course.id, course, revision: edition?.revision,
      },user.id)
      list(result)
      choose(course.id)
      mark(false)
      if (action === 'publish') install(structuredClone(course))
      if (action === 'remove' || action === 'unpublish') {
        setTimeout(() => location.reload(), 100)
      }
      notify(action === 'draft' ? 'Draft saved. Public lessons are unchanged.' : 'Changes saved.')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Save failed.')
    } finally { wait(false) }
  }
  return <main className="container-shell studio">
    <a href="#/learning" onClick={e => { if (dirty && !confirm('Leave without saving?')) e.preventDefault() }}>← My learning</a>
    <h1>Course studio</h1>
    {(!user || !editions) ? <p>{message || (user ? 'Loading…' : 'Sign in as an administrator.')}</p> : <>
      <CourseHistory learner={user.id} editions={editions} />
      <div className="studio-bar">
        <label>Choose course<select value={selected} disabled={busy} onChange={e => open(e.target.value)}>
          <option value="">Create a course</option>
          {[...new Set([...catalog.map(c => c.id), ...editions.map(e => e.slug)])].map(slug => {
            const entry = editions.find(e => e.slug === slug)
            return <option key={slug} value={slug}>{entry?.course.title || catalog.find(c => c.id === slug)?.title || slug}
              {entry ? entry.published ? ' · Live edition' : ' · Draft' : ''}</option>
          })}
        </select></label>
        <button disabled={busy} onClick={() => save('draft')}>Save draft</button>
        <button className="publish" disabled={busy} onClick={() => save('publish')}>Publish course</button>
      </div>
      {edition && <Versions key={edition.revision} learner={user.id} slug={edition.slug} busy={busy} load={loadVersion} />}
      <p role="status">{message || (dirty ? 'Unsaved changes' : 'Select a course or start a new one.')}</p>
      <fieldset disabled={busy}>
        <legend>Course details</legend>
        <label>Course ID<input disabled={!!selected} value={course.id} placeholder="for-example-data-science"
          onChange={e => change(() => { course.id = e.target.value.toLowerCase() })} /></label>
        {field('Course title', course.title, v => course.title = v)}
        {field('Description', course.description, v => course.description = v, 3)}
        <div className="studio-row">
          <label>Category<select value={course.category} onChange={e => change(() => { course.category = e.target.value as CourseDocument['category'] })}>
            {categories.map(v => <option key={v}>{v}</option>)}</select></label>
          <label>Level<select value={course.level} onChange={e => change(() => { course.level = e.target.value as CourseDocument['level'] })}>
            {levels.map(v => <option key={v}>{v}</option>)}</select></label>
          {field('Code language',course.language,v => course.language = v)}
        </div>
      </fieldset>
      <fieldset disabled={busy}>
        <legend>Lessons ({course.lessons.length})</legend>
        <label>Current lesson<select value={index} onChange={e => select(Number(e.target.value))}>
          {course.lessons.map((l,i) => <option key={l.id} value={i}>{i+1}. {l.title || 'New lesson'}</option>)}
        </select></label>
        <button onClick={() => change(() => { course.lessons.push(blankLesson()); select(course.lessons.length-1) })}>Add lesson</button>
        {[-1,1].map(d => <button key={d} disabled={!course.lessons[index+d]} onClick={() => change(() => {
          move(course.lessons,index,d); select(index+d)
        })}>{d < 0 ? 'Move up' : 'Move down'}</button>)}
        <button disabled={course.lessons.length === 1} onClick={() => {
          if (confirm('Remove this lesson from the edition?')) change(() => { course.lessons.splice(index,1); select(0) })
        }}>Remove lesson</button>
        {field('Lesson title',lesson.title,v => lesson.title = v)}
        {field('Explanation',lesson.explanation,v => lesson.explanation = v,4)}
        {field('Example code',lesson.example,v => lesson.example = v,7)}
        {field('Walkthrough or expected output',lesson.walkthrough,v => lesson.walkthrough = v,3)}
        {field('Assignment',lesson.assignment,v => lesson.assignment = v,3)}
        {lesson.quiz.map((q,i) => <section key={i}>
          {field('Question ' + (i+1),q[0],v => q[0] = v)}
          {q[1].map((choice,j) => <div className="studio-row" key={j}>
            {field('Option ' + (j+1),choice,v => q[1][j] = v)}
            <label><input type="radio" name={'correct'+i} checked={q[2] === j} onChange={() => change(() => { q[2] = j })} /> Correct</label>
            <button disabled={q[1].length < 3} onClick={() => change(() => {
              q[1].splice(j,1); if (q[2] === j) q[2] = 0; else if (q[2] > j) q[2]--
            })}>Remove option</button>
          </div>)}
          <button onClick={() => change(() => q[1].push(''))}>Add option</button>
          {field('Answer feedback',q[3],v => q[3] = v,2)}
          <button disabled={lesson.quiz.length === 1} onClick={() => change(() => lesson.quiz.splice(i,1))}>Remove question</button>
        </section>)}
        <button onClick={() => change(() => lesson.quiz.push(blankQuiz()))}>Add question</button>
      </fieldset>
      <fieldset disabled={busy}>
        <legend>Capstone project</legend>
        {field('Project title',project.title,v => project.title = v)}
        {field('Project goal',project.goal,v => project.goal = v,2)}
        {project.milestones.map((m,i) => <div className="studio-row" key={m[0]}>
          {field('Milestone ' + (i+1),m[1],v => m[1] = v)}
          <button disabled={project.milestones.length === 1} onClick={() => change(() => project.milestones.splice(i,1))}>Remove milestone</button>
        </div>)}
        <button onClick={() => change(() => project.milestones.push([crypto.randomUUID(),'']))}>Add milestone</button>
        {field('Verification steps',project.checks,v => project.checks = v,3)}
      </fieldset>
      {edition?.published && <button disabled={busy} onClick={() => save('unpublish')}>Unpublish</button>}
      {edition && <button disabled={busy} onClick={() => save('remove')}>Delete edition</button>}
      {edition?.published && <a href={'#/'+selected}>View published course</a>}
    </>}
  </main>
}
