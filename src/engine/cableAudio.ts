import { playRambutanBootChime } from './rambutanBoot'
// Zero-allocation WebAudio CRT broadcast synthesizer:
// - 85 ms white-noise static burst + 58.27 Hz Bb1 CRT degauss thump on channel surf
// - Character-voiced 2-formant (F1/F2) syllable chatter routed through a 350 Hz - 3.2 kHz
//   boxy TV speaker filter, plus optional Web Speech API spoken dialogue
// - Exposes live zero-alloc getMouthOpen() in [0, 1] for 24 FPS / 12 FPS puppet jaw hinges

import { record } from './afterHours/score.ts'
import type { ParlandoOptions } from './parlandoTts'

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

const PARLANDO_PROFILES: Record<VoiceProfileId, ParlandoOptions> = {
  anchor: { voice: 'EN_M1', style: 'loud', speed: 1.05, pitchSemitones: 0.0, pitchRange: 0.55 },
  rambutan: { voice: 'EN_F2', style: 'excited', speed: 1.08, pitchSemitones: 1.5, pitchRange: 0.6 },
  bob: { voice: 'EN_M1', style: 'tired', speed: 0.92, pitchSemitones: -1.5, pitchRange: 0.48 },
  clerk: { voice: 'EN_F1', style: 'tender', speed: 0.9, pitchSemitones: -0.5, pitchRange: 0.58 },
  chopper: { voice: 'EN_F2', style: 'angry', speed: 1.18, pitchSemitones: 1.0, pitchRange: 0.56 },
  pitchman: { voice: 'EN_M1', style: 'happy', speed: 1.15, pitchSemitones: 0.5, pitchRange: 0.54 },
  uhf: { voice: 'EN_F1', style: 'whisper', speed: 0.85, pitchSemitones: -2.0, pitchRange: 0.5 },
}

export type VoiceMode = 'Parlando' | 'Browser' | 'Synth'

class CableAudioEngine {
  private ctx: AudioContext | null = null
  private speakerIn: GainNode | null = null
  private noiseBuf: AudioBuffer | null = null
  private enabled = false
  // True once the viewer's first click or tap has been used as the audio consent gesture.
  gestureSeen = false
  private voice: VoiceMode = 'Parlando'
  private effects = new Set<AudioScheduledSourceNode>()
  private worker?: Worker
  private cue = 0
  private delivery: 'synth' | 'pending' | 'playing' | 'finished' = 'synth'
  private speech?: SpeechSynthesisUtterance
  private voiceSource?: AudioBufferSourceNode
  private voiceStart = 0

  private currentLineKey = ''
  private lineText = ''
  private lineStartSec = 0
  private lineDurationSec = 2.4
  private beatIndex = -1
  private activeProfile: VoiceProfileId = 'anchor'
  private voiceOverride?: ParlandoOptions
  private nextSyllableTime = 0
  private syllableIndex = 0
  private mouthEnv = 0

  isEnabled(): boolean {
    return this.enabled
  }

  voiceMode() {
    return this.voice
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

  setEnabled(next: boolean, silentStart = false): boolean {
    this.stopBroadcast()
    this.enabled = next
    if (next) {
      this.ensureContext()
      if (!silentStart) this.playChannelClick()
    }
    return this.enabled
  }

  toggleVoiceMode(): VoiceMode {
    this.stopDialogue()
    this.voice =
      this.voice === 'Parlando' ? 'Browser' : this.voice === 'Browser' ? 'Synth' : 'Parlando'
    return this.voice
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
      // Match the puppet show's timeout if a speech provider never responds.
      if (this.delivery === 'finished' || this.delivery === 'synth' || elapsed >= 12) {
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
    voiceOverride?: ParlandoOptions,
  ): number {
    if (silent || !text) {
      this.mouthEnv *= 0.55
      return this.mouthEnv
    }

    if (lineKey !== this.currentLineKey) {
      this.stopDialogue()
      this.currentLineKey = lineKey
      this.lineText = text
      this.lineStartSec = nowSec
      this.activeProfile = profileId
      this.voiceOverride = voiceOverride
      const prof = PROFILES[profileId]
      this.lineDurationSec = Math.max(
        1.2,
        Math.min(4.4, text.length / (prof.syllableRateHz * 1.65)),
      )
      this.syllableIndex = 0
      this.nextSyllableTime = nowSec
      if (this.enabled && this.voice === 'Parlando') {
        this.requestVoice(text, profileId)
      } else if (this.enabled && this.voice === 'Browser' && window.speechSynthesis) {
        const speech = new SpeechSynthesisUtterance(text)
        speech.pitch = prof.ttsPitch
        speech.rate = prof.ttsRate
        speech.volume = 0.85
        this.speech = speech
        this.delivery = 'playing'
        speech.onend = () => {
          if (this.speech === speech) this.delivery = 'finished'
        }
        speech.onerror = () => {
          if (this.speech === speech) this.delivery = 'synth'
        }
        window.speechSynthesis.speak(speech)
      }
    }

    // Sample the current voice, so the puppets' jaws follow the actual performance.
    if (this.voiceSource?.buffer && this.ctx) {
      const buffer = this.voiceSource.buffer
      const samples = buffer.getChannelData(0)
      const i = Math.max(
        0,
        Math.floor((this.ctx.currentTime - this.voiceStart) * buffer.sampleRate),
      )
      const end = Math.min(samples.length, i + 960)
      let energy = 0
      for (let j = i; j < end; j++) energy += samples[j] * samples[j]
      return Math.min(1, Math.sqrt(energy / 960) * 12)
    }
    if (this.delivery === 'pending' || this.delivery === 'finished') return 0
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

        if (this.enabled && this.delivery === 'synth') {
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
    const f0 = prof.baseHz + (norm - 0.5) * prof.pitchRangeHz

    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(f0, t0)
    osc.frequency.linearRampToValueAtTime(f0 * (0.985 + norm * 0.03), t0 + durSec)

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

    this.schedule(osc, t0, t0 + durSec + 0.01)
  }

  stopDialogue() {
    this.cue++
    this.currentLineKey = ''
    this.delivery = 'synth'
    this.mouthEnv = 0
    if (this.speech) {
      this.speech = undefined
      window.speechSynthesis.cancel()
    }
    this.voiceSource?.stop()
    this.voiceSource?.disconnect()
    this.voiceSource = undefined
  }

  private requestVoice(text: string, profile: VoiceProfileId) {
    try {
      if (!this.worker) {
        this.worker = new Worker(new URL('./parlando.worker.ts', import.meta.url), {
          type: 'module',
        })
        this.worker.onerror = () => {
          this.worker?.terminate()
          this.worker = undefined
          if (this.delivery === 'pending') this.delivery = 'synth'
        }
        this.worker.onmessage = ({ data }) => {
          // A tune-away and back can reuse the same line key. Only the cue is unique.
          if (data.id !== this.cue) return
          if (data.error || !this.ctx || !this.speakerIn) {
            this.delivery = 'synth'
            return
          }
          const { samples, sampleRate } = data
          const buffer = this.ctx.createBuffer(1, samples.length, sampleRate)
          buffer.copyToChannel(samples, 0)
          const source = this.ctx.createBufferSource()
          source.buffer = buffer
          source.connect(this.speakerIn)
          source.onended = () => {
            if (this.voiceSource !== source) return
            this.voiceSource = undefined
            this.delivery = 'finished'
          }
          this.delivery = 'playing'
          this.voiceSource = source
          this.voiceStart = this.ctx.currentTime
          source.start()
        }
      }
      this.delivery = 'pending'
      this.worker.postMessage({ id: this.cue, text, options: this.voiceOverride ?? PARLANDO_PROFILES[profile] })
    } catch {
      this.delivery = 'synth'
    }
  }

  isDialogueDone(lineKey: string, nowSec: number): boolean {
    if (this.currentLineKey !== lineKey) return false
    const elapsed = nowSec - this.lineStartSec
    if (this.delivery === 'synth') return elapsed >= this.lineDurationSec
    return this.delivery === 'finished' && elapsed >= 0.4
  }
}

export const cableAudio = new CableAudioEngine()
