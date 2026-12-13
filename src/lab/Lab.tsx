import { selectedExample } from './lesson'
import { useEffect, useRef, useState } from 'react'
import { Brand } from '../Brand'
import './lab.css'

const examples = {
  Java: `public class Main {
    public static void main(String[] args) {
        int[] scores = {18, 12, 20};
        int total = 0;
        for (int score : scores) total += score;
        System.out.println("Total " + total);
    }
}`,
  Python: 'scores = [18, 12, 20]\nprint("Total", sum(scores))',
  JavaScript: 'const scores = [18, 12, 20]\nconst total = scores.reduce((sum, n) => sum + n, 0)\nconsole.log("Total", total)',
  SQL: "CREATE TABLE tasks(title TEXT, done INT);\nINSERT INTO tasks VALUES ('Read', 1), ('Practice', 0);\nSELECT title FROM tasks WHERE done = 0;",
}

export default function Lab({ hash }: { hash: string }) {
  const example = selectedExample(hash)
  const initial = example ? { ...examples, [example.language]: example.code } : examples
  const [language, select] = useState<keyof typeof examples>(example?.language ?? 'JavaScript')
  const [drafts, edit] = useState(initial)
  const [output, show] = useState('Run your code to see the result.')
  const [running, setRunning] = useState(false)
  const stop = useRef(() => {})
  useEffect(() => () => stop.current(), [])

  function run() {
    const java = language === 'Java'
    const base = new URL(import.meta.env.BASE_URL + 'java-runtime/', document.baseURI)
    const worker = java ? new Worker(new URL('worker-java.js', base)) : new Worker(new URL('./runner.ts', import.meta.url), { type: 'module' })
    setRunning(true)
    show(java ? 'Loading Java compiler…' : 'Running…')
    const timer = setTimeout(() => finish('Time limit reached.'), java ? 45000 : language === 'Python' ? 20000 : 8000)
    stop.current = () => { clearTimeout(timer); worker.terminate() }
    function finish(text: string) {
      stop.current()
      setRunning(false)
      show(text)
    }
    worker.onmessage = ({ data }) => {
      if (!java) return finish(data)
      if (data.type === 'initialized') {
        show('Compiling Main.java…')
        worker.postMessage({ cmd: 'run', source: drafts.Java, input: '', mainClass: 'Main', platform: 'posix' })
      }
      if (data.type === 'result' || data.type === 'init-error') {
        finish(((data.stdout || '') + (data.stderr || data.error || '') || 'Program finished.').slice(0, 16000))
      }
    }
    worker.onerror = () => finish('Runner unavailable. Reload and try again.')
    if (java) worker.postMessage({ cmd: 'init', baseUrl: new URL('teavm/', base).href, persistFiles: false })
    else worker.postMessage({ language, source: drafts[language] })
  }
  return <main className="container-shell lab">
    <Brand />
    <h1>Code playground</h1>
    {example && <a href={example.back}>← Back to {example.title}</a>}
    <p>Each run starts fresh in your browser. Java uses Main.java and the TeaVM library subset. Python runs with a virtual filesystem. Drafts last until you leave this page.</p>
    <div className="lab-tools">
      {(['JavaScript','SQL','Java','Python'] as const).map(item => <button key={item} aria-pressed={language === item}
        disabled={running} onClick={() => { select(item); show('Ready') }}>{item}</button>)}
      <button disabled={running} onClick={() => edit({ ...drafts, [language]: initial[language] })}>Reset example</button>
      {running ? <button onClick={() => { stop.current(); setRunning(false); show('Stopped.') }}>Stop</button>
        : <button className="hero-button primary-button" onClick={run}>Run code</button>}
    </div>
    <div className="lab-grid">
      <textarea aria-label="Source code" spellCheck={false} maxLength={32000} value={drafts[language]}
        onChange={e => edit({ ...drafts, [language]: e.target.value })} />
      <section><h2>Output</h2><pre role="status">{output}</pre></section>
    </div>
    <a href="#/learning">Back to My learning</a>
  </main>
}
