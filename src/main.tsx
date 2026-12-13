import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Session } from './account/Session'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Session />
  </StrictMode>,
)
