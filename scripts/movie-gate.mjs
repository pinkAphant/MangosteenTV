// Movie draft checker and production gate.
//
// Draft check: format, dialogue, runtime. Unknown looks and sets are allowed.
//   node --experimental-strip-types scripts/validate-movie.mjs src/movies/my-movie.json
//
// Gate: same checks, then FAIL if any look or set is not built yet.
//   node --experimental-strip-types scripts/validate-movie.mjs --gate src/movies/my-movie.json
//
// Proof that the gate works:
//   node --experimental-strip-types scripts/test-movie-gate.mjs
import { readFileSync } from 'node:fs'
import { parseScript } from '../src/engine/screenplay.ts'
import { ANIMS, EMOTE_NAMES, LOOKS, MOVIE_FORMAT, SETS } from '../src/engine/showScript.ts'

export { MOVIE_FORMAT }
export const EMOTES = EMOTE_NAMES
const ID = /^[a-z][a-z0-9_-]{0,23}$/
const LOOK = /^[a-z][a-z0-9_-]{0,23}$/
const SET = /^[a-z][a-z0-9_-]{0,23}$/

export function estimateSeconds(cues) {
  return Math.round(
    cues.reduce((t, c) => {
      if (c.do === 'say') return t + (Number.isFinite(c.seconds) && c.seconds > 0 && c.seconds < 60 ? c.seconds : String(c.text ?? '').length / 14 + 0.5)
      if (c.do === 'face') return t + (Number(c.hold) || 1.2)
      if (c.do === 'title' || c.do === 'act' || c.do === 'fx' || c.do === 'hold' || (c.do === 'cam' && c.hold)) return t + (Number(c.hold) || 0)
      return t
    }, 0),
  )
}

export function inspectMovie(raw) {
  const errors = []
  const warnings = []
  const missingLooks = new Set()
  const missingSets = new Set()
  if (!raw || typeof raw !== 'object') return { errors: ['not an object'], warnings, missingLooks: [], missingSets: [], seconds: 0, says: 0 }

  if (raw.format !== MOVIE_FORMAT) errors.push(`format must be "${MOVIE_FORMAT}"`)
  if (typeof raw.title !== 'string' || !raw.title.trim()) errors.push('title is required')
  if (raw.rating && !['G', 'PG'].includes(raw.rating)) errors.push('rating must be G or PG')

  const cast = raw.cast && typeof raw.cast === 'object' ? raw.cast : null
  if (!cast || !Object.keys(cast).length) errors.push('cast is empty')
  const ids = new Set(Object.keys(cast ?? {}))
  for (const [id, member] of Object.entries(cast ?? {})) {
    if (!ID.test(id)) errors.push(`cast id "${id}" must be a lowercase slug`)
    if (!member || typeof member !== 'object') {
      errors.push(`cast.${id} is not an object`)
      continue
    }
    if (typeof member.look !== 'string' || !LOOK.test(member.look)) errors.push(`cast.${id}.look must be a lowercase slug`)
    else if (!LOOKS.includes(member.look)) missingLooks.add(member.look)
    const speed = Number(member.voice?.speed ?? 1)
    if (speed < 0.95 || speed > 1.06) warnings.push(`${id} speed ${speed}: keep cast speed between 0.95 and 1.06`)
  }

  const declaredSets = Array.isArray(raw.sets) ? raw.sets : []
  if (!declaredSets.length) errors.push('sets must list every scene the movie uses')
  for (const name of declaredSets) {
    if (typeof name !== 'string' || !SET.test(name)) errors.push(`set "${name}" must be a lowercase slug`)
    else if (!SETS.includes(name)) missingSets.add(name)
  }

  const cues = Array.isArray(raw.cues) ? raw.cues : []
  if (!cues.length) errors.push('cues is empty')
  if (cues[0]?.do !== 'title') errors.push('first cue must be a title card')
  let says = 0
  let currentSet = null
  // Nobody is told to enter or leave: whoever talks, acts, pulls a face or gets a close-up
  // in a scene is on stage for it. The player works it out the same way (castScenes in showScript.ts).
  const onStage = new Set()
  const closeScene = () => {
    if (onStage.size > 4) warnings.push(`scene "${currentSet}" uses ${onStage.size} puppets (${[...onStage].join(', ')}); keep it to 4`)
    onStage.clear()
  }
  const spoken = new Set()
  for (const [i, cue] of cues.entries()) {
    const at = `cues[${i}]`
    if (!cue || typeof cue !== 'object') {
      errors.push(`${at} is not an object`)
      continue
    }
    if (typeof cue.who === 'string') onStage.add(cue.who)
    if (cue.do === 'title') continue
    if (cue.do === 'set') closeScene()
    if (cue.do === 'set') {
      if (typeof cue.name !== 'string' || !SET.test(cue.name)) errors.push(`${at}.name must be a lowercase set slug`)
      else {
        currentSet = cue.name
        if (!declaredSets.includes(cue.name)) errors.push(`${at}.name "${cue.name}" is not listed in sets`)
        if (!SETS.includes(cue.name)) missingSets.add(cue.name)
      }
      continue
    }
    if (cue.do === 'cam') {
      if (ids.has(cue.shot)) onStage.add(cue.shot)
      if (!['auto', 'wide'].includes(cue.shot) && !ids.has(cue.shot)) errors.push(`${at}.shot "${cue.shot}" is not auto, wide or a cast id`)
      continue
    }
    if (cue.do === 'say') {
      says++
      if (!ids.has(cue.who)) errors.push(`${at}.who "${cue.who}" is not in the cast`)
      else spoken.add(cue.who)
      if (typeof cue.text !== 'string' || !cue.text.trim()) errors.push(`${at}.text is empty`)
      else {
        if (cue.text.trim().length > 90) warnings.push(`${at} is ${cue.text.trim().length} chars; keep lines at 90 or under`)
        if (/[^a-zA-Z0-9 ,.!?'’"—…:;-]/.test(cue.text)) warnings.push(`${at} has characters the voice can't say`)
      }
      if (cue.emote && !EMOTES.includes(cue.emote)) warnings.push(`${at} unknown emote "${cue.emote}"`)
      continue
    }
    if (cue.do === 'act') {
      if (!ids.has(cue.who)) errors.push(`${at}.who "${cue.who}" is not in the cast`)
      if (cue.anim && !ANIMS.includes(cue.anim)) warnings.push(`${at} unknown anim "${cue.anim}"`)
      continue
    }
    if (cue.do === 'face') {
      if (!ids.has(cue.who)) errors.push(`${at}.who "${cue.who}" is not in the cast`)
      if (!EMOTES.includes(cue.emote)) errors.push(`${at}.emote "${cue.emote}" must be one of ${EMOTES.join(', ')}`)
      continue
    }
    if (cue.do === 'fx' || cue.do === 'hold') continue
    errors.push(`${at}.do "${cue.do}" is not a movie cue`)
  }
  closeScene()
  if (!says) errors.push('no say cues')
  if (!currentSet && declaredSets.length) warnings.push('no set cue; the movie never names its first scene')
  for (const id of ids) if (!spoken.has(id)) warnings.push(`${id} never speaks`)

  const seconds = estimateSeconds(cues)
  return {
    errors,
    warnings,
    missingLooks: [...missingLooks].sort(),
    missingSets: [...missingSets].sort(),
    seconds,
    says,
    cast: ids.size,
  }
}

export function readMovie(file) {
  const text = readFileSync(file, 'utf8')
  if (file.endsWith('.script')) {
    const { show, problems } = parseScript(text)
    if (problems.length) {
      const p = problems[0]
      throw new Error(`${p.line ? `line ${p.line}: ` : ''}${p.message}`)
    }
    return show
  }
  return JSON.parse(text)
}

export function gateMovie(raw) {
  const report = inspectMovie(raw)
  const gateErrors = [
    ...report.errors,
    ...report.missingLooks.map((look) => `missing character look "${look}"`),
    ...report.missingSets.map((set) => `missing scene "${set}"`),
  ]
  return { ...report, gateErrors, ok: gateErrors.length === 0 }
}
