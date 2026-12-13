import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, BookOpen, RotateCcw, Send } from 'lucide-react'
import { Brand } from '../Brand'
import { catalog } from '../courses/catalog'
import { topicHref } from '../java/routes'
import { tutorHref } from './routes'
import './tutor.css'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const maxInput = 1500
const starters = ['Teach me from the basics', 'Give me a worked example', 'Quiz me on this topic']

function MessageText({ message }: { message: Message }) {
  return (
    <>
      {message.content.split(/```[^\n]*\n([\s\S]*?)```/g).map((part, index) =>
        index % 2 ? <pre key={index}><code>{part.trimEnd()}</code></pre> : <p key={index}>{part}</p>,
      )}
    </>
  )
}

export default function Tutor({ hash }: { hash: string }) {
  const params = new URLSearchParams(hash.split('?')[1])
  const course = catalog.find(({ id }) => id === params.get('course')) ?? catalog[0]
  const lesson = course.lessons.find(({ id }) => id === params.get('lesson')) ?? course.lessons[0]
  const [provider, setProvider] = useState("OpenAI")
  const [available, setAvailable] = useState<boolean | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const action = useRef<AbortController | null>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const thread = useRef<HTMLOListElement>(null)

  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
    const controller = new AbortController()
    fetch('/api/tutor', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return false
        const status = await response.json()
        setProvider(status.provider === 'Groq' ? 'Groq' : 'OpenAI')
        return status.available === true
      })
      .then(setAvailable)
      .catch(() => { if (!controller.signal.aborted) setAvailable(false) })

    return () => {
      controller.abort()
      action.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight
  }, [messages, pending])

  async function send(value: string) {
    const content = value.trim()
    if (!content || content.length > maxInput || action.current || available !== true) return
    const controller = new AbortController()
    action.current = controller
    const question: Message = { role: 'user', content }
    setInput(content)
    setError('')
    setPending(true)
    try {
      const response = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ topic: `${course.title} / ${lesson.title}`, messages: [...messages.slice(-8), question] }),
      })
      const result = await response.json()
      if (!response.ok || typeof result.text !== 'string' || !result.text.trim()) {
        throw new Error(typeof result.error === 'string' ? result.error : 'The tutor returned no answer. Try again.')
      }
      setMessages((current) => [...current, question, { role: 'assistant', content: result.text }])
      setInput('')
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'The tutor could not respond.')
    } finally {
      action.current = null
      if (!controller.signal.aborted) setPending(false)
    }
  }

  return (
    <div className="tutor-page">
      <header className="site-header">
        <div className="container-shell header-inner">
          <Brand />
          <a className="tutor-back" href="#courses"><ArrowLeft size={16} aria-hidden="true" /> All courses</a>
        </div>
      </header>
      <main className="container-shell tutor-main">
        <h1 ref={title} tabIndex={-1}>AI Tutor</h1>
        <p>Learn a concept, work through an example, then try a question with feedback.</p>
        <div className="tutor-layout">
          <aside className="tutor-panel tutor-context">
            <label htmlFor="tutor-topic">Learning topic</label>
            <select id="tutor-topic" value={tutorHref(course.id, lesson.id)} onChange={(event) => {
              window.location.hash = event.target.value
            }}>
              {catalog.map((track) =>
                <optgroup key={track.id} label={track.title}>
                  {track.lessons.map((topic) => <option key={topic.id} value={tutorHref(track.id, topic.id)}>{topic.title}</option>)}
                </optgroup>,
              )}
            </select>
            <a className="tutor-back" href={topicHref(course.id, lesson.id)}><BookOpen size={16} aria-hidden="true" /> Open lesson</a>
          </aside>
          <section className="tutor-panel tutor-conversation" aria-labelledby="session-heading">
            <div className="tutor-session-heading">
              <h2 id="session-heading">{lesson.title}</h2>
              {messages.length > 0 && <button className="hero-button outline-button" type="button" disabled={pending} onClick={() => {
                setMessages([])
                setInput('')
                setError('')
              }}><RotateCcw size={15} aria-hidden="true" /> New session</button>}
            </div>
            {available === null && <p role="status">Checking tutor availability…</p>}
            {available === false && <p role="status">Live tutor is offline on this host. You can still open and work through the lesson.</p>}
            {available === false && <Practice lesson={lesson} />}
            {available && <p id="tutor-privacy">The selected topic and recent messages are sent to {provider} when you submit. Leave out credentials and personal data.</p>}
            {available && messages.length === 0 && (
              <div className="tutor-starters">
                {starters.map((starter) => <button className="hero-button outline-button" key={starter} type="button"
                  onClick={() => void send(starter)} disabled={pending}>{starter}</button>)}
              </div>
            )}
            <ol className="tutor-thread" ref={thread} aria-label="Tutor conversation" role="log">
              {messages.map((message, index) => (
                <li key={index} data-role={message.role}>
                  <strong>{message.role === 'user' ? 'You' : 'Tutor'}</strong>
                  <MessageText message={message} />
                </li>
              ))}
            </ol>
            {pending && <p role="status">Tutor is preparing an answer…</p>}
            {error && <p role="alert" className="tutor-error">{error}</p>}
            {available && <form onSubmit={(event) => { event.preventDefault(); void send(input) }}>
              <label htmlFor="tutor-message">Your question or answer</label>
              <textarea id="tutor-message" value={input} maxLength={maxInput} rows={3} disabled={pending}
                onChange={(event) => setInput(event.target.value)} aria-describedby="tutor-privacy" />
              <button className="hero-button primary-button" type="submit" disabled={pending || !input.trim()}>
                Send <Send size={16} aria-hidden="true" />
              </button>
            </form>}
          </section>
        </div>
      </main>
    </div>
  )
}

function Practice({ lesson }: { lesson: typeof catalog[number]['lessons'][number] }) {
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState<number | null>(null)
  const [question, choices, correct, feedback] = lesson.quiz[index]
  return <section className="practice" aria-label="Guided practice">
    <h3>Guided practice</h3>
    <p>{'what' in lesson ? lesson.what : lesson.explanation}</p>
    <details>
      <summary>Show worked example</summary>
      <pre><code>{typeof lesson.example === 'string' ? lesson.example : lesson.example.lines.map(([line]) => line).join('\n')}</code></pre>
      <p>{'walkthrough' in lesson ? lesson.walkthrough : lesson.example.output}</p>
    </details>
    <h4>{question}</h4>
    <div className="tutor-starters">
      {choices.map((choice, i) => <button type="button" className="hero-button outline-button" key={choice}
        aria-pressed={answer === i} onClick={() => setAnswer(i)}>{choice}</button>)}
    </div>
    <p aria-live="polite">{answer !== null && <>
      <strong>{answer === correct ? 'Correct. ' : 'Try again. '}</strong>{feedback}
    </>}</p>
    {answer === correct && (index + 1 < lesson.quiz.length
      ? <button className="hero-button primary-button" onClick={() => { setIndex(index + 1); setAnswer(null) }}>Next question</button>
      : <p><strong>Now try this</strong> {lesson.assignment}</p>)}
  </section>
}
