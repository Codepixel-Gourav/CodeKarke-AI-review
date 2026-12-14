import { useEffect, useState } from 'react'
import { account } from './client'

type Note = { id: string, title: string, body: string }
type CommunityData = {
  ranked: boolean
  leaders: { username: string, lessons: number }[]
  notes: Note[]
  total?: number
  members?: { id: string, username: string, tutor: boolean, instructor:boolean, analyst:boolean, until:string|null }[]
}

export function Community({ id }: { id: string }) {
  const [data, setData] = useState<CommunityData>()
  const [editing, edit] = useState<Note>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState('')
  useEffect(() => {
    let stale = false
    account<CommunityData>('/community/view', {}, id).then(result => {
      if (!stale) setData(result)
    }).catch(() => { if (!stale) setError('Sign in again to load study updates.') })
    return () => { stale = true }
  }, [id])

  async function run(action: string, input: object) {
    setBusy(true)
    setError('')
    try {
      setData(await account<CommunityData>('/community/' + action, input, id))
      return true
    } catch {
      setError('Could not save changes. Reload and try again.')
      return false
    } finally { setBusy(false) }
  }

  return <section className="account community" aria-label="Learning community">
    {error && <p role="alert">{error}</p>}
    {data && <>
      <details>
        <summary>Leaderboard · Top 10</summary>
        <p>Ranked by self-reported lesson completions. Joining shares your username and count with signed-in students.</p>
        <button disabled={busy} onClick={() => run('rank', { enabled: !data.ranked })}>{data.ranked ? 'Leave leaderboard' : 'Join leaderboard'}</button>
        {data.leaders.length === 0 && <p>No entries yet. Complete a lesson and join to appear here.</p>}
        <ol>{data.leaders.map((row, index) => <li key={row.username}>{index + 1}. @{row.username} · {row.lessons} lessons</li>)}</ol>
      </details>
      {data.notes.length > 0 && <details>
        <summary>Study notes ({data.notes.length})</summary>
        {data.notes.map(note => <article key={note.id}>
          <h3>{note.title}</h3><p>{note.body}</p>
          {data.members && <>
            <button onClick={() => edit(note)}>Edit note</button>
            <button disabled={busy} onClick={() => {
              if (confirm('Remove this note for all learners?')) void run('remove', { id: note.id })
            }}>Remove note</button>
          </>}
        </article>)}
      </details>}
      {data.members && <details open={!!editing || undefined}>
        <summary>Admin panel · {data.total} accounts</summary>
        <a className="learning-back" href="#/studio">Open course studio</a>
        <form key={editing?.id ?? 'new'} onSubmit={async event => {
          event.preventDefault()
          const form = event.currentTarget
          if (await run('publish', { ...Object.fromEntries(new FormData(form)), id: editing?.id })) {
            form.reset()
            edit(undefined)
          }
        }}>
          <label>Note title<input required name="title" maxLength={100} defaultValue={editing?.title} /></label>
          <label>Study material<textarea required name="body" rows={5} maxLength={6000} defaultValue={editing?.body} /></label>
          <button disabled={busy}>{editing ? 'Save changes' : 'Publish note'}</button>
        </form>
        {editing && <button onClick={() => edit(undefined)}>Cancel edit</button>}
        <label>Search students<input type="search" value={search} onChange={e => setSearch(e.target.value)} /></label>
        {data.members.filter(m => m.username.includes(search.toLowerCase())).map(m => <div key={m.id}>
          @{m.username} <button disabled={busy} onClick={() => run('tutor', { id: m.id, enabled: !m.tutor })}>
            {m.tutor ? 'Revoke tutor access' : 'Allow tutor access'}
          </button>
          <button disabled={busy} onClick={() => run("instructor",{id:m.id,enabled:!m.instructor})}>{m.instructor?"Remove instructor":"Make instructor"}</button>
          <button disabled={busy} onClick={() => run("analyst",{id:m.id,enabled:!m.analyst})}>{m.analyst?"Revoke analytics":"Grant read-only analytics"}</button>
          <button disabled={busy} onClick={() => run("trial",{id:m.id,enabled:true})}>Set 14-day trial</button>
          {m.until && <button disabled={busy} onClick={() => run("trial",{id:m.id,enabled:false})}>Clear trial · {m.until}</button>}
        </div>)}
      </details>}
    </>}
  </section>
}
