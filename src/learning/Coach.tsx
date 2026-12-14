import SubmissionHistory from './SubmissionHistory'
import { LanguageButton, useHindi } from '../language'
import { PracticeStats, type PracticeResult } from './PracticeStats'
import { execute, starters, languages, type Language } from './solutions'
import { Reminders } from './Reminders'
import { useContext, useEffect, useRef, useState } from 'react'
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

type Problem = {id:string, group:string, title:string, prompt:string, example:string}
type Library = {tasks:Problem[], server:boolean}
type Rewards = { results:PracticeResult[], xp:number, streak:number, solved:string[], weekly:Record<string,number> }
type Grade = {passed:number,total:number,rewards:Rewards}
const fallback:Problem={id:'positive',group:'Fundamentals',title:'Positive sum',prompt:'Sum only numbers above zero.',example:'[4, -1, 2] → 6'}

function Weekly({weekly}:{weekly:Rewards['weekly']}) {
  const peak=Math.max(...Object.values(weekly),25)
  return <figure className="weekly">
    <figcaption>XP earned · Last 7 days (UTC)</figcaption>
    <div>{Object.entries(weekly).map(([date,xp])=><div key={date} title={date+' · '+xp+' XP'}>
      <b>{xp}</b><span style={{height:Math.max(2,xp*84/peak)}}/>
      <time dateTime={date}>{date.slice(5)}</time>
    </div>)}</div>
  </figure>
}

type Batch = { token:string, inputs:number[][] }
function Judge({id,hindi}:{id?:string,hindi:boolean}) {
  const [language,setLanguage]=useState<Language>('JavaScript')
  const running=useRef<AbortController|null>(null)
  const editor=useRef<HTMLTextAreaElement>(null)
  useEffect(()=>()=>running.current?.abort(),[])
  const [task,setTask] = useState('positive')
  const [library,setLibrary] = useState<Library>()
  const [search,setSearch]=useState('')
  const [category,setCategory]=useState('All')
  const [unsolved,setUnsolved]=useState(false)
  const [drafts,setDrafts] = useState<Record<string,string>>({})
  const [busy,setBusy] = useState(false)
  const [result,setResult] = useState('')
  const [rewards,setRewards] = useState<Rewards>()
  useEffect(()=>{
    if (import.meta.env.BASE_URL==='/') fetch('/api/account/judge/catalog',{cache:'no-store'})
      .then(async r=>{if(r.ok) setLibrary(await r.json())}).catch(()=>{})
    if (id) account<Rewards>('/judge/rewards',{},id).then(setRewards).catch(()=>setResult('Could not load XP. Refresh to retry.'))
  },[id])
  const [saveCode,save]=useState(false)
  const [examples,setExamples]=useState('[]\n[4,-1,2,2,0,-3,5]\n[-2,-2,0]')
  const [checks,setChecks]=useState<{input:string,actual:number,expected:number}[]>([])
  function clearFeedback() { setChecks([]); setResult('') }
  async function tryExamples() {
    clearFeedback()
    const lines=examples.trim().split(/\r?\n/)
    if (!examples.trim() || lines.length>5) {
      setResult(hindi?'एक से पाँच पंक्तियाँ लिखें।':'Enter one to five lines.')
      return
    }
    const inputs:number[][]=[]
    for (const line of lines) {
      try {
        const row=JSON.parse(line)
        if (!Array.isArray(row) || row.length>40 || !row.every(n=>Number.isInteger(n) && Math.abs(n)<=10)) throw Error()
        inputs.push(row)
      } catch {
        setResult((hindi?'गलत पंक्ति ':'Invalid line ')+(inputs.length+1)+(hindi?'। उदाहरण [1,-2,3]':' · Use up to 40 integers from −10 to 10, e.g. [1,-2,3].'))
        return
      }
    }
    setBusy(true)
    const controller=new AbortController()
    running.current=controller
    try {
      const expected=await account<number[]>('/judge/examples',{task,inputs},id)
      const actual=await execute(language,code,inputs,controller.signal)
      setChecks(inputs.map((row,i)=>({input:JSON.stringify(row),actual:actual[i],expected:expected[i]})))
    } catch (error) {
      setResult(controller.signal.aborted?'Run cancelled.':error instanceof Error?error.message:'Try again.')
    } finally { running.current=null; setBusy(false) }
  }
  const draftKey=language+'/'+task
  const code=drafts[draftKey]??starters[language]
  const server=library?.server && language==='JavaScript'
  const solved=new Set(rewards?.results.filter(r=>r.language===language && r.accepted>0).map(r=>r.task))
  const current=rewards?.results.find(r=>r.language===language && r.task===task)
  function revisit(lang:Language,id:string) {
    setSearch('')
    setCategory('All')
    setUnsolved(false)
    setLanguage(lang)
    choose(id)
    requestAnimationFrame(()=>editor.current?.focus())
  }
  const tasks=library?.tasks??[fallback]
  const problem=tasks.find(t=>t.id===task)??fallback
  const filtered=tasks.filter(t=>(category==='All'||category===t.group) &&
    (!unsolved||!solved.has(t.id)) && (t.title+' '+t.prompt).toLowerCase().includes(search.toLowerCase().trim()))
  function choose(id:string) {setTask(id);clearFeedback()}
  async function run(review:boolean) {
    setBusy(true)
    clearFeedback()
    try {
      if (review) {
        setResult(await ask(language+' debugging','Review this '+language+' solution in '+(hindi?'Hindi':'English')+
          '. Identify a bug, give a failing input or edge case and a small fix. Discuss complexity. Task: '+problem.prompt+'\n'+code.slice(0,1150)))
      } else {
        let grade:Grade
        if (server) {
          grade=await account<Grade>('/judge/submit',{task,code,save:saveCode},id)
        } else {
          const controller=new AbortController()
          running.current=controller
          const batch = await account<Batch>('/judge/start',{task,language},id)
          const started=performance.now()
          const outputs = await execute(language,code,batch.inputs,controller.signal)
          grade=await account<Grade>('/judge/grade',{token:batch.token,outputs,language,elapsedMs:Math.round(performance.now()-started),savedCode:saveCode?code:undefined},id)
        }
        setRewards(grade.rewards)
        setResult(grade.passed+' / '+grade.total+' passed · '+(grade.passed===grade.total?'Accepted':'Check empty arrays, duplicates and negative numbers.'))
      }
    } catch (e) { setResult(e instanceof Error?e.message:'Try again.') }
    finally {running.current=null;setBusy(false)}
  }
  return <section>
    <h2>{hindi?'कोड अभ्यास':'Coding judge'} · {language}</h2>
    {rewards && <article><strong>{rewards.xp} XP · {rewards.streak} day streak</strong>
      <p>{rewards.solved.length? '🏅 First solve · ':''}{['positive','distinct','streak'].every(id=>rewards.solved.includes(id))?'🏆 Array master · ':''}{rewards.streak>=3?'🔥 Consistent · ':''}{rewards.solved.length}/{tasks.length} XP solves</p>
      <Weekly weekly={rewards.weekly}/>
      <PracticeStats results={rewards.results} tasks={tasks} revisit={revisit} disabled={busy}/>
      <small>25 XP per first eligible solve, 10 per correct daily challenge. A first solve or daily attempt keeps your UTC streak alive.</small>
    </article>}
    <nav aria-label="Solution language">{languages.map(lang=>
      <button key={lang} disabled={busy} aria-pressed={lang===language} onClick={()=>{setLanguage(lang);clearFeedback()}}>{lang}</button>)}</nav>
    {library?.server && !server && <p>Browser practice · Results count in insights. Only server-verified JavaScript solves earn XP here.</p>}
    {library && <fieldset disabled={busy}>
      <label>Search exercises<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Try median or pairs" /></label>
      <div className="coach-options">
        <label>Category <select value={category} onChange={e=>setCategory(e.target.value)}>
          {['All',...new Set(tasks.map(t=>t.group))].map(c=><option key={c}>{c}</option>)}
        </select></label>
        <label><input style={{width:'auto'}} type="checkbox" checked={unsolved} onChange={e=>setUnsolved(e.target.checked)}/> Unsolved only</label>
      </div>
      <div className="coach-options"><label>Exercise ({filtered.length}) <select value={filtered.some(t=>t.id===task)?task:''} onChange={e=>choose(e.target.value)}>
        <option disabled value="">Choose an exercise</option>
        {filtered.map(t=><option key={t.id} value={t.id}>{solved.has(t.id)?'✓ ':''}{t.title}</option>)}
      </select></label></div>
      {filtered.length===0 && <p>No matches. Reset the filters to see all exercises.</p>}
    </fieldset>}
    <h3><strong>{problem.title}</strong></h3>
    <p>{problem.prompt} The array contains up to 40 integers from −10 through 10. Return 0 for an empty array.</p>
    <pre>{problem.example}</pre>
    {language==='SQL' && <p>SQLite table <code>numbers(idx, value)</code> uses zero-based indices. Return one row with one integer. Use COALESCE for empty sums.</p>}
    {language==='Java' && <p>Write a static solve method inside Main. The first compiler download can take a minute.</p>}
    {current && <p>Best {current.best}/15 · Latest {current.last}/15 · Attempts {current.attempts}</p>}
    <textarea ref={editor} className="coach-code" aria-label={language+' solution'} spellCheck={false} rows={7} disabled={busy} maxLength={1150} value={code}
      onChange={e=>{setDrafts({...drafts,[draftKey]:e.target.value});clearFeedback()}} />
    <details className="judge-examples">
      <summary>{hindi?'अपने टेस्ट चलाएँ':'Custom tests'}</summary>
      <p>{hindi?'एक पंक्ति में एक ऐरे लिखें। अधिकतम पाँच टेस्ट। केवल इनपुट सर्वर पर जाता है। अंक और प्रयास नहीं बदलेंगे।':'One array per line, up to five. Code runs in your browser. Only inputs go to the server. No XP or attempts recorded.'}</p>
      <label>{hindi?'टेस्ट इनपुट':'Test inputs'}
        <textarea rows={4} spellCheck={false} maxLength={1500} disabled={busy} value={examples}
          onChange={event=>{setExamples(event.target.value);clearFeedback()}} />
      </label>
      <button disabled={!id || busy || !library} onClick={()=>void tryExamples()}>{hindi?'टेस्ट चलाएँ':'Run custom tests'}</button>
      <ol aria-live="polite">{checks.map(({input,actual,expected},i)=>
        <li key={i}><strong>{i+1} · {actual===expected?(hindi?'सही':'Pass'):(hindi?'गलत':'Mismatch')}</strong>
          <code>{input}</code>
          <span>{hindi?'अपेक्षित':'Expected'} {expected} · {hindi?'मिला':'Received'} {actual}</span>
        </li>)}</ol>
    </details>
    {id && <>
      <label><input type="checkbox" style={{width:'auto'}} checked={saveCode} disabled={busy} onChange={e=>save(e.target.checked)}/>
        {hindi?' जमा करते समय मेरे खाते में कोड रखें। गोपनीय जानकारी निकालें।':' Save submitted code to my account. Remove secrets first.'}</label>
      <SubmissionHistory key={draftKey} id={id} task={task} language={language} count={current?.attempts??0}
        hi={hindi} busy={busy} restore={source=>{
          if(code!==starters[language] && code!==source && !confirm(hindi?'मौजूदा कोड बदलें?':'Replace the current editor contents?')) return
          setDrafts({...drafts,[draftKey]:source})
          clearFeedback()
          editor.current?.focus()
        }}/>
    </>}
    {!id && <p>Sign in from My learning on the Java server to submit.</p>}
    <button disabled={!id || busy || !library} onClick={()=>void run(false)}>{hindi?'जमा करें':'Submit solution'}</button>
    {busy && running.current && <button onClick={()=>running.current?.abort()}>Cancel run</button>}
    <button disabled={busy} onClick={()=>void run(true)}>{hindi?'AI से जाँच कराएँ':'Send code for AI review'}</button>
    <p role="status">{busy?'Working…':result}</p>
    <small>{server?'Hidden tests run in the server sandbox. Submitting sends your solution to the server.':'Browser practice sends outputs for grading.'} AI review sends your code to the tutor provider. Remove secrets first.</small>
  </section>
}

const paths = [
  {title:'Java backend developer',tracks:['core-java','sql','spring-boot','git'],project:'Build a REST API with a SQL database and test its error responses.'},
  {title:'Frontend developer',tracks:['web','javascript','git'],project:'Build an accessible search interface with keyboard navigation and loading states.'},
  {title:'Data analyst',tracks:['python','sql'],project:'Clean a sales dataset and compare monthly totals with SQL and Python.'},
  {title:'Infrastructure support',tracks:['linux','networking','git'],project:'Document a local service setup and a repeatable health check.'},
]

function CareerGuide({goal,hindi}:{goal:string,hindi:boolean}) {
  const [reply,setReply]=useState('')
  const [busy,setBusy]=useState(false)
  const progress=catalog.map(c=>({id:c.id,title:c.title,count:readCourseProgress(c).completed.length,total:c.lessons.length}))
  const ranked=paths.map(path=>{
    const tracks=progress.filter(c=>path.tracks.includes(c.id))
    const count=tracks.reduce((n,c)=>n+c.count,0)
    const total=tracks.reduce((n,c)=>n+c.total,0)
    return {...path,tracks,count,total,coverage:count/total}
  }).sort((a,b)=>b.coverage-a.coverage)
  async function recommend() {
    setBusy(true)
    try {
      const summary=progress.filter(c=>c.count).map(c=>c.title+' '+c.count+'/'+c.total).join(', ')
      setReply(await ask('IT career coaching','Suggest two entry-level IT roles in '+(hindi?'Hindi':'English')+
        '. Treat course completion as self-reported, not professional experience. Compare skill gaps, suggest one portfolio project and one next action per role. No hiring promises. Goal: '+
        goal+'. Completed lesson counts: '+(summary||'none yet')))
    } catch {setReply('AI unavailable. Use the course and project suggestions above.')}
    finally {setBusy(false)}
  }
  return <section>
    <h2>{hindi?'करियर के विकल्प':'Career paths'}</h2>
    <p>{hindi?'आपके पूरे किए गए पाठों के आधार पर सुझाव।':'Ordered by the share of relevant lessons completed. This measures study progress, not job readiness.'}</p>
    {ranked.map(path=><details key={path.title}>
      <summary>{path.title} · {path.count}/{path.total}</summary>
      <p>{path.project}</p>
      {path.tracks.map(c=><p key={c.id}><a href={'#/'+c.id}>{c.title}</a> · {c.count}/{c.total}</p>)}
    </details>)}
    <p>AI suggestions send your saved profile goal and completed lesson counts to the configured tutor provider.</p>
    <button disabled={busy} onClick={()=>void recommend()}>{hindi?'AI करियर सलाह':'Get AI career suggestions'}</button>
    <p role="status">{busy?'Working…':reply}</p>
    <a href="#/hub">Explore classes, jobs and internships</a>
  </section>
}

export default function Coach() {
  const student = useContext(Student)?.snapshot.profile
  const hindi=useHindi()
  return <main className="practice">
    <a href="#/learning">← {hindi?'मेरी पढ़ाई':'My learning'}</a> <LanguageButton />
    <h1>{hindi?'लर्निंग कोच':'Learning coach'}</h1>

    <Roadmap goal={student?.goal??''} hindi={hindi}/>
    <Judge key={student?.id} id={student?.id} hindi={hindi}/>
    <CareerGuide goal={student?.goal??''} hindi={hindi}/>
    <Reminders hindi={hindi}/>
  </main>
}
