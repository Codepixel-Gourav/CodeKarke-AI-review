import { useContext, useEffect, useState } from 'react'
import { Student } from '../account/Session'
import { account } from '../account/client'
import { catalog } from '../courses/catalog'
import { readCourseProgress } from '../java/progress'
import { topicHref } from '../java/routes'
import type { Topic } from '../java/types'
import './practice.css'

async function ask(topic: string, content: string) {
  const response = await fetch('/api/tutor', {
    method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({topic:topic.slice(0,160),messages:[{role:'user',content:content.slice(0,1500)}]}),
    signal: AbortSignal.timeout(45000),
  })
  const data = await response.json()
  if (!response.ok || !data.text) throw Error(data.error || 'AI unavailable')
  return String(data.text)
}

type Question = Topic['quiz'][number]
function parseQuiz(text: string): Question {
  const data = JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1))
  if (typeof data.question !== 'string' || !data.question.trim() || typeof data.explanation !== 'string'
    || !Array.isArray(data.choices) || data.choices.length!==4 || new Set(data.choices).size!==4
    || !data.choices.every((v:unknown)=>typeof v==='string' && v.trim())
    || !Number.isInteger(data.correct) || data.correct<0 || data.correct>3) throw Error('Invalid quiz')
  return [data.question,data.choices,data.correct,data.explanation]
}

function Roadmap({goal, hindi}:{goal:string,hindi:boolean}) {
  const [target,setTarget] = useState(goal)
  const [courseId,setCourseId] = useState(() => catalog.find(c => goal.toLowerCase().includes(c.title.toLowerCase()))?.id ?? catalog[0].id)
  const [minutes,setMinutes] = useState(30)
  const [plan,setPlan] = useState('')
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  const [generated,setGenerated] = useState<Question>()
  const [picked,setPicked] = useState<number>()
  const course = catalog.find(c=>c.id===courseId)!
  const {completed,scores} = readCourseProgress(course)
  const weak = course.lessons.filter(l=>scores[l.id] !== undefined && scores[l.id] < l.quiz.length)
  const remaining = course.lessons.filter(l=>!completed.includes(l.id) && !weak.includes(l))
  const next = [...weak,...remaining].slice(0,6)
  const lesson = next[0] ?? course.lessons[0]
  const quiz = generated ?? lesson.quiz[0]
  function clear() {
    setPlan('')
    setGenerated(undefined)
    setPicked(undefined)
    setNotice('')
  }
  async function generate(isQuiz:boolean) {
    setBusy(true)
    setNotice('')
    const language = hindi?'Hindi':'English'
    try {
      if (isQuiz) {
        setPicked(undefined)
        setGenerated(undefined)
        const text = await ask(course.title+' quiz', 'Create a new multiple choice question in '+language+' about '+lesson.title+
          '. Return JSON only with keys question, choices (four strings), correct (zero-based integer index), explanation. Lesson context: '+
          ('what' in lesson ? lesson.what : lesson.explanation))
        setGenerated(parseQuiz(text))
      } else {
        setPlan(await ask(course.title+' study plan','Write a concrete three-day study plan in '+language+
          ' including a small coding exercise each day. Daily minutes '+minutes+'. Goal '+target+
          '. Completed '+completed.length+' lessons. Review '+weak.map(l=>l.title).join(', ')+
          '. Next topics '+(next.map(l=>l.title).join(', ')||'capstone project')))
      }
    } catch {
      setNotice(isQuiz?'AI quiz unavailable. Try the course question below.':'AI plan unavailable. Follow your progress-based steps above.')
    } finally { setBusy(false) }
  }
  return <section>
    <h2>{hindi?'आपकी पढ़ाई का रास्ता':'Your learning roadmap'}</h2>
    <fieldset disabled={busy}>
      <label>{hindi?'लक्ष्य':'Learning goal'}<input maxLength={160} value={target} placeholder="Build my first API" onChange={e=>{setTarget(e.target.value);setPlan('')}} /></label>
      <div className="coach-options">
        <label>{hindi?'कोर्स':'Track'} <select value={courseId} onChange={e=>{setCourseId(e.target.value);clear()}}>
          {catalog.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}
        </select></label>
        <label>{hindi?'रोज़ के मिनट':'Minutes per day'} <select value={minutes} onChange={e=>{setMinutes(Number(e.target.value));setPlan('')}}>
          {[15,30,45,60].map(n=><option key={n}>{n}</option>)}
        </select></label>
      </div>
    </fieldset>
    <p>{completed.length} / {course.lessons.length} {hindi?'पाठ पूरे हुए':'lessons complete'} · {hindi?'पहले कम स्कोर वाले पाठ दोहराएँ।':'Review missed quiz topics first.'}</p>
    {next.map((l,i)=><p key={l.id}>{hindi?'दिन':'Day'} {1+Math.floor(i*15/minutes)} · <a href={topicHref(course.id,l.id)}>{l.title}</a> {weak.includes(l)?'↻':''}</p>)}
    {!next.length && <a href={topicHref(course.id,'project')}>Open capstone project</a>}
    <p>AI actions send the selected study context to your tutor provider. The plan includes your goal and progress.</p>
    <button disabled={busy} onClick={()=>void generate(false)}>{hindi?'AI योजना बनाएँ':'Create AI plan'}</button>
    {plan && <article><p>{plan}</p></article>}
    <article>
      <h2>{generated?'AI quiz':'Course quiz'} · {lesson.title}</h2>
      <button disabled={busy} onClick={()=>void generate(true)}>{hindi?'नया AI सवाल':'Generate AI quiz'}</button>
      <p role="status">{busy?'Working…':notice}</p>
      {quiz && <><p>{quiz[0]}</p>
        {quiz[1].map((choice,i)=><button key={i} disabled={picked!==undefined} onClick={()=>setPicked(i)}>{choice}</button>)}
        {picked!==undefined && <p>{picked===quiz[2]?'Correct!':'Answer · '+quiz[1][quiz[2]]} {quiz[3]}</p>}</>}
    </article>
  </section>
}

const tasks = {
  positive:['Positive sum','Sum only numbers above zero.','[4, -1, 2] → 6'],
  distinct:['Distinct values','Count the different integers.','[1, 1, 3] → 2'],
  streak:['Longest run','Find the longest consecutive run of positive numbers.','[1, 0, 2, 3] → 2'],
}
type Task = keyof typeof tasks
type Rewards = { xp:number, streak:number, solved:Task[] }
type Batch = { token:string, inputs:number[][] }
const starter = 'function solve(values) {\n  return 0\n}'

function execute(source:string, inputs:number[][]):Promise<number[]> {
  return new Promise((resolve,reject)=>{
    const worker = new Worker(new URL('../lab/runner.ts', import.meta.url),{type:'module'})
    const timeout = setTimeout(()=>{worker.terminate();reject(Error('Time limit reached.'))},10000)
    worker.onerror = ()=>{clearTimeout(timeout);worker.terminate();reject(Error('Could not start the runner.'))}
    worker.onmessage = ({data})=>{
      clearTimeout(timeout)
      worker.terminate()
      try {
        const values = JSON.parse(data)
        if (!Array.isArray(values) || values.length!==inputs.length || !values.every(Number.isSafeInteger)) throw Error()
        resolve(values)
      } catch { reject(Error('Return one integer per call and remove console logs. '+String(data).slice(0,160))) }
    }
    worker.postMessage({language:'JavaScript',source:source+'\n;print(JSON.stringify('+JSON.stringify(inputs)+'.map(v=>solve(v))))'})
  })
}

function Judge({id,hindi}:{id?:string,hindi:boolean}) {
  const [task,setTask] = useState<Task>('positive')
  const [drafts,setDrafts] = useState({positive:starter,distinct:starter,streak:starter})
  const [busy,setBusy] = useState(false)
  const [result,setResult] = useState('')
  const [rewards,setRewards] = useState<Rewards>()
  useEffect(()=>{
    if (id) account<Rewards>('/judge/rewards',{},id).then(setRewards).catch(()=>setResult('Could not load XP. Refresh to retry.'))
  },[id])
  const code = drafts[task]
  async function run(review:boolean) {
    setBusy(true)
    setResult('')
    try {
      if (review) {
        setResult(await ask('JavaScript debugging','Review this JavaScript solution in '+(hindi?'Hindi':'English')+
          '. Identify a bug, give a failing input or edge case and a small fix. Discuss complexity. Task: '+tasks[task][1]+'\n'+code))
      } else {
        const batch = await account<Batch>('/judge/start',{task},id)
        const outputs = await execute(code,batch.inputs)
        const grade = await account<{passed:number,total:number,rewards:Rewards}>('/judge/grade',{token:batch.token,outputs},id)
        setRewards(grade.rewards)
        setResult(grade.passed+' / '+grade.total+' passed · '+(grade.passed===grade.total?'Accepted':'Check empty arrays, duplicates and negative numbers.'))
      }
    } catch (e) { setResult(e instanceof Error?e.message:'Try again.') }
    finally {setBusy(false)}
  }
  return <section>
    <h2>{hindi?'कोड अभ्यास':'Coding judge'} · JavaScript</h2>
    {rewards && <article><strong>{rewards.xp} XP · {rewards.streak} day streak</strong>
      <p>{rewards.solved.length? '🏅 First solve · ':''}{rewards.solved.length===3?'🏆 Array master · ':''}{rewards.streak>=3?'🔥 Consistent · ':''}{rewards.solved.length}/3 solved</p>
      <small>25 XP per first solve, 10 per correct daily challenge. A first solve or daily attempt keeps your UTC streak alive.</small>
    </article>}
    <nav>{(Object.keys(tasks) as Task[]).map(key=><button key={key} disabled={busy} aria-pressed={key===task} onClick={()=>{setTask(key);setResult('')}}>
      {rewards?.solved.includes(key)?'✓ ':''}{tasks[key][0]}</button>)}</nav>
    <p>{tasks[task][1]} Input is an integer array. Return 0 for an empty array.</p>
    <pre>{tasks[task][2]}</pre>
    <textarea className="coach-code" aria-label="JavaScript solution" spellCheck={false} rows={7} disabled={busy} maxLength={1150} value={code}
      onChange={e=>{setDrafts({...drafts,[task]:e.target.value});setResult('')}} />
    {!id && <p>Sign in from My learning on the Java server to submit.</p>}
    <button disabled={!id || busy} onClick={()=>void run(false)}>{hindi?'जमा करें':'Submit solution'}</button>
    <button disabled={busy} onClick={()=>void run(true)}>{hindi?'AI से जाँच कराएँ':'Send code for AI review'}</button>
    <p role="status">{busy?'Working…':result}</p>
    <small>Submissions run locally and send outputs for grading. AI review sends your code to the tutor provider. Remove secrets first.</small>
  </section>
}

export default function Coach() {
  const student = useContext(Student)?.snapshot.profile
  const [hindi,setHindi] = useState(false)
  return <main className="practice">
    <a href="#/learning">← My learning</a>
    <h1>{hindi?'लर्निंग कोच':'Learning coach'}</h1>
    <button aria-pressed={hindi} onClick={()=>setHindi(!hindi)}>{hindi?'English':'हिन्दी'}</button>
    <Roadmap goal={student?.goal??''} hindi={hindi}/>
    <Judge id={student?.id} hindi={hindi}/>
  </main>
}
