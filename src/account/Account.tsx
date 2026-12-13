import { useEffect, useState } from 'react'
import { client } from './client'
import './account.css'

const redirectTo = location.origin + location.pathname + '#/learning'
const labels = { login: 'Sign in', signup: 'Create account', reset: 'Send reset link', change: 'Update password' }

export function Account() {
  const [user, setUser] = useState('')
  const [profile, setProfile] = useState({ name: '', goal: '' })
  const [mode, setMode] = useState<keyof typeof labels>('login')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const listener = client?.auth.onAuthStateChange((event, session) => {
      setUser(session?.user.email ?? '')
      const metadata = session?.user.user_metadata
      setProfile({
        name: typeof metadata?.display_name === 'string' ? metadata.display_name : '',
        goal: typeof metadata?.learning_goal === 'string' ? metadata.learning_goal : '',
      })
      if (event === 'PASSWORD_RECOVERY') setMode('change')
      if (!session) setMode('login')
    })
    return () => listener?.data.subscription.unsubscribe()
  }, [])
  if (!client) return null
  const auth = client.auth
  async function run(action: () => Promise<{ error: Error | null }>, success = '') {
    setBusy(true)
    setMessage('')
    try {
      const { error } = await action()
      if (error) throw error
      setMessage(success)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return <section className="account" aria-label="Student account">
    {user && <><strong>{user}</strong>
      <button disabled={busy} onClick={() => run(() => auth.signOut({ scope: 'local' }))}>Sign out</button>
      <button onClick={() => setMode(mode === 'change' ? 'login' : 'change')}>{mode === 'change' ? 'Cancel' : 'Change password'}</button></>}
    {user && mode !== 'change' && <details>
      <summary>{profile.name ? profile.name + ' · Edit profile' : 'Set up your student profile'}</summary>
      <form key={profile.name + profile.goal} onSubmit={event => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const name = String(data.get('name')).trim()
        if (!name) return setMessage('Enter a display name.')
        void run(() => auth.updateUser({ data: {
          display_name: name, learning_goal: String(data.get('goal')).trim(),
        } }), 'Profile saved.')
      }}>
        <label>Display name<input name="name" autoComplete="nickname" required maxLength={60} defaultValue={profile.name} /></label>
        <label>Learning goal<input name="goal" maxLength={160} defaultValue={profile.goal} placeholder="Build my first Java app" /></label>
        <button disabled={busy}>Save profile</button>
      </form>
    </details>}
    {(!user || mode === 'change') && <form key={mode} onSubmit={event => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const email = String(data.get('email')).trim()
      const password = String(data.get('password'))
      if (mode === 'signup') void run(() => auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } }), 'Check your email to confirm your account.')
      if (mode === 'login') void run(() => auth.signInWithPassword({ email, password }))
      if (mode === 'reset') void run(() => auth.resetPasswordForEmail(email, { redirectTo }), 'Open the email link in this browser, then choose Change password.')
      if (mode === 'change') void run(() => auth.updateUser({ password }), 'Password updated.')
    }}>
      {!user && <label>Email<input required name="email" type="email" autoComplete="email" /></label>}
      {mode !== 'reset' && <label>{mode === 'change' ? 'New password' : 'Password'}
        <input required name="password" type="password" minLength={mode === 'login' ? 1 : 12} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>}
      <button disabled={busy}>{labels[mode]}</button>
    </form>}
    {!user && <>
      {(['login', 'signup', 'reset'] as const).filter(item => item !== mode).map(item =>
        <button key={item} disabled={busy} onClick={() => { setMode(item); setMessage('') }}>{item === 'reset' ? 'Forgot password?' : labels[item]}</button>)}
      {import.meta.env.VITE_GOOGLE_LOGIN === 'true' && <button disabled={busy} onClick={() => run(() => auth.signInWithOAuth({ provider: 'google', options: { redirectTo } }))}>Continue with Google</button>}
    </>}
    <span role="status">{message}</span>
  </section>
}
