import { SPECIES } from '../src/engine/critters.ts'

// Only call with a validated host. No mutations of the shared species table.
export function resolveHost(h) {
  if (h.version === 'puppet/1') {
    const species = { ...SPECIES[h.species] }
    if (h.coat) species.color = h.coat
    for (const feature of ['ears', 'tail', 'face', 'feet', 'accent', 'dark']) {
      if (h[feature]) species[feature] = h[feature]
    }
    if (h.markings) species.marks = [...new Set(h.markings)]
    if (h.eyes) {
      species.eyes = h.eyes.style
      species.eyeSize = h.eyes.size
      species.eyeSpacing = h.eyes.spacing
    }
    if (h.antlers) species.antlers = h.antlers === 'none' ? null : { ...h.antlers }
    return {
      member: {
        name: h.name,
        look: h.species,
        color: species.color,
        wear: !h.wear || h.wear === 'none' ? [] : [h.wear],
      },
      species,
    }
  }
  // Preserve the historical renderer for Moss FM and unversioned studio drafts.
  const species = {
    ...SPECIES[{ plump: 'bear', tiny: 'bunny', slim: 'fox' }[h.build] ?? 'bear'],
    ears: h.ears,
    tail: h.tail,
    eyes: h.eyes,
    face: h.face,
    accent: h.accent ?? '#fff1c6',
    dark: h.dark ?? '#7a383e',
    marks: h.markings ? (h.markings === 'none' ? [] : [h.markings]) : ['cheeks', 'whiskers'],
  }
  return {
    member: {
      name: h.name,
      look: 'bear',
      color: h.coat,
      wear: [h.wear],
      scale: h.build === 'tiny' ? 0.9 : 1,
    },
    species,
  }
}
