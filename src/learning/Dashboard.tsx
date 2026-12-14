import Install from './Install'
import { LanguageButton, useHindi } from '../language'
import { Certificate } from './Certificate'
import { active } from "../account/storage"
import { Account } from '../account/Account'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, ClipboardList, MessageCircle } from 'lucide-react'
import { Brand } from '../Brand'
import { catalog } from '../courses/catalog'
import { readProjectProgress } from '../courses/project-progress'
import { projects } from '../courses/projects'
import { readCourseProgress } from '../java/progress'
import { courseHref, topicHref } from '../java/routes'
import { tutorHref } from '../tutor/routes'
import './dashboard.css'

function readLearning() {
  return catalog.map((course) => {
    const { completed, last, scores } = readCourseProgress(course)
    const milestones = readProjectProgress(course.id).length
    const projectTotal = projects[course.id].milestones.length
    const next = course.lessons.find(({ id }) => id === last && !completed.includes(id))
      ?? course.lessons.find(({ id }) => !completed.includes(id))
    return {
      course,
      completed: completed.length,
      quizzes: Object.keys(scores).length,
      milestones,
      projectTotal,
      next,
      finished: next === undefined && milestones === projectTotal,
    }
  })
}

export default function Dashboard() {
  const hi=useHindi()
  const [learning, setLearning] = useState(readLearning)
  const title = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
    const refresh = (event: StorageEvent) => {
      if (!event.key || event.key.startsWith('codekarke.')) setLearning(readLearning())
    }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [])

  const completed = learning.reduce((total, course) => total + course.completed, 0)
  const available = learning.reduce((total, { course }) => total + course.lessons.length, 0)
  const completedCourses = learning.filter(({ finished }) => finished).length
  const quizzes = learning.reduce((total, course) => total + course.quizzes, 0)

  return (
    <div>
      <header className="site-header">
        <div className="container-shell header-inner">
          <Brand />
          <a className="learning-back" href="#/library"><ArrowLeft size={16} aria-hidden="true" /> {hi?'सभी कोर्स':'All courses'}</a>
        </div>
      </header>
      <main className="container-shell learning-main">
        <h1 ref={title} tabIndex={-1}>{hi?'मेरी पढ़ाई':'My learning'}</h1>
        <p className="learning-intro">{hi?'पाठ जारी रखें, AI शिक्षक के साथ अभ्यास करें या अपना प्रोजेक्ट पूरा करें।':'Resume a lesson, practice with the AI Tutor, or finish a course project.'}</p>
        <a className="learning-back" href="#/lab">{hi?'कोड प्लेग्राउंड खोलें':'Open code playground'}</a>
        <LanguageButton />
        <Install hi={hi} />
        <Account />
        <p><a className="learning-back" href="#/coach">{hi?'लर्निंग कोच · पढ़ाई की योजना, कोड अभ्यास और XP':'Learning coach · Roadmap, coding judge and XP'}</a></p>
        <p><a className="learning-back" href="#/hub">{hi?'क्लास, नौकरी और इंटर्नशिप':'Classes, jobs and internships'}</a></p>
        <a className="hero-button primary-button" href="#/practice">{hi?'रोज़ का सवाल · चर्चा · करियर की तैयारी':'Daily challenge · Discussion · Career tools'}</a>
        <dl className="learning-totals">
          <div><dt><BookOpen size={18} aria-hidden="true" /> {hi?'पूरे किए गए पाठ':'Lessons completed'}</dt><dd>{completed} of {available}</dd></div>
          <div><dt><ClipboardList size={18} aria-hidden="true" /> {hi?'हल किए गए क्विज़':'Quizzes attempted'}</dt><dd>{quizzes}</dd></div>
          <div><dt><CheckCircle2 size={18} aria-hidden="true" /> {hi?'पूरे किए गए कोर्स':'Courses finished'}</dt><dd>{completedCourses} of {learning.length}</dd></div>
        </dl>
        <div className="learning-grid">
          {learning.map(({ course, completed, quizzes, milestones, projectTotal, next, finished }) => (
            <article className="learning-track" key={course.id} aria-labelledby={`learning-${course.id}`}>
              <h2 id={`learning-${course.id}`}><a href={courseHref(course.id)}>{course.title}</a></h2>
              <p>{completed} of {course.lessons.length} lessons complete</p>
              <progress aria-label={`${course.title} lesson progress`} max={course.lessons.length} value={completed} />
              <p>{quizzes} quizzes attempted <span aria-hidden="true">·</span> {milestones} of {projectTotal} project milestones</p>
              <div className="learning-actions">
                {finished && <Certificate course={course.id} title={course.title} />}
                {next ? (
                  <>
                    <a className="hero-button primary-button" href={topicHref(course.id, next.id)}>{next.title} <ArrowRight size={16} aria-hidden="true" /></a>
                    <a className="hero-button outline-button" href={tutorHref(course.id, next.id)}><MessageCircle size={16} aria-hidden="true" /> AI Tutor</a>
                  </>
                ) : (
                  <a className="hero-button primary-button" href={topicHref(course.id, 'project')}>
                    {finished ? 'Review completed project' : 'Continue course project'} <ArrowRight size={16} aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
        <p className="learning-storage">{active ? "Progress syncs with your account." : "Progress is saved in this browser."}</p>
      </main>
    </div>
  )
}
