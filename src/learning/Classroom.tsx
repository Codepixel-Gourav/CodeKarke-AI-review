import { useEffect, useRef, useState } from 'react'
import { account } from '../account/client'
import { useHindi } from '../language'

type Question = {id:string, author:string, question:string, answer?:string, mine:boolean}
type Room = {moderator:boolean, questions:Question[]}

export default function Classroom({room,student}:{room:string,student:string}) {
  const hi=useHindi()
  const [open,setOpen]=useState(false)
  const [board,setBoard]=useState<Room>()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  const latest=useRef(0)
  const writing=useRef(false)
  async function update(action:string,id?:string,form?:HTMLFormElement) {
    if (writing.current) return
    const serial=++latest.current
    const write=action!=='view'
    if (write) {
      writing.current=true
      setBusy(true)
    }
    try {
      const text=form?new FormData(form).get('text'):undefined
      const result=await account<Room>('/classroom/'+room+'/'+action,{id,text},student)
      if (serial!==latest.current) return
      setBoard(result)
      setError(false)
      if (action==='ask') form?.reset()
    } catch {
      if (serial===latest.current) {
        setError(true)
        if (!write) setBoard(undefined)
      }
    } finally {
      if (write) { writing.current=false; setBusy(false) }
    }
  }
  useEffect(()=>{
    if (!open) return
    void update('view')
    const timer=setInterval(()=>{if(!document.hidden) void update('view')},12000)
    return ()=>{clearInterval(timer);latest.current++}
  },[open,room,student])
  return <details onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary>{hi?'क्लास के सवाल और जवाब':'Class Q&A'}</summary>
    {open && <>
      <p>{hi?'सभी प्रतिभागी आपका नाम और सवाल देख सकते हैं।':'Your username and question are visible to everyone with class access.'}</p>
      <button disabled={busy} onClick={()=>void update('view')}>{hi?'ताज़ा करें':'Refresh questions'}</button>
      {error && <p role="alert">{hi?'क्लास की अनुमति जाँचें और फिर कोशिश करें।':'Check class access and try again.'}</p>}
      {board && <>
        <form onSubmit={e=>{e.preventDefault();void update('ask',undefined,e.currentTarget)}}>
          <label>{hi?'आपका सवाल':'Your question'}<textarea name="text" required maxLength={600}/></label>
          <button disabled={busy}>{hi?'सवाल पूछें':'Ask question'}</button>
        </form>
        <small>{hi?'नवीनतम 100 सवाल · हर 12 सेकंड में अपडेट':'Latest 100 questions · Refreshes every 12 seconds'}</small>
        {board.questions.map(q=><article key={q.id}>
          <strong>@{q.author}</strong><p>{q.question}</p>
          {q.answer && <blockquote><strong>{hi?'शिक्षक का जवाब':'Instructor answer'}</strong><p>{q.answer}</p></blockquote>}
          {board.moderator && <form onSubmit={e=>{e.preventDefault();void update('answer',q.id,e.currentTarget)}}>
            <label>{hi?'जवाब':'Answer'}<textarea name="text" key={q.answer} defaultValue={q.answer??''} required maxLength={1800}/></label>
            <button disabled={busy}>{hi?'जवाब भेजें':'Publish answer'}</button>
          </form>}
          {(q.mine||board.moderator) && <button disabled={busy} onClick={()=>{
            if (confirm(hi?'सवाल और जवाब हटाएँ?':'Delete this question and its answer?')) void update('delete',q.id)
          }}>{hi?'सवाल हटाएँ':'Delete question'}</button>}
        </article>)}
      </>}
    </>}
  </details>
}
