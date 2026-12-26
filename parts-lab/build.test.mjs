import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync, readdirSync } from 'node:fs'
import { build, validate } from './build.mjs'

import { CRITTERS, SPECIES } from '../src/engine/critters.ts'
import { resolveHost } from './host.mjs'
import { generation, improvement } from './schema.mjs'
import Ajv from 'ajv'

const json = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'))
const moss = json('moss.json')
const first = json('runs/midnight/v1.json').recipe

test('Moss FM still has a carry socket and an intact circuit of connected parts', () => {
  const { group, report } = build(moss)
  assert.equal(report.parts, 18)
  assert.deepEqual(report.warnings, [])
  assert.ok(group.getObjectByName('carry'))
})

test('Reject unsafe inputs before rendering, without altering the template', () => {
  const copy = validate(first)
  copy.host.name = 'Changed'
  assert.notEqual(first.host.name, copy.host.name)
  assert.throws(() => validate({ ...first, code: 'alert(1)' }))
  assert.throws(() => validate({ ...first, host: { ...first.host, ears: 'missing' } }))
  assert.throws(() => validate({ ...first, set: { ...first.set, ground: 'orange' } }))
  const bad = structuredClone(first)
  bad.prop.parts[0].h = -50
  assert.throws(() => build(bad), /dimensions/)
  bad.prop.parts[0] = bad.prop.parts[1]
  assert.throws(() => build(bad), /ID/)
})

test('Early draft has a disconnected switch plate, retained as a regression fixture', () => {
  assert.deepEqual(
    build(first).report.warnings.map((w) => w.split(' ')[0]),
    ['k', 'l', 'm'],
  )
})

test('All saved designs compile, final assembly passes extent and contact checks', () => {
  const dir = 'runs/midnight/'
  const files = readdirSync(new URL(dir, import.meta.url))
    .filter((f) => /^v\d+\.json$/.test(f))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  assert.ok(files.length > 1)
  for (const file of files) {
    const { recipe, model, critique, changes } = json(dir + file)
    assert.equal(model, 'accounts/fireworks/models/glm-5p3-flash')
    if (file !== 'v1.json') assert.ok(critique && changes)
    const { report } = build(recipe)
    assert.ok(report.triangles > 0)
    if (file === files.at(-1)) assert.deepEqual(report.warnings, [])
  }
})

test('Compact puppet/1 hosts inherit every species without falling back to bear', () => {
  const generate = new Ajv().compile(generation)
  const revise = new Ajv().compile(improvement)
  assert.equal(generate(first), false)
  for (const species of CRITTERS) {
    const design = { ...first, host: { version: 'puppet/1', name: 'Pip', species } }
    assert.ok(generate(design))
    assert.ok(revise({ critique: 'Test', changes: 'Test', recipe: design }))
    const result = resolveHost(validate(design).host)
    assert.equal(result.member.look, species)
    assert.deepEqual(result.species, SPECIES[species])
  }
})

test('Anatomy overrides are bounded, validated and local to one actor', () => {
  const base = { version: 'puppet/1', name: 'Fern', species: 'deer' }
  const host = {
    ...base,
    eyes: { style: 'big', size: 1.15, spacing: 0.48 },
    feet: 'web',
    markings: [],
    antlers: { branches: 1, length: 1, spread: 0.65, color: '#ffaaaa' },
  }
  const { species } = resolveHost(validate({ ...first, host }).host)
  assert.equal(species.eyeSize, 1.15)
  assert.equal(species.eyeSpacing, 0.48)
  assert.equal(species.feet, 'web')
  assert.deepEqual(species.marks, [])
  assert.equal(species.antlers.branches, 1)
  assert.equal(SPECIES.deer.antlers.branches, 2)
  assert.equal(resolveHost({ ...base, antlers: 'none' }).species.antlers, null)
  for (const change of [
    { species: 'unknown' },
    { version: 'puppet/2' },
    { eyes: { ...host.eyes, size: 5 } },
    { antlers: { ...host.antlers, branches: 20 } },
    { eval: 'code' },
  ]) {
    assert.throws(() => validate({ ...first, host: { ...host, ...change } }))
  }
})
