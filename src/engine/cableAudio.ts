import { playRambutanBootChime } from './rambutanBoot'
// Zero-allocation WebAudio CRT broadcast synthesizer:
// - 85 ms white-noise static burst + 58.27 Hz Bb1 CRT degauss thump on channel surf
// - KittenTTS Nano 24 kHz neural spoken dialogue routed through a 340 Hz - 3.3 kHz CRT cabinet speaker chain
// - Exposes live zero-alloc mouth energy in [0, 1] for 24 FPS / 12 FPS puppet jaw hinges

import { record } from './afterHours/score.ts'
import type { SpeechLine, SpeechOptions } from './speech'

export type VoiceProfileId =
  'anchor' | 'rambutan' | 'bob' | 'clerk' | 'chopper' | 'pitchman' | 'uhf'

interface VoiceProfile {
  baseHz: number
  pitchRangeHz: number
  syllableRateHz: number
  f1Base: number
  f2Base: number
  ttsPitch: number
  ttsRate: number
}

const PROFILES: Record<VoiceProfileId, VoiceProfile> = {
  anchor: {
    baseHz: 118,
    pitchRangeHz: 14,
    syllableRateHz: 7.4,
    f1Base: 520,
    f2Base: 1480,
    ttsPitch: 0.94,
    ttsRate: 1.06,
  },
  rambutan: {
    baseHz: 238,
    pitchRangeHz: 32,
    syllableRateHz: 10.5,
    f1Base: 680,
    f2Base: 2150,
    ttsPitch: 1.12,
    ttsRate: 1.18,
  },
  bob: {
    baseHz: 104,
    pitchRangeHz: 7,
    syllableRateHz: 5.6,
    f1Base: 430,
    f2Base: 1120,
    ttsPitch: 0.87,
    ttsRate: 0.92,
  },
  clerk: {
    baseHz: 142,
    pitchRangeHz: 5,
    syllableRateHz: 5.1,
    f1Base: 470,
    f2Base: 1290,
    ttsPitch: 0.97,
    ttsRate: 0.84,
  },
  chopper: {
    baseHz: 196,
    pitchRangeHz: 27,
    syllableRateHz: 11.4,
    f1Base: 710,
    f2Base: 1960,
    ttsPitch: 1.07,
    ttsRate: 1.28,
  },
  pitchman: {
    baseHz: 168,
    pitchRangeHz: 26,
    syllableRateHz: 12.2,
    f1Base: 640,
    f2Base: 1890,
    ttsPitch: 1.05,
    ttsRate: 1.34,
  },
  uhf: {
    baseHz: 82,
    pitchRangeHz: 12,
    syllableRateHz: 4.2,
    f1Base: 380,
    f2Base: 980,
    ttsPitch: 0.82,
    ttsRate: 0.82,
  },
}

const SPEECH_PROFILES: Record<VoiceProfileId, SpeechOptions> = {
  anchor: { voice: 'am_michael', style: 'loud', speed: 1.03, pitchSemitones: 0.0, pitchRange: 0.55 },
  rambutan: { voice: 'af_bella', style: 'excited', speed: 1.06, pitchSemitones: 1.5, pitchRange: 0.6 },
  bob: { voice: 'bm_lewis', style: 'tired', speed: 0.95, pitchSemitones: -1.5, pitchRange: 0.48 },
  clerk: { voice: 'af_heart', style: 'tender', speed: 0.94, pitchSemitones: -0.5, pitchRange: 0.58 },
  chopper: { voice: 'af_nicole', style: 'angry', speed: 1.08, pitchSemitones: 1.0, pitchRange: 0.56 },
  pitchman: { voice: 'am_adam', style: 'happy', speed: 1.06, pitchSemitones: 0.5, pitchRange: 0.54 },
  uhf: { voice: 'am_fenrir', style: 'whisper', speed: 0.93, pitchSemitones: -2.0, pitchRange: 0.5 },
}

class CableAudioEngine {
  private ctx: AudioContext | null = null
  private speakerIn: GainNode | null = null
  private noiseBuf: AudioBuffer | null = null
  private enabled = false
  // True once the viewer's first click or tap has been used as the audio consent gesture.
  gestureSeen = false
  private effects = new Set<AudioScheduledSourceNode>()
  private worker?: Worker
  private cue = 0
  private retryVoiceAfter = 0
  private pendingSince = 0
  private delivery: 'muted' | 'pending' | 'playing' | 'finished' = 'muted'
  private voiceSource?: AudioBufferSourceNode
  private voiceStart = 0
  private startFraction = 0

  private currentLineKey = ''
  private lineText = ''
  private lineStartSec = 0
  private lineDurationSec = 2.4
  private beatIndex = -1
  private activeProfile: VoiceProfileId = 'anchor'
  private voiceOverride?: SpeechOptions
  private nextSyllableTime = 0
  private syllableIndex = 0
  private mouthEnv = 0

  isEnabled(): boolean {
    return this.enabled
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    try {
      const nav = navigator as Navigator & { audioSession?: { type: string } }
      if (nav.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback'
      }
    } catch {
      // Optional iOS 17+ audioSession hint so hardware ringer switch does not mute TV audio.
    }
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return null
      const ctx = new Ctor()
      this.ctx = ctx

      // Cheap 32-inch CRT plastic cabinet speaker chain (340 Hz HPF -> 3.3 kHz LPF -> master)
      const hpf = ctx.createBiquadFilter()
      hpf.type = 'highpass'
      hpf.frequency.value = 340
      hpf.Q.value = 0.85

      const peak = ctx.createBiquadFilter()
      peak.type = 'peaking'
      peak.frequency.value = 1350
      peak.Q.value = 1.4
      peak.gain.value = 4.5

      const lpf = ctx.createBiquadFilter()
      lpf.type = 'lowpass'
      lpf.frequency.value = 3300
      lpf.Q.value = 0.9

      const musicGain = ctx.createGain()
      musicGain.gain.value = 0.14

      const master = ctx.createGain()
      master.gain.value = 0.24

      hpf.connect(peak)
      peak.connect(lpf)
      musicGain.connect(lpf)
      lpf.connect(master)
      master.connect(ctx.destination)
      this.musicBus = musicGain
      this.speakerIn = hpf

      // Pre-allocate 0.35s white-noise static buffer once
      const len = Math.floor(ctx.sampleRate * 0.35)
      const buf = ctx.createBuffer(1, len, ctx.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.85
      }
      this.noiseBuf = buf
    }
    // iOS Safari reports 'interrupted' as well as 'suspended' after audio session interruptions.
    if ((this.ctx.state as string) !== 'running' && (this.ctx.state as string) !== 'closed') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  private musicBus?: AudioNode
  private tape?: AudioBufferSourceNode
  private station = -1
  private scoreSpeed = 1

  stopScore() {
    this.tape?.stop()
    this.tape = undefined
    this.station = -1
    this.scoreSpeed = 1
  }

  score(id: number, bpm: number, t: number, speed: number) {
    if (!this.enabled || !this.ctx || !this.musicBus) return
    if (this.station === id && this.scoreSpeed !== speed && this.tape) {
      this.tape.playbackRate.value = speed
      this.scoreSpeed = speed
      return
    }
    if (this.station === id) return
    this.stopScore()
    this.station = id
    this.scoreSpeed = speed
    if (id === 113) return
    const tape = this.ctx.createBufferSource()
    tape.buffer = record(this.ctx, id, bpm)
    tape.playbackRate.value = speed
    tape.loop = true
    tape.connect(this.musicBus)
    tape.start(0, t % tape.buffer.duration)
    this.tape = tape
  }

  // Include future notes in the console boot jingle when changing channels or muting.
  private schedule(source: AudioScheduledSourceNode, start: number, end: number) {
    this.effects.add(source)
    source.onended = () => this.effects.delete(source)
    source.start(start)
    source.stop(end)
  }

  stopBroadcast() {
    this.stopScore()
    this.stopDialogue()
    this.beatIndex = -1
    for (const source of this.effects) source.stop()
    this.effects.clear()
  }

  setEnabled(next: boolean): boolean {
    this.stopBroadcast()
    this.enabled = next
    if (next) {
      this.ensureContext()
      this.retryVoiceAfter = 0
      try {
        this.ensureWorker()?.postMessage({ warmup: true })
      } catch (err) {
        console.warn('[cableAudio] KittenTTS warmup unavailable', err)
        this.fallbackToCaptions()
      }
      this.playChannelClick()
    }
    return this.enabled
  }

  // Each impact excites a new note. Use the music bus so the low strings
  // survive the cabinet's speech high-pass filter.
  playHarp(hz: number, x: number, strength: number) {
    const ctx = this.ctx
    if (!this.enabled || !ctx || !this.musicBus) return
    const t = ctx.currentTime
    const pan = ctx.createStereoPanner()
    pan.pan.value = (x - 160) / 240
    pan.connect(this.musicBus)

    // A soft fundamental, an octave and a brief, slightly sharp glass partial.
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator()
      const envelope = ctx.createGain()
      const end = t + (i === 0 ? 1.45 : i === 1 ? 0.7 : 0.23)
      const gain = strength * (i === 0 ? 0.76 : i === 1 ? 0.24 : 0.13)
      osc.frequency.value = hz * (i === 0 ? 1 : i === 1 ? 2 : 3.012)
      envelope.gain.setValueAtTime(0, t)
      envelope.gain.linearRampToValueAtTime(gain, t + 0.005)
      envelope.gain.exponentialRampToValueAtTime(0.0001, end)
      osc.connect(envelope).connect(pan)
      this.schedule(osc, t, end)
    }
  }

  playButtonTactile(down = true): void {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (!ctx || !this.speakerIn) return

    const t0 = ctx.currentTime
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(down ? 1420 : 980, t0)
    osc.frequency.exponentialRampToValueAtTime(down ? 420 : 620, t0 + 0.018)
    g.gain.setValueAtTime(0.22, t0)
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.02)
    osc.connect(g)
    g.connect(ctx.destination)
    this.schedule(osc, t0, t0 + 0.022)
  }

  playChannelClick(): void {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (!ctx || !this.speakerIn || !this.noiseBuf) return

    const t0 = ctx.currentTime

    // 1. 90 ms UHF static burst
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuf
    const ng = ctx.createGain()
    ng.gain.setValueAtTime(0.38, t0)
    ng.gain.exponentialRampToValueAtTime(0.005, t0 + 0.095)
    src.connect(ng)
    ng.connect(this.speakerIn)
    this.schedule(src, t0, t0 + 0.1)

    // 2. 58.27 Hz Bb1 CRT coil thump
    const thump = ctx.createOscillator()
    const tg = ctx.createGain()
    thump.type = 'sine'
    thump.frequency.setValueAtTime(116.54, t0)
    thump.frequency.exponentialRampToValueAtTime(58.27, t0 + 0.11)
    tg.gain.setValueAtTime(0.28, t0)
    tg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12)
    thump.connect(tg)
    tg.connect(ctx.destination)
    this.schedule(thump, t0, t0 + 0.125)
  }

  playConsoleColdBoot(): void {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (ctx) playRambutanBootChime(ctx, (osc, start, end) => this.schedule(osc, start, end))
  }

  playArcadeLaser(): void {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (!ctx || !this.speakerIn) return
    const t0 = ctx.currentTime
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(980, t0)
    osc.frequency.exponentialRampToValueAtTime(210, t0 + 0.075)
    g.gain.setValueAtTime(0.22, t0)
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.08)
    osc.connect(g)
    g.connect(this.speakerIn)
    this.schedule(osc, t0, t0 + 0.085)
  }

  playArcadeBonk(): void {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (!ctx || !this.speakerIn) return
    const t0 = ctx.currentTime
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(320, t0)
    osc.frequency.exponentialRampToValueAtTime(840, t0 + 0.09)
    g.gain.setValueAtTime(0.32, t0)
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.1)
    osc.connect(g)
    g.connect(this.speakerIn)
    this.schedule(osc, t0, t0 + 0.105)
  }

  // -63 cents flat of Bb1 (58.27 * 2^(-63/1200) = 56.19 Hz) beating against 60 Hz AC mains ballast!
  playWardFridgeBallast(durSec = 0.55): void {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (!ctx) return
    const t0 = ctx.currentTime
    const master = ctx.createGain()
    master.gain.setValueAtTime(0.001, t0)
    master.gain.linearRampToValueAtTime(0.11, t0 + 0.04)
    master.gain.exponentialRampToValueAtTime(0.001, t0 + durSec)
    master.connect(ctx.destination)

    for (const freq of [56.19, 60.0]) {
      const osc = ctx.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(freq, t0)
      const lpf = ctx.createBiquadFilter()
      lpf.type = 'lowpass'
      lpf.frequency.value = 195
      osc.connect(lpf)
      lpf.connect(master)
      this.schedule(osc, t0, t0 + durSec + 0.02)
    }
  }

  playRpgCritBonk(): void {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (!ctx || !this.speakerIn) return
    const t0 = ctx.currentTime
    const notes = [523.25, 659.25, 783.99, 1046.5]
    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(notes[i], t0 + i * 0.035)
      g.gain.setValueAtTime(0.24, t0 + i * 0.035)
      g.gain.exponentialRampToValueAtTime(0.001, t0 + i * 0.035 + 0.09)
      osc.connect(g)
      g.connect(this.speakerIn)
      this.schedule(osc, t0 + i * 0.035, t0 + i * 0.035 + 0.1)
    }
  }

  playPendulumCrack(): void {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (!ctx) return
    const t0 = ctx.currentTime
    for (const freq of [587.33, 880.0, 1174.66, 1760.0]) {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, t0)
      g.gain.setValueAtTime(0.12, t0)
      g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.42)
      osc.connect(g)
      g.connect(ctx.destination)
      this.schedule(osc, t0, t0 + 0.44)
    }
  }

  // Start on the station's current line. Allow the voice to run over its slot
  // without cutting it off or skipping the next caption to catch up.
  dialogueBeat(nowSec: number, seconds: number, silent: boolean): number {
    const scheduled = Math.floor(nowSec / seconds)
    if (silent || !this.enabled) return scheduled
    const elapsed = nowSec - this.lineStartSec
    if (this.beatIndex < 0 || elapsed < 0) {
      this.beatIndex = scheduled
    } else if (this.currentLineKey && elapsed >= seconds) {
      // Match the puppet show's timeout if the worker never responds.
      if (this.delivery === 'finished' || this.delivery === 'muted' || elapsed >= 12) {
        this.beatIndex++
      }
    }
    return this.beatIndex
  }

  dialogueElapsed(nowSec: number): number {
    return nowSec - this.lineStartSec
  }

  // Zero-alloc per-tick driver called from the 24 Hz / 12 Hz broadcast clock
  stepDialogue(
    lineKey: string,
    text: string,
    profileId: VoiceProfileId,
    nowSec: number,
    silent = false,
    voiceOverride?: SpeechOptions,
    startFraction = 0,
    following?: SpeechLine[],
    measuredSeconds?: number,
  ): number {
    if (silent || !text) {
      this.mouthEnv *= 0.55
      return this.mouthEnv
    }

    if (lineKey !== this.currentLineKey) {
      this.stopDialogue()
      this.currentLineKey = lineKey
      this.lineText = text
      this.startFraction = startFraction
      this.activeProfile = profileId
      this.voiceOverride = voiceOverride
      const prof = PROFILES[profileId]
      this.lineDurationSec = measuredSeconds ?? Math.max(
        1.2,
        Math.min(4.4, text.length / (prof.syllableRateHz * 1.65)),
      )
      this.lineStartSec = nowSec - startFraction * this.lineDurationSec
      this.syllableIndex = 0
      this.nextSyllableTime = nowSec
      if (this.enabled && performance.now() >= this.retryVoiceAfter) {
        this.pendingSince = nowSec
        this.requestVoice(text, profileId, following)
      }
    }

    // A stalled download must not freeze the entire broadcast.
    if (this.delivery === 'pending' && nowSec - this.pendingSince > 15) this.fallbackToCaptions()

    // Sample the current KittenTTS 24 kHz voice so puppet jaws articulate up and down per syllable.
    if (this.voiceSource?.buffer && this.ctx) {
      const buffer = this.voiceSource.buffer
      const samples = buffer.getChannelData(0)
      const rate = this.voiceSource.playbackRate.value
      const win = 480 // ~20 ms window so consonants & syllable dips close cleanly
      const i = Math.max(
        0,
        Math.floor((this.ctx.currentTime - this.voiceStart) * buffer.sampleRate * rate),
      )
      const end = Math.min(samples.length, i + win)
      const count = Math.max(1, end - i)
      let energy = 0
      for (let j = i; j < end; j++) energy += samples[j] * samples[j]
      const rms = Math.sqrt(energy / count)
      const gated = Math.max(0, (rms - 0.025) * 4.6)
      return Math.min(1, Math.pow(gated, 1.15))
    }
    if (this.delivery === 'pending' || this.delivery === 'finished') return 0
    const elapsed = nowSec - this.lineStartSec
    if (elapsed > this.lineDurationSec) {
      this.mouthEnv *= 0.35
      return this.mouthEnv
    }

    // Muted syllable cadence: crisp open/close wave per syllable instead of holding the jaw wide open.
    const prof = PROFILES[this.activeProfile]
    const period = 1 / prof.syllableRateHz
    if (nowSec >= this.nextSyllableTime) {
      const charIdx = (this.syllableIndex * 3) % this.lineText.length
      const ch = this.lineText.charCodeAt(charIdx)
      const isSpace = ch === 32 || ch === 44 || ch === 46
      this.syllableIndex++
      this.nextSyllableTime = nowSec + period * (isSpace ? 1.15 : 0.95)
      const hash = ((ch * 1103515245 + this.syllableIndex * 12345) >>> 16) & 255
      this.mouthEnv = isSpace ? 0 : Math.min(1, 0.48 + (hash / 255) * 0.52)
    }
    const phase = Math.max(0, Math.min(1, (this.nextSyllableTime - nowSec) / period))
    // Raised-sine lobe: closes to 0 at start & end of every syllable, opens cleanly mid-syllable
    return this.mouthEnv * Math.sin(phase * Math.PI)
  }

  stopDialogue() {
    this.cue++
    this.currentLineKey = ''
    this.delivery = 'muted'
    this.mouthEnv = 0
    this.voiceSource?.stop()
    this.voiceSource?.disconnect()
    this.voiceSource = undefined
  }

  private fallbackToCaptions() {
    this.cue++ // Ignore a late response even if it arrives before the next line.
    this.delivery = 'muted'
    this.retryVoiceAfter = performance.now() + 30000
  }

  private ensureWorker(): Worker | undefined {
    if (this.worker) return this.worker
    const worker = new Worker(new URL('./kitten.worker.ts', import.meta.url), {
      type: 'module',
    })
    worker.onerror = (e) => {
      console.warn('[cableAudio] KittenTTS worker error:', e.message || e)
      worker.terminate()
      if (this.worker === worker) this.worker = undefined
      if (this.delivery === 'pending') this.fallbackToCaptions()
    }
    worker.onmessage = ({ data }) => {
      // A tune-away and back can reuse the same line key. Only the cue is unique.
      if (data.id !== this.cue) return
      if (data.error || !this.ctx || !this.speakerIn) {
        if (data.error) console.warn('[cableAudio] KittenTTS synthesis error:', data.error)
        this.fallbackToCaptions()
        return
      }
      if ((this.ctx.state as string) !== 'running' && (this.ctx.state as string) !== 'closed') {
        void this.ctx.resume()
      }
      const { samples, sampleRate, playbackRate, lowGainDb, highGainDb } = data
      const buffer = this.ctx.createBuffer(1, samples.length, sampleRate)
      const pcm = buffer.getChannelData(0)
      pcm.set(samples)
      const offset = buffer.duration * this.startFraction
      // The model can leave a click at the last sample. Taper the playback
      // copy at both ends, including seeks, without changing the measured length.
      const first = Math.floor(offset * sampleRate)
      const fade = Math.min(Math.round(sampleRate * 0.012), Math.floor((pcm.length - first) / 2))
      for (let i = 0; i < fade; i++) {
        const t = i / fade
        const gain = t * t * (3 - 2 * t)
        pcm[first + i] *= gain
        pcm[pcm.length - 1 - i] *= gain
      }
      const source = this.ctx.createBufferSource()
      source.buffer = buffer
      source.playbackRate.value = Math.max(0.72, Math.min(1.4, Number.isFinite(playbackRate) ? playbackRate : 1))
      // Lightweight per-character tone shaping (warm low shelf + bright/soft high shelf)
      const low = this.ctx.createBiquadFilter()
      low.type = 'lowshelf'
      low.frequency.value = 220
      low.gain.value = Number.isFinite(lowGainDb) ? lowGainDb : 0
      const high = this.ctx.createBiquadFilter()
      high.type = 'highshelf'
      high.frequency.value = 3200
      high.gain.value = Number.isFinite(highGainDb) ? highGainDb : 0
      source.connect(low)
      low.connect(high)
      high.connect(this.speakerIn)
      source.onended = () => {
        low.disconnect()
        high.disconnect()
        if (this.voiceSource !== source) return
        this.voiceSource = undefined
        this.delivery = 'finished'
      }
      this.delivery = 'playing'
      this.voiceSource = source
      this.voiceStart = this.ctx.currentTime - offset / source.playbackRate.value
      source.start(0, offset)
    }
    this.worker = worker
    return worker
  }

  private requestVoice(text: string, profile: VoiceProfileId, following?: SpeechLine[]) {
    try {
      const worker = this.ensureWorker()
      if (!worker) {
        this.fallbackToCaptions()
        return
      }
      this.delivery = 'pending'
      worker.postMessage({
        id: this.cue, following,
        text,
        options: this.voiceOverride ?? SPEECH_PROFILES[profile],
      })
    } catch (err) {
      console.warn('[cableAudio] Failed to dispatch KittenTTS request:', err)
      this.fallbackToCaptions()
    }
  }

  isVoicePending() {
    return this.delivery === 'pending'
  }

  dialogueProgress(now: number) {
    if (this.voiceSource?.buffer && this.ctx) {
      return Math.min(1, (this.ctx.currentTime - this.voiceStart) * this.voiceSource.playbackRate.value / this.voiceSource.buffer.duration)
    }
    if (this.delivery === 'pending') return this.startFraction
    if (this.delivery === 'finished') return 1
    return Math.min(1, (now - this.lineStartSec) / this.lineDurationSec)
  }

  isDialogueDone(lineKey: string, nowSec: number): boolean {
    if (this.currentLineKey !== lineKey) return false
    const elapsed = nowSec - this.lineStartSec
    if (this.delivery === 'muted') return elapsed >= this.lineDurationSec
    return this.delivery === 'finished'
  }
}

export const cableAudio = new CableAudioEngine()
