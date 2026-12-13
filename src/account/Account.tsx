import { useContext, useState } from 'react'
import { account } from './client'
import { Student } from './Session'
import { active } from './storage'
import './account.css'

export function Account() {
  const session = useContext(Student)
  const [signup, setSignup] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  if (!session) return null
  const user = session.snapshot.profile

  async function submit(action: string, form?: HTMLFormElement) {
    setBusy(true)
    setMessage('')
    try {
      const input = form ? Object.fromEntries(new FormData(form)) : {}
      const result = await account(action, input, user?.id)
      if (action === '/profile') setMessage('Profile saved.')
      else session?.change(result)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="account" aria-label="Student account">
    {user ? <>
      <strong>@{user.username}</strong>
      <button disabled={busy || !!active?.pending} onClick={() => {
        if (!active?.failed || confirm('Discard unsaved changes and sign out?')) void submit('/logout')
      }}>Sign out</button>
      <details>
        <summary>Edit student profile</summary>
        <form onSubmit={event => { event.preventDefault(); void submit('/profile', event.currentTarget) }}>
          <label>Display name<input name="name" required maxLength={60} defaultValue={user.name} /></label>
          <label>Learning goal<input name="goal" maxLength={160} defaultValue={user.goal} placeholder="Build my first Java app" /></label>
          <button disabled={busy}>Save profile</button>
        </form>
      </details>
    </> : <>
      <p>Sign in to sync progress across devices. Guest progress stays in this browser.</p>
      <form key={String(signup)} onSubmit={event => {
        event.preventDefault()
        void submit(signup ? '/signup' : '/login', event.currentTarget)
      }}>
        <label>Username<input required name="username" pattern="[a-zA-Z0-9_]{3,32}" title="3–32 letters, numbers or underscores" autoComplete="username" /></label>
        <label>Password<input required name="password" type="password" placeholder="12 characters minimum" minLength={12} maxLength={128} autoComplete={signup ? 'new-password' : 'current-password'} /></label>
        <button disabled={busy}>{signup ? 'Create account' : 'Sign in'}</button>
      </form>
      <button disabled={busy} onClick={() => { setSignup(!signup); setMessage('') }}>{signup ? 'Already a student? Sign in' : 'New here? Create account'}</button>
    </>}
    <span role="status">{message}</span>
  </section>
}
