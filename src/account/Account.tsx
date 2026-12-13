import { Identity } from './Identity'
import { Community } from './Community'
import { useContext, useState } from 'react'
import { account } from './client'
import { Student } from './Session'
import { active } from './storage'
import './account.css'

export function Account() {
  const session = useContext(Student)
  const [reset, setReset] = useState(false)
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
      if (action === '/profile') {
        session?.updateProfile(String(input.name).trim(), String(input.goal).trim())
        setMessage('Profile saved.')
      } else if (action === '/recovery-code') {
        form?.reset()
        setMessage('Save this single-use code privately. It replaces any previous code and is shown only now. ' + result.code)
      } else if (action === '/reset') {
        setReset(false)
        setMessage('Password updated. Sign in with your new password.')
      } else session?.change(result)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="account" aria-label="Student account">
    <Identity id={user?.id} />
    {user ? <>
      <Community id={user.id} />
      <strong>@{user.username}</strong>
      <button disabled={busy || !!active?.pending} onClick={() => {
        if (!active?.failed || confirm('Discard unsaved changes and sign out?')) void submit('/logout')
      }}>Sign out</button>
      <details>
        <summary>Edit student profile</summary>
        <small>Account ID · {user.id}</small>
        <form onSubmit={event => { event.preventDefault(); void submit('/profile', event.currentTarget) }}>
          <label>Display name<input name="name" required maxLength={60} defaultValue={user.name} /></label>
          <label>Learning goal<input name="goal" maxLength={160} defaultValue={user.goal} placeholder="Build my first Java app" /></label>
          <button disabled={busy}>Save profile</button>
        </form>
      </details>
      {user.google ? <small>Use your Google account to recover access.</small> : <details>
        <summary>Get a password recovery code</summary>
        <p>Save a code before you forget your password. Keep it somewhere private.</p>
        <form onSubmit={event => { event.preventDefault(); void submit('/recovery-code', event.currentTarget) }}>
          <label>Current password<input name="password" type="password" required maxLength={128} autoComplete="current-password" /></label>
          <button disabled={busy}>Generate recovery code</button>
        </form>
      </details>}
    </> : <>
      <p>Sign in to sync progress across devices. Guest progress stays in this browser.</p>
      <form key={reset ? "reset" : String(signup)} onSubmit={event => {
        event.preventDefault()
        void submit(reset ? '/reset' : signup ? '/signup' : '/login', event.currentTarget)
      }}>
        <label>Username<input required name="username" pattern="[a-zA-Z0-9_]{3,32}" title="3–32 letters, numbers or underscores" autoComplete="username" /></label>
        {reset && <label>Recovery code<input name="code" required minLength={36} maxLength={36} autoComplete="off" /></label>}
        <label>{reset ? 'New password' : 'Password'}<input required name="password" type="password" placeholder="12 characters minimum" minLength={12} maxLength={128} autoComplete={reset || signup ? 'new-password' : 'current-password'} /></label>
        <button disabled={busy}>{reset ? 'Reset password' : signup ? 'Create account' : 'Sign in'}</button>
      </form>
      <button disabled={busy} onClick={() => { setSignup(!signup); setReset(false); setMessage('') }}>{signup ? 'Already a student? Sign in' : 'New here? Create account'}</button>
      <button disabled={busy} onClick={() => { setReset(!reset); setSignup(false); setMessage('') }}>{reset ? 'Back to sign in' : 'Forgot password?'}</button>
    </>}
    <span role="status">{message}</span>
  </section>
}
