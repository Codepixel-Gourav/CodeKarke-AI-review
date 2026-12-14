import { useMemo } from 'react'
import { LanguageButton, useHindi } from '../language'
import { hindiEdition } from '../courses/hindi'
import { lessonCode } from '../lab/lesson'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Menu } from 'lucide-react'
import { Brand } from '../Brand'
import { Project } from '../courses/Project'
import { tutorHref } from '../tutor/routes'
import { projects } from '../courses/projects'
import type { CourseDefinition } from '../courses/catalog'
import { GuidedTopic, Lesson } from './Lesson'
import { progressPercentage, useCourseProgress } from './progress'
import { courseHref, topicHref } from './routes'
import './course.css'

const chapterNumber = (index: number) => String(index + 1).padStart(2, '0')

function Roadmap({ course, active, completed, onNavigate }: { course: CourseDefinition; active?: string; completed: string[]; onNavigate: () => void }) {
  return (
    <ol className="chapter-list">
      {course.lessons.map(({ id, title }, index) => (
        <li key={id}>
          <a href={topicHref(course.id, id)} aria-current={active === id ? 'page' : undefined} onClick={onNavigate}>
            <span className="chapter-number" aria-hidden="true">{chapterNumber(index)}</span>
            <span>{title}</span>
            {completed.includes(id) && <span className="chapter-status" title="Completed">
              <Check size={16} aria-hidden="true" /><span className="sr-only"> Completed</span>
            </span>}
          </a>
        </li>
      ))}
    </ol>
  )
}

export default function Course({ course: original, topicId }: { course: CourseDefinition; topicId: string }) {
  const hi=useHindi()
  const edition=useMemo(()=>hi?hindiEdition(original):undefined,[original,hi])
  const course:CourseDefinition=edition?.course??original
  const topics = course.lessons
  const overview = courseHref(course.id)
  const projectHref = topicHref(course.id, 'project')
  const isProject = topicId === 'project'
  const project = edition?.project??projects[course.id]
  const index = topics.findIndex((topic) => topic.id === topicId)
  const topic = topics[index]
  const runnable = topic && lessonCode(course, topic)
  const previous = topics[index - 1]
  const next = topics[index + 1]
  const [menuOpen, setMenuOpen] = useState(false)
  const main = useRef<HTMLElement>(null)
  const sidebar = useRef<HTMLElement>(null)
  const { progress, storageError, toggleCompleted, saveScore, reset } = useCourseProgress(course, topic?.id)
  const completed = topic ? progress.completed.includes(topic.id) : false
  const percentage = progressPercentage(progress.completed.length, topics.length)
  const remaining = topics.length - progress.completed.length

  useEffect(() => {
    main.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [topicId])

  useEffect(() => {
    const chapters = sidebar.current?.querySelector('nav')
    const panel = chapters && chapters.scrollHeight > chapters.clientHeight ? chapters : sidebar.current
    const active = panel?.querySelector('[aria-current="page"]')
    if (!panel || !active || !active.getClientRects().length || panel.scrollHeight <= panel.clientHeight) return
    const panelRect = panel.getBoundingClientRect()
    const linkRect = active.getBoundingClientRect()
    if (linkRect.top < panelRect.top) panel.scrollTop += linkRect.top - panelRect.top - 8
    if (linkRect.bottom > panelRect.bottom) panel.scrollTop += linkRect.bottom - panelRect.bottom + 8
  }, [topicId, menuOpen])

  function resetProgress() {
    if (!window.confirm(`Reset your completed lessons, last visited lesson, and ${course.title} quiz scores?`)) return
    reset()
    window.location.hash = overview
  }

  const progressPanel = (
    <section className="course-progress" aria-labelledby="java-progress-title">
      <div><h2 id="java-progress-title"><label htmlFor="java-progress">{hi?'कोर्स की प्रगति':'Course progress'}</label></h2><strong>{percentage}%</strong></div>
      <progress id="java-progress" value={progress.completed.length} max={topics.length} />
      <p>{hi ? `${topics.length} में से ${progress.completed.length} पाठ पूरे हुए` : `${progress.completed.length} of ${topics.length} available lessons completed`} <span aria-hidden="true">·</span> {remaining} {hi?'बाकी':'remaining'}</p>
      {storageError && <p role="status">Your progress could not be saved in this browser.</p>}
    </section>
  )

  return (
    <div className="java-course">
      <a className="skip-link" href={topic ? topicHref(course.id, topic.id) : isProject ? projectHref : overview} onClick={(event) => {
        event.preventDefault()
        main.current?.focus()
      }}>Skip to lesson content</a>
      <header className="course-header">
        <div className="container-shell">
          <Brand />
          <LanguageButton />
          <nav aria-label="Course links">
            <a className="course-back" href="#courses"><ArrowLeft size={16} aria-hidden="true" /> {hi?'सभी कोर्स':'All courses'}</a>
            <a className="course-brand" href={overview}>{hi?'कोर्स का परिचय':'Course overview'}</a>
          </nav>
        </div>
      </header>

      <div className="container-shell course-layout">
        <aside className="course-sidebar" ref={sidebar}>
          <button className="course-menu" type="button" aria-expanded={menuOpen} aria-controls="java-chapters"
            onClick={() => setMenuOpen(!menuOpen)}><Menu size={18} aria-hidden="true" /> {hi?'अध्याय':'Chapters'}</button>
          <nav id="java-chapters" className={menuOpen ? 'chapters is-open' : 'chapters'} aria-label="Course chapters">
            <h2>{hi?'अध्याय':'Chapters'}</h2>
            <Roadmap course={course} active={topic?.id} completed={progress.completed} onNavigate={() => setMenuOpen(false)} />
            <a className="project-sidebar-link" href={projectHref} aria-current={isProject ? 'page' : undefined}
              onClick={() => setMenuOpen(false)}>{hi?'कोर्स प्रोजेक्ट':'Course project'}</a>
          </nav>
        </aside>

        <main ref={main} className="course-main" tabIndex={-1}>
          {topic && <nav className="lesson-breadcrumbs" aria-label="Breadcrumb">
            <a href="#courses">{hi?'कोर्स':'Courses'}</a><span aria-hidden="true">/</span>
            <a href={overview}>{course.title}</a><span aria-hidden="true">/</span>
            <span aria-current="page">{topic.title}</span>
          </nav>}
          {topic ? (
            <>
              <div className="course-title">
                <p>{hi?'पाठ':'Topic'} {chapterNumber(index)}</p>
                <h1>{topic.title}</h1>
                {runnable && <a className="course-button outline" href={runnable.href}>{hi?'प्लेग्राउंड में चलाएँ':'Try in playground'}</a>}
                <a className="course-button outline" href={tutorHref(course.id, topic.id)}>{hi?'AI शिक्षक से सीखें':'Learn with AI Tutor'}</a>
              </div>
              {progressPanel}
              <div className="lesson-content">
                {'objectives' in topic
                  ? <Lesson key={topic.id} topic={topic} score={progress.scores[topic.id]} onScore={(score) => saveScore(topic.id, score)} />
                  : <GuidedTopic key={topic.id} topic={topic} language={course.language} score={progress.scores[topic.id]} onScore={(score) => saveScore(topic.id, score)} />}
              </div>
              <div className="lesson-controls">
                <button type="button" className="course-button" aria-pressed={completed} onClick={() => toggleCompleted(topic.id)}>
                  {completed ? <><Check size={17} aria-hidden="true" /> {hi?'पूरा हुआ':'Completed'}</> : (hi?'पूरा चिह्नित करें':'Mark as Completed')}
                </button>
                <nav aria-label="Topic navigation">
                  {previous
                    ? <a className="course-button outline" href={topicHref(course.id, previous.id)}><ArrowLeft size={16} aria-hidden="true" /><span>{hi?'पिछला पाठ':'Previous Topic'}<small>{previous.title}</small></span></a>
                    : <button type="button" className="course-button outline" disabled>{hi?'पिछला पाठ':'Previous Topic'}</button>}
                  {next
                    ? <a className="course-button outline" href={topicHref(course.id, next.id)}><span>{hi?'अगला पाठ':'Next Topic'}<small>{next.title}</small></span><ArrowRight size={16} aria-hidden="true" /></a>
                    : <a className="course-button outline" href={projectHref}>{hi?'प्रोजेक्ट खोलें':'Open course project'} <ArrowRight size={16} aria-hidden="true" /></a>}
                </nav>
              </div>
            </>
          ) : isProject ? (
            <>
              <div className="course-title">
                <p>{hi?'कोर्स प्रोजेक्ट':'Course project'}</p>
                <h1>{project.title}</h1>
                <p>{project.goal}</p>
              </div>
              {progressPanel}
              <Project project={project} translated={!!edition} course={course} completedLessons={progress.completed.length} />
            </>
          ) : (
            <>
              <div className="course-title dashboard-title">
                <h1>{course.title}</h1>
                {topicId && <p role="status">Lesson not found. Choose a lesson from Chapters.</p>}
                <p>{course.description}</p>
                <a className="course-button" href={remaining === 0 ? projectHref : topicHref(course.id, progress.last ?? topics[0].id)}>
                  {remaining === 0 ? (hi?'प्रोजेक्ट पर जाएँ':'Go to course project') : (hi?'आगे पढ़ें':'Continue Learning')} <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
              {progressPanel}
              <section className="lesson-section">
                <h2>{hi?'कोर्स प्रोजेक्ट':'Course project'}</h2>
                <p>{project.goal}</p>
                <a className="course-button outline" href={projectHref}>{hi?'प्रोजेक्ट खोलें':'Open course project'} <ArrowRight size={16} aria-hidden="true" /></a>
              </section>
              <section className="lesson-section">
                <h2>{hi?'पूरे किए गए पाठ':'Completed lessons'}</h2>
                {progress.completed.length ? <ul>{topics.filter(({ id }) => progress.completed.includes(id)).map(({ id, title }) => (
                  <li key={id}><a href={topicHref(course.id, id)}>{title}</a></li>
                ))}</ul> : <p>{hi?'अभी कोई पाठ पूरा नहीं हुआ है।':'No lessons completed yet.'}</p>}
              </section>
            </>
          )}
          {!isProject && <div className="course-reset">
            <button type="button" onClick={resetProgress}>{hi?'प्रगति रीसेट करें':'Reset progress'}</button>
          </div>}
        </main>
      </div>
    </div>
  )
}
