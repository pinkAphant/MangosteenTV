// Parlando's ONNX pitch_shift is added to ln(F0). An octave doubles F0.
export function logPitchShift(semitones: number): number {
  return (semitones * Math.LN2) / 12
}

const units = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
  'eighteen', 'nineteen',
]
const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

function numberWords(n: number): string {
  if (n < 20) return units[n]
  const step = n < 100 ? 10 : 100
  const prefix = step === 10 ? tens[Math.floor(n / 10)] : units[Math.floor(n / 100)] + ' hundred'
  return n % step ? prefix + ' ' + numberWords(n % step) : prefix
}

// The bundled dictionary accepts words. Keep numbers and contractions audible
// without changing the spelling used for captions or dialogue keys.
export function speechParts(text: string): string[] {
  const normalized = text
    .replace(/[’‘]/g, "'")
    .replace(/\.{3,}/g, '…')
    .replace(/(\d{1,2}):(\d\d)\b/g, (_, hour, minute) =>
      hour + ' ' + (minute === '00' ? "o'clock" : Number(minute) < 10 ? 'oh ' + Number(minute) : minute),
    )
    .replace(/\d+/g, digits =>
      digits.length > 3 || digits.startsWith('0')
        ? Array.from(digits, d => units[Number(d)]).join(' ')
        : numberWords(Number(digits)),
    )
  return normalized.match(/[A-Za-z]+(?:'[A-Za-z]+)*|[,.;:?!—…]/g) ?? []
}
