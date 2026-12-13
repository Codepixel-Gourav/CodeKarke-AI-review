import { useContext, useRef } from 'react'
import { Student } from '../account/Session'

export function Certificate({ title }: { title: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const name = useContext(Student)?.snapshot.profile?.name
  return <>
    <button className="hero-button outline-button" onClick={() => dialog.current?.showModal()}>View certificate</button>
    <dialog className="award" ref={dialog} aria-label="Course certificate">
      <p>CodeKarke AI</p>
      <h2>Certificate of completion</h2>
      <strong>{name ?? 'Guest learner'}</strong>
      <p>Completed the lessons and project checklist for</p>
      <h3>{title}</h3>
      <small>Self-paced study · Based on learner-reported progress</small>
      <div className="learning-actions">
        <button className="hero-button primary-button" onClick={() => window.print()}>Print or save PDF</button>
        <button className="hero-button outline-button" onClick={() => dialog.current?.close()}>Close</button>
      </div>
    </dialog>
  </>
}
