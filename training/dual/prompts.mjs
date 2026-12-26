export const episodeSystem = `Write a complete original MangosteenTV screenplay, plain text only. Use TITLE: then EP: then SET: and CAST: with the exact cast supplied. For a movie omit SET: and write [set name] before each scene in order. Use [cam auto], dialogue like id (smug): words, [act id shrug 0.8], [fx 1.7] for a prop drop. Emotes neutral smug panicked sleepy shout excited whisper giddy gloomy furious. Actions nod shrug bonk hop spin wiggle wave dance clap. Use specific dialogue, conflicting motives, a reversal and a payoff. No Markdown.`
export const cadSystem = `Write one editable @khr3/cad assembly in flat text. One solid per line in millimeters with Y up, front +Z, floor Y=0. Each line starts with the exact operation, a unique lowercase_snake_case part name, then #rrggbb color, then integer CENTER x y z, then positive dimensions. Operations:
box name #rrggbb x y z width height depth
cylinder name #rrggbb x y z diameter height
sphere name #rrggbb x y z diameter
Cylinders stand along Y. Touch or join parts. Center on X and Z. Keep the creative details. Output only part lines, no Markdown.`
export function prompt(task, content) {
  return [
    { role: 'system', content: task === 'cad' ? cadSystem : episodeSystem },
    { role: 'user', content },
  ]
}
export const tests = [
  [
    'movie',
    '🦝🐸🍕🚀🌕',
    'raccoon=raccoon, frog=frog',
    'pizzeria spaceship moon',
    'A pizza courier discovers that the moon ordered a delivery for yesterday. Make the pizza bounce once.',
  ],
  [
    'movie',
    '🐙🦀🍣🚂🌊',
    'octopus=octopus, crab=crab',
    'train harbor seabed',
    'A crab tries to return a sushi ticket to an octopus conductor. A missing platform is the clue.',
  ],
  [
    'movie',
    '🦊🐻🍩🏛️🌋',
    'fox=fox, bear=bear',
    'museum cave volcano',
    'A museum sells the hole in its only donut. Two bidders try to collect.',
  ],
  [
    'episode',
    '🐧🐢🍟',
    'penguin=penguin, turtle=turtle',
    'diner',
    'A diner starts charging for the time it takes fries to cool.',
  ],
  [
    'episode',
    '🐈🦉🌃',
    'cat=cat, owl=owl',
    'rooftop',
    'A night shift auditor wants an itemized receipt for the skyline.',
  ],
  [
    'episode',
    '🦝🦦🍏',
    'raccoon=raccoon, otter=otter',
    'market',
    'A fruit vendor tries selling the same apple twice to a detective.',
  ],
].map(([task, emoji, cast, sets, brief], i) => ({
  task,
  id: 'script-' + i,
  emoji,
  cast,
  sets: sets.split(' '),
  messages: prompt(
    task,
    task + ' ' + emoji + ' | CAST: ' + cast + ' | ' + sets + ' | ' + brief + ' 18 spoken lines.',
  ),
}))
for (const [id, brief, parts] of [
  [
    'tea',
    'A 160 mm tall teal tea tin with a brass cylindrical lid, round red finial and cream front label.',
    'body lid finial label',
  ],
  [
    'desk',
    'An oak writing desk 1200 mm wide with four square legs, a blue drawer and one brass knob.',
    'top leg_fl leg_fr leg_bl leg_br drawer knob',
  ],
  [
    'beacon',
    'A red harbor beacon 600 mm tall. Stacked cylindrical concrete footing, red tower, white band, yellow light and black cap.',
    'foot tower band light cap',
  ],
  [
    'espresso',
    'A red espresso machine 340 mm tall with black plinth, steel spout, drip tray, white cylindrical cup and two gold buttons.',
    'base body spout tray cup button_left button_right',
  ],
  [
    'bench',
    'A park bench 1400 mm wide with three green wood seat slats, two stone supports and a back on two posts.',
    'slat_front slat_middle slat_rear support_left support_right back post_left post_right',
  ],
  [
    'cake',
    'A 240 mm diameter two-tier chocolate cake with ivory frosting on each tier and a cherry on top.',
    'lower lower_icing upper upper_icing cherry',
  ],
])
  tests.push({ id, task: 'cad', parts: parts.split(' '), messages: prompt('cad', brief + ' Parts: ' + parts) })
