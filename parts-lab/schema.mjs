import { CRITTERS, WEARABLES } from '../src/engine/critters.ts'

// One source for Fireworks constrained decoding and the local Ajv validator.
const one = (...values) => ({ type: 'string', enum: values })
const fields = (properties, required = Object.keys(properties)) => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
})
const rgb = { type: 'string', pattern: '^#[a-fA-F0-9]{6}$' }
const longest = 16
const label = { type: 'string', pattern: '^[A-Za-z0-9][A-Za-z0-9 ]{0,' + (longest - 1) + '}$' }
export const labelBrief = `The sign and every name hold at most ${longest} characters, counting spaces. Use letters, numbers and spaces. Choose wording that fits whole.`
const mm = { type: 'integer' }
const side = one('lamp', 'tree', 'pine', 'palm', 'mushroom', 'rock', 'crate')
const host = {
  name: label,
  ears: one('point', 'round', 'long'),
  tail: one('brush', 'puff', 'long'),
  eyes: one('big', 'dot'),
  face: one('snout', 'muzzle'),
  coat: rgb,
  wear: one('scarf', 'bow', 'bowtie'),
}
const set = { sign: label, sky: one('day', 'dusk', 'night'), left: side, right: side, ground: rgb }
export const original = fields({
  host: fields(host),
  set: fields(set),
  radio: fields({ color: rgb, width: one('wide', 'small') }),
})
const legacyRecipe = fields({
  host: fields({
    ...host,
    accent: rgb,
    dark: rgb,
    build: one('plump', 'slim', 'tiny'),
    markings: one('stripes', 'mask', 'patches', 'cheeks', 'blush', 'whiskers', 'none'),
  }),
  set: fields({
    ...set,
    hills: rgb,
    backdrop: one('mountains', 'village', 'forest', 'clouds'),
    trim: one('flowers', 'stones', 'mushrooms', 'fence'),
    pedestal: one('crate', 'podium', 'table'),
    signInk: rgb,
    signBack: rgb,
    signEdge: rgb,
  }),
  prop: fields({
    name: label,
    parts: {
      type: 'array',
      minItems: 5,
      maxItems: 28,
      items: fields({
        id: label,
        shape: one('box', 'disc', 'post'),
        color: rgb,
        x: mm,
        y: mm,
        z: mm,
        w: mm,
        h: mm,
        d: mm,
      }),
    },
  }),
})

// The actor chooses a base anatomy once. The renderer derives attachment
// coordinates, mirrored limbs, eye layers and expression poses from that base.
const number = (...values) => ({ type: 'number', enum: values })
export const puppet = fields(
  {
    version: one('puppet/1'),
    name: label,
    species: one(...CRITTERS),
    coat: rgb,
    accent: rgb,
    dark: rgb,
    wear: one('none', ...WEARABLES),
    ears: one('none', 'point', 'round', 'fluffy', 'long'),
    tail: one('none', 'long', 'puff', 'brush'),
    face: one('muzzle', 'snout', 'spoon', 'beak', 'wide'),
    feet: one('paw', 'hoof', 'claw', 'web'),
    markings: {
      type: 'array',
      maxItems: 4,
      items: one('stripes', 'whiskers', 'patches', 'mask', 'cheeks', 'warts', 'blush', 'teeth', 'spines'),
    },
    eyes: fields({
      style: one('dot', 'big', 'pop'),
      size: number(0.85, 1, 1.15),
      spacing: number(0.38, 0.42, 0.48, 0.52),
    }),
    antlers: {
      anyOf: [
        one('none'),
        fields({
          branches: { type: 'integer', enum: [1, 2, 3] },
          length: number(1, 1.17, 1.4),
          spread: number(0.39, 0.65, 0.95),
          color: rgb,
        }),
      ],
    },
  },
  ['version', 'name', 'species'],
)
const review = (recipe) => fields({ critique: { type: 'string' }, changes: { type: 'string' }, recipe })
export const generation = fields({ ...legacyRecipe.properties, host: puppet })
export const improvement = review(generation)
// Archives and preview support old drafts. New generations always use puppet/1.
export const recipe = fields({
  ...generation.properties,
  host: { anyOf: [puppet, legacyRecipe.properties.host] },
})
export const revision = review(recipe)
export const puppetBrief =
  'Use host version puppet/1. Choose the species for its base anatomy. Omit unchanged fields to inherit species defaults. Use [] to clear markings and none to remove antlers. Custom eyes use a radius multiplier and spacing as a fraction of head half-width. Custom antler branches are per side. When revising an older host, preserve its identity and translate its features into the new format.'
