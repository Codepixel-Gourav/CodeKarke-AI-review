import { useEffect, useState } from 'react'
import { account } from '../account/client'

type Attempt = { submittedAt:string, code:string|null, passed:number, total:number, verified:boolean, elapsedMs:number|null }

export default function SubmissionHistory({id,task,language,count,restore,hi,busy}:{
  id:string, task:string, language:string, count:number, restore:(code:string)=>void, hi:boolean, busy:boolean
}) {
  const [open,toggle]=useState(false)
  const [rows,set]=useState<Attempt[]|null>()
  const [clearing,clear]=useState(false)
  useEffect(()=>{
    if (!open) return
    let active=true
    set(undefined)
    account<Attempt[]>('/judge/history',{task,language},id).then(
      result=>{if(active)set(result)},()=>{if(active)set(null)})
    return ()=>{active=false}
  },[open,id,task,language,count,clearing])
  async function erase(){
    if (!confirm(hi?'इस अभ्यास और भाषा का इतिहास व कोड हटाएँ?':'Clear this exercise and language history including saved code? Scores and XP stay.')) return
    clear(true)
    try {await account('/judge/history/clear',{task,language},id)}
    catch {alert(hi?'इतिहास हट नहीं पाया।':'Could not clear history.')}
    finally {clear(false)}
  }
  const times=rows?.flatMap(row=>row.elapsedMs!==null && row.verified===rows[0].verified && row.passed===row.total?[row.elapsedMs]:[])??[]
  return <details className="judge-examples" onToggle={e=>toggle(e.currentTarget.open)}>
    <summary>{hi?'हाल के प्रयास':'Submission history'} · {language}</summary>
    {open && (rows===undefined?<p>…</p>:rows===null?<p>Could not load history. Reopen to retry.</p>:!rows.length?
      <p>{hi?'अभी कोई प्रयास दर्ज नहीं है।':'No recorded submissions yet.'}</p>:<>
      <p>{hi?'अंतिम 20 प्रयास। समय में रनटाइम शुरू होने का समय भी है।':'Last 20 submissions. Times include runtime startup and vary by input and device.'}</p>
      {!!times.length && <p>{hi?'सफल प्रयासों का औसत':'Accepted average'} ({rows[0].verified?'server':'browser'}, n={times.length}) · {Math.round(times.reduce((a,b)=>a+b,0)/times.length)} ms</p>}
      <ol>{rows.map((row,i)=><li key={i}>
        <strong>{row.passed}/{row.total}</strong>
        <time dateTime={row.submittedAt}>{new Date(row.submittedAt).toLocaleString()}</time>
        <span>{row.verified?'Server':'Browser'} · {row.elapsedMs===null?'—':row.elapsedMs+' ms'}</span>
        {row.code!=null && <button disabled={busy||clearing} onClick={()=>restore(row.code!)}>{hi?'कोड खोलें':'Load solution'}</button>}
      </li>)}</ol>
      <button disabled={busy||clearing} onClick={()=>void erase()}>{hi?'इतिहास हटाएँ':'Clear history'}</button>
    </>)}
  </details>
}
