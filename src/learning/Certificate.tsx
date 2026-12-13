import { account } from '../account/client'
import { useState } from 'react'
import { useContext, useRef } from 'react'
import { Student } from '../account/Session'

export function Certificate({ title, course }: { title: string, course: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const name = useContext(Student)?.snapshot.profile?.name
  const id = useContext(Student)?.snapshot.profile?.id
  const [link, setLink] = useState("")
  const [error, setError] = useState(false)
  async function award(action: string) {
    if (!id) return
    setError(false)
    try {
      const [token] = await account<string[]>("/award/" + action, { body: course }, id)
      setLink(token ? location.origin + "/#/verify/" + token : "")
    } catch { setError(true) }
  }
  return <>
    <button className="hero-button outline-button" onClick={() => { dialog.current?.showModal(); void award("view") }}>View certificate</button>
    <dialog className="award" ref={dialog} aria-label="Course certificate">
      <p>CodeKarke AI</p>
      <h2>Certificate of completion</h2>
      <strong>{name ?? 'Guest learner'}</strong>
      <p>Completed the lessons and project checklist for</p>
      <h3>{title}</h3>
      <small>Self-paced study · Based on learner-reported progress</small>
      {id && <div><p>Anyone with the link can see your saved name and course.</p>
        {link && <a style={{overflowWrap:"anywhere"}} href={link}>{link}</a>}
        <button className="hero-button outline-button" onClick={() => void award(link ? "revoke" : "issue")}>{link ? "Revoke link" : "Create public link"}</button>
        {error && <p role="alert">Check saved lessons and project milestones, then retry. Sharing supports original courses.</p>}</div>}
      <div className="learning-actions">
        <button className="hero-button primary-button" onClick={() => window.print()}>Print or save PDF</button>
        <button className="hero-button outline-button" onClick={() => dialog.current?.close()}>Close</button>
      </div>
    </dialog>
  </>
}
