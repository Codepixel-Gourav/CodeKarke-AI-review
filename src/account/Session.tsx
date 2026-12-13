import { useEffect, useState } from 'react'
import { App } from '../App'
import { client } from './client'
import { active, activate, ProgressStore } from './storage'

export function Session() {
  const [state, setState] = useState(client ? 'loading' : 'guest')
  const [, refresh] = useState(0)
  useEffect(() => {
    if (!client) return
    const api = client
    let current: string | undefined
    const subscription = api.auth.onAuthStateChange((event, session) => {
      const id = session?.user.id ?? ''
      if (event === 'PASSWORD_RECOVERY') location.hash = '/learning'
      if (current === id) return
      current = id
      activate(null)
      if (!id) return setState('guest')
      setState('loading')
      // Leave the auth callback before making another authenticated request.
      setTimeout(async () => {
        if (current !== id) return
        const { data, error } = await api.from('learning_progress')
          .select('slot,payload,revision').eq('learner', id).abortSignal(AbortSignal.timeout(12000))
        if (current !== id) return
        if (error) return setState('error')
        activate(new ProgressStore(id, data, () => refresh(n => n + 1)))
        setState(id)
      }, 0)
    }).data.subscription
    const warn = (event: BeforeUnloadEvent) => {
      if (active?.pending || active?.failed) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => {
      current = undefined
      subscription.unsubscribe()
      window.removeEventListener('beforeunload', warn)
    }
  }, [])
  if (state === 'loading') return <p role="status">Loading your learning progress…</p>
  if (state === 'error') return <main>Could not load your progress.
    <button onClick={() => location.reload()}>Retry</button>
    <button onClick={() => client?.auth.signOut({ scope: 'local' })}>Sign out</button>
  </main>
  return <>
    {active?.failed ? <p role="alert">Changes are unsaved. Check your connection or another open tab. Reloading will discard unsaved changes.</p>
      : active?.pending ? <span role="status">Saving progress…</span> : null}
    <App key={state} />
  </>
}
