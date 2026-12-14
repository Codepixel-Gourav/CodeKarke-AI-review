import VideoRoom from './VideoRoom'
import TestCheckout from './TestCheckout'
import Classroom from './Classroom'
import { LanguageButton, useHindi } from '../language'
import { useContext, useEffect, useState } from 'react'
import { Student } from '../account/Session'
import { account } from '../account/client'
import './practice.css'

const types = ['Lecture','Live class','Internship','Job']
type Entry = {id:string, category:string, title:string, summary:string, link?:string, eventTime?:number, premium:boolean}
type Item = {video?:boolean, entry:Entry, author:string, editable:boolean, saved:boolean, saves?:number}
type Metrics = {title:string, category:string, saves:number, questions:number, answered:number}
type Board = {metrics?:Metrics[], global?:boolean, instructor:boolean, active:boolean, until:string, items:Item[]}

function localTime(time?: number) {
  if (!time) return ''
  return new Date(time-new Date(time).getTimezoneOffset()*60000).toISOString().slice(0,16)
}

function LecturePlayer({url}:{url:string}) {
  const [open,setOpen]=useState(false)
  const [failed,setFailed]=useState(false)
  const source=new URL(url)
  if (!/\.(mp4|webm)$/i.test(source.pathname)) return null
  return <div>
    <button onClick={()=>setOpen(!open)}>{open?'Close player':'Play here · '+source.hostname}</button>
    {open && <video aria-label="Lecture video" controls playsInline preload="none" style={{width:'100%'}} src={url}
      onError={()=>setFailed(true)} onPlaying={()=>setFailed(false)} />}
    {open && failed && <p role="alert">Playback unavailable. Try the external lecture link.</p>}
  </div>
}

function Analytics({rows,global}:{rows:Metrics[],global:boolean}) {
  const [pending,filter]=useState(false)
  const sum=(key:'saves'|'questions'|'answered')=>rows.reduce((total,row)=>total+row[key],0)
  const questions=sum('questions'), answered=sum('answered')
  const sorted=rows.filter(row=>!pending || row.questions>row.answered)
    .sort((a,b)=>(b.questions-b.answered)-(a.questions-a.answered)||b.saves-a.saves)
  return <section>
    <h2>Engagement · {global?'All listings':'My listings'}</h2>
    <p>{rows.length} listings · {sum('saves')} bookmarks · {questions-answered} unanswered · {questions?Math.round(100*answered/questions)+'% answered':'No questions yet'}</p>
    <details>
      <summary>Breakdown by listing</summary>
      <label><input type="checkbox" style={{width:'auto'}} checked={pending} onChange={e=>filter(e.target.checked)}/> Unanswered only</label>
      {!sorted.length && <p>No matching listings.</p>}
      {sorted.map((row,i)=><article key={i}><strong>{row.title}</strong> · {row.category}
        <p>{row.saves} bookmarks · {row.answered}/{row.questions} answered</p></article>)}
    </details>
  </section>
}

function Listings({student}:{student:string}) {
  const [board,setBoard] = useState<Board>()
  const [filter,setFilter] = useState('All')
  const [search,setSearch] = useState('')
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [edit,setEdit] = useState<Entry>()
  const [kind,setKind] = useState(types[0])
  async function run(action:string,input:object={}) {
    setBusy(true)
    setError('')
    try {
      setBoard(await account<Board>('/hub/'+action,input,student))
      return true
    } catch {
      setError('Unable to update. Check your permissions, HTTPS address and future class time.')
      return false
    } finally { setBusy(false) }
  }
  useEffect(()=>{void run('view')},[student])
  function editor(entry?:Entry) {
    setEdit(entry)
    setKind(entry?.category??types[0])
  }
  if (!board) return <p role="status">{error||'Loading…'}</p>
  const visible = board.items.filter(({entry,saved,editable})=>
    (filter==='All'||filter===entry.category||(filter==='Saved'&&saved)||(filter==='Manage'&&editable)) &&
    (entry.title+' '+entry.summary).toLowerCase().includes(search.toLowerCase().trim()))
  return <>
    {error && <p role="alert">{error}</p>}
    <p>{board.active?'Premium trial through '+board.until+' UTC':'Free membership'} · No automatic billing</p>
    <TestCheckout student={student}/>
    {(board.instructor||board.global) && board.metrics && <Analytics rows={board.metrics} global={!!board.global}/>}
    {board.instructor && <section id="publisher">
      <h2>Instructor dashboard</h2>
      <p>{board.items.filter(i=>i.editable).length} listings you can manage · Only share trusted links. Titles and descriptions are visible to every learner.</p>
      <form key={edit?.id??'new'} onSubmit={async event=>{
        event.preventDefault()
        const form=event.currentTarget
        const data=new FormData(form)
        if (await run('publish',{...Object.fromEntries(data),category:kind,id:edit?.id,premium:data.has('premium'),
          eventTime:kind==='Live class'?new Date(String(data.get('eventTime'))).getTime():null})) {
          form.reset()
          editor()
          setFilter('Manage')
          setSearch('')
        }
      }}>
        <fieldset disabled={busy}>
          <label>Type <select value={kind} onChange={e=>setKind(e.target.value)}>{types.map(t=><option key={t}>{t}</option>)}</select></label>
          <label>Title<input name="title" required maxLength={120} defaultValue={edit?.title} /></label>
          <label>Description<textarea name="summary" required maxLength={1500} defaultValue={edit?.summary} /></label>
          <label>External HTTPS link<input name="link" type="url" pattern="https://.+" required maxLength={1024} defaultValue={edit?.link} /></label>
          {kind==='Live class' && <label>Starts in your time zone<input type="datetime-local" name="eventTime" required defaultValue={localTime(edit?.eventTime)} /></label>}
          {['Lecture','Live class'].includes(kind) && <label><input style={{width:'auto'}} type="checkbox" name="premium" defaultChecked={edit?.premium} /> Premium link</label>}
          <div><button>{edit?'Update listing':'Publish listing'}</button>
            {edit && <button type="button" onClick={()=>editor()}>Cancel</button>}</div>
        </fieldset>
      </form>
    </section>}
    <section>
      <h2>Browse opportunities</h2>
      <p>Check the destination before sharing information. Never pay to apply for a job.</p>
      <input type="search" aria-label="Search listings" placeholder="Search by skill or company" value={search} onChange={e=>setSearch(e.target.value)} />
      <nav>{['All',...types,'Saved',...(board.instructor?['Manage']:[])].map(t=><button key={t} aria-pressed={t===filter} onClick={()=>setFilter(t)}>{t}</button>)}</nav>
      {!visible.length && <p>No matching listings yet.</p>}
      {visible.map(({video,entry:e,author,saved,saves,editable})=><article key={e.id}>
        <small>{e.category} · @{author} {e.premium?'· Premium':''}</small>
        <h2>{e.title}</h2>
        {e.eventTime && <p>{new Date(e.eventTime).toLocaleString()} · Local time</p>}
        <p>{e.summary}</p>
        {e.link && e.category==='Lecture' && <LecturePlayer key={e.link} url={e.link}/>}
        {video && e.link && <VideoRoom key={e.link} student={student} room={e.id} link={e.link}/>}
        {e.link && e.category==='Live class' && <Classroom room={e.id} student={student}/>}
        {e.link?<p><a href={e.link} target="_blank" rel="noopener noreferrer">{e.category==='Lecture'?'Watch lecture':e.category==='Live class'?'Open classroom':'Apply'} ↗ {new URL(e.link).hostname}</a></p>:<p>Premium trial required. Contact your instructor.</p>}
        <button disabled={busy} onClick={()=>void run(saved?'unsave':'save',{id:e.id})}>{saved?'Remove bookmark':'Bookmark'}</button>
        {editable && <>
          <button disabled={busy} onClick={()=>{editor(e);document.getElementById('publisher')?.scrollIntoView()}}>Edit listing</button>
          <button disabled={busy} onClick={()=>{if(confirm('Delete this listing for all students?')) void run('remove',{id:e.id}).then(ok=>{if(ok && edit?.id===e.id) editor()})}}>Delete listing</button>
          <small>{saves} saved</small>
        </>}
      </article>)}
    </section>
  </>
}

export default function Hub() {
  const hindi=useHindi()
  const id=useContext(Student)?.snapshot.profile?.id
  return <main className="practice"><a href="#/learning">← {hindi?'मेरी पढ़ाई':'My learning'}</a> <LanguageButton />
    <h1>{hindi?'क्लास और करियर':'Classes & careers'}</h1>
    {id?<Listings student={id}/>:<p>Sign in on the Java server to browse classes, jobs and internships.</p>}
  </main>
}
