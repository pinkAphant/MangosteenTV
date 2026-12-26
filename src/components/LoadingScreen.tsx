import { useEffect, useState } from 'react'
import { getBootSnapshot, subscribeBoot } from '../engine/bootLoad'
import './loadingScreen.css'

export function LoadingScreen() {
  const [boot, setBoot] = useState(getBootSnapshot)
  const [gone, setGone] = useState(boot.sceneReady)

  useEffect(() => subscribeBoot(() => setBoot(getBootSnapshot())), [])


  useEffect(() => {
    const id = requestAnimationFrame(() => document.getElementById('boot')?.remove())
    return () => cancelAnimationFrame(id)
  }, [])

  useEffect(() => {
    if (!boot.sceneReady) return
    const hide = window.setTimeout(() => setGone(true), 280)
    return () => window.clearTimeout(hide)
  }, [boot.sceneReady])

  if (gone) return null

  const pct = boot.total > 0 ? Math.min(1, boot.loaded / boot.total) : 0
  const label = boot.error || boot.phase

  return (
    <div
      className={`boot-screen${boot.sceneReady ? ' is-done' : ''}`}
      role="status"
      aria-live="polite"
      aria-busy={!boot.sceneReady}
    >
      <div className="boot-card">
        <div className="boot-logo" aria-hidden="true">
          <svg viewBox="0 0 40 40" shapeRendering="crispEdges">
            <path
              fill="#24163f"
              d="M6 13h5V9H7V4h9v2h2V1h5v6h3V5h9v5h-5v3h4v4h3v14h-4v4h-6v3H13v-3H7v-4H3V17h3z"
            />
            <path fill="#9d56e7" d="M10 14h20v3h4v13h-4v3h-5v2H15v-2h-5v-3H6V18h4z" />
            <path fill="#e98cef" d="M10 16h9v2h-6v3H9v-3h1z" />
            <path fill="#6135ad" d="M6 26h4v3h5v2h10v-2h5v-5h4v6h-4v3h-5v2H15v-2h-5v-3H6z" />
            <path
              fill="#9bf489"
              d="M10 6h6v2h3V4h2v5h5V8h6v2h-6v2h3v3h-6v-2h-6v2h-6v-3h4v-2h-3V8h-2z"
            />
            <path fill="#25103c" d="M13 20h3v5h-3zM25 20h3v5h-3zM18 25h2v1h2v-1h2v2h-2v1h-2v-1h-2z" />
          </svg>
          <span>
            Mangosteen <b>TV</b>
          </span>
        </div>
        <p className="boot-status">{label}</p>
        <div className="boot-track" aria-hidden="true">
          <i style={{ width: `${Math.round(pct * 100)}%` }} />
        </div>
        <p className="boot-bytes">
          {boot.error
            ? 'Refresh the page to try again.'
            : `${formatMb(boot.loaded)} / ${formatMb(boot.total)}`}
        </p>
      </div>
    </div>
  )
}

function formatMb(bytes: number) {
  return `${(bytes / 1_000_000).toFixed(1)} MB`
}
