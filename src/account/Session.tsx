import { createContext, useEffect, useState } from 'react'
import { App } from '../App'
import { account, type Snapshot } from './client'
import { active, activate, ProgressStore } from './storage'

export const Student = createContext<{ snapshot: Snapshot, change: (data: Snapshot) => void } | null>(null)
const supported = import.meta.env.BASE_URL === '/'

export function Session() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(supported ? null : {})
  const [available, setAvailable] = useState(supported)
  const [, refresh] = useState(0)

  function change(data: Snapshot) {
    activate(data.profile ? new ProgressStore(data.profile.id, data.rows ?? [], () => refresh(n => n + 1)) : null)
    setSnapshot(data)
  }
  useEffect(() => {
    if (!supported) return
    let cancelled = false
    account().then(data => {
      if (!cancelled) change(data)
    }).catch(() => {
      if (!cancelled) {
        setAvailable(false)
        change({})
      }
    })
    const warn = (event: BeforeUnloadEvent) => {
      if (active?.pending || active?.failed) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => {
      cancelled = true
      window.removeEventListener('beforeunload', warn)
    }
  }, [])
  if (!snapshot) return <p role="status">Loading your learning progress…</p>
  return <Student.Provider value={available ? { snapshot, change } : null}>
    {active?.failed ? <p role="alert">Changes are unsaved. Check your connection or another open tab. Reloading will discard unsaved changes.</p>
      : active?.pending ? <span role="status">Saving progress…</span> : null}
    <App key={snapshot.profile?.id ?? 'guest'} />
  </Student.Provider>
}
