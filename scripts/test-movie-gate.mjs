// Prove the production gate rejects unknown characters and unknown scenes.
//   node --experimental-strip-types scripts/test-movie-gate.mjs
import { gateMovie, inspectMovie, readMovie } from './movie-gate.mjs'
import { validateMovie, validateShow } from '../src/engine/showScript.ts'

const unknownCharacter = readMovie('scripts/fixtures/movie-unknown-character.json')
const unknownScene = readMovie('scripts/fixtures/movie-unknown-scene.json')
const known = readMovie('scripts/fixtures/movie-known-gate.json')

let failed = false
function check(name, ok, detail) {
  if (ok) console.log(`ok  ${name}`)
  else {
    failed = true
    console.error(`FAIL  ${name}${detail ? ': ' + detail : ''}`)
  }
}

const characterDraft = inspectMovie(unknownCharacter)
const characterGate = gateMovie(unknownCharacter)
check('unknown character draft is still a valid draft', characterDraft.errors.length === 0, characterDraft.errors.join('; '))
check('unknown character look is reported', characterDraft.missingLooks.includes('ogre'))
check('non-existing character name fails the gate', characterGate.ok === false && characterGate.gateErrors.some((e) => e.includes('ogre')), characterGate.gateErrors.join('; '))

const sceneDraft = inspectMovie(unknownScene)
const sceneGate = gateMovie(unknownScene)
check('unknown scene draft is still a valid draft', sceneDraft.errors.length === 0, sceneDraft.errors.join('; '))
check('unknown scene name is reported', sceneDraft.missingSets.includes('never-built'))
check('non-existing scene name fails the gate', sceneGate.ok === false && sceneGate.gateErrors.some((e) => e.includes('never-built')), sceneGate.gateErrors.join('; '))

const knownGate = gateMovie(known)
check('built penguin and pond pass the gate', knownGate.ok === true, knownGate.gateErrors.join('; '))

const autoGate = gateMovie({ ...known, cues: known.cues.toSpliced(1, 0, { do: 'cam', shot: 'auto' }) })
check('an automatic camera passes the gate', autoGate.ok === true, autoGate.gateErrors.join('; '))

// The player must accept what the gate accepts, and stand the right puppets in each scene.
const voice = { voice: 'EN_M1' }
const twoScenes = validateMovie({
  format: 'mangosteen-movie/1', title: 'Two scenes', sets: ['ice', 'kitchen'],
  cast: { a: { look: 'penguin', voice }, b: { look: 'seal', voice }, c: { look: 'toad', voice } },
  cues: [
    { do: 'title', text: 'Two scenes' },
    { do: 'set', name: 'ice' }, { do: 'say', who: 'b', text: 'Hello.' }, { do: 'cam', shot: 'a' },
    { do: 'set', name: 'kitchen' }, { do: 'hold', hold: 1 }, { do: 'face', who: 'c', emote: 'smug' },
    ...Array.from({ length: 200 }, () => ({ do: 'say', who: 'c', text: 'Still going.' })),
  ],
})
const scenes = twoScenes.cues.filter((c) => c.do === 'set').map((c) => `${c.name}:${c.cast}`).join(' ')
check('each scene gets its own cast, in cast order', scenes === 'ice:a,b kitchen:c', scenes)
check('a long movie keeps every cue', twoScenes.cues.length === 207, String(twoScenes.cues.length))
let refused = false
try { validateShow(known) } catch { refused = true }
check('a movie is not mistaken for an episode', refused)

process.exit(failed ? 1 : 0)
