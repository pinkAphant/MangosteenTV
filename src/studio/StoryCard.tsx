import React from 'react'
import {
  ANIMS,
  EMOTE_NAMES,
  KID_ANIMS,
  KID_EMOTES,
  LOOK_EMOJI,
  SCENE_INFO,
  SILLY_LINES,
  type Beat,
  type StudioCastEntry,
} from './studioData'

interface StoryCardProps {
  beat: Beat
  index: number
  total: number
  cast: StudioCastEntry[]
  castMap: Record<string, StudioCastEntry>
  pickerOpen: boolean
  onTogglePicker: () => void
  onClosePicker: () => void
  onChange: (patch: Partial<Beat>) => void
  onMove: (dir: -1 | 1) => void
  onDelete: () => void
  onPickScene: () => void
}

export function StoryCard({
  beat,
  index,
  total,
  cast,
  castMap,
  pickerOpen,
  onTogglePicker,
  onClosePicker,
  onChange,
  onMove,
  onDelete,
  onPickScene,
}: StoryCardProps) {
  const speaker = 'who' in beat ? castMap[beat.who] ?? cast[0] : null
  const accentColor = speaker?.member.color ?? '#9d56e7'

  const renderWho = (selectedId: string, onPick: (id: string) => void) => (
    <div className="who-pills">
      {cast.map((c) => (
        <button
          key={c.id}
          type="button"
          className={`who-pill ${c.id === selectedId ? 'is-active' : ''}`}
          style={{ '--star-color': c.member.color } as React.CSSProperties}
          aria-pressed={c.id === selectedId}
          onClick={() => onPick(c.id)}
        >
          <span>{LOOK_EMOJI[c.member.look] ?? '🐾'}</span>
          <span>{c.member.name}</span>
        </button>
      ))}
    </div>
  )

  const fillSillyLine = () => {
    onChange({ text: SILLY_LINES[Math.floor(Math.random() * SILLY_LINES.length)] })
  }

  const label =
    beat.kind === 'say' ? '💬 Talk'
      : beat.kind === 'act' ? '🎭 Move'
      : beat.kind === 'cam' ? '🎥 Cam'
      : beat.kind === 'face' ? '🙊 Face'
      : beat.kind === 'fx' ? '✨ FX'
      : beat.kind === 'hold' ? '⏸ Pause'
      : '🗺️ Scene'

  return (
    <article className={`story-card kind-${beat.kind}`} style={{ '--card-accent': accentColor } as React.CSSProperties}>
      <div className="card-top">
        <span className="card-badge">{label}</span>
        <div className="card-controls">
          <button type="button" className="icon-btn" disabled={index === 0} onClick={() => onMove(-1)} aria-label="Move up">▲</button>
          <button type="button" className="icon-btn" disabled={index === total - 1} onClick={() => onMove(1)} aria-label="Move down">▼</button>
          <button type="button" className="icon-btn icon-del" onClick={onDelete} aria-label="Delete card">✕</button>
        </div>
      </div>

      {beat.kind === 'say' && (
        <div className="card-body">
          <div className="card-row">
            {renderWho(beat.who, (who) => onChange({ who }))}
            <button
              type="button"
              className={`mood-toggle ${pickerOpen ? 'is-open' : ''}`}
              aria-expanded={pickerOpen}
              onClick={onTogglePicker}
            >
              <span>{KID_EMOTES[beat.emote].emoji}</span>
              <span>{KID_EMOTES[beat.emote].label}</span>
              <span aria-hidden="true">▾</span>
            </button>
          </div>

          {pickerOpen && (
            <div className="choice-grid" role="group" aria-label="Voice mood">
              {EMOTE_NAMES.map((em) => (
                <button
                  key={em}
                  type="button"
                  className={`choice-chip ${beat.emote === em ? 'is-active' : ''}`}
                  aria-pressed={beat.emote === em}
                  onClick={() => {
                    onChange({ emote: em })
                    onClosePicker()
                  }}
                >
                  <span>{KID_EMOTES[em].emoji}</span>
                  <span>{KID_EMOTES[em].label}</span>
                </button>
              ))}
            </div>
          )}

          <div className="say-row">
            <input
              type="text"
              className="say-input"
              maxLength={96}
              autoCapitalize="sentences"
              enterKeyHint="done"
              value={beat.text}
              placeholder={`What does ${speaker?.member.name ?? 'your critter'} say?`}
              onChange={(e) => onChange({ text: e.target.value })}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
            />
            <button type="button" className="idea-btn" onClick={fillSillyLine} aria-label="Random silly line">
              🎲
            </button>
          </div>
          {beat.text.length >= 70 && (
            <div className={`char-meter ${beat.text.length > 88 ? 'is-long' : ''}`}>
              {beat.text.length}/96
            </div>
          )}
        </div>
      )}

      {beat.kind === 'act' && (
        <div className="card-body">
          <div className="card-row">
            {renderWho(beat.who, (who) => onChange({ who }))}
            <button
              type="button"
              className={`mood-toggle ${pickerOpen ? 'is-open' : ''}`}
              aria-expanded={pickerOpen}
              onClick={onTogglePicker}
            >
              <span>{KID_ANIMS[beat.anim].emoji}</span>
              <span>{KID_ANIMS[beat.anim].label}</span>
              <span aria-hidden="true">▾</span>
            </button>
          </div>
          {pickerOpen && (
            <div className="choice-grid" role="group" aria-label="Move">
              {ANIMS.map((a) => (
                <button
                  key={a}
                  type="button"
                  className={`choice-chip ${beat.anim === a ? 'is-active' : ''}`}
                  aria-pressed={beat.anim === a}
                  onClick={() => {
                    onChange({ anim: a })
                    onClosePicker()
                  }}
                >
                  <span>{KID_ANIMS[a].emoji}</span>
                  <span>{KID_ANIMS[a].label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {beat.kind === 'cam' && (
        <div className="card-body">
          <div className="who-pills">
            {[['auto', '🎬', 'Auto'], ['wide', '🎥', 'All']].map(([shot, icon, label]) => (
              <button
                key={shot}
                type="button"
                className={`who-pill ${beat.shot === shot ? 'is-active' : ''}`}
                aria-pressed={beat.shot === shot}
                onClick={() => onChange({ shot })}
              >
                <span>{icon}</span>
                <span>{label}</span>
              </button>
            ))}
            {cast.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`who-pill ${beat.shot === c.id ? 'is-active' : ''}`}
                style={{ '--star-color': c.member.color } as React.CSSProperties}
                aria-pressed={beat.shot === c.id}
                onClick={() => onChange({ shot: c.id })}
              >
                <span>{LOOK_EMOJI[c.member.look] ?? '🐾'}</span>
                <span>{c.member.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {beat.kind === 'face' && (
        <div className="card-body">
          <div className="card-row">
            {renderWho(beat.who, (who) => onChange({ who }))}
            <button
              type="button"
              className={`mood-toggle ${pickerOpen ? 'is-open' : ''}`}
              aria-expanded={pickerOpen}
              onClick={onTogglePicker}
            >
              <span>{KID_EMOTES[beat.emote].emoji}</span>
              <span>{KID_EMOTES[beat.emote].label}</span>
              <span aria-hidden="true">▾</span>
            </button>
          </div>
          {pickerOpen && (
            <div className="choice-grid" role="group" aria-label="Silly face">
              {EMOTE_NAMES.map((em) => (
                <button
                  key={em}
                  type="button"
                  className={`choice-chip ${beat.emote === em ? 'is-active' : ''}`}
                  aria-pressed={beat.emote === em}
                  onClick={() => {
                    onChange({ emote: em })
                    onClosePicker()
                  }}
                >
                  <span>{KID_EMOTES[em].emoji}</span>
                  <span>{KID_EMOTES[em].label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {beat.kind === 'fx' && (
        <div className="card-note">Scene sound &amp; party trick!</div>
      )}

      {beat.kind === 'hold' && (
        <div className="card-note">Quiet 1-second pause.</div>
      )}

      {beat.kind === 'set' && (
        <button type="button" className="scene-pill" onClick={onPickScene}>
          <span className="pill-emoji">{SCENE_INFO[beat.set]?.emoji ?? '🎬'}</span>
          <span>{SCENE_INFO[beat.set]?.label ?? beat.set}</span>
          <span className="pill-chevron" aria-hidden="true">▾</span>
        </button>
      )}
    </article>
  )
}

