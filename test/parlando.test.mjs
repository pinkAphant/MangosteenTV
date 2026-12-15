import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { wardCases } from '../src/engine/wardCases.ts'
import { WardSpeech } from '../src/engine/wardSpeech.ts'

const asset = name => readFileSync(new URL('../public/parlando/' + name, import.meta.url))
test('Pinned FP16 graph, expected voice IDs and 24 kHz configuration', () => {
  assert.equal(createHash('sha256').update(asset('model.fp16.onnx')).digest('hex'),
    '9db6437b636c1c693cdf371c95b813f01f5d2d794475e069f67a3536937a0f86')
  const cfg = JSON.parse(asset('config.json'))
  assert.deepEqual(cfg.voices.slice(0,2), ['EN_F1', 'EN_F2'])
  assert.equal(cfg.sample_rate, 24000)
})
test('Pronunciations cover the entire season without stale or unknown tokens', () => {
  const table = JSON.parse(asset('ward.json'))
  const config = JSON.parse(asset('config.json'))
  const lines = wardCases.flatMap(row => row.slice(1,5))
  assert.deepEqual(new Set(Object.keys(table)), new Set(lines))
  for (const line of lines) {
    const [phones, stress] = table[line]
    assert.equal(phones.length, stress.length)
    assert.ok(phones.length <= config.max_tokens)
    assert.ok(phones.every(id => Number.isInteger(id) && id !== 4 && !!config.symbols[id]))
    assert.equal(phones[0],1)
    assert.equal(phones.at(-1),2)
  }
})
test('Delayed results can only fill cache, and a mid-line tune respects the clock', t => {
  let worker
  let starts = 0, stops = 0
  const old = globalThis.Worker
  t.after(() => { if (old) globalThis.Worker=old; else delete globalThis.Worker })
  globalThis.Worker = class {
    constructor(){worker=this}
    jobs=[]
    postMessage(job){this.jobs.push(job)}
  }
  const context = {state:'running', currentTime:4,
    createBuffer: (channels, size, rate) => ({duration:size/rate,getChannelData:()=>new Float32Array(size)}),
    createBufferSource: () => ({
      stop(){stops++}, disconnect(){}, connect(){},
      start(time,offset,duration){starts++;assert.deepEqual([time,offset,duration],[4,1,1])}
    })
  }
  const s = new WardSpeech()
  const lines = wardCases[0].slice(1,5).map(text => ({text}))
  const tick = offset => s.step(context, {}, 'a', lines[0].text, 0, offset)
  s.prime(lines,0)
  s.prime(lines,0)
  assert.equal(worker.jobs.length,4)
  assert.equal(tick(0),0)
  s.stop()
  worker.onmessage({data:{key:worker.jobs[0].key,pcm:new Float32Array(48000).fill(0.1),rate:24000}})
  assert.equal(starts,0)
  assert.equal(tick(1),1)
  tick(1.1)
  assert.equal(starts,1)
  s.stop()
  assert.equal(stops,1)
  assert.equal(tick(2.5),0)
  assert.equal(starts,1)
})
