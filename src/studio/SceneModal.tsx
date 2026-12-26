import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { SetName } from '../engine/showScript'
import { SCENE_INFO, SCENE_WORLDS, SETS, type SceneWorld } from './studioData'

interface SceneModalProps {
  currentSet: SetName
  onClose: () => void
  onSelect: (set: SetName) => void
}

export function SceneModal({ currentSet, onClose, onSelect }: SceneModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [world, setWorld] = useState<SceneWorld | 'all'>('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const el = dialogRef.current
    if (el && !el.open) el.showModal()
  }, [])

  const filteredSets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return SETS.filter((s) => {
      const info = SCENE_INFO[s]
      if (world !== 'all' && info.world !== world) return false
      if (q && !s.includes(q) && !info.label.toLowerCase().includes(q)) return false
      return true
    })
  }, [world, search])

  return (
    <dialog
      ref={dialogRef}
      className="studio-dialog"
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => { if (e.target === dialogRef.current) onClose() }}
    >
      <div className="sheet-handle" aria-hidden="true" />
      <div className="dialog-head">
        <h3>Pick a Place</h3>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
      </div>

      <div className="dialog-body">
        <div className="picker">
          <div className="tab-scroll" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={world === 'all'}
              className={`tab-btn ${world === 'all' ? 'is-active' : ''}`}
              onClick={() => setWorld('all')}
            >
              🌟 All
            </button>
            {SCENE_WORLDS.map((w) => (
              <button
                key={w.id}
                type="button"
                role="tab"
                aria-selected={world === w.id}
                className={`tab-btn ${world === w.id ? 'is-active' : ''}`}
                onClick={() => setWorld(w.id)}
              >
                {w.emoji} {w.label}
              </button>
            ))}
          </div>
          <input
            type="search"
            className="search-field"
            enterKeyHint="search"
            placeholder="Search place..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="tile-grid">
            {filteredSets.map((s) => {
              const info = SCENE_INFO[s]
              return (
                <button
                  key={s}
                  type="button"
                  className={`tile ${s === currentSet ? 'is-active' : ''}`}
                  onClick={() => onSelect(s)}
                >
                  <span className="tile-emoji">{info.emoji}</span>
                  <span className="tile-name">{info.label}</span>
                </button>
              )
            })}
          </div>
          {filteredSets.length === 0 && (
            <p className="empty-msg">No places found</p>
          )}
        </div>
      </div>
    </dialog>
  )
}

