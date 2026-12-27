import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { parseScript } from '../src/engine/screenplay.ts'
import { runtimeOf, validateShow, validateMovie, stations } from '../src/engine/showScript.ts'
import { shotsOf } from '../src/engine/camera.ts'
import { locate, timeline } from '../src/engine/timeline.ts'

const titles = new Set()
let programs = 0, jumps = 0
for (const folder of ['movies', 'shows']) {
  for (const file of readdirSync('src/' + folder).filter(name => name.endsWith('.json') || name.endsWith('.script'))) {
    const text = readFileSync(`src/${folder}/${file}`, 'utf8')
    let raw
    if (file.endsWith('.script')) {
      const parsed = parseScript(text)
      assert.deepEqual(parsed.problems, [], file)
      raw = parsed.show
    } else {
      raw = JSON.parse(text)
    }
    const movie = folder === 'movies'
    const show = movie ? validateMovie(raw) : validateShow(raw)
    if (!movie) {
      assert.equal(show.channel, stations[show.title], file)
      titles.add(show.title)
    }
    const starts = timeline(show)
    const auto = show.cues.some(cue => cue.do === 'cam' && cue.shot === 'auto') && shotsOf(show.cues)
    assert.equal(starts.at(-1), runtimeOf(show.cues))
    let set = show.set, cast = show.opening ?? Object.keys(show.cast), shot = 'wide'
    for (const [i, cue] of show.cues.entries()) {
      if (cue.do === 'set') {
        set = cue.name
        cast = cue.cast
        shot = 'wide'
      }
      if (cue.do === 'cam') shot = cue.shot
      if (auto) shot = auto[i]
      if (starts[i] === starts[i + 1]) continue
      const target = (starts[i] + starts[i + 1]) / 2
      assert.deepEqual(locate(show, starts, target), { i, set, cast, shot, offset: target - starts[i] }, file)
      if (cue.do === 'say') assert.ok(cast.includes(cue.who), file)
      jumps++
    }
    assert.ok(locate(show, starts, Infinity).i < show.cues.length)
    assert.equal(locate(show, starts, -1).offset, 0)
    programs++
  }
}
assert.equal(new Set([...titles].map(title => stations[title])).size, titles.size)
console.log(`${programs} programs, ${titles.size} series, ${jumps} seek positions passed`)
