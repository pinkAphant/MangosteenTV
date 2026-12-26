import { EmojiMaker } from './EmojiMaker'
import { Playback } from './Playback'
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { getPictureStyle, setPictureStyle, subscribePictureStyle } from './pictureStyle'
import { FILMS } from '../engine/films'
import { CABLE_CHANNELS, consoleButton } from '../engine/interdimensionalCable'
import { playShow, playback, programTitleSignal, puppetState, showBus } from '../engine/showBus'
import { library } from '../engine/series'
import type { View } from './WatchScene'
import './tuner.css'

const icons = {
  restart: 'M3 4v6h6 M3 10a9 9 0 1 1 1 7',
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
  shows: 'M6 8h12a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3z M12 8 8.5 3.5M12 8l3.5-4.5 M6.5 13.5a2 2 0 0 1 2-2H13a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H8.5a2 2 0 0 1-2-2z M18 12.5v0M18 16.5v0',
  films: 'M2.5 6.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0z M10.5 6a4 4 0 1 0 8 0a4 4 0 1 0-8 0z M6 6.5v0M14.5 6v0 M5.5 12H14a2.5 2.5 0 0 1 2.5 2.5v4A2.5 2.5 0 0 1 14 21H5.5A2.5 2.5 0 0 1 3 18.5v-4A2.5 2.5 0 0 1 5.5 12z M16.5 15.5l4.5-2v6l-4.5-2',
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
  onInput(input: (typeof INPUTS)[number]): void
  onNext(): void
  onPrev(): void
  channelIndex: number
  onSelect: (index: number) => void
  audioEnabled: boolean
  onToggleAudio: () => void
  view: View
  onView: (view: View) => void
}

const TABS = [
  { id: 'show', name: 'Shows', icon: 'shows' },
  { id: 'film', name: 'Movies', icon: 'films' },
] as const
type Tab = (typeof TABS)[number]['id']

type Row = { id: string; tab: Tab; index: number; code: string; title: string; search: string; slug?: string; episode?: string; length?: string }

// One row per channel, except the film channel, which lists its films.
const ROWS: readonly Row[] = CABLE_CHANNELS.flatMap((ch, index): Row[] => {
  if (index === 0) return []
  const tab: Tab = ch.kind ?? 'show'
  const row = { id: String(ch.id), tab, index, code: ch.code, title: ch.title }
  const search = `${ch.code} ${ch.title} ${ch.label ?? ''}`.toLowerCase()
  if (ch.kind !== 'film' || !FILMS.length) return [{ ...row, search }]
  return FILMS.map(({ slug, title, minutes }) => ({
    ...row, id: 'film-' + slug, title, slug, length: `${minutes} min`, search: `${search} ${title.toLowerCase()}`,
  }))
})

// Preserve the channel guide when browsing. Text search expands every station
// into its ordered episodes, including distinct scripts with the same S/E number.
const PROGRAMS: readonly Row[] = ROWS.flatMap((row): Row[] => {
  if (row.tab === 'film') return [row]
  return library.filter(({ json }) => json.title === row.title).map(({ slug, json }) => {
    const episode = json.episode?.trim() || slug.replaceAll('-', ' ')
    const search = [row.search.trim(), episode, slug].join(' ').toLowerCase()
    return { ...row, id: 'episode-' + slug, slug, episode, search }
  })
})

const inputLabels = { game: 'Games', tv: 'Shows', vcr: 'Movies' }
const INPUTS = ['game', 'tv', 'vcr'] as const

function subscribeProgram(update: () => void) {
  let initialized = false
  return programTitleSignal.subscribe(() => {
    if (!initialized) {
      initialized = true
      return
    }
    update()
  })
}
const currentProgram = () => programTitleSignal.peek()

function Guide({
  program,
  channelIndex,
  onSelect,
  close,
  initialMake,
}: Pick<Props, 'channelIndex' | 'onSelect'> & { program: string; close: () => void; initialMake?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const listId = useId()
  const [making, make] = useState(Boolean(initialMake))
  const [query, setQuery] = useState('')
  const search = query.trim().toLowerCase()
  const currentSlug = new URLSearchParams(window.location.search).get('show')
  const isOn = (row: Row) => row.index === channelIndex && (!row.slug || row.slug === currentSlug)
  const [tab, setTab] = useState<Tab>(CABLE_CHANNELS[channelIndex].kind ?? 'show')
  // Typing searches every tab at once.
  const results = !search ? ROWS.filter(row => row.tab === tab)
    : /^\d+$/.test(search) ? ROWS.filter(row => String(CABLE_CHANNELS[row.index].id).startsWith(search))
    : PROGRAMS.filter(row => row.search.includes(search))
  const start = (of: Tab) => Math.max(0, ROWS.filter((row) => row.tab === of).findIndex(isOn))
  const [cursor, setCursor] = useState(() => start(tab))
  const active = results[cursor]
  const openTab = (next: Tab) => {
    make(false)
    setQuery('')
    setTab(next)
    setCursor(start(next))
  }

  useLayoutEffect(() => {
    const el = dialog.current!
    el.showModal()
    if (matchMedia('(pointer: fine)').matches) el.querySelector('input')?.focus()
    return () => el.close()
  }, [])
  useLayoutEffect(() => {
    dialog.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({
      block: !search && cursor === start(tab) ? 'center' : 'nearest',
    })
  }, [cursor, search, tab])

  const choose = (row: Row) => {
    if (isOn(row)) playback.pause?.(false)
    else {
      showBus.tune = row.slug ? { channel: CABLE_CHANNELS[row.index].id, slug: row.slug } : null
      if (row.slug) showBus.pending = null
    }
    if (row.index !== channelIndex) onSelect(row.index)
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
          <div className="tabs" role="group" aria-label="Show in guide">
            {TABS.map(({ id, name, icon }) => (
              <button
                key={id}
                aria-pressed={!making && !search && tab === id}
                onClick={() => {
                  openTab(id)
                  if (matchMedia('(pointer: fine)').matches) dialog.current?.querySelector('input')?.focus()
                }}
              >
                <Icon name={icon} />
                {name}
              </button>
            ))}
            <button aria-pressed={making} onClick={() => make(true)}>✨ Make</button>
          </div>
          <button aria-label="Close guide" onClick={close}>
            <Icon name="close" />
          </button>
        </header>
        {making ? <EmojiMaker play={prompt => {
          playShow(prompt)
          if (!channelIndex || CABLE_CHANNELS[channelIndex].kind === 'film') {
            onSelect(CABLE_CHANNELS.findIndex(ch => ch.id === 45))
          }
          close()
        }} /> : <>
        <input
          type="search"
          role="combobox"
          aria-label="Find a channel, episode or movie"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-expanded="true"
          aria-activedescendant={active && listId + '-' + active.id}
          placeholder="Find a show, episode or movie"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setCursor(e.target.value.trim() ? 0 : start(tab))
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return
            const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
            if (step && !query) {
              e.preventDefault()
              const at = TABS.findIndex((t) => t.id === tab) + step
              return openTab(TABS[(at + TABS.length) % TABS.length].id)
            }
            if (!active) return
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
          {results.map((row) => (
            <div
              key={row.id}
              id={listId + '-' + row.id}
              role="option"
              aria-selected={row === active}
              aria-current={isOn(row) || undefined}
              onClick={() => choose(row)}
            >
              <b>{isOn(row) ? 'On now' : row.code}</b>
              <span>{row.title}{row.episode && <><br />{row.episode}</>}</span>
              {row.length && <small>{row.length}</small>}
            </div>
          ))}
        </div>
        {!results.length && <p role="status">Try a shorter name or a channel number</p>}
        {program && <button className="restart" title={'Restart ' + program} onClick={() => {
          playback.seek?.(0)
          playback.pause?.(false)
          close()
        }}>
          <Icon name="restart" />
          Restart
          <span>{program}</span>
        </button>}
        </>}
      </div>
    </dialog>
  )
}

export function Tuner({
  onInput, onNext, onPrev,
  channelIndex,
  onSelect,
  audioEnabled,
  onToggleAudio,
  view,
  onView,
}: Props) {
  const style = useSyncExternalStore(subscribePictureStyle, getPictureStyle)
  const [guide, setGuide] = useState<false | 'browse' | 'make'>(() =>
    new URLSearchParams(window.location.search).has('make') ? 'make' : false,
  )
  const closeGuide = () => {
    const url = new URL(window.location.href)
    if (url.searchParams.has('make')) {
      url.searchParams.delete('make')
      window.history.replaceState(window.history.state, '', url)
    }
    setGuide(false)
  }
  const [more, setMore] = useState(false)
  const nav = useRef<HTMLElement>(null)
  const moreButton = useRef<HTMLButtonElement>(null)
  const ch = CABLE_CHANNELS[channelIndex]
  const program = useSyncExternalStore(subscribeProgram, currentProgram)
  const title = (ch.kind === 'film' || puppetState.emoji) && program ? program : ch.title
  const game = ch.id === 0
  const input = game ? 'game' : ch.kind === 'film' ? 'vcr' : 'tv'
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
      else if (e.key === 'g' && !game) {
        e.preventDefault()
        setMore(false)
        setGuide('browse')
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
        // Pointer users can immediately resume playing the console.
        if (e.detail && e.target instanceof Element) e.target.closest('button')?.blur()
      }}
    >
      {view === 'watch' && <Logo />}
      {!guide && view !== 'studio' && (
        <button
          className="make-fab"
          title="Make an emoji episode or movie"
          onClick={() => {
            setMore(false)
            setGuide('make')
          }}
        >
          ✨ Make
        </button>
      )}
      {!game && !guide && <Playback key={ch.id} film={ch.kind === 'film'} />}
      <nav ref={nav} aria-label="TV remote">
        <div className="tuner-switches">
          <div className="input-switch" role="group" aria-label="What do you want to do?" data-input={input}>
            {INPUTS.map((name) => (
              <button key={name} aria-pressed={name === input} onClick={() => name !== input && onInput(name)}>
                {inputLabels[name]}
              </button>
            ))}
          </div>
          {!game && (
            <div className="picture-style" role="group" aria-label="Picture style">
              <button aria-pressed={style === '3d'} onClick={() => setPictureStyle('3d')}>3D</button>
              <button aria-pressed={style === 'pixel'} onClick={() => setPictureStyle('pixel')}>Pixel</button>
            </div>
          )}
        </div>
        {game ? (
          <div className="game-pad">
            <button aria-label="Game left" onClick={() => consoleButton('left')}>◀</button>
            <button aria-label="Game up" onClick={onNext}>▲</button>
            <button aria-label="Game down" onClick={onPrev}>▼</button>
            <button aria-label="Game right" onClick={() => consoleButton('right')}>▶</button>
            <button aria-label="Play or fire" onClick={() => consoleButton('fire')}>Play</button>
            <button aria-label="Game menu" onClick={() => consoleButton('menu')}>Menu</button>
          </div>
        ) : <>
        <button
          aria-label="Previous channel"
          title="Previous channel (↓)"
          onClick={onPrev}
        >
          <Icon name="down" /><span>Prev</span>
        </button>
        <button
          className="display"
          onClick={() => {
            setMore(false)
            setGuide('browse')
          }}
          aria-label={`Pick what to watch, ${ch.code}, ${program || title}`}
          aria-haspopup="dialog"
          title="Channel guide (G)"
        >
          <span aria-live="polite" aria-atomic="true">
            <b>Pick what to watch</b>
            <span>{title}</span>
          </span>
          <Icon name="guide" />
        </button>
        <button
          aria-label="Next channel"
          title="Next channel (↑)"
          onClick={onNext}
        >
          <Icon name="up" /><span>Next</span>
        </button>
        </>}
        <button
          className="audio-key"
          title={(audioEnabled ? 'Mute' : 'Unmute') + ' (M)'}
          aria-label={audioEnabled ? 'Mute' : 'Sound on'}
          onClick={onToggleAudio}
        >
          <Icon name={audioEnabled ? 'sound' : 'mute'} />
          <span>{audioEnabled ? 'Mute' : 'Sound'}</span>
        </button>
        {picture && (
          <button title="Back to TV (Esc)" aria-label="Back to TV" onClick={() => onView('watch')}>
            <Icon name="watch" /><span>TV</span>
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
              <Icon name="more" /><span>More</span>
            </button>
            {more && (
              <div className="view-options">
                <button onClick={() => { setMore(false); onView('picture') }}>
                  <Icon name="picture" />
                  Bigger screen
                </button>
                <button onClick={() => { setMore(false); onView('studio') }}>
                  <Icon name="studio" />
                  TV studio
                </button>
              </div>
            )}
          </>
        )}
      </nav>
      {guide && (
        <Guide
          program={program}
          channelIndex={channelIndex}
          onSelect={onSelect}
          initialMake={guide === 'make'}
          close={closeGuide}
        />
      )}
    </div>
  )
}
