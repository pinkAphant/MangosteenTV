import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  EMOTE_NAMES,
  KID_WEARABLES,
  LOOK_EMOJI,
  SCENE_INFO,
  SETS,
  buildShowFromDraft,
  createStarterDraft,
  draftFromShow,
  makeId,
  runtimeOf,
  slugifyTitle,
  type Beat,
  type StudioCastEntry,
  type StudioDraft,
} from './studio/studioData'
import type { SetName } from './engine/showScript'
import { toScript, type RawShow } from './engine/screenplay'
import { movieLoaders, showLoaders } from './engine/repoScripts'
import { StoryCard } from './studio/StoryCard'
import { CritterModal } from './studio/CritterModal'
import { SceneModal } from './studio/SceneModal'
import { StarterModal } from './studio/StarterModal'

const STUDIO_STORAGE_KEY = 'mangosteen.critterStudio.v1'
const DRAFT_KEY = 'mangosteen.writersRoom.draft'


function loadSavedDraft(): StudioDraft {
  try {
    const raw = localStorage.getItem(STUDIO_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StudioDraft>
      if (parsed && Array.isArray(parsed.cast) && Array.isArray(parsed.beats)) {
        return {
          title: typeof parsed.title === 'string' ? parsed.title : 'MY CRITTER SHOW',
          tagline: typeof parsed.tagline === 'string' ? parsed.tagline : '',
          startSet: parsed.startSet && SETS.includes(parsed.startSet) ? parsed.startSet : 'camp',
          seed: typeof parsed.seed === 'number' ? parsed.seed : 62,
          cast: parsed.cast,
          beats: parsed.beats,
        }
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return createStarterDraft('camp')
}

function App() {
  const [draft, setDraft] = useState<StudioDraft>(loadSavedDraft)
  const [tvSrc, setTvSrc] = useState<string | null>(null)
  const [mobileWatch, setMobileWatch] = useState(false)
  const [openPickerId, setOpenPickerId] = useState<string | null>(null)
  const [toast, setToast] = useState<{ text: string; kind: 'ok' | 'warn'; undo?: () => void } | null>(null)

  const [critterModal, setCritterModal] = useState<{ mode: 'add' } | { mode: 'edit'; index: number } | null>(null)
  const [sceneModal, setSceneModal] = useState<{ target: 'start' } | { target: 'beat'; beatId: string } | null>(null)
  const [starterModalOpen, setStarterModalOpen] = useState(false)

  const listEndRef = useRef<HTMLDivElement>(null)
  const toastTimerRef = useRef<number>(0)

  const showToast = (text: string, kind: 'ok' | 'warn' = 'ok', undo?: () => void) => {
    setToast({ text, kind, undo })
    window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), undo ? 4500 : 2400)
  }

  useEffect(() => {
    localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(draft))
  }, [draft])

  const compiled = useMemo(() => buildShowFromDraft(draft), [draft])
  const runtimeSec = useMemo(() => (compiled.show ? Math.round(runtimeOf(compiled.show.cues)) : 0), [compiled.show])
  const notice = compiled.error ?? compiled.tips[0] ?? null

  const watchShow = () => {
    if (!compiled.show || compiled.error) {
      showToast(compiled.error ?? 'Add a talking line first!', 'warn')
      return
    }
    localStorage.setItem(DRAFT_KEY, JSON.stringify(compiled.show))
    const ch = compiled.isMovie ? 35 : compiled.show.channel ?? 45
    setTvSrc(`/?channel=${ch}&draft=1&view=picture&r=${Date.now()}`)
    setMobileWatch(true)
  }

  const backToBuild = () => {
    setMobileWatch(false)
    setTvSrc(null)
  }

  const saveShow = async () => {
    if (!compiled.show || compiled.error) {
      showToast(compiled.error ?? 'Add a talking line first!', 'warn')
      return
    }
    const slug = slugifyTitle(draft.title)
    const kind = compiled.isMovie ? 'movie' : 'show'
    const script = toScript(compiled.show as unknown as RawShow)
    try {
      const send = (overwrite: boolean) =>
        fetch('/__writers-room/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind, slug, script, json: compiled.show, overwrite }),
        })
      let res = await send(false)
      if (res.status === 409) {
        const conflict = await res.clone().json().catch(() => null)
        if (window.confirm(`${conflict?.error ?? `Replace "${slug}.script"`}?`)) {
          res = await send(true)
        } else return
      }
      const body = await res.json().catch(() => null)
      if (res.ok && body?.saved) {
        showToast(`Saved ${body.saved}`)
        return
      }
    } catch {
      // fall through to download
    }
    const blob = new Blob([script], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${slug}.script`
    a.click()
    URL.revokeObjectURL(url)
    showToast(`Downloaded ${slug}.script`)
  }

  const openProEditor = async () => {
    if (compiled.show) {
      const script = toScript(compiled.show as unknown as RawShow)
      localStorage.setItem('mangosteen.writersRoom.text', script)
      try {
        await navigator.clipboard.writeText(script)
      } catch {
        // clipboard may be blocked
      }
    }
    window.open('/writers-room.html', '_blank')
  }

  const addBeat = (kind: Beat['kind']) => {
    const firstWho = draft.cast[0]?.id ?? 'hank'
    const lastSay = [...draft.beats].reverse().find((b) => b.kind === 'say') as Extract<Beat, { kind: 'say' }> | undefined
    let nextWho = firstWho
    if (lastSay && draft.cast.length > 1) {
      const idx = draft.cast.findIndex((c) => c.id === lastSay.who)
      nextWho = draft.cast[(idx + 1) % draft.cast.length].id
    }

    let beat: Beat
    if (kind === 'say') beat = { id: makeId(), kind: 'say', who: nextWho, emote: 'giddy', text: '' }
    else if (kind === 'act') beat = { id: makeId(), kind: 'act', who: lastSay?.who ?? firstWho, anim: 'hop' }
    else if (kind === 'cam') beat = { id: makeId(), kind: 'cam', shot: 'wide' }
    else if (kind === 'face') beat = { id: makeId(), kind: 'face', who: nextWho, emote: 'panicked' }
    else if (kind === 'fx') beat = { id: makeId(), kind: 'fx' }
    else beat = { id: makeId(), kind: 'set', set: 'forest' }

    setDraft((d) => ({ ...d, beats: [...d.beats, beat] }))
    if (kind === 'act' || kind === 'face') setOpenPickerId(beat.id)
    requestAnimationFrame(() => listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }))
  }

  const updateBeat = (id: string, patch: Partial<Beat>) => {
    setDraft((d) => ({
      ...d,
      beats: d.beats.map((b) => (b.id === id ? ({ ...b, ...patch } as Beat) : b)),
    }))
  }

  const moveBeat = (index: number, dir: -1 | 1) => {
    const target = index + dir
    if (target < 0 || target >= draft.beats.length) return
    setDraft((d) => {
      const next = [...d.beats]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return { ...d, beats: next }
    })
  }

  const deleteBeat = (index: number) => {
    const removed = draft.beats[index]
    if (!removed) return
    if (openPickerId === removed.id) setOpenPickerId(null)
    setDraft((d) => ({ ...d, beats: d.beats.filter((_, i) => i !== index) }))
    showToast('Card removed', 'ok', () => {
      setDraft((d) => {
        const next = [...d.beats]
        next.splice(Math.min(index, next.length), 0, removed)
        return { ...d, beats: next }
      })
      setToast(null)
    })
  }

  const castMap = useMemo(() => {
    const m: Record<string, StudioCastEntry> = {}
    for (const c of draft.cast) m[c.id] = c
    return m
  }, [draft.cast])

  const startSceneInfo = SCENE_INFO[draft.startSet] ?? { label: draft.startSet, emoji: '🎬', world: 'outdoors' }

  return (
    <div className="studio-shell" data-mobile-view={mobileWatch ? 'watch' : 'build'}>
      <header className="studio-header">
        <span className="brand-badge" aria-hidden="true">🍇</span>

        <label className="sr-only" htmlFor="show-title">Show title</label>
        <input
          id="show-title"
          className="title-input"
          value={draft.title}
          maxLength={32}
          autoCapitalize="characters"
          enterKeyHint="done"
          placeholder="Show title..."
          onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value.toUpperCase() }))}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
        />

        <div className="header-actions">
          <button type="button" className="btn btn-soft" onClick={() => setStarterModalOpen(true)}>
            Open
          </button>
          <button type="button" className="btn btn-soft btn-save-desktop" onClick={saveShow}>
            Save
          </button>
          {mobileWatch ? (
            <button type="button" className="btn btn-soft btn-mobile-back" onClick={backToBuild}>
              ← Edit
            </button>
          ) : (
            <button type="button" className="btn btn-play" onClick={watchShow}>
              ▶ Watch
            </button>
          )}
        </div>
      </header>

      <main className="studio-main">
        <section className="builder-pane" aria-label="Story builder">
          <div className="stage-bar">
            <button
              type="button"
              className="scene-pill"
              onClick={() => setSceneModal({ target: 'start' })}
              aria-label={`Starting place: ${startSceneInfo.label}. Tap to change.`}
            >
              <span className="pill-emoji">{startSceneInfo.emoji}</span>
              <span>{startSceneInfo.label}</span>
              <span className="pill-chevron" aria-hidden="true">▾</span>
            </button>

            <div className="cast-slots" role="group" aria-label="Cast">
              {draft.cast.map((entry, idx) => {
                const wearEmoji = entry.member.wear?.[0] ? KID_WEARABLES[entry.member.wear[0]]?.emoji : ''
                return (
                  <button
                    key={entry.id}
                    type="button"
                    className="cast-pill"
                    style={{ '--star-color': entry.member.color } as React.CSSProperties}
                    onClick={() => setCritterModal({ mode: 'edit', index: idx })}
                    aria-label={`Dress up ${entry.member.name}`}
                  >
                    <span className="pill-emoji">{LOOK_EMOJI[entry.member.look] ?? '🐾'}</span>
                    <span className="cast-name">{entry.member.name}</span>
                    {wearEmoji && <span className="cast-wear" aria-hidden="true">{wearEmoji}</span>}
                  </button>
                )
              })}
              {draft.cast.length < 4 && (
                <button
                  type="button"
                  className="cast-add"
                  onClick={() => setCritterModal({ mode: 'add' })}
                  aria-label="Add critter"
                >
                  +
                </button>
              )}
            </div>
          </div>

          <div className="storyboard-list">
            {draft.beats.map((beat, index) => (
              <StoryCard
                key={beat.id}
                beat={beat}
                index={index}
                total={draft.beats.length}
                cast={draft.cast}
                castMap={castMap}
                pickerOpen={openPickerId === beat.id}
                onTogglePicker={() => setOpenPickerId((cur) => (cur === beat.id ? null : beat.id))}
                onClosePicker={() => setOpenPickerId(null)}
                onChange={(patch) => updateBeat(beat.id, patch)}
                onMove={(dir) => moveBeat(index, dir)}
                onDelete={() => deleteBeat(index)}
                onPickScene={() => setSceneModal({ target: 'beat', beatId: beat.id })}
              />
            ))}
            <div ref={listEndRef} className="list-end" />
          </div>

          <div className="builder-foot">
            {notice && (
              <div className={`tip-strip ${compiled.error ? 'is-error' : ''}`} role="status">
                {notice}
              </div>
            )}
            <div className="add-dock" role="group" aria-label="Add story card">
              <button type="button" className="add-chip chip-say" onClick={() => addBeat('say')}>💬 Talk</button>
              <button type="button" className="add-chip" onClick={() => addBeat('act')}>🎭 Move</button>
              <button type="button" className="add-chip" onClick={() => addBeat('cam')}>🎥 Cam</button>
              <button type="button" className="add-chip" onClick={() => addBeat('face')}>🙊 Face</button>
              <button type="button" className="add-chip" onClick={() => addBeat('fx')}>✨ FX</button>
              <button type="button" className="add-chip" onClick={() => addBeat('set')}>🗺️ Scene</button>
            </div>
          </div>
        </section>

        <aside className="tv-pane" aria-label="TV preview">
          <div className="tv-bezel">
            <div className="tv-top-bar">
              <span className="tv-brand">
                MANGOSTEEN <b>TV</b>
              </span>
              <span className="tv-meta">
                {compiled.show && <span>~{runtimeSec}s</span>}
                <span className="tv-led" data-on={Boolean(tvSrc)} />
              </span>
            </div>

            <div className="tv-screen">
              {tvSrc ? (
                <iframe
                  key={tvSrc}
                  src={tvSrc}
                  title="Your Critter Show on MangosteenTV"
                  allow="autoplay"
                />
              ) : (
                <button type="button" className="tv-idle" onClick={watchShow}>
                  <div className="tv-idle-critters" aria-hidden="true">
                    {draft.cast.map((c) => (
                      <span key={c.id} className="idle-bounce">{LOOK_EMOJI[c.member.look] ?? '🐾'}</span>
                    ))}
                  </div>
                  <span className="btn btn-play btn-lg">▶ Play Show</span>
                </button>
              )}
            </div>

            {tvSrc && (
              <div className="tv-bottom-bar">
                <span className="tv-tip">Tap TV for sound</span>
                <div className="tv-bar-actions">
                  <button type="button" className="btn btn-mini" onClick={saveShow}>
                    Save
                  </button>
                  <button type="button" className="btn btn-mini" onClick={watchShow}>
                    Replay
                  </button>
                </div>
              </div>
            )}
          </div>

          <button type="button" className="btn btn-soft mobile-edit-cta" onClick={backToBuild}>
            ← Back to Story
          </button>
        </aside>
      </main>

      {critterModal && (
        <CritterModal
          modal={critterModal}
          cast={draft.cast}
          onClose={() => setCritterModal(null)}
          onAdd={(entry) => {
            setDraft((d) => ({ ...d, cast: [...d.cast, entry] }))
            setCritterModal(null)
          }}
          onUpdate={(index, entry) => {
            setDraft((d) => ({
              ...d,
              cast: d.cast.map((c, i) => (i === index ? entry : c)),
            }))
          }}
          onRemove={(index) => {
            if (draft.cast.length <= 1) {
              showToast('Keep at least 1 star!', 'warn')
              return
            }
            const removedId = draft.cast[index].id
            const fallbackId = draft.cast.find((_, i) => i !== index)!.id
            setDraft((d) => ({
              ...d,
              cast: d.cast.filter((_, i) => i !== index),
              beats: d.beats.map((b) => {
                if ('who' in b && b.who === removedId) return { ...b, who: fallbackId }
                if (b.kind === 'cam' && b.shot === removedId) return { ...b, shot: 'wide' }
                return b
              }),
            }))
            setCritterModal(null)
          }}
        />
      )}

      {sceneModal && (
        <SceneModal
          currentSet={
            sceneModal.target === 'start'
              ? draft.startSet
              : (draft.beats.find((b) => b.id === sceneModal.beatId) as Extract<Beat, { kind: 'set' }> | undefined)?.set ?? 'forest'
          }
          onClose={() => setSceneModal(null)}
          onSelect={(set) => {
            if (sceneModal.target === 'start') {
              setDraft((d) => ({ ...d, startSet: set }))
            } else {
              updateBeat(sceneModal.beatId, { set })
            }
            setSceneModal(null)
          }}
        />
      )}

      {starterModalOpen && (
        <StarterModal
          onClose={() => setStarterModalOpen(false)}
          onPickStarter={(kind) => {
            setDraft(createStarterDraft(kind))
            setTvSrc(null)
            setMobileWatch(false)
            setStarterModalOpen(false)
          }}
          onLoadRepoShow={async (path) => {
            const loader = showLoaders[path] ?? movieLoaders[path]
            if (!loader) return
            const json = (await loader()) as Record<string, unknown>
            setDraft(draftFromShow(json))
            setTvSrc(null)
            setMobileWatch(false)
            setStarterModalOpen(false)
          }}
          onSave={saveShow}
          onOpenPro={() => {
            setStarterModalOpen(false)
            void openProEditor()
          }}
        />
      )}

      {toast && (
        <div className={`toast ${toast.kind === 'warn' ? 'is-warn' : ''}`} role="status">
          <span>{toast.text}</span>
          {toast.undo && (
            <button type="button" className="toast-undo" onClick={toast.undo}>
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

