import { LanguageButton, useHindi, translate } from './language'
import { lazy, Suspense, useEffect, useState } from 'react'
import { courseHref, topicHref } from './java/routes'
import { catalog } from './courses/catalog'
import { progressPercentage, readCourseProgress } from './java/progress'
import type { ReactNode } from 'react'
import { ArrowDown, ArrowRight, Check, Code2, Menu, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { tutorRoute } from './tutor/routes'
import { Brand, brandName } from './Brand'
import { courses, exercises, heroExercise, navigation } from './content'

const tagline = 'Learn by Doing. Build with AI.'

function Header() {
  const hi=useHindi()
  const [open, setOpen] = useState(false)

  return (
    <header className="site-header">
      <div className="container-shell header-inner">
        <Brand />
        <button
          className="menu-toggle"
          type="button"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpen(!open)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <nav id="main-nav" className={open ? 'navigation is-open' : 'navigation'} aria-label="Main navigation">
          {navigation.map(({ label, href }) => (
            <a key={href} href={href} onClick={() => setOpen(false)}>{translate(label,hi)}</a>
          ))}
          <LanguageButton />
        </nav>
      </div>
    </header>
  )
}

function HeroExercise() {
  const hi=useHindi()
  const [prediction, setPrediction] = useState('')
  const [checked, setChecked] = useState(false)
  const correct = prediction === heroExercise.answer

  return (
    <div className="code-window">
      <div className="code-toolbar"><Code2 size={17} aria-hidden="true" /> Java code snippet</div>
      <pre aria-label="Java code example">
        <code>
          <span className="code-keyword">int</span>{' a = '}<span className="code-number">3</span>{';\n'}
          <span className="code-keyword">int</span>{' b = '}<span className="code-number">4</span>{';\n'}
          {'System.out.'}<span className="code-method">println</span>{'('}<span className="code-string">"Total: "</span>{' + a + b);'}
        </code>
      </pre>
      <form className="hero-exercise" onSubmit={(event) => {
        event.preventDefault()
        if (prediction) setChecked(true)
      }}>
        <fieldset>
          <legend>What does this code print?</legend>
          <div className="hero-choices">
            {heroExercise.choices.map((option) => (
              <label className="hero-choice" key={option}>
                <input type="radio" name="hero-output" value={option} checked={prediction === option} onChange={() => {
                  setPrediction(option)
                  setChecked(false)
                }} />
                <code>Total: {option}</code>
              </label>
            ))}
          </div>
        </fieldset>
        <button className="answer-button" type="submit" disabled={!prediction}>{hi?'उत्तर जाँचें':'Check answer'} <ArrowRight size={16} aria-hidden="true" /></button>
        <div className="hero-feedback" role="status">
          {checked && (
            <div className="feedback-panel" data-result={correct ? 'correct' : 'incorrect'}>
              {correct ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />}
              <p>
                <strong>{correct ? 'Correct!' : `Incorrect. The answer is Total: ${heroExercise.answer}.`}</strong>{' '}
                {heroExercise.explanation}
              </p>
            </div>
          )}
        </div>
      </form>
    </div>
  )
}

function Hero() {
  const hi=useHindi()
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container-shell hero-inner">
        <div>
          <h1 id="hero-title">{hi?'खुद करके सीखें।':'Learn by Doing.'}<br /><span>{hi?'AI के साथ बनाएँ।':'Build with AI.'}</span></h1>
          <p>{hi?'कोड लिखें, सवाल हल करें और ऐसे प्रोजेक्ट बनाएँ जिन्हें आप अपने पहले टेक इंटरव्यू में समझा सकें।':'Write code, solve problems, and build projects you can talk about in your first tech interview.'}</p>
          <div className="hero-actions">
            <a className="hero-button primary-button" href="#courses">{hi?'सीखना शुरू करें':'Start Learning'} <ArrowRight size={18} aria-hidden="true" /></a>
            <a className="hero-button outline-button" href="#practice">{hi?'अभ्यास करें':'Try Practice'} <ArrowDown size={18} aria-hidden="true" /></a>
          </div>
        </div>
        <HeroExercise />
      </div>
    </section>
  )
}

function SectionHeading({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <div className="section-heading">
      <h2 id={id}>{title}</h2>
      <p>{children}</p>
    </div>
  )
}

function LearningCard({ icon: Icon, title, description, badge, children }: {
  icon: LucideIcon
  title: string
  description: string
  badge?: string
  children: ReactNode
}) {
  return (
    <article className="learning-card">
      <div className="card-header">
        <span className="card-icon"><Icon size={22} aria-hidden="true" /></span>
        {badge && <span className="difficulty-badge">{badge}</span>}
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      <div className="card-action">{children}</div>
    </article>
  )
}

function CourseGrid() {
  const hi=useHindi()
  return (
    <div className="course-grid">
      {courses.map(({ course, icon, difficulty }) => {
        const { completed, last } = readCourseProgress(course)
        const available = course.lessons.length
        return (
          <LearningCard key={course.id} icon={icon} title={course.title} description={course.description} badge={difficulty}>
            <div className="card-progress">
              <span>{available} lessons available</span>
              <strong>{progressPercentage(completed.length, available)}%</strong>
              <progress aria-label={`${course.title} progress`} value={completed.length} max={available} />
            </div>
            <a className="hero-button primary-button" href={last ? topicHref(course.id, last) : courseHref(course.id)}>
              {last ? (hi?'आगे पढ़ें':'Continue Learning') : (hi?'कोर्स शुरू करें':'Start Course')} <ArrowRight size={16} aria-hidden="true" />
            </a>
          </LearningCard>
        )
      })}
    </div>
  )
}

function PracticeCard({ exercise }: { exercise: (typeof exercises)[number] }) {
  const [choice, setChoice] = useState('')

  return (
    <LearningCard {...exercise}>
      <details className="exercise">
        <summary aria-label={`Try exercise: ${exercise.title}`}>Try exercise <ArrowRight size={16} aria-hidden="true" /></summary>
        <fieldset className="mt-4">
          <legend>{exercise.prompt}</legend>
          {exercise.code && <pre className="exercise-code"><code>{exercise.code}</code></pre>}
          <div className="mt-3 grid gap-2">
            {exercise.choices.map((option) => (
              <label key={option} className="choice">
                <input type="radio" name={exercise.title} checked={choice === option} onChange={() => setChoice(option)} />
                {option}
              </label>
            ))}
          </div>
          <div aria-live="polite">
            {choice && (
              <p className="feedback">
                {choice === exercise.answer ? `Correct! ${exercise.explanation}` : 'Try again.'}
              </p>
            )}
          </div>
        </fieldset>
      </details>
    </LearningCard>
  )
}

const Course = lazy(() => import('./java/Course'))
const Tutor = lazy(() => import('./tutor/Tutor'))
const Hub = lazy(() => import("./learning/Hub"))
const Coach = lazy(() => import("./learning/Coach"))
const Practice = lazy(() => import("./learning/Practice"))
const Studio = lazy(() => import('./studio/Studio'))
const Lab = lazy(() => import('./lab/Lab'))
const Dashboard = lazy(() => import('./learning/Dashboard'))
const Library = lazy(() => import('./library/Library'))

export function App() {
  const [hash, setHash] = useState(() => window.location.hash)
  useEffect(() => {
    const updateHash = () => setHash(window.location.hash)
    window.addEventListener('hashchange', updateHash)
    return () => window.removeEventListener('hashchange', updateHash)
  }, [])

  const course = catalog.find(({ id }) => hash === courseHref(id) || hash.startsWith(`${courseHref(id)}/`))
  const isCourse = Boolean(course)

  useEffect(() => {
    if (!isCourse && hash.startsWith('#') && window.location.hash === hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView()
    }
  }, [isCourse, hash])

  if (hash === tutorRoute || hash.startsWith(`${tutorRoute}?`)) {
    return <Suspense fallback={<p className="container-shell">Loading AI Tutor…</p>}><Tutor key={hash} hash={hash} /></Suspense>
  }

  if (hash === "#/hub") return <Suspense fallback={<p>Loading opportunities…</p>}><Hub /></Suspense>
  if (hash === "#/coach") return <Suspense fallback={<p>Loading coach…</p>}><Coach /></Suspense>
  if (hash === "#/practice" || hash.startsWith("#/verify/")) return <Suspense fallback={<p>Loading practice…</p>}><Practice key={hash} hash={hash} /></Suspense>
  if (hash === "#/studio") return <Suspense fallback={<p>Loading editor…</p>}><Studio /></Suspense>
  if (hash === "#/lab" || hash.startsWith("#/lab?")) return <Suspense fallback={<p>Loading playground…</p>}><Lab key={hash} hash={hash} /></Suspense>
  if (hash === '#/library') {
    return <Suspense fallback={<p className="container-shell">Loading courses…</p>}><Library /></Suspense>
  }

  if (hash === '#/learning') {
    return <Suspense fallback={<p className="container-shell">Loading your progress…</p>}><Dashboard /></Suspense>
  }

  return course
    ? <Suspense fallback={<p className="container-shell">Loading {course.title}…</p>}>
        <Course key={course.id} course={course} topicId={hash.slice(courseHref(course.id).length + 1)} />
      </Suspense>
    : <Homepage />
}

function Homepage() {
  const hi=useHindi()
  return (
    <div id="home">
      <a className="skip-link" href="#main">{hi?'मुख्य भाग पर जाएँ':'Skip to content'}</a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Hero />
        <section id="courses" className="section-block container-shell" aria-labelledby="courses-title">
          <SectionHeading id="courses-title" title={hi?'कोर्स':'Courses'}>{hi?'कोर्स चुनें और उदाहरणों, असाइनमेंट और क्विज़ से हर विषय का अभ्यास करें।':'Choose a course and practice each topic with examples, assignments and quizzes.'}</SectionHeading>
          <CourseGrid />
          <a className="hero-button outline-button mt-5" href="#/library">{hi?'सभी कोर्स देखें':'Browse all courses'} <ArrowRight size={16} aria-hidden="true" /></a>
        </section>
        <section id="practice" className="practice-section" aria-labelledby="practice-title">
          <div className="section-block container-shell">
            <SectionHeading id="practice-title" title={hi?'कौशल का अभ्यास करें':'Practice your skills'}>{hi?'एक छोटा सवाल हल करें और तुरंत प्रतिक्रिया पाएँ।':'Try a short exercise and get feedback as you go.'}</SectionHeading>
            <a className="hero-button outline-button" href="#/lab">{hi?'कोड प्लेग्राउंड खोलें':'Open code playground'}</a>
            <div className="grid items-start gap-4 md:grid-cols-3">
              {exercises.map((exercise) => <PracticeCard key={exercise.title} exercise={exercise} />)}
            </div>
          </div>
        </section>
        <section id="about" className="section-block container-shell" aria-labelledby="about-title">
          <SectionHeading id="about-title" title={hi?brandName+' का परिचय':`About ${brandName}`}>
            {hi?'CodeKarke AI छात्रों और नौकरी की तैयारी करने वालों के लिए है। असली प्रोजेक्ट पर काम करें और AI की मदद से कोड लिखना, समझना और जाँचना सीखें।':'CodeKarke AI is for college students, freshers, and job seekers. Practice the skills you’ll use on real projects, and learn how AI can help you write, test, and understand your code.'}
          </SectionHeading>
        </section>
      </main>
      <footer className="site-footer">
        <div className="container-shell footer-inner">
          <div><Brand /><p className="footer-tagline">{hi?'खुद करके सीखें। AI के साथ बनाएँ।':tagline}</p></div>
          <nav aria-label="Footer navigation">
            {navigation.map(({ label, href }) => <a key={href} href={href}>{translate(label,hi)}</a>)}
          </nav>
        </div>
      </footer>
    </div>
  )
}
