import { LanguageButton, useHindi } from '../language'
import { useContext, useEffect, useState } from 'react'
import { Student } from '../account/Session'
import { account } from '../account/client'
import './practice.css'

type Board = {
  day: string, code: string, correct?: boolean, answer?: number,
  scores: { username: string, points: number }[],
  posts: { id: string, author: string, body: string, removable: boolean }[],
  metrics?: Record<string, number>
}

function Contest({ student }: { student: string }) {
  const [board, setBoard] = useState<Board>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [post, setPost] = useState('')
  const [guess, setGuess] = useState('')
  async function run(action: string, id?: string) {
    setBusy(true)
    setError('')
    try {
      setBoard(await account<Board>('/practice/' + action, { id, day: board?.day, body: action === 'post' ? post : guess }, student))
      if (action === 'post') setPost('')
    } catch { setError('Could not update. Check your input or refresh the challenge and retry.') }
    finally { setBusy(false) }
  }
  useEffect(() => { void run('view') }, [student])
  return <>
    {error && <p role="alert">{error}</p>}
    <button disabled={busy} onClick={() => void run('view')}>Refresh board</button>
    {board && <>
      <div className="practice-grid">
        <section>
          <small>{board.day} · UTC</small>
          <h2>Daily Java challenge</h2>
          <p>Predict the output. One attempt today.</p>
          <pre>{board.code}</pre>
          {board.correct === undefined ? <form onSubmit={e => { e.preventDefault(); void run('submit') }}>
            <input aria-label="Your output" required pattern="-?[0-9]{1,8}" value={guess} onChange={e => setGuess(e.target.value)} placeholder="Enter an integer" />
            <button disabled={busy}>Submit answer</button>
          </form> : <p role="status">{board.correct ? 'Correct! +1 point' : 'Try again tomorrow.'} Output = {board.answer}</p>}
        </section>
        <section><small>Monday through Sunday · UTC</small><h2>Weekly contest</h2>
          <p>One point per correct output. Enable the leaderboard in My learning to appear here.</p>
          {board.scores.length === 0 && <p>No public scores yet.</p>}
          {board.scores.map((row,i) => <p key={row.username}>{i+1}. @{row.username} · {row.points} pts</p>)}
        </section>
      </div>
      <section><h2>Discussion</h2>
        <p>The latest 50 posts are visible to signed-in learners with your username. Keep personal details private.</p>
        <form onSubmit={e => {e.preventDefault(); void run('post')}}>
          <textarea required maxLength={800} aria-label="Discussion message" placeholder="Ask a question or reply using @username" value={post} onChange={e => setPost(e.target.value)} />
          <button disabled={busy || !post.trim()}>Post message</button>
        </form>
        {board.posts.map(item => <article key={item.id}><strong>@{item.author}</strong><p>{item.body}</p>
          {item.removable && <button disabled={busy} onClick={() => void run('remove',item.id)}>Delete post</button>}</article>)}
      </section>
      {board.metrics && <section><h2>Admin analytics</h2><div className="practice-grid">
        {Object.entries(board.metrics).map(([label,count]) => <article key={label}>{label}<h2>{count}</h2></article>)}
      </div></section>}
    </>}
  </>
}

const questions = [
  'Describe a project you built. What trade-off did you make?',
  'How would you diagnose a slow API and measure the improvement?',
  'What failure case would you test first, and why?',
]
function Career() {
  const [mode,setMode] = useState(0)
  const [round,setRound] = useState(0)
  const [text,setText] = useState('')
  const [feedback,setFeedback] = useState('')
  const [busy,setBusy] = useState(false)
  const resume = mode === 1
  const checks = resume ? [
    [/(built|created|implemented|designed|developed)/i,'Use an action verb to explain your contribution.'],
    [/\d/,'Add a measurable outcome such as latency or users served.'],
    [/(project|experience)/i,'Include a project or experience section.'],
    [/(skills|tools|technology|stack)/i,'List relevant skills and tools.'],
  ] as const : [
    [/(because|instead|trade.off|since)/i,'Explain why you chose this approach.'],
    [/\d|result|measur/i,'Describe how you measured the outcome.'],
  ] as const
  async function review() {
    setBusy(true)
    try {
      const prompt = resume ? 'Review this IT resume excerpt for relevance, evidence and gaps. Rewrite one bullet without inventing facts.' :
        'As a technical interviewer, critique this response and ask a follow-up. Question: '+questions[round]
      const response = await fetch('/api/tutor',{method:'POST',headers:{'Content-Type':'application/json'},
        body: JSON.stringify({topic:resume?'IT resume review':'Technical mock interview',messages:[{role:'user',content:prompt+'\n'+text}]}),
        signal:AbortSignal.timeout(45000)})
      const data = await response.json()
      setFeedback(data.text || data.error || 'AI unavailable. Use the local checklist.')
    } catch { setFeedback('AI unavailable. Use the local checklist.') }
    finally { setBusy(false) }
  }
  return <section>
    <nav>{['Mock interview','Resume analyzer'].map((name,i)=><button key={name} disabled={busy} aria-pressed={mode===i}
      onClick={() => {setMode(i);setFeedback('');setText('');setRound(0)}}>{name}</button>)}</nav>
    <h2>{resume?'Review a resume excerpt':'Question '+(round+1)+' of 3'}</h2>
    <p>{resume?'Paste a short section without your name, email or phone number.':questions[round]}</p>
    <textarea rows={6} aria-label={resume?'Resume excerpt':'Interview answer'} disabled={busy} value={text} maxLength={1200}
      onChange={e=>{setText(e.target.value);setFeedback('')}} />
    {text.trim() && <article><strong>Local checklist · keyword hints</strong>
      {checks.map(([rule,hint])=><p key={hint}>{rule.test(text)?'✓':'○'} {hint}</p>)}</article>}
    <p>Only the AI button sends this text to the configured AI provider. Tutor limits apply.</p>
    <button disabled={busy || !text.trim()} onClick={()=>void review()}>{busy?'Reviewing…':'Send for AI feedback'}</button>
    {!resume && <button disabled={busy} onClick={()=>{setRound((round+1)%3);setText('');setFeedback('')}}>{round===2?'Restart interview':'Next question'}</button>}
    {feedback && <p role="status">{feedback}</p>}
  </section>
}

function Verify({ token }: {token:string}) {
  const [message,setMessage] = useState('Checking certificate…')
  useEffect(()=>{
    if (!/^[a-f0-9-]{36}$/.test(token)) {setMessage('Invalid certificate ID.');return}
    fetch('/api/account/verify/'+token,{cache:'no-store'}).then(async response=>{
      if (response.status===404) return setMessage('Certificate not found or revoked.')
      if (!response.ok) throw Error()
      const record = await response.json()
      setMessage('Verified record · '+record.recipient+' · '+record.course+' · '+record.issued)
    }).catch(()=>setMessage('Verification unavailable. Try again later.'))
  },[token])
  return <section><h1>Certificate verification</h1><p role="status">{message}</p><p>Based on learner-reported progress. This record does not certify exam results.</p></section>
}

export default function Practice({hash}:{hash:string}) {
  const hindi=useHindi()
  const student = useContext(Student)?.snapshot.profile?.id
  return <main className="practice"><a href="#/learning">← {hindi?'मेरी पढ़ाई':'My learning'}</a> <LanguageButton />
    {hash.startsWith('#/verify/') ? <Verify token={hash.slice(9)} /> : <>
      <h1>{hindi?'अभ्यास और करियर':'Practice & careers'}</h1>
      <p><a href="#/coach">Learning coach · Roadmap, coding judge and XP</a></p>
      {student ? <Contest student={student}/> : <p>Sign in from My learning on the Java server to join challenges and discussion.</p>}
      <Career />
    </>}
  </main>
}
