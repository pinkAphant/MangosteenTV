// This station has a fixed clock. A completed job may populate the cache, but
// only the current broadcast tick can start a line, at its current offset.
type Line = {text:string}
type Clip = { pcm: Float32Array, rate: number }
export class WardSpeech {
  private worker?: Worker
  private error = false
  private prepared?: readonly Line[]
  private cache = new Map<string, Clip>()
  private pending = new Set<string>()
  private playing?: AudioBufferSourceNode
  private cue = ''
  private began = 0
  private prefix(i:number) { return i === 1 || i === 2 ? 'C' : 'Q' }

  private fail(message:string) {
    console.error('Parlando CH 09', message)
    this.stop()
    this.worker?.terminate()
    this.worker = undefined
    this.pending.clear()
    this.error = true
    window.dispatchEvent(new CustomEvent('ward-voice-error', {detail: message}))
  }

  prime(lines: readonly Line[], beat: number) {
    if (this.error || this.prepared === lines) return
    this.prepared = lines
    try {
      if (!this.worker) {
        const w = this.worker = new Worker(new URL('./parlando.worker.ts', import.meta.url), {type:'module'})
        w.onerror = e => this.fail(e.message || 'Worker unavailable')
        w.onmessage = ({data}) => {
          if (data.error) return this.fail(data.error)
          this.pending.delete(data.key)
          this.cache.set(data.key, {pcm:data.pcm, rate:data.rate})
          if (this.cache.size > 12) this.cache.delete(this.cache.keys().next().value!)
        }
      }
      for (let i = Math.max(0, beat); i < lines.length; ++i) {
        const line = lines[i].text
        const key = this.prefix(i) + line
        if (this.pending.has(key) || this.cache.has(key)) continue
        this.pending.add(key)
        this.worker.postMessage({key, line, clod:this.prefix(i) === 'C'})
      }
    } catch (e) { this.fail(String(e)) }
  }

  stop() {
    if (this.playing) {
      this.playing.stop()
      this.playing.disconnect()
      this.playing = undefined
    }
    this.cue = ''
    this.prepared = undefined
  }

  reset() {
    this.stop()
    this.error = false
  }

  step(ctx:AudioContext, sink:AudioNode, cue:string, line:string, beat:number, offset:number) {
    if (this.error) return undefined
    const clip = this.cache.get(this.prefix(beat) + line)
    if (cue !== this.cue) {
      if (this.playing) {
        this.playing.stop()
        this.playing.disconnect()
        this.playing = undefined
      }
      if (!clip || ctx.state !== 'running') return 0
      this.cue = cue
      const {pcm, rate} = clip
      if (offset >= pcm.length / rate || offset >= 4) return 0
      const source = ctx.createBufferSource()
      const buffer = ctx.createBuffer(1,pcm.length,rate)
      buffer.getChannelData(0).set(pcm)
      source.buffer = buffer
      source.connect(sink)
      this.playing = source
      source.onended = () => {
        source.disconnect()
        if (this.playing === source) this.playing = undefined
      }
      this.began = ctx.currentTime - offset
      source.start(ctx.currentTime, offset, Math.min(4,buffer.duration) - offset)
    }
    if (!this.playing || !clip) return 0
    const index = Math.max(0, Math.floor((ctx.currentTime - this.began) * clip.rate))
    let power = 0
    const end = Math.min(index+960,clip.pcm.length)
    for (let i = index; i < end; i++) power += clip.pcm[i] ** 2
    return Math.min(1, Math.sqrt(power / 960) * 12)
  }
}
