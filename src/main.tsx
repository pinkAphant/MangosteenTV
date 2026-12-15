import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App'

// Standalone preview of a Kolmo world's cable schedule, e.g. ?seed=47.
const worldSeed = Number(new URLSearchParams(window.location.search).get('seed')) >>> 0

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App worldSeed={worldSeed} />
  </StrictMode>,
)
