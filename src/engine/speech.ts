// Keep existing show voice IDs stable when selecting KittenTTS embeddings.
export const SCRIPT_VOICES = [
  'af_heart',
  'af_bella',
  'af_nicole',
  'bf_emma',
  'am_adam',
  'am_fenrir',
  'am_michael',
  'bm_lewis',
] as const

export type ScriptVoice = (typeof SCRIPT_VOICES)[number]
export type LegacyVoice = 'EN_F1' | 'EN_F2' | 'EN_M1'
export type TtsVoice = ScriptVoice | LegacyVoice

export type TtsStyle = string | Record<string, number>

export interface SpeechOptions {
  voice: TtsVoice
  style: TtsStyle
  speed?: number
  pitchSemitones?: number
  pitchRange?: number
  /** Stable per-character key so neural TTS can assign a unique timbre fingerprint. */
  characterKey?: string
  /** Use the selected speaker without timbre or prosody blending. */
  nativeVoice?: boolean
}

export interface SpeechLine {
  text: string
  options: SpeechOptions
}

const UNITS = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
  'eighteen', 'nineteen',
]
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

function numberWords(n: number): string {
  if (n < 20) return UNITS[n]
  const step = n < 100 ? 10 : 100
  const prefix = step === 10 ? TENS[Math.floor(n / 10)] : UNITS[Math.floor(n / 100)] + ' hundred'
  return n % step ? prefix + ' ' + numberWords(n % step) : prefix
}

export function speechParts(text: string): string[] {
  const normalized = text
    .replace(/[’‘]/g, "'")
    .replace(/\.{3,}/g, '…')
    .replace(/(\d{1,2}):(\d\d)\b/g, (_, hour, minute) =>
      hour + ' ' + (minute === '00' ? "o'clock" : Number(minute) < 10 ? 'oh ' + Number(minute) : minute),
    )
    .replace(/\d+/g, (digits) =>
      digits.length > 3 || digits.startsWith('0')
        ? Array.from(digits, (d) => UNITS[Number(d)]).join(' ')
        : numberWords(Number(digits)),
    )
  return normalized.match(/[A-Za-z]+(?:'[A-Za-z]+)*|[,.;:?!—…]/g) ?? []
}
