import React, { useEffect, useMemo, useRef, useState } from 'react'
import { movieLoaders, scriptSlugOf, showLoaders } from '../engine/repoScripts'

const fileLabel = (p: string) => scriptSlugOf(p).replace(/-/g, ' ')

interface StarterModalProps {
  onClose: () => void
  onPickStarter: (kind: 'camp' | 'pizza' | 'space' | 'blank') => void
  onLoadRepoShow: (path: string) => void
  onSave: () => void
  onOpenPro: () => void
}

export function StarterModal({ onClose, onPickStarter, onLoadRepoShow, onSave, onOpenPro }: StarterModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [tab, setTab] = useState<'starters' | 'shows' | 'movies'>('starters')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const el = dialogRef.current
    if (el && !el.open) el.showModal()
  }, [])

  const q = search.trim().toLowerCase()
  const showPaths = useMemo(
    () => Object.keys(showLoaders).sort().filter((p) => !q || fileLabel(p).includes(q)),
    [q],
  )
  const moviePaths = useMemo(
    () => Object.keys(movieLoaders).sort().filter((p) => !q || fileLabel(p).includes(q)),
    [q],
  )

  return (
    <dialog
      ref={dialogRef}
      className="studio-dialog"
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => { if (e.target === dialogRef.current) onClose() }}
    >
      <div className="sheet-handle" aria-hidden="true" />
      <div className="dialog-head">
        <h3>Open a Show</h3>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
      </div>

      <div className="segmented" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'starters'} className={tab === 'starters' ? 'is-active' : ''} onClick={() => setTab('starters')}>
          Starters
        </button>
        <button type="button" role="tab" aria-selected={tab === 'shows'} className={tab === 'shows' ? 'is-active' : ''} onClick={() => setTab('shows')}>
          Episodes
        </button>
        <button type="button" role="tab" aria-selected={tab === 'movies'} className={tab === 'movies' ? 'is-active' : ''} onClick={() => setTab('movies')}>
          Movies
        </button>
      </div>

      <div className="dialog-body">
        {tab === 'starters' ? (
          <div className="starter-grid">
            <button type="button" className="starter-card" onClick={() => onPickStarter('camp')}>
              <span className="starter-emoji">🏕️</span>
              <b>Campfire Mystery</b>
            </button>
            <button type="button" className="starter-card" onClick={() => onPickStarter('pizza')}>
              <span className="starter-emoji">🍕</span>
              <b>Great Pizza Caper</b>
            </button>
            <button type="button" className="starter-card" onClick={() => onPickStarter('space')}>
              <span className="starter-emoji">🚀</span>
              <b>Moon Cheese Mission</b>
            </button>
            <button type="button" className="starter-card" onClick={() => onPickStarter('blank')}>
              <span className="starter-emoji">📝</span>
              <b>Start Fresh</b>
            </button>
          </div>
        ) : (
          <div className="picker">
            <input
              type="search"
              className="search-field"
              enterKeyHint="search"
              placeholder={tab === 'shows' ? 'Search episodes...' : 'Search movies...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="repo-list">
              {(tab === 'shows' ? showPaths : moviePaths).map((p) => (
                <button key={p} type="button" className="repo-row" onClick={() => onLoadRepoShow(p)}>
                  {fileLabel(p)}
                </button>
              ))}
              {(tab === 'shows' ? showPaths : moviePaths).length === 0 && (
                <p className="empty-msg">Nothing matched</p>
              )}
            </div>
          </div>
        )}

        <div className="sheet-footer-links">
          <button type="button" className="link-btn" onClick={() => { onClose(); void onSave() }}>
            Save JSON
          </button>
          <button type="button" className="link-btn" onClick={onOpenPro}>
            Pro Script Editor
          </button>
        </div>
      </div>
    </dialog>
  )
}

