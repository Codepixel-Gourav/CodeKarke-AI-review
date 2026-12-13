import { languages, type Language } from './solutions'

export type PracticeResult = {
  task:string, language:Language, attempts:number, accepted:number, best:number, last:number, day:string
}

type Props = {
  results:PracticeResult[]
  tasks:{id:string,title:string}[]
  revisit:(language:Language,task:string)=>void
  disabled:boolean
}

export function PracticeStats({results,tasks,revisit,disabled}:Props) {
  if (!results.length) return <p>Submit a solution to start tracking language progress.</p>
  const attempts=results.reduce((n,r)=>n+r.attempts,0)
  const accepted=results.reduce((n,r)=>n+r.accepted,0)
  const retry=results.filter(r=>r.last<15).sort((a,b)=>a.last-b.last)
  return <details className="practice-stats">
    <summary>Practice insights · {accepted}/{attempts} submissions passed</summary>
    <p>Graded submissions since tracking began. Browser results are included. Compile errors and timeouts are excluded.</p>
    {languages.map(language=>{
      const entries=results.filter(r=>r.language===language)
      if (!entries.length) return null
      const total=entries.reduce((n,r)=>n+r.attempts,0)
      const wins=entries.reduce((n,r)=>n+r.accepted,0)
      return <article key={language}>
        <strong>{language} · {Math.round(100*wins/total)}% accepted</strong>
        <progress aria-label={language+' acceptance'} value={wins} max={total}/>
        <small>{wins} of {total} submissions passed · {entries.filter(r=>r.accepted).length} exercises solved</small>
      </article>
    })}
    <h3>Review queue</h3>
    {!retry.length && <p>All your latest graded solutions passed.</p>}
    {retry.map(r=><article key={r.language+r.task}>
      <strong>{tasks.find(t=>t.id===r.task)?.title??r.task} · {r.language}</strong>
      <p>{r.day} · Latest {r.last}/15 · Best {r.best}/15</p>
      <button disabled={disabled} onClick={()=>revisit(r.language,r.task)}>Revisit exercise</button>
    </article>)}
  </details>
}
