import { useState } from 'react'

const pad = (n:number)=>String(n).padStart(2,'0')

export function studyEvent(time:string, now=new Date()) {
  const [hours,minutes]=time.split(':').map(Number)
  const next=new Date(now)
  next.setHours(hours,minutes,0,0)
  if (next<=now) next.setDate(next.getDate()+1)
  const start = String(next.getFullYear())+pad(next.getMonth()+1)+pad(next.getDate())+'T'+pad(hours)+pad(minutes)+'00'
  const stamp=now.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
  return [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//CodeKarke//Study reminder//EN',
    'BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@codekarke.local','DTSTAMP:'+stamp,
    'DTSTART:'+start,'DURATION:PT30M','RRULE:FREQ=DAILY;COUNT=30',
    'SUMMARY:CodeKarke study session','DESCRIPTION:Review one lesson and solve one exercise.',
    'BEGIN:VALARM','TRIGGER:-PT5M','ACTION:DISPLAY','DESCRIPTION:Study session starts in 5 minutes',
    'END:VALARM','END:VEVENT','END:VCALENDAR','',
  ].join('\r\n')
}

export function Reminders({hindi}:{hindi:boolean}) {
  const [time,setTime]=useState('19:00')
  const [saved,setSaved]=useState(false)
  return <section>
    <h2>{hindi?'रोज़ पढ़ाई की याद दिलाएँ':'Daily study reminder'}</h2>
    <p>{hindi?'अगले 30 दिनों के लिए 30 मिनट का समय चुनें। फ़ाइल अपने कैलेंडर में जोड़ें।':'Choose a local time for 30 daily half-hour sessions. Import the downloaded file into your calendar for a five-minute reminder.'}</p>
    <form onSubmit={e=>{
      e.preventDefault()
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([studyEvent(time)],{type:'text/calendar;charset=utf-8'}))
      link.download='codekarke-study.ics'
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),30000)
      setSaved(true)
    }}>
      <label>{hindi?'समय':'Study time'}<input type="time" required value={time} onChange={e=>{setTime(e.target.value);setSaved(false)}} /></label>
      <button>{hindi?'कैलेंडर फ़ाइल डाउनलोड करें':'Download calendar file'}</button>
      {saved && <p role="status">Open the .ics file once and confirm notifications in your calendar. Remove the series there to stop reminders.</p>}
    </form>
  </section>
}
