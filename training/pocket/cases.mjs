import { messages, screenplay } from './brief.mjs'

// A separate suite for the small model. No training answer or repaired take here.
export const cases = [
  ['episode', '🦇🦉☕🌃📻'],
  ['episode', '🐻🦊🥧🏛️🔎'],
  ['episode', '🦦🐸🍪🌉❤️'],
  ['movie', '🐧🦊🍫🏭🚂⚓🚀'],
  ['movie', '🐙🐢🍡🏛️🕳️🌊🔎'],
  ['movie', '🦉🐈🥧🎙️🌉🌆📻'],
].map(([task, emoji], i) => {
  const info = screenplay(task, emoji)
  return { id: 'story-' + i, task, emoji, ...info, messages: messages(task, info.brief) }
})
for (const [id, brief, axis, mm, names] of [
  [
    'lamp',
    'A brass floor lamp with a blue cylindrical shade. Height 1280 mm.',
    1,
    1280,
    'foot stem shade finial',
  ],
  ['table', 'A pine low table with four legs. Width 860 mm.', 0, 860, 'top leg_fl leg_fr leg_bl leg_br'],
  ['stack', 'A stack of three pancakes with butter. Diameter 176 mm.', 0, 176, 'bottom middle top butter'],
  [
    'locker',
    'A green locker with two white doors and two brass knobs. Width 640 mm.',
    0,
    640,
    'case left right knob_left knob_right',
  ],
  [
    'vial',
    'A cobalt perfume bottle with a gold neck and black stopper. Height 136 mm.',
    1,
    136,
    'bottle neck stopper',
  ],
  [
    'podium',
    'A black circular podium under a silver column with a blue sphere. Height 440 mm.',
    1,
    440,
    'base column globe',
  ],
]) {
  const instruction = brief + ' Parts: ' + names
  cases.push({
    id,
    task: 'cad',
    brief: instruction,
    axis,
    mm,
    names: names.split(' '),
    messages: messages('cad', instruction),
  })
}
