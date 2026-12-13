import { finishGoogle } from './account/Identity'
import { loadEditions } from './courses/editions'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Session } from './account/Session'
import './styles.css'

void finishGoogle().then(() => loadEditions()).then(() => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Session />
  </StrictMode>,
))
