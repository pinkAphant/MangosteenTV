// Run with node --test. Vite loads the same TypeScript modules as the studio.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
const load = name => vite.ssrLoadModule('/src/engine/' + name + '.ts')
const [{ hearingAt, PERIOD }, { wardFileAt, CASE_SEC }, { wardCases }] = await Promise.all([
  load('asparagusCoronation'), load('carefaker'), load('wardCases'),
]).finally(() => vite.close())

for (const [label, select, seconds, count] of [
  ['Coronation', hearingAt, PERIOD, 35],
  ['Carefaker', wardFileAt, CASE_SEC, wardCases.length],
]) {
  const run = (seed, season = 0) =>
    Array.from({ length: count }, (_, i) => select(seed, (season * count + i) * seconds))
  test(label + ' can be tuned mid-line and revisited in any order', () => {
    const expected = run(47)
    assert.notDeepEqual(run(2188), expected)
    for (let i = count - 1; i >= 0; i--) {
      assert.equal(select(47, (i + 1) * seconds - 0.001), expected[i])
    }
  })
  test(label + ' exhausts its deck and avoids back-to-back reruns', () => {
    for (let seed = 0; seed < 256; seed++) {
      const shows = run(seed)
      assert.equal(new Set(shows).size, count)
      assert.notEqual(shows.at(-1), run(seed, 1)[0])
    }
  })
}

test('The chair votes before the delegation arrives', () => {
  const pilot = hearingAt(0, 0)
  assert.equal(pilot.sign, 'ABSTAIN')
  assert.equal(pilot.lines.at(-2), 'Turnip delegation?')
  assert.equal(pilot.lines.at(-1), 'We were told to be here.')
  for (let i = 0; i < 35; i++) {
    const { cues, lines } = hearingAt(0, i * PERIOD)
    assert.equal(cues.length, lines.length)
    assert.ok(cues.every((cue, j) => cue.at < PERIOD && cue.at > (cues[j - 1]?.at ?? 0)))
  }
})

test('Carefaker keeps each complete exchange together, including its captions', () => {
  assert.equal(new Set(wardCases.map(([title]) => title)).size, wardCases.length)
  for (let i = 0; i < wardCases.length; i++) {
    const file = wardFileAt(0, i * CASE_SEC)
    assert.equal(file.lines.length, 4)
    assert.ok(['bonk', 'stamp', 'blanket'].includes(file.gag))
    for (const { text, top, bottom } of file.lines) {
      assert.equal([top, bottom].join(' ').trim(), text)
      assert.ok(top.length <= 36 && bottom.length <= 36)
    }
  }
})
