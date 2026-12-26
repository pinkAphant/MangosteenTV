import {read} from './fire.mjs'
import changes from './changes.json' with {type:'json'}

// Use the same scene and line numbers as changes.json. Keep the original
// performance beats independent of which camera covers the actor.
const gestures = {
  1: { 18: 'face', 23: 'wiggle', 32: 'nod' },
  2: { 38: 'nod' },
  3: { 6: 'nod', 16: 'wiggle', 25: 'face', 30: 'face', 34: 'face' },
  4: { 4: 'shrug', 21: 'face', 25: 'clap' },
  5: { 23: 'face', 30: 'face', 34: 'face', 38: 'face' },
  6: { 9: 'clap', 13: 'hop', 17: 'wiggle', 29: 'clap' },
  7: { 7: 'face', 13: 'face', 33: 'face', 39: 'face' },
  8: { 2: 'nod', 9: 'face', 13: 'nod', 18: 'clap', 22: 'face', 28: 'wave', 32: 'nod' },
  9: { 4: 'clap', 17: 'face', 23: 'face', 28: 'face', 35: 'face' },
  10: { 5: 'clap', 11: 'face', 17: 'face', 21: 'face', 30: 'face', 37: 'clap' },
  11: { 2: 'face', 10: 'face', 16: 'face', 22: 'face', 26: 'nod', 30: 'face', 36: 'face', 40: 'wave' },
  12: { 1: 'face', 7: 'face', 14: 'face', 20: 'face', 27: 'face', 31: 'wiggle', 38: 'face' },
  13: { 35: 'nod' },
  14: { 1: 'nod', 5: 'face', 9: 'face', 13: 'face', 21: 'nod', 30: 'nod' },
  15: { 5: 'face', 14: 'nod', 19: 'shrug', 24: 'face', 28: 'face', 36: 'shrug', 40: 'face' },
  16: { 1: 'face', 7: 'face', 12: 'face', 19: 'face', 27: 'face', 35: 'face' },
  17: { 7: 'face', 13: 'wiggle', 18: 'nod', 24: 'face', 33: 'face', 38: 'nod' },
  18: { 2: 'nod', 7: 'face', 12: 'face', 17: 'face', 21: 'face', 26: 'wiggle', 30: 'face' },
  19: { 1: 'clap', 9: 'clap', 21: 'face', 29: 'clap' },
  20: { 2: 'hop', 9: 'face', 14: 'face', 20: 'face', 24: 'face', 28: 'face', 32: 'nod' },
  21: { 2: 'wiggle', 13: 'face', 17: 'face', 22: 'face', 27: 'face', 31: 'face', 36: 'face' },
  22: { 7: 'face', 11: 'face', 19: 'face', 29: 'clap' },
  23: { 1: 'clap', 5: 'wiggle', 11: 'clap', 17: 'clap', 27: 'wiggle' },
  24: { 11: 'face', 20: 'face', 34: 'face', 38: 'face' },
  25: { 5: 'face', 13: 'nod', 22: 'face', 27: 'face', 31: 'face' },
  26: { 5: 'clap', 11: 'wiggle', 16: 'clap', 25: 'hop', 33: 'nod', 38: 'hop' },
  27: { 1: 'clap', 7: 'face', 20: 'clap', 25: 'face', 29: 'clap' },
  28: { 2: 'wiggle', 19: 'face', 27: 'nod' },
  29: { 9: 'nod', 14: 'face', 30: 'face', 35: 'face' },
  30: { 1: 'face', 10: 'wiggle', 15: 'face', 20: 'clap', 27: 'clap', 32: 'clap' },
  31: { 2: 'clap', 20: 'shrug', 27: 'shrug', 32: 'face', 38: 'shrug' },
  32: { 8: 'face', 20: 'nod', 28: 'nod', 36: 'clap' },
  33: { 29: 'wiggle', 33: 'nod' },
  34: { 17: 'clap', 23: 'face', 35: 'wiggle' },
  35: { 2: 'nod', 15: 'wiggle', 36: 'clap', 41: 'clap' },
  36: { 7: 'clap', 15: 'face', 31: 'clap' },
}

// Establish each set and open up for shared action. Otherwise follow the speaker.
// Keep Tinsel's attic sequence moving (14), hold on both cats for the count
// (28) and stay wide through the catch and the first wave of lights (30).
const wides = {
  1: [7, 13, 16, 17, 19, 20, 23, 31, 34],
  2: [1, 8, 9, 13, 14, 16, 22, 23, 29, 30, 36, 39, 40],
  3: [4, 5, 10, 11, 12, 16, 18, 19, 26, 32, 35, 36, 39],
  4: [1, 3, 4, 6, 7, 10, 11, 16, 20, 22, 23, 24, 26, 27, 29],
  5: [1, 3, 4, 7, 8, 10, 11, 16, 26, 29, 33, 38, 39],
  6: [1, 6, 7, 10, 12, 13, 15, 17, 21, 26, 27, 28, 31, 35, 39, 40],
  7: [1, 4, 5, 9, 11, 17, 22, 23, 24, 30, 31, 36, 37, 38],
  8: [1, 6, 7, 17, 18, 23, 28, 29, 32, 33, 38, 39],
  9: [1, 4, 9, 10, 14, 20, 22, 25, 26, 29, 30, 34, 37, 38],
  10: [4, 7, 10, 14, 15, 20, 24, 25, 32, 37, 38],
  11: [5, 6, 13, 24, 25, 29, 31, 37, 40, 42],
  12: [3, 4, 8, 13, 16, 21, 22, 24, 25, 31, 35, 39, 40],
  13: [5, 11, 12, 15, 20, 21, 24, 26, 29, 30, 34, 35],
  14: [1, 4, 14, 15, 18, 21, 24, 25, 28, 31, 32],
  15: [1, 3, 4, 6, 7, 16, 19, 23, 30, 31, 34, 38, 39, 41],
  16: [4, 6, 8, 9, 10, 14, 21, 24, 25, 30, 31, 33, 36],
  17: [1, 6, 9, 13, 17, 18, 26, 29, 30, 31, 32, 35, 38, 39],
  18: [2, 3, 4, 8, 9, 14, 16, 17, 25, 26, 28, 29, 33, 37, 39],
  19: [1, 4, 7, 8, 14, 15, 17, 23, 24, 25, 28, 29, 31, 32, 33, 36, 37],
  20: [2, 6, 7, 10, 11, 15, 17, 21, 22, 27, 29, 32],
  21: [1, 7, 8, 10, 11, 12, 14, 15, 18, 23, 24, 27, 30, 38, 39, 40],
  22: [1, 2, 6, 9, 10, 17, 19, 20, 24, 25, 27, 28, 29, 33, 37],
  23: [1, 9, 10, 15, 16, 17, 21, 23, 30, 33],
  24: [1, 5, 9, 10, 12, 13, 16, 17, 22, 26, 28, 29, 33, 38, 39],
  25: [1, 9, 10, 12, 16, 17, 21, 25, 26, 30, 33, 35],
  26: [6, 11, 12, 16, 20, 22, 25, 27, 32, 33, 37, 38],
  27: [3, 4, 8, 12, 13, 15, 17, 19, 24, 27, 28, 30, 31],
  28: [1, 3, 6, 7, 9, 13, 14, 17, 22, 23, 24, 25, 26, 31, 32, 34, 35],
  29: [1, 2, 8, 9, 10, 11, 16, 17, 20, 23, 25, 26, 27, 33, 36, 37, 38],
  30: [4, 5, 10, 16, 17, 18, 19, 20, 26, 30, 32, 33, 34],
  31: [2, 7, 8, 14, 19, 23, 25, 28, 29, 37, 40, 41],
  32: [1, 2, 4, 6, 12, 13, 16, 17, 21, 27, 31, 32, 34, 37, 39, 40],
  33: [3, 5, 6, 10, 14, 15, 18, 19, 23, 25, 28, 29, 32, 35],
  34: [4, 6, 8, 11, 13, 16, 19, 24, 27, 28, 36, 37, 40, 41],
  35: [4, 7, 8, 11, 14, 15, 16, 17, 18, 20, 21, 24, 40, 41, 42],
  36: [1, 5, 7, 12, 17, 18, 21, 25, 29, 34, 35],
}

export function direct(n) {
  return read('polish'+n).lines.flatMap((line, j) => {
    const loc = n+'.'+j
    if (changes[loc] === null) return []
    const [speaker, mood, raw] = line.split('|')
    const who = loc === '4.0' ? 'dolly' : speaker
    const text = (changes[loc] ?? raw).replace(/wires?/gi, x => x.endsWith('s') ? 'strands' : 'strand')
    const emote = mood === 'hopeful' ? 'excited' : mood
    const gesture = gestures[n][j] ?? 'none'
    const shot = j === 0 || wides[n].includes(j) ? 'wide' : who
    return [{who, emote, text, gesture, shot}]
  })
}
