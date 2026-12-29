import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { shotsOf } from '../src/engine/camera.ts'
import { parseScript, toScript } from '../src/engine/screenplay.ts'
import { cueSeconds, validateMovie } from '../src/engine/showScript.ts'
import { locate, timeline } from '../src/engine/timeline.ts'

const say = (who, seconds) => ({ do: 'say', who, text: 'Hello.', seconds })
const cam = (shot) => ({ do: 'cam', shot })
const set = { do: 'set', name: 'ice', cast: [] }
const check = (name, cues, shots) => {
  assert.deepEqual(shotsOf(cues), shots, name)
  console.log('ok ', name)
}

check('auto opens a scene wide, then follows whoever is talking',
  [cam('auto'), set, say('a', 3), say('b', 3), say('a', 3)], ['wide', 'wide', 'wide', 'b', 'a'])
check('one auto cue covers every scene after it',
  [cam('auto'), set, say('a', 3), say('b', 3), set, say('b', 3), say('a', 3)], ['wide', 'wide', 'wide', 'b', 'wide', 'wide', 'a'])
check('quick back-and-forth plays wide until the picture settles',
  [cam('auto'), set, say('a', 3), say('b', 3), say('a', 0.6), say('b', 3), say('a', 3)], ['wide', 'wide', 'wide', 'b', 'wide', 'wide', 'a'])
check('a turn is timed across all of its lines and moves',
  [cam('auto'), set, say('a', 3), say('b', 3), { do: 'act', who: 'a', anim: 'hop', hold: 0.7 }, say('a', 0.9)], ['wide', 'wide', 'wide', 'b', 'a', 'a'])
check('a silent reaction gets its close-up, and a quiet beat stays on it',
  [cam('auto'), set, say('a', 3), say('b', 3), { do: 'face', who: 'a', emote: 'smug', hold: 0.8 }, { do: 'hold', hold: 1 }], ['wide', 'wide', 'wide', 'b', 'a', 'a'])
check('a long speech breaks to a wide, then goes back in',
  [cam('auto'), set, say('a', 3), say('a', 7), say('a', 6), say('a', 4), say('a', 4)], ['wide', 'wide', 'wide', 'a', 'a', 'wide', 'a'])
check('effects show the whole stage',
  [cam('auto'), set, say('a', 3), say('b', 3), { do: 'fx', hold: 1.4 }], ['wide', 'wide', 'wide', 'b', 'wide'])
check('a hand-picked shot holds until the next camera cue',
  [cam('auto'), set, say('a', 3), cam('a'), say('b', 3), cam('auto'), say('b', 3)], ['wide', 'wide', 'wide', 'a', 'a', 'a', 'b'])
check('a hand-picked shot ends with its scene',
  [cam('auto'), set, cam('wide'), say('a', 3), say('b', 3), set, say('a', 3), say('b', 3)], ['wide', 'wide', 'wide', 'wide', 'wide', 'wide', 'wide', 'b'])
check('a show with no auto cue plays exactly as written',
  [set, say('a', 3), cam('a'), say('b', 3), set, say('b', 3)], ['wide', 'wide', 'a', 'a', 'wide', 'wide'])

// The mode survives the script format and the validator, and seeking agrees with playing.
const text = 'TITLE: T\nCAST: pickles, tinsel=cat\n[cam auto]\n[set ice]\npickles: One two three four five six seven.\ntinsel: One two three four five six seven.\npickles: One two three four five six seven.\n'
const parsed = parseScript(text)
assert.deepEqual(parsed.problems, [])
assert.deepEqual(parsed.show.cues.filter((c) => c.do === 'cam'), [{ do: 'cam', shot: 'auto' }])
assert.match(toScript(parsed.show), /\[cam auto\]/)
const short = validateMovie(parsed.show)
const starts = timeline(short)
const shots = shotsOf(short.cues)
assert.deepEqual(shots.slice(-3), ['wide', 'tinsel', 'pickles'])
for (const [i, cue] of short.cues.entries()) if (cueSeconds(cue)) assert.equal(locate(short, starts, starts[i] + 0.01).shot, shots[i])
console.log('ok  script, validator, playback and seeking agree')

// The same feature can follow the speakers without losing its original cut or voice timings.
const christmasCatsPath = existsSync('src/movies/christmas-cats.script')
  ? 'src/movies/christmas-cats.script'
  : 'src/movies/christmas-cats.json'
const christmasCatsRaw = readFileSync(christmasCatsPath, 'utf8')
const movie = validateMovie(
  christmasCatsPath.endsWith('.script') ? parseScript(christmasCatsRaw).show : JSON.parse(christmasCatsRaw),
)
const feature = shotsOf(movie.cues, true)
const directed = shotsOf(movie.cues)
assert.notDeepEqual(feature, directed)
const stripped = movie.cues.filter(c => c.do !== 'cam')
assert.deepEqual(feature.filter((_, i) => movie.cues[i].do !== 'cam'), shotsOf([cam('auto'), ...stripped]).slice(1))
const times = timeline(movie)
assert.deepEqual(shotsOf([say('a', 3), cam('a'), say('b', .7), cam('a'), say('b', .9)], true), ['wide', 'wide', 'b', 'b', 'b'])
let away = 0, cuts = 0, held = 0, silent = true, shortest = Infinity, longest = 0
for (const [i, cue] of movie.cues.entries()) {
  if (cueSeconds(cue)) {
    const target = times[i] + .01
    for (const track of [directed, feature]) assert.equal(locate(movie, times, target, track).shot, track[i])
  }
  if ('who' in cue && feature[i] !== 'wide' && feature[i] !== cue.who) away++
  if (i && feature[i] !== feature[i - 1]) {
    cuts++
    if (!silent) shortest = Math.min(shortest, held)
    if (feature[i - 1] !== 'wide') longest = Math.max(longest, held)
    held = 0
    silent = true
  }
  held += cueSeconds(cue)
  if (cue.do === 'say') silent = false
}
assert.equal(away, 0, 'camera on someone else')
assert.ok(longest < 20, `${longest}s on one face`)
assert.ok(shortest >= 1.2, `a ${shortest}s flash cut`)
console.log(`ok  Christmas Cats: follow speaker, ${cuts} cuts, camera on the wrong puppet ${away} times, shortest shot ${shortest.toFixed(1)}s, longest close-up ${longest.toFixed(1)}s`)
