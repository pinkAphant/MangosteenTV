import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { startBootLoad } from './engine/bootLoad'
import { tuneCatalog } from './engine/catalogFeed'

async function start() {
  startBootLoad()
  // Evaluate station lists once, after choosing a complete snapshot. Keep the
  // model downloading in parallel. In dev, Vite sees newly saved drafts.
  if (import.meta.env.PROD) await tuneCatalog()
  const { App } = await import('./App')
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
void start()
