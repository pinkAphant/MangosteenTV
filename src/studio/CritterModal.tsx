import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { Wearable } from '../engine/critters'
import {
  CRITTER_HABITATS,
  KID_COLORS,
  KID_WEARABLES,
  LOOK_EMOJI,
  REGULAR_ENTRIES,
  WEARABLES,
  habitatOf,
  makeUniqueCastId,
  type CritterHabitat,
  type StudioCastEntry,
} from './studioData'

interface CritterModalProps {
  modal: { mode: 'add' } | { mode: 'edit'; index: number }
  cast: StudioCastEntry[]
  onClose: () => void
  onAdd: (entry: StudioCastEntry) => void
  onUpdate: (index: number, entry: StudioCastEntry) => void
  onRemove: (index: number) => void
}

export function CritterModal({ modal, cast, onClose, onAdd, onUpdate, onRemove }: CritterModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [tab, setTab] = useState<'dress' | 'swap'>(modal.mode === 'edit' ? 'dress' : 'swap')
  const [habitat, setHabitat] = useState<CritterHabitat>('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const el = dialogRef.current
    if (el && !el.open) el.showModal()
  }, [])

  const editIndex = modal.mode === 'edit' ? modal.index : -1
  const editing = editIndex >= 0 ? cast[editIndex] : null
  const existingIds = cast.map((c) => c.id)

  const filteredCritters = useMemo(() => {
    const q = search.trim().toLowerCase()
    return REGULAR_ENTRIES.filter((r) => {
      if (habitat !== 'all' && habitatOf(r.member.look) !== habitat) return false
      if (q && !r.id.includes(q) && !r.member.look.includes(q) && !r.member.name.toLowerCase().includes(q)) return false
      return true
    })
  }, [habitat, search])

  const pickCritter = (presetId: string) => {
    const preset = REGULAR_ENTRIES.find((r) => r.id === presetId)
    if (!preset) return
    if (modal.mode === 'add') {
      onAdd({ id: makeUniqueCastId(preset.id, existingIds), member: { ...preset.member } })
    } else if (editing) {
      onUpdate(modal.index, {
        id: editing.id,
        member: { ...preset.member, wear: editing.member.wear },
      })
      setTab('dress')
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="studio-dialog"
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => { if (e.target === dialogRef.current) onClose() }}
    >
      <div className="sheet-handle" aria-hidden="true" />
      <div className="dialog-head">
        <h3>{editing ? editing.member.name : 'Pick a Critter'}</h3>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
      </div>

      {editing && (
        <div className="segmented" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'dress'} className={tab === 'dress' ? 'is-active' : ''} onClick={() => setTab('dress')}>
            Dress Up
          </button>
          <button type="button" role="tab" aria-selected={tab === 'swap'} className={tab === 'swap' ? 'is-active' : ''} onClick={() => setTab('swap')}>
            Swap Animal
          </button>
        </div>
      )}

      <div className="dialog-body">
        {editing && tab === 'dress' ? (
          <div className="dressup">
            <div className="dressup-top">
              <div className="dressup-preview" style={{ '--star-color': editing.member.color } as React.CSSProperties}>
                <span className="dressup-emoji">{LOOK_EMOJI[editing.member.look] ?? '🐾'}</span>
                {editing.member.wear?.[0] && (
                  <span className="dressup-wear">{KID_WEARABLES[editing.member.wear[0]]?.emoji}</span>
                )}
              </div>
              <label className="field-label dressup-name">
                Name
                <input
                  type="text"
                  className="text-field"
                  maxLength={14}
                  autoCapitalize="characters"
                  enterKeyHint="done"
                  value={editing.member.name}
                  onChange={(e) =>
                    onUpdate(editIndex, {
                      ...editing,
                      member: { ...editing.member, name: e.target.value.toUpperCase() },
                    })
                  }
                  onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
                />
              </label>
            </div>

            <div className="field-label">
              Hat
              <div className="wear-grid">
                <button
                  type="button"
                  className={`choice-chip ${!editing.member.wear?.length ? 'is-active' : ''}`}
                  aria-pressed={!editing.member.wear?.length}
                  onClick={() => onUpdate(editIndex, { ...editing, member: { ...editing.member, wear: undefined } })}
                >
                  None
                </button>
                {WEARABLES.map((w: Wearable) => {
                  const active = editing.member.wear?.includes(w)
                  return (
                    <button
                      key={w}
                      type="button"
                      className={`choice-chip ${active ? 'is-active' : ''}`}
                      aria-pressed={active}
                      onClick={() => onUpdate(editIndex, { ...editing, member: { ...editing.member, wear: [w] } })}
                    >
                      <span>{KID_WEARABLES[w].emoji}</span>
                      <span>{KID_WEARABLES[w].label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="field-label">
              Color
              <div className="color-row">
                {KID_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    className={`swatch ${editing.member.color.toLowerCase() === hex ? 'is-active' : ''}`}
                    style={{ '--swatch': hex } as React.CSSProperties}
                    onClick={() => onUpdate(editIndex, { ...editing, member: { ...editing.member, color: hex } })}
                    aria-label={`Color ${hex}`}
                    aria-pressed={editing.member.color.toLowerCase() === hex}
                  />
                ))}
              </div>
            </div>

            <div className="sheet-actions">
              <button type="button" className="btn btn-danger-soft" onClick={() => onRemove(editIndex)}>
                Remove
              </button>
              <button type="button" className="btn btn-play" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <div className="picker">
            <div className="tab-scroll" role="tablist">
              {CRITTER_HABITATS.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  role="tab"
                  aria-selected={habitat === h.id}
                  className={`tab-btn ${habitat === h.id ? 'is-active' : ''}`}
                  onClick={() => setHabitat(h.id)}
                >
                  {h.emoji} {h.label}
                </button>
              ))}
            </div>
            <input
              type="search"
              className="search-field"
              enterKeyHint="search"
              placeholder="Search animal..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="tile-grid">
              {filteredCritters.map((r) => {
                const alreadyIn = cast.some((c) => c.member.look === r.member.look && c.member.name === r.member.name)
                return (
                  <button
                    key={r.id}
                    type="button"
                    className={`tile ${alreadyIn ? 'is-active' : ''}`}
                    onClick={() => pickCritter(r.id)}
                  >
                    <span className="tile-emoji">{LOOK_EMOJI[r.member.look] ?? '🐾'}</span>
                    <span className="tile-name">{r.member.name}</span>
                  </button>
                )
              })}
            </div>
            {filteredCritters.length === 0 && (
              <p className="empty-msg">No critters found</p>
            )}
          </div>
        )}
      </div>
    </dialog>
  )
}

