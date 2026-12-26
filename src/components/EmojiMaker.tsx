import { useState } from 'react'
import { groups, emojiKeys } from '../engine/emojiStory'
import { EpisodeMeter } from './EpisodeMeter'
import './emojiMaker.css'

const labels = ['Cast', 'Snacks', 'Places', 'Stories']
const icons = ['🐻', '🍕', '🏰', '🎉']
const limits = [2, 2, 3, 1]
const premiere = '🦝🐸🍕🚀🌕'
const releases = [
  ['🐦🥨🍲', 'The Great Pigeon Heist', 'the-great-pigeon-heist', 35],
  ['🦊🦉🍨', 'The Case of the Melted Alibi', 'glm-the-case-of-the-melted-alibi', 35],
  ['🦝🐸🍕', 'Moon Over Margherita', 'glm-moon-over-margherita', 35],
  ['🐙🦀🍣', 'The Last Ticket', 'glm-the-last-ticket', 35],
  ['🦊🐻🍩', 'The Hole Truth', 'glm-the-hole-truth', 35],
  ['🐺🐸🧋', 'Night Shift at the Boba Cafe', 'glm-night-shift-at-the-boba-cafe', 75],
  ['🐧🐢🍟', 'The Cooling Fee', 'glm-the-cooling-fee', 72],
  ['🐱🦉🌃', 'The Skyline Audit', 'glm-the-skyline-audit', 73],
  ['🦝🦦🍎', 'The Apple That Was Sold Twice', 'glm-the-apple-that-was-sold-twice', 74],
] as const
const category = (key: string) => groups.findIndex((group) => Object.hasOwn(group, key))

export function EmojiMaker({ play }: { play: (prompt: string) => void }) {
  const [meter, setMeter] = useState(false)
  const [shelf, setShelf] = useState(false)
  const [tab, select] = useState(0)
  const [keys, setKeys] = useState<string[]>([])
  function append(next: string[]) {
    setKeys((previous) => {
      let items = [...previous]
      for (const key of next) {
        const group = category(key)
        if (group < 0) continue
        const same = (k: string) => category(k) === group
        if (items.filter(same).length === limits[group]) items.splice(items.findIndex(same), 1)
        items.push(key)
      }
      return items
    })
  }
  return (
    <section
      className="emoji-maker"
      aria-label="Make a show"
      onPaste={(e) => {
        e.preventDefault()
        const input = e.clipboardData.getData('text').trim()
        const pasted = emojiKeys(input)
        if (input.startsWith('🎬') && pasted.length) play('🎬' + pasted.join(''))
        else append(pasted)
      }}
    >
      <div className="maker-tools">
        <button
          className="price-toggle"
          aria-expanded={meter}
          onClick={() => {
            setMeter(!meter)
            setShelf(false)
          }}
        >
          {meter ? '← Make' : 'Price meter'}
        </button>
        <button
          className="price-toggle"
          aria-expanded={shelf}
          onClick={() => {
            setShelf(!shelf)
            setMeter(false)
          }}
        >
          {shelf ? '← Make' : 'GLM cuts'}
        </button>
        {import.meta.env.DEV && (
          <a
            href={'/take-room?emoji=' + encodeURIComponent(keys.join('') || premiere)}
            target="_blank"
            rel="noopener"
          >
            Studio ↗
          </a>
        )}
      </div>
      {shelf ? (
        <div className="glm-shelf">
          <div>GLM 5.3 Flash · Local playback · $0</div>
          {releases.map(([icons, title, slug, channel]) => (
            <a key={slug} href={'/?view=picture&channel=' + channel + '&show=' + slug}>
              <span>{icons}</span>
              <span>
                <small>{channel === 35 ? 'Movie' : 'Episode'}</small>
                {title}
              </span>
            </a>
          ))}
        </div>
      ) : meter ? (
        <EpisodeMeter />
      ) : (
        <>
          <div className="story-strip" aria-live="polite">
            {keys.length ? (
              keys.map((k, i) => (
                <button key={i} aria-label={'Remove ' + k} onClick={() => setKeys(keys.filter((_, j) => i !== j))}>
                  {k}
                </button>
              ))
            ) : (
              <button className="premiere" onClick={() => play('🎬' + premiere)}>
                <span>▶</span> {premiere} <span>Play movie</span>
              </button>
            )}
          </div>
          <div className="story-categories">
            {labels.map((label, i) => (
              <button key={label} aria-pressed={tab === i} onClick={() => select(i)}>
                <span>{icons[i]}</span>
                {label}
              </button>
            ))}
          </div>
          <div className="story-hint">
            {
              [
                'Choose up to two leads',
                'Pick up to two snacks or trinkets',
                'Movies visit up to three places in order',
                'Choose a plot or let the cast decide',
              ][tab]
            }
          </div>
          <div className="story-grid" key={tab}>
            {Object.entries(groups[tab]).map(([key, value]) => (
              <button
                key={key}
                aria-label={value}
                title={value}
                aria-pressed={keys.includes(key)}
                onClick={() => append([key])}
              >
                {key}
              </button>
            ))}
          </div>
          <div className="story-actions">
            <button aria-label="Clear pictures" disabled={!keys.length} onClick={() => setKeys([])}>
              ↺
            </button>
            <button
              aria-label="Surprise me"
              onClick={() =>
                setKeys(
                  groups.map((g) => {
                    const options = Object.keys(g)
                    return options[Math.floor(Math.random() * options.length)]
                  }),
                )
              }
            >
              🎲
            </button>
            <button
              className="play-short"
              aria-label="▶ Play my show"
              disabled={!keys.length}
              onClick={() => play(keys.join(''))}
            >
              ▶ Short
            </button>
            <button className="play-movie" disabled={!keys.length} onClick={() => play('🎬' + keys.join(''))}>
              🎬 Movie
            </button>
          </div>
        </>
      )}
    </section>
  )
}
