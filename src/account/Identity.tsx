import { useEffect, useState } from 'react'
import { account } from './client'

export async function finishGoogle() {
  const query = new URLSearchParams(location.search)
  if (import.meta.env.BASE_URL !== '/' || !query.has('state') || (!query.has('code') && !query.has('error'))) return
  history.replaceState(null, '', '/#/learning')
  try {
    if (query.has('error')) throw Error()
    await account('/identity/google', {code:query.get('code'),state:query.get('state')})
  } catch { history.replaceState(null, '', '/?login=failed#/learning') }
}

export function Identity({ id }: { id?: string }) {
  const [options,setOptions] = useState({google:false,mail:false})
  const [email,setEmail] = useState('')
  const [sent,setSent] = useState(false)
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState(location.search === '?login=failed' ? 'Google sign-in failed. Please try again.' : '')
  useEffect(()=>{
    fetch('/api/account/identity').then(r=>r.json()).then(setOptions).catch(()=>{})
    if (id) account<{email:string}>('/identity/email/status',{},id).then(r=>setEmail(r.email)).catch(()=>{})
  },[id])
  async function submit(form?: HTMLFormElement) {
    setBusy(true)
    setMessage('')
    try {
      if (!form) {
        const result = await account<{url:string}>('/identity/begin',{})
        location.assign(result.url)
        return
      }
      const data = Object.fromEntries(new FormData(form))
      const result = await account<{email?:string}>('/identity/email/'+(sent?'verify':'send'),data,id)
      setSent(!result.email)
      if (result.email) setEmail(result.email)
      else setMessage('Check your inbox. Your code expires in 10 minutes.')
    } catch { setMessage('Could not verify. Check your details or request another code after a minute.') }
    finally { setBusy(false) }
  }
  return <>
    {!id && options.google && <button disabled={busy} onClick={()=>void submit()}>Continue with Google</button>}
    {id && email && <p>Verified email · {email}</p>}
    {id && options.mail && <details><summary>{email?'Change verified email':'Verify email'}</summary>
      <form onSubmit={event=>{event.preventDefault();void submit(event.currentTarget)}}>
        {sent ? <label>Verification code<input key="code" name="code" required pattern="[0-9]{6}" autoComplete="one-time-code" /></label>
          : <label>Email<input key="email" name="address" type="email" required maxLength={254} /></label>}
        <button disabled={busy}>{sent?'Verify code':'Email me a code'}</button>
        {sent && <button type="button" disabled={busy} onClick={()=>{setSent(false);setMessage('')}}>Start over</button>}
      </form></details>}
    {message && <p role="alert">{message}</p>}
  </>
}
