// Run in Node only. Do not expose Fireworks credentials to the preview.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import Ajv from 'ajv'
import { build } from './build.mjs'
import { generation, improvement, labelBrief, puppetBrief } from './schema.mjs'
import { viewBrief, views } from './views.mjs'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const [id, mode, direction] = process.argv.slice(2)
if (!/^[a-z0-9-]{1,40}$/.test(id ?? '') || !['create', 'revise'].includes(mode))
  throw Error('Specify run slug and create or revise')
const key = process.env.FIREWORKS_API_KEY
if (!key) throw Error('Set FIREWORKS_API_KEY for the Node process')
const dir = 'runs/' + id
fs.mkdirSync(dir, { recursive: true })
const prev = fs.readdirSync(dir).filter((f) => /^v\d+\.json$/.test(f)).length
if ((mode === 'create') !== (prev === 0))
  throw Error('Use a fresh name to create or an existing run to revise')
const version = 'v' + (prev + 1)
const model = 'accounts/fireworks/models/glm-5p3-flash'
const schema = prev ? improvement : generation
const brief = `Design an original charming 3D puppet TV tableau for MangosteenTV. A peculiar little host runs a remote midnight service that sells something impossible. Invent a short punchy shop sign and a delightful, identifiable tabletop machine to sell it. Express the gag visually through the object's silhouette and physical details. Original character, no existing IP. Avoid radios. Think carefully about large graphic shapes and complementary colors readable on a lo-fi CRT. Avoid low contrast. Set has rolling hills behind the host, left/right are two scenery items flanking the stage, backdrop and trim detail the scene. The sign is high on the right. Host stands left of your prop. Species determines body proportions. Wear colors are fixed (red scarf or bow tie, pink bow).
The entire prop is YOUR geometric design. 14-24 solids recommended. Units are integer millimetres. x,y,z are local CENTER positions. w,h,d are FULL extents along X,Y,Z. Box is a chamfered block. Disc is a front-facing cylinder (w=h diameter, d depth). Post is a vertical cylinder (w=d diameter, h height). X right, Y up, +Z faces camera. Pedestal top at y=0. Make a solid continuous assembly with at least one foot or base exactly touching y=0. Keep full bounds within x +/-520, y 0..1050, z +/-340. Aim ~900 wide and ~880 tall. Every dimension at least 10. All parts must touch or overlap another part, never float. Position front details so they touch the housing AND protrude toward +Z, avoid coplanar faces. Distinct short IDs. No text on the machine. Only the sign can display text. Output JSON per schema.`
const content = [{ type: 'text', text: brief + '\n' + labelBrief + '\n' + puppetBrief }]
if (prev) {
  const prior = JSON.parse(fs.readFileSync(dir + '/v' + prev + '.json'))
  content.push({
    type: 'text',
    text: `You are revising your own design. ${viewBrief} Critique specific visible errors (occlusion, silhouette, confusing details, contrast, tangencies, unsupported parts) and FIX them by returning an improved full recipe. Preserve the shop and concept, ${prev === 1 ? 'give the puppet its own memorable name distinct from the network name, and pay particular attention to its face. Use the full design space including round features for the machine. This is your opportunity to substantially improve it.' : 'keep the puppet, its name, and the shop identity. Refine visible issues.'} Check the prop dimensions and the readability of your host and set. Describe the evidence and concrete edits. Measured geometry warnings (using bounding boxes): ${JSON.stringify(build(prior.recipe).report.warnings)}. Prior recipe: ${JSON.stringify(prior.recipe)}`,
  })
  for (const view of views) {
    const data = fs.readFileSync(dir + '/v' + prev + '-' + view + '.png').toString('base64')
    content.push({ type: 'image_url', image_url: { url: 'data:image/png;base64,' + data } })
  }
}
if (direction) content.push({ type: 'text', text: direction })
const response = await fetch('https://api.fireworks.ai/inference/v1/chat/completions', {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    model,
    messages: [{ role: 'user', content }],
    temperature: prev ? 0.35 : 0.8,
    max_tokens: 24000,
    reasoning_effort: 'low',
    response_format: { type: 'json_schema', json_schema: { name: 'tableau', schema } },
  }),
})
if (!response.ok) throw Error('Fireworks ' + response.status + ' ' + (await response.text()).slice(0, 400))
const data = await response.json(),
  choice = data.choices[0]
if (choice.finish_reason !== 'stop')
  throw Error(
    choice.finish_reason +
      ' ' +
      JSON.stringify(data.usage) +
      ' content length ' +
      choice.message.content?.length,
  )
const result = JSON.parse(choice.message.content)
const validate = new Ajv().compile(schema)
if (!validate(result)) throw Error(JSON.stringify(validate.errors))
const output = {
  model,
  direction,
  usage: data.usage,
  ...(prev ? result : { recipe: result }),
  reasoning: choice.message.reasoning_content,
}
fs.writeFileSync(dir + '/' + version + '.json', JSON.stringify(output, null, 2) + '\n', { flag: 'wx' })
console.log(
  version,
  output.usage,
  output.recipe.host.name,
  output.recipe.prop.name,
  output.critique,
  output.changes,
)
