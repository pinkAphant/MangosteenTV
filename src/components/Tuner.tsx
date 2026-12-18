import { session, collaboration, updateSession } from '../engine/sharedGlass'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { CABLE_CHANNELS, consoleButton } from '../engine/interdimensionalCable'
import type { View } from './WatchScene'
import './tuner.css'

const icons = {
  down: 'm5 9 7 7 7-7',
  up: 'm5 15 7-7 7 7',
  sound: 'M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6 M19 5q7 7 0 14',
  mute: 'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
  guide: 'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
  picture: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  watch: 'M3 5h18v13H3z M8 21h8',
  studio: 'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h5m4 0h9M8 4v4h4V4zM14 10v4h4v-4zM8 16v4h4v-4z',
  more: 'M4 12h1 M11.5 12h1 M19 12h1',
  close: 'M5 5l14 14M5 19 19 5',
}

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.3"
    >
      <path d={icons[name]} />
    </svg>
  )
}

function Logo() {
  return (
    <div className="station-logo" aria-label="Mangosteen TV">
      <svg viewBox="0 0 40 40" aria-hidden="true" shapeRendering="crispEdges">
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
      Mangosteen <b>TV</b>
    </div>
  )
}

type Props = {
  onSwitchRF(): void
  onNext(): void
  onPrev(): void
  channelIndex: number
  onSelect: (index: number) => void
  audioEnabled: boolean
  onToggleAudio: () => void
  view: View
  onView: (view: View) => void
}

function Guide({
  channelIndex,
  onSelect,
  close,
}: Pick<Props, 'channelIndex' | 'onSelect'> & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const listId = useId()
  const [query, setQuery] = useState('')
  const initial = channelIndex - 1
  const [cursor, setCursor] = useState(initial)
  const search = query.trim().toLowerCase()
  const results = CABLE_CHANNELS.slice(1).filter((ch) =>
    /^\d+$/.test(search)
      ? ch.id === Number(search) || String(ch.id).startsWith(search)
      : (ch.code + ' ' + ch.title + ' ' + (ch.label ?? '')).toLowerCase().includes(search),
  )
  const active = results[cursor]

  useLayoutEffect(() => {
    const el = dialog.current!
    el.showModal()
    el.querySelector('input')?.focus()
    return () => el.close()
  }, [])
  useLayoutEffect(() => {
    dialog.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({
      block: !search && cursor === initial ? 'center' : 'nearest',
    })
  }, [cursor, search, channelIndex])

  const choose = (ch: typeof active) => {
    const index = CABLE_CHANNELS.indexOf(ch)
    if (index !== channelIndex) onSelect(index)
    close()
  }
  return (
    <dialog
      ref={dialog}
      className="channel-guide"
      aria-label="Channel guide"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div>
        <header>
          Channel guide
          <button aria-label="Close guide" onClick={close}>
            <Icon name="close" />
          </button>
        </header>
        <input
          type="search"
          role="combobox"
          aria-label="Find a channel"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-expanded="true"
          aria-activedescendant={active && listId + '-' + active.id}
          placeholder="Channel number or show title"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setCursor(e.target.value.trim() ? 0 : initial)
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || !active) return
            if (e.key === 'Enter') choose(active)
            else if (e.key === 'ArrowDown') setCursor(Math.min(results.length - 1, cursor + 1))
            else if (e.key === 'ArrowUp') setCursor(Math.max(0, cursor - 1))
            else if (e.key === 'PageDown') setCursor(Math.min(results.length - 1, cursor + 5))
            else if (e.key === 'PageUp') setCursor(Math.max(0, cursor - 5))
            else return
            e.preventDefault()
          }}
        />
        <div id={listId} role="listbox" aria-label="Channels" className="stations">
          {results.map((ch) => (
            <div
              key={ch.id}
              id={listId + '-' + ch.id}
              role="option"
              aria-selected={ch === active}
              aria-current={ch === CABLE_CHANNELS[channelIndex] || undefined}
              onClick={() => choose(ch)}
            >
              <b>{ch.code}</b>
              <span>{ch.title}</span>
            </div>
          ))}
        </div>
        {!results.length && <p role="status">No matching channels</p>}
      </div>
    </dialog>
  )
}

export function Tuner({
  onSwitchRF, onNext, onPrev,
  channelIndex,
  onSelect,
  audioEnabled,
  onToggleAudio,
  view,
  onView,
}: Props) {
  const [shared, setShared] = useState({ ...session })
  useEffect(() => {
    const sync = () => setShared({ ...session })
    sync()
    collaboration.addEventListener('change', sync)
    return () => collaboration.removeEventListener('change', sync)
  }, [])
  const [guide, setGuide] = useState(false)
  const [more, setMore] = useState(false)
  const nav = useRef<HTMLElement>(null)
  const moreButton = useRef<HTMLButtonElement>(null)
  const ch = CABLE_CHANNELS[channelIndex]
  const game = ch.id === 0
  const picture = view === 'picture'

  useEffect(() => {
    const el = nav.current!
    if (!picture || guide) return
    let timer: number
    const reveal = () => {
      el.removeAttribute('data-idle')
      window.clearTimeout(timer)
      timer = window.setTimeout(() => el.setAttribute('data-idle', ''), 1800)
    }
    reveal()
    window.addEventListener('pointermove', reveal)
    window.addEventListener('pointerdown', reveal)
    return () => {
      el.removeAttribute('data-idle')
      window.clearTimeout(timer)
      window.removeEventListener('pointermove', reveal)
      window.removeEventListener('pointerdown', reveal)
    }
  }, [picture, guide])

  useEffect(() => {
    const dismiss = (event: Event) => {
      if (!nav.current?.contains(event.target as Node)) setMore(false)
    }
    const key = (e: KeyboardEvent) => {
      if (guide || e.defaultPrevented || e.metaKey || e.altKey || e.ctrlKey || e.repeat) return
      if (e.key === 'Escape' && more) {
        setMore(false)
        moreButton.current?.focus()
      } else if (e.key === 'Escape' && !game && picture) onView('watch')
      else if (e.key === 'g' && !game && ch.id !== 41 && ch.id !== 43) {
        e.preventDefault()
        setMore(false)
        setGuide(true)
      }
    }
    if (more) {
      window.addEventListener('pointerdown', dismiss)
      window.addEventListener('focusin', dismiss)
    }
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointerdown', dismiss)
      window.removeEventListener('focusin', dismiss)
      window.removeEventListener('keydown', key)
    }
  }, [ch, guide, more, onView, picture])

  return (
    <div
      className={'tuner ' + view}
      onClick={(e) => {
        // Pointer users can immediately resume playing the console or typing on CH 43.
        if (e.detail && e.target instanceof Element) e.target.closest('button')?.blur()
      }}
    >
      {view === 'watch' && <Logo />}
      {shared.pointing && (
        <button className="point-hint" onClick={() => updateSession({ pointing: false })}>
          Tap the glass to point · Cancel
        </button>
      )}
      <nav ref={nav} aria-label="TV remote">
        <button className="rf-key" aria-label={game ? 'Switch RF to TV' : 'Switch RF to Game'}
          title="RF adapter · TV / GAME" onClick={onSwitchRF}>
          <small>RF</small>{game ? 'TV' : 'GAME'}
        </button>
        {game ? (
          <div className="game-pad">
            <button aria-label="Game left" onClick={() => consoleButton('left')}>◀</button>
            <button aria-label="Game up" onClick={onNext}>▲</button>
            <button aria-label="Game down" onClick={onPrev}>▼</button>
            <button aria-label="Game right" onClick={() => consoleButton('right')}>▶</button>
            <button aria-label="Start or fire" onClick={() => consoleButton('fire')}>A</button>
            <button aria-label="Game menu" onClick={() => consoleButton('menu')}>B</button>
          </div>
        ) : <>
        <button
          aria-label="Previous channel"
          title="Previous channel (↓)"
          onClick={onPrev}
        >
          <Icon name="down" />
        </button>
        <button
          className="display"
          onClick={() => {
            setMore(false)
            setGuide(true)
          }}
          aria-label={`Guide, ${ch.code}, ${ch.title}`}
          aria-haspopup="dialog"
          title={ch.id === 41 || ch.id === 43 ? 'Channel guide' : 'Channel guide (G)'}
        >
          <span aria-live="polite" aria-atomic="true">
            <b>{ch.code}</b>
            <span>{ch.title}</span>
          </span>
          <Icon name="guide" />
        </button>
        <button
          aria-label="Next channel"
          title="Next channel (↑)"
          onClick={onNext}
        >
          <Icon name="up" />
        </button>
        </>}
        <button
          className="audio-key"
          title={(audioEnabled ? 'Mute' : 'Unmute') + (ch.id === 43 ? ' (/)' : ' (M)')}
          aria-label={audioEnabled ? 'Mute' : 'Unmute'}
          onClick={onToggleAudio}
        >
          <Icon name={audioEnabled ? 'sound' : 'mute'} />
        </button>
        {picture && (
          <button title="Back to TV (Esc)" aria-label="Back to TV" onClick={() => onView('watch')}>
            <Icon name="watch" />
          </button>
        )}
        {view === 'watch' && (
          <>
            <button
              ref={moreButton}
              title="Picture and Studio"
              aria-label="More options"
              aria-expanded={more}
              onClick={() => setMore(!more)}
            >
              <Icon name="more" />
            </button>
            {more && (
              <div className="view-options">
                <button title="Alt-click the glass in any view" onClick={() => {
                  setMore(false)
                  updateSession({ pointing: true })
                }}>
                  <span className="pointer-dot" /> Point at TV
                </button>
                {shared.ready && (
                  <button onClick={() => updateSession({ paused: !shared.paused })}>
                    <span className="pointer-dot agent" />
                    {shared.paused ? 'Resume agent controls' : 'Pause agent controls'}
                  </button>
                )}
                <button onClick={() => { setMore(false); onView('picture') }}>
                  <Icon name="picture" />
                  Enlarge picture
                </button>
                <button onClick={() => { setMore(false); onView('studio') }}>
                  <Icon name="studio" />
                  Studio
                </button>
              </div>
            )}
          </>
        )}
      </nav>
      {guide && (
        <Guide channelIndex={channelIndex} onSelect={onSelect} close={() => setGuide(false)} />
      )}
    </div>
  )
}
