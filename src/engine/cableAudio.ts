// Zero-allocation WebAudio CRT broadcast synthesizer:
// - 85 ms white-noise static burst + 58.27 Hz Bb1 CRT degauss thump on channel surf
// - Character-voiced 2-formant (F1/F2) syllable chatter routed through a 350 Hz - 3.2 kHz
//   boxy TV speaker filter, plus optional Web Speech API spoken dialogue
// - Exposes live zero-alloc getMouthOpen() in [0, 1] for 24 FPS / 12 FPS puppet jaw hinges

import { WardSpeech } from './wardSpeech'
import { record } from './afterHours/score'

export type VoiceMode = 'synth' | 'browser' | 'parlando'
export type VoiceProfileId = 'anchor' | 'rambutan' | 'bob' | 'clod' | 'chopper' | 'pitchman' | 'uhf'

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
    pitchRangeHz: 34,
    syllableRateHz: 7.4,
    f1Base: 520,
    f2Base: 1480,
    ttsPitch: 0.82,
    ttsRate: 1.06,
  },
  rambutan: {
    baseHz: 238,
    pitchRangeHz: 86,
    syllableRateHz: 10.5,
    f1Base: 680,
    f2Base: 2150,
    ttsPitch: 1.32,
    ttsRate: 1.18,
  },
  bob: {
    baseHz: 104,
    pitchRangeHz: 12,
    syllableRateHz: 5.6,
    f1Base: 430,
    f2Base: 1120,
    ttsPitch: 0.65,
    ttsRate: 0.92,
  },
  clod: {
    baseHz: 142,
    pitchRangeHz: 8,
    syllableRateHz: 5.1,
    f1Base: 470,
    f2Base: 1290,
    ttsPitch: 0.92,
    ttsRate: 0.84,
  },
  chopper: {
    baseHz: 196,
    pitchRangeHz: 78,
    syllableRateHz: 11.4,
    f1Base: 710,
    f2Base: 1960,
    ttsPitch: 1.18,
    ttsRate: 1.28,
  },
  pitchman: {
    baseHz: 168,
    pitchRangeHz: 95,
    syllableRateHz: 12.2,
    f1Base: 640,
    f2Base: 1890,
    ttsPitch: 1.22,
    ttsRate: 1.34,
  },
  uhf: {
    baseHz: 82,
    pitchRangeHz: 46,
    syllableRateHz: 4.2,
    f1Base: 380,
    f2Base: 980,
    ttsPitch: 0.55,
    ttsRate: 0.82,
  },
}

class CableAudioEngine {
  private ctx: AudioContext | null = null
  private speakerIn: GainNode | null = null
  private noiseBuf: AudioBuffer | null = null
  private enabled = false
  private ward = new WardSpeech()
  private voice: VoiceMode = typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('voice') === 'parlando' ? 'parlando' : 'synth'
  private get useWebSpeech() { return this.voice === 'browser' }
  voiceMode() { return this.voice }
  stopWard() { this.ward.stop() }

  primeWard(lines: readonly {text:string}[], beat:number) {
    if (this.enabled && this.voice === 'parlando') this.ward.prime(lines, beat)
  }

  stepWard(key:string, text:string, beat:number, now:number, offset:number, silent:boolean) {
    if (!silent && this.enabled && this.voice === 'parlando' && this.ctx && this.speakerIn) {
      const mouth = this.ward.step(this.ctx, this.speakerIn, key, text, beat, offset)
      if (mouth !== undefined) return mouth
    }
    return this.stepDialogue(key, text, beat === 1 || beat === 2 ? 'clod' : 'rambutan', now, silent)
  }

  private currentLineKey = ''
  private lineText = ''
  private lineStartSec = 0
  private lineDurationSec = 2.4
  private activeProfile: VoiceProfileId = 'anchor'
  private nextSyllableTime = 0
  private syllableIndex = 0
  private mouthEnv = 0
  private webSpeechActive = false

  isEnabled(): boolean {
    return this.enabled
  }

  isSpeechMode(): boolean {
    return this.useWebSpeech
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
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
    if (this.ctx.state === 'suspended') {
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

  setEnabled(next: boolean, silentStart = false): boolean {
    if (!next) { this.stopScore(); this.ward.stop() }
    this.enabled = next
    if (next) {
      this.ensureContext()
      if (!silentStart) this.playChannelClick()
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    return this.enabled
  }

  toggleEnabled(): boolean {
    return this.setEnabled(!this.enabled)
  }

  toggleVoiceMode(onWard = false): VoiceMode {
    this.ward.reset()
    this.voice = this.voice === 'browser' ? (onWard ? 'parlando' : 'synth')
      : this.voice === 'parlando' && onWard ? 'synth' : 'browser'
    if (!this.useWebSpeech && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    this.currentLineKey = ''
    this.webSpeechActive = false
    return this.voice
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
    osc.start(t0)
    osc.stop(t0 + 0.022)
  }

  playChannelClick(): void {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (!ctx || !this.speakerIn || !this.noiseBuf) return

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }

    const t0 = ctx.currentTime

    // 1. 90 ms UHF static burst
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuf
    const ng = ctx.createGain()
    ng.gain.setValueAtTime(0.38, t0)
    ng.gain.exponentialRampToValueAtTime(0.005, t0 + 0.095)
    src.connect(ng)
    ng.connect(this.speakerIn)
    src.start(t0)
    src.stop(t0 + 0.1)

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
    thump.start(t0)
    thump.stop(t0 + 0.125)
  }

  // Sakamoto / Dreamcast Cold-Boot Synth ported from ../Ant2/cartridges/BootMangosteen.jsx:
  // Act 1 (0.00-2.28s): 58.27 Hz Bb1 hum -> D3 + 8 rising quartal glass bells ("dadabing ssshiiing")
  // Act 2 (2.28-2.45s): 170ms cold-air vacuum silence
  // Act 3 (2.45-3.35s): Turgid membrane pop + D1 sub-drop + warm Dmaj9(#11) lock ("ZOP!")
  playConsoleColdBoot(): void {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (!ctx) return

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }

    const now = ctx.currentTime + 0.015
    const master = ctx.createGain()
    master.gain.setValueAtTime(0.28, now)
    master.connect(ctx.destination)

    const buildDur = 2.28
    const sealOsc = ctx.createOscillator()
    const sealFilter = ctx.createBiquadFilter()
    const sealGain = ctx.createGain()
    sealOsc.type = 'triangle'
    sealOsc.frequency.setValueAtTime(58.27, now)
    sealOsc.frequency.exponentialRampToValueAtTime(146.83, now + buildDur)
    sealFilter.type = 'lowpass'
    sealFilter.Q.setValueAtTime(5.5, now)
    sealFilter.frequency.setValueAtTime(160, now)
    sealFilter.frequency.exponentialRampToValueAtTime(1800, now + buildDur)
    sealGain.gain.setValueAtTime(0.0001, now)
    sealGain.gain.linearRampToValueAtTime(0.22, now + 0.25)
    sealGain.gain.setValueAtTime(0.22, now + buildDur - 0.03)
    sealGain.gain.exponentialRampToValueAtTime(0.0001, now + buildDur)
    sealOsc.connect(sealFilter)
    sealFilter.connect(sealGain)
    sealGain.connect(master)
    sealOsc.start(now)
    sealOsc.stop(now + buildDur + 0.02)

    const bellNotes = [220.0, 293.66, 392.0, 440.0, 587.33, 659.25, 739.99, 880.0]
    for (let i = 0; i < bellNotes.length; i++) {
      const freq = bellNotes[i]
      const u = i / bellNotes.length
      const t0 = now + 0.14 + u * 1.92
      const dur = Math.max(0.08, 2.29 - (0.14 + u * 1.92))

      const crick = ctx.createOscillator()
      const crickFilt = ctx.createBiquadFilter()
      const crickGain = ctx.createGain()
      crick.type = 'sawtooth'
      crick.frequency.setValueAtTime(1200 + i * 240, t0)
      crick.frequency.exponentialRampToValueAtTime(280, t0 + 0.028)
      crickFilt.type = 'bandpass'
      crickFilt.Q.setValueAtTime(9.0, t0)
      crickFilt.frequency.setValueAtTime(1650 + i * 180, t0)
      crickGain.gain.setValueAtTime(0.11, t0)
      crickGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.03)
      crick.connect(crickFilt)
      crickFilt.connect(crickGain)
      crickGain.connect(master)
      crick.start(t0)
      crick.stop(t0 + 0.035)

      for (let pIdx = 0; pIdx < 2; pIdx++) {
        const ratio = pIdx === 0 ? 1.0 : 3.0
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        osc.type = pIdx === 0 ? 'sine' : 'triangle'
        osc.frequency.setValueAtTime(freq * ratio, t0)
        g.gain.setValueAtTime(0.0001, t0)
        g.gain.linearRampToValueAtTime(pIdx === 0 ? 0.12 : 0.035, t0 + 0.008)
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
        osc.connect(g)
        g.connect(master)
        osc.start(t0)
        osc.stop(t0 + dur + 0.01)
      }
    }

    const tLock = now + 2.45
    const lockDur = 0.92
    const popOsc = ctx.createOscillator()
    const popGain = ctx.createGain()
    popOsc.type = 'sine'
    popOsc.frequency.setValueAtTime(1480, tLock)
    popOsc.frequency.exponentialRampToValueAtTime(195, tLock + 0.042)
    popGain.gain.setValueAtTime(0.36, tLock)
    popGain.gain.exponentialRampToValueAtTime(0.0001, tLock + 0.05)
    popOsc.connect(popGain)
    popGain.connect(master)
    popOsc.start(tLock)
    popOsc.stop(tLock + 0.06)

    const subOsc = ctx.createOscillator()
    const subGain = ctx.createGain()
    subOsc.type = 'sine'
    subOsc.frequency.setValueAtTime(110.0, tLock)
    subOsc.frequency.exponentialRampToValueAtTime(36.71, tLock + 0.45)
    subGain.gain.setValueAtTime(0.45, tLock)
    subGain.gain.exponentialRampToValueAtTime(0.0001, tLock + 0.65)
    subOsc.connect(subGain)
    subGain.connect(master)
    subOsc.start(tLock)
    subOsc.stop(tLock + 0.68)

    const lockChord = [146.83, 220.0, 329.63, 369.99, 415.3, 554.37, 659.25, 880.0]
    for (let idx = 0; idx < lockChord.length; idx++) {
      const freq = lockChord[idx]
      const osc = ctx.createOscillator()
      const filt = ctx.createBiquadFilter()
      const g = ctx.createGain()
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine'
      osc.frequency.setValueAtTime(freq * 0.997, tLock)
      osc.frequency.exponentialRampToValueAtTime(freq, tLock + 0.03)
      osc.detune.setValueAtTime((idx - 3.5) * 4.0, tLock)
      filt.type = 'lowpass'
      filt.Q.setValueAtTime(3.2, tLock)
      filt.frequency.setValueAtTime(6800, tLock)
      filt.frequency.exponentialRampToValueAtTime(2400, tLock + lockDur)
      g.gain.setValueAtTime(0.0001, tLock)
      g.gain.linearRampToValueAtTime(0.14 / Math.sqrt(idx + 1), tLock + 0.015)
      g.gain.exponentialRampToValueAtTime(0.0001, tLock + lockDur)
      osc.connect(filt)
      filt.connect(g)
      g.connect(master)
      osc.start(tLock)
      osc.stop(tLock + lockDur + 0.02)
    }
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
    osc.start(t0)
    osc.stop(t0 + 0.085)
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
    osc.start(t0)
    osc.stop(t0 + 0.105)
  }

  // B-flat 1, 63 cents flat, beating against 60 Hz mains. CH 66 pulses
  // this pair. CH 09 keeps it underneath the dialogue until the tuner leaves.
  playWardFridgeBallast(durSec = 0.55): void {
    this.wardBallast(0.11, durSec)
  }

  startCarefakerHum(): (() => void) | undefined {
    return this.wardBallast(0.0035)
  }

  private wardBallast(level: number, duration?: number): (() => void) | undefined {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (!ctx) return
    const t0 = ctx.currentTime
    const master = ctx.createGain()
    master.gain.setValueAtTime(0.0001, t0)
    master.gain.linearRampToValueAtTime(level, t0 + 0.04)
    master.connect(ctx.destination)
    const oscillators = [440 * 2 ** ((34 - 69 - 0.63) / 12), 60].map(freq => {
      const osc = ctx.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(freq, t0)
      const lpf = ctx.createBiquadFilter()
      lpf.type = 'lowpass'
      lpf.frequency.value = 195
      osc.connect(lpf)
      lpf.connect(master)
      osc.start(t0)
      return osc
    })
    if (duration !== undefined) {
      master.gain.exponentialRampToValueAtTime(0.001, t0 + duration)
      for (const osc of oscillators) osc.stop(t0 + duration + 0.02)
      return
    }
    return () => {
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setTargetAtTime(0, now, 0.007)
      for (const osc of oscillators) osc.stop(now + 0.04)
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
      osc.start(t0 + i * 0.035)
      osc.stop(t0 + i * 0.035 + 0.1)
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
      osc.start(t0)
      osc.stop(t0 + 0.44)
    }
  }

  // Zero-alloc per-tick driver called from the 24 Hz / 12 Hz broadcast clock
  stepDialogue(
    lineKey: string,
    text: string,
    profileId: VoiceProfileId,
    nowSec: number,
    silent = false,
  ): number {
    if (silent || !text) {
      this.mouthEnv *= 0.55
      return this.mouthEnv
    }

    if (lineKey !== this.currentLineKey) {
      this.currentLineKey = lineKey
      this.lineText = text
      this.lineStartSec = nowSec
      this.activeProfile = profileId
      const prof = PROFILES[profileId]
      this.lineDurationSec = Math.max(
        1.2,
        Math.min(4.4, text.length / (prof.syllableRateHz * 1.65)),
      )
      this.syllableIndex = 0
      this.nextSyllableTime = nowSec

      if (
        this.enabled &&
        this.useWebSpeech &&
        typeof window !== 'undefined' &&
        'speechSynthesis' in window
      ) {
        window.speechSynthesis.cancel()
        const u = new SpeechSynthesisUtterance(text)
        u.pitch = prof.ttsPitch
        u.rate = prof.ttsRate
        u.volume = 0.85
        this.webSpeechActive = true
        u.onend = () => {
          if (this.currentLineKey === lineKey) this.webSpeechActive = false
        }
        u.onerror = () => {
          if (this.currentLineKey === lineKey) this.webSpeechActive = false
        }
        window.speechSynthesis.speak(u)
      }
    }

    const elapsed = nowSec - this.lineStartSec
    if (elapsed > this.lineDurationSec) {
      this.mouthEnv *= 0.45
      return this.mouthEnv
    }

    const prof = PROFILES[this.activeProfile]
    const period = 1 / prof.syllableRateHz

    if (nowSec >= this.nextSyllableTime) {
      const charIdx = (this.syllableIndex * 3) % this.lineText.length
      const ch = this.lineText.charCodeAt(charIdx)
      const isSpace = ch === 32 || ch === 44 || ch === 46
      this.syllableIndex++
      this.nextSyllableTime = nowSec + period * (isSpace ? 1.35 : 0.92)

      if (isSpace) {
        this.mouthEnv = 0.08
      } else {
        const hash = ((ch * 1103515245 + this.syllableIndex * 12345) >>> 16) & 255
        const emph = ch >= 65 && ch <= 90 ? 1.25 : 1.0
        this.mouthEnv = Math.min(1.0, (0.38 + (hash / 255) * 0.58) * emph)

        if (this.enabled && !this.useWebSpeech) {
          this.triggerFormantGrain(prof, hash, emph, period * 0.82)
        }
      }
    } else {
      // Smooth jaw closure between syllables
      this.mouthEnv *= 0.76
    }

    return this.mouthEnv
  }

  private triggerFormantGrain(
    prof: VoiceProfile,
    hash: number,
    emph: number,
    durSec: number,
  ): void {
    const ctx = this.ctx
    if (!ctx || ctx.state !== 'running' || !this.speakerIn) return

    const t0 = ctx.currentTime
    const norm = hash / 255
    const f0 = prof.baseHz + (norm - 0.35) * prof.pitchRangeHz * emph

    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(Math.max(55, f0), t0)
    osc.frequency.linearRampToValueAtTime(Math.max(52, f0 * (0.94 + norm * 0.14)), t0 + durSec)

    const f1 = ctx.createBiquadFilter()
    f1.type = 'bandpass'
    f1.frequency.setValueAtTime(prof.f1Base + (hash & 15) * 24, t0)
    f1.Q.value = 4.2

    const g = ctx.createGain()
    const peak = Math.min(0.42, 0.22 * emph)
    g.gain.setValueAtTime(0.002, t0)
    g.gain.linearRampToValueAtTime(peak, t0 + 0.012)
    g.gain.exponentialRampToValueAtTime(0.002, t0 + durSec)

    osc.connect(f1)
    f1.connect(g)
    g.connect(this.speakerIn)

    osc.start(t0)
    osc.stop(t0 + durSec + 0.01)
  }

  isDialogueDone(lineKey: string, nowSec: number): boolean {
    if (this.currentLineKey !== lineKey) return false
    const elapsed = nowSec - this.lineStartSec
    if (
      this.enabled &&
      this.useWebSpeech &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      return !this.webSpeechActive && elapsed >= 0.4
    }
    return elapsed >= this.lineDurationSec
  }
}

export const cableAudio = new CableAudioEngine()
