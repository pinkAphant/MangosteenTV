// Rebuild local review candidates only. Studio approval remains a human decision.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import Ajv from 'ajv'
import { build } from '../../parts-lab/build.mjs'
import { puppet, generation } from '../../parts-lab/schema.mjs'
import { resolveHost } from '../../parts-lab/host.mjs'
import { wildLooks, wildlife } from '../../src/engine/critters.ts'
import { labProps } from '../../src/engine/emojiStory.ts'
import { scriptFromBrief } from '../../src/engine/showScript.ts'

const ajv = new Ajv()
const hostOK = ajv.compile(puppet)
const sceneOK = ajv.compile(generation)
function pair(prompt, result) {
  return JSON.stringify({
    messages: [
      { role: 'user', content: prompt },
      { role: 'assistant', content: JSON.stringify(result) },
    ],
  })
}

const hosts = wildLooks.map((species) => {
  const { name, emoji, home } = wildlife[species]
  const show = scriptFromBrief(emoji)
  assert.equal(show.cast.a.look, species)
  assert.equal(show.set, home)
  const result = { version: 'puppet/1', name, species }
  assert(hostOK(result), ajv.errorsText(hostOK.errors))
  assert.equal(resolveHost(result).member.look, species)
  return pair(`${emoji} Cast this emoji as ${name}. Return a Mangosteen TV puppet/1 host JSON using the default anatomy.`, result)
})

const recipes = Object.entries(labProps).map(([icon, id]) => {
  const path = new URL(`../../parts-lab/runs/wild-${id}/v1.json`, import.meta.url)
  const { prompt, recipe } = JSON.parse(readFileSync(path, 'utf8'))
  assert(sceneOK(recipe), ajv.errorsText(sceneOK.errors))
  assert.deepEqual(build(recipe).report.warnings, [])
  const prefix = wildlife[recipe.host.species].emoji + icon
  assert(prompt.startsWith(prefix + ' '))
  const show = scriptFromBrief(prefix)
  assert.equal(show.cast.a.look, recipe.host.species)
  assert.deepEqual(show.food, [id])
  return pair(prompt, recipe)
})

for (const [name, lines] of Object.entries({ hosts, recipes })) {
  const path = new URL(name + '.jsonl', import.meta.url)
  const data = lines.join('\n') + '\n'
  if (process.argv.includes('--check')) assert.equal(readFileSync(path, 'utf8'), data, name + ' needs regeneration')
  else writeFileSync(path, data)
  console.log(name, lines.length)
}
