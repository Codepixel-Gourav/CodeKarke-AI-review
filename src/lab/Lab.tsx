import { useEffect, useRef, useState } from 'react'
import { Brand } from '../Brand'
import './lab.css'

const examples = {
  JavaScript: 'const scores = [18, 12, 20]\nconst total = scores.reduce((sum, n) => sum + n, 0)\nconsole.log("Total", total)',
  SQL: "CREATE TABLE tasks(title TEXT, done INT);\nINSERT INTO tasks VALUES ('Read', 1), ('Practice', 0);\nSELECT title FROM tasks WHERE done = 0;",
}

export default function Lab() {
  const [language, select] = useState<keyof typeof examples>('JavaScript')
  const [drafts, edit] = useState(examples)
  const [output, show] = useState('Run your code to see the result.')
  const [running, setRunning] = useState(false)
  const stop = useRef(() => {})
  useEffect(() => () => stop.current(), [])

  function run() {
    const worker = new Worker(new URL('./runner.ts', import.meta.url), { type: 'module' })
    setRunning(true)
    show('Running…')
    const timer = setTimeout(() => finish('Time limit reached.'), 8000)
    stop.current = () => { clearTimeout(timer); worker.terminate() }
    function finish(text: string) {
      stop.current()
      setRunning(false)
      show(text)
    }
    worker.onmessage = event => finish(event.data)
    worker.onerror = () => finish('Runner unavailable. Reload and try again.')
    worker.postMessage({ language, source: drafts[language] })
  }
  return <main className="container-shell lab">
    <Brand />
    <h1>Code playground</h1>
    <p>Each run starts fresh in your browser. Use plain JavaScript or SQLite. Drafts last until you leave this page.</p>
    <div className="lab-tools">
      {(['JavaScript','SQL'] as const).map(item => <button key={item} aria-pressed={language === item}
        disabled={running} onClick={() => { select(item); show('Ready') }}>{item}</button>)}
      <button disabled={running} onClick={() => edit({ ...drafts, [language]: examples[language] })}>Reset example</button>
      <button className="hero-button primary-button" disabled={running} onClick={run}>Run code</button>
    </div>
    <div className="lab-grid">
      <textarea aria-label="Source code" spellCheck={false} maxLength={32000} value={drafts[language]}
        onChange={e => edit({ ...drafts, [language]: e.target.value })} />
      <section><h2>Output</h2><pre role="status">{output}</pre></section>
    </div>
    <a href="#/learning">Back to My learning</a>
  </main>
}
