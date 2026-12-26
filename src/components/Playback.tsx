import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { playback, programTitleSignal } from '../engine/showBus'

function clock(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const pad = (v: number) => String(Math.floor(v)).padStart(2, '0')
  return (minutes >= 60 ? Math.floor(minutes / 60) + ':' + pad(minutes % 60) : minutes) + ':' + pad(seconds % 60)
}
const snapshot = () => ({ title: programTitleSignal.peek(), time: playback.time, duration: playback.duration, paused: playback.paused, follow: playback.followSpeaker })

export function Playback({ film }: { film: boolean }) {
  const [visible, setVisible] = useState(false)
  const [now, setNow] = useState(snapshot)
  const [preview, setPreview] = useState<number>()
  const drag = useRef<{ resume: boolean; time: number } | null>(null)
  const deadline = useRef(0)
  const reveal = () => { deadline.current = performance.now() + 5000 }
  useLayoutEffect(() => {
    function toggle() {
      reveal()
      setNow(snapshot())
      setVisible(v => !v)
    }
    function keyboard(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.isComposing ||
          document.querySelector('dialog[open]') || drag.current ||
          (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.closest('input,textarea,button,select')))) return
      const k = e.key.toLowerCase()
      if (k === ' ' || k === 'k') {
        if (!e.repeat) playback.pause?.(!playback.paused)
      } else if (k === 'j' || k === 'l') playback.seek?.(playback.time + (k === 'j' ? -10 : 10))
      else return
      e.preventDefault()
      reveal()
      setNow(snapshot())
      setVisible(true)
    }
    window.addEventListener('mango-playback', toggle)
    window.addEventListener('keydown', keyboard)
    return () => {
      window.removeEventListener('mango-playback', toggle)
      window.removeEventListener('keydown', keyboard)
      if (drag.current?.resume) playback.pause?.(false)
    }
  }, [])
  useEffect(() => {
    if (!visible) return
    const timer = window.setInterval(() => {
      if (!drag.current && !playback.paused && performance.now() > deadline.current) setVisible(false)
      else setNow(snapshot())
    }, 120)
    return () => window.clearInterval(timer)
  }, [visible])

  if (!visible) return null
  const item = film ? 'movie' : 'episode'
  const time = preview ?? now.time
  function skip(direction: number) {
    playback.skip?.(direction)
    setNow(snapshot())
  }
  function finish(commit: boolean) {
    if (!drag.current) return
    if (commit) playback.seek?.(drag.current.time)
    if (drag.current.resume) playback.pause?.(false)
    drag.current = null
    setPreview(undefined)
    setNow(snapshot())
    reveal()
  }
  return (
    <section className="playback" aria-label="Playback controls" onPointerDown={reveal} onKeyDown={reveal}>
      <strong title={now.title}>{now.title}</strong>
      <button aria-label={'Previous ' + item} title={'Previous ' + item} onClick={() => skip(-1)}>◀◀</button>
      <button aria-label={now.paused ? 'Resume' : 'Pause'} onClick={() => {
        playback.pause?.(!playback.paused)
        setNow(snapshot())
      }}>{now.paused ? '▶' : 'Ⅱ'}</button>
      <button aria-label={'Next ' + item} title={'Next ' + item} onClick={() => skip(1)}>▶▶</button>
      <button className="follow" aria-label="Follow speaker" aria-pressed={now.follow}
        title={now.follow ? 'Return to the directed shots' : 'Keep the camera on the speaker'}
        onClick={() => {
          playback.setFollowSpeaker?.(!playback.followSpeaker)
          setNow(snapshot())
        }}>
        <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden="true">
          <rect x="2" y="5" width="14" height="14" rx="3" /><path d="M16 10l6-4v12l-6-4z" strokeLinejoin="round" />
        </svg>
        <span>Follow<span> speaker</span></span>
      </button>
      <div className="seek">
        <span aria-label="Elapsed">{clock(time)}</span>
        <input type="range" aria-label={'Seek ' + item} aria-valuetext={clock(time)}
          min={0} max={now.duration} step="any" value={time}
          onPointerDown={e => {
            if (!e.isPrimary) return
            drag.current = { resume: !playback.paused, time: playback.time }
            playback.pause?.(true)
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onChange={e => {
            const value = e.currentTarget.valueAsNumber
            if (drag.current) {
              drag.current.time = value
              setPreview(value)
            } else { playback.seek?.(value); setNow(snapshot()) }
          }}
          onPointerUp={() => finish(true)}
          onPointerCancel={() => finish(false)}
          onLostPointerCapture={() => finish(false)}
        />
        <span aria-label="Remaining">−{clock(Math.max(0, now.duration - time))}</span>
      </div>
      {document.fullscreenEnabled && <button className="fullscreen" aria-label={document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'}
        onClick={async () => {
          if (document.fullscreenElement) await document.exitFullscreen()
          else await document.documentElement.requestFullscreen()
          setNow(snapshot())
        }}>⛶</button>}
    </section>
  )
}
