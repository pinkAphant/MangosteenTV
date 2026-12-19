import {
  c,
  s,
  k,
  f,
  bg,
  box,
  txt,
  oval,
  line,
  poly,
  star,
  face,
  say,
  push,
  pop,
  wrap,
  hash,
  milk,
  pine,
  ink,
  gold,
  rose,
  mint,
} from './ink.ts'
const towns = [
  'DUSTBOWL  •  72°',
  'MARS DENVER  •  -63°',
  'VALLEY OF OLD BONES  •  -80°',
  'NEW CRATER  •  GUSTS 19 MPH',
  'OLIVE MONS  •  LIGHTLY TOASTED',
  'RUST GULCH  •  WIND WITH OPINIONS',
  'LITTLE PHOBOS  •  TWO MOONS, ONE HAT',
  'CRATER KEVIN  •  -12 AND SMUG',
  'DUST BUNNY FLATS  •  SWEEPING ADVISED',
  'RED PANCAKE  •  SYRUP WARNING',
  'MOUNT OOPS  •  ROCKSLIDE OF FEELINGS',
  'CANAL STREET  •  CANAL STILL MISSING',
  'BUNGALOW 4  •  PORCH LIGHT ON MARS',
  'THE QUIET DUNE  •  PLEASE WHISPER',
  'SANDWICH BASIN  •  CRUST AT NOON',
  'ROVER PARKING  •  2 HOUR LIMIT',
  'OLD THERMOS  •  SOUP STILL WARM',
  'NORTH BY NORTHEAST CRATER',
  'PENCILVILLE  •  GRAPHITE FLURRIES',
  'LAKE MAYBE  •  MOSTLY A SUGGESTION',
  'BUTTON MESA  •  DO NOT PRESS',
  'COMFY CRATER  •  BRING A BLANKET',
  'STATIC RIDGE  •  RADIO WITH SAND',
  'HELLO ROCK  •  IT WAVED FIRST',
  'LOST MITTEN  •  STILL ONE MITTEN',
  'DUSK DEPOT  •  LAST TRAIN WAS A ROCK',
  'PAPERCLIP PASS  •  WINDY AND ORGANIZED',
  'GOODNIGHT OLIVE  •  -63 AND BREEZY',
]
export function mars(t: number, b: number) {
  bg('#ad563f')
  for (let j = 0; j < 7; j++)
    poly(
      ['#773b3b', '#954a40', '#653e43'][j % 3],
      j * 63 - 17,
      116 + 7 * s(t + j * 2),
      j * 63 + 34,
      32 + 15 * k(t + j),
      j * 63 + 111,
      123,
      j * 63 + 78,
      138,
    )
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 10; j++) {
      const x = wrap(j * 41 + 31 * i - t * (8 + i * 9), 360) - 20,
        y = wrap(hash(j + i * 17) * 120 + t * (3 + i), 140) + 30
      oval('#e2a26188', x, y, 2 + (i % 2), 1)
    }
  oval('#4a302e', 255, 75, 26, 20)
  txt('-63°C', 259, 72, 10, milk)
  txt('MARS / DOPPLER 7', 80, 28, 12, milk, 1)
  txt('LOW PRESSURE', 83, 48, 10, '#ffe0a4')
  for (let r = 0; r < 5; r++) {
    cRadar(r, t)
  }
  say([towns[f(t / 7) % towns.length]], t, 'anchor', 7)
}
function cRadar(i: number, t: number) {
  const r = 16 + i * 15
  oval('transparent', 249, 70, r, r, '#d8f2c2aa', 1)
  const a = t * 1.1
  poly(
    '#79e7ac52',
    249,
    70,
    249 + k(a) * r,
    70 + s(a) * r,
    249 + k(a + 0.7) * r,
    70 + s(a + 0.7) * r,
  )
}
export function knit(t: number, b: number) {
  bg('#ddd0b4')
  box('#b5a38c', 20, 25, 280, 190)
  for (let i = 0; i < 7; i++) line('#ebe3d7', 1, 25, 45 + i * 24, 295, 45 + i * 24)
  box('#574540', 70, 67, 173, 101)
  box('#eedec1', 77, 74, 159, 86)
  const n = f(t * 2) % 34
  for (let i = 0; i < Math.min(34, n); i++) {
    const x = 83 + (i % 17) * 9,
      y = 79 + f(i / 17) * 36
    line(i % 2 ? '#dc5e79' : '#6f90a4', 4, x, y, x + 9, y + 34)
    line('#f8ddaf', 2, x + 3, y + 4, x + 9, y + 34)
  }
  line('#6a5349', 8, 90 + f(n % 17) * 9, 62, 222, 62)
  line('#df6656', 3, 102, 59, 238, 174)
  txt('ROW ' + ('00' + n).slice(-2), 160, 43, 12, ink)
  txt('TENSION: ACCEPTABLE', 159, 188, 10, ink)
  for (let j = 0; j < 3; j++) oval('#d7b89d', 75 + j * 84, 207 + 2 * s(t + j), 8, 5)
  say(
    [
      'Knit one. Purl one.',
      'The scarf has requested a window.',
      'I have lost the beginning.',
      'This is still going to be a scarf.',
      'The yarn has filed for overtime.',
      'I dropped a stitch. It rolled under the couch.',
      'Row forty. The scarf is now a rumor.',
      'Purl two. Argue gently with the yarn.',
      'This stitch is load-bearing. Do not sneeze.',
      'The needles clicked in a minor key.',
      'I started a sleeve. The scarf disagreed.',
      'Tension: acceptable. Emotions: ribbed.',
      'The cat has claimed row twelve.',
      'Knit until the afternoon becomes a blanket.',
      'I used the fancy yarn. It knows.',
      'One more row, or one more year. Same stitch.',
      'The pattern said cable. I heard bagel.',
      'A knot appeared. I named it Gerald.',
      'The scarf is longer than the broadcast.',
      'I purled when I meant to knit. Classic.',
      'Please hold. Counting stitches internally.',
      'The leftover yarn wants to be a tiny hat.',
      'Row zero is still missing. We continue.',
      'If it looks like a scarf, we are winning.',
      'The needles are chopsticks for wool.',
      'I knitted a window. The scarf used it.',
      'Cast off means goodbye, but make it cozy.',
      'Next week we attempt a rectangle on purpose.',
    ],
    t,
    'bob',
  )
}
export function tank(t: number, b: number) {
  bg('#176484')
  for (let y = 20; y < 240; y += 23)
    line('#9aebef19', 1, 0, y + 5 * s(t + y), 320, y + 5 * s(t + y))
  box('#31525a', 13, 35, 294, 179)
  box('#287e95', 20, 41, 280, 160)
  for (let i = 0; i < 18; i++) {
    const x = wrap(hash(i) * 320 - t * (5 + (i % 4)) * 3, 320),
      y = wrap(hash(i + 42) * 220 - t * (11 + (i % 5)), 220)
    oval('#c8faff9c', x, y, 2 + (i % 3), 2 + (i % 3))
  }
  for (let i = 0; i < 4; i++) {
    const x = wrap(50 + i * 97 + 65 * s(t * 0.45 + i), 300) + 10,
      y = 76 + (i % 2) * 67 + 15 * s(t * 0.7 + i * 2),
      r = 0.14 * s(t * 1.3 + i)
    push(x, y, r, 1 + 0.28 * s(t + i), 1)
    poly('#f39a69', -26, 0, -43, -12, -42, 11)
    oval(['#f6a873', '#e5d580', '#a7daf6', '#eaaaef'][i], 0, 0, 28, 16, '#164c70', 2)
    poly('#d8e69b', -8, 0, 12, -2, 20, 0, 12, 2)
    oval(ink, 4, -3, 2)
    for (let j = 0; j < 3; j++)
      line('#c9f7f4', 3, -2 + j * 6, 8, -5 + j * 9, 13 + 4 * s(t * 3 + j + i))
    pop()
  }
  txt('TANK CAM  •  NO FEEDING', 160, 24, 11, milk, 1)
  say(
    [
      'The fish have formed a committee.',
      'A bubble has entered orbit.',
      'This is Kevin. Kevin is a rock.',
      'The rock has been promoted.',
      'Kevin is accepting applications for barnacles.',
      'The orange fish is late to the meeting.',
      'A snail has requested a faster current.',
      'Please do not tap. The glass is listening.',
      'The castle is decorative and slightly haunted.',
      'Fish three is practicing a serious face.',
      'The filter hummed a lullaby in B-flat.',
      'A flake hit the water like a tiny meteor.',
      'Kevin remains a rock. Morale is stable.',
      'The purple fish wants a corner office.',
      'Bubbles rise. Ambitions rise with them.',
      'Someone drew a mustache on the thermometer.',
      'The committee adjourned to hide behind kelp.',
      'This gravel has seen things.',
      'A fish winked. We will not discuss it.',
      'The tank is closed for feelings. Fish still swim.',
      'Kevin was moved one inch. Historic day.',
      'The plants are waving. Or drowning. Wave back.',
      'Night mode: the fish become rumors.',
      'A bubble popped and took a secret with it.',
      'The blue fish is writing a strongly worded bubble.',
      'Feeding time is a rumor the fish believe.',
      'Please enjoy Kevin. He cannot enjoy you.',
      'End of tour. The rock will see you out.',
    ],
    t,
    'uhf',
    6,
  )
}
export function orb(t: number, b: number) {
  bg('#130e29')
  for (let i = 0; i < 22; i++)
    star(
      i % 2 ? '#a259db' : '#f5d876',
      hash(i) * 320,
      hash(i + 31) * 210,
      2 + hash(i + 4) * 4,
      4,
      t * 0.1 + i,
    )
  for (let i = 0; i < 12; i++) {
    const x = wrap(i * 49 - t * 25, 400) - 40
    line('#29213c', 1, x, 174, x + 54, 144)
    line('#402039', 2, x, 176, x + 54, 146)
  }
  push(160, 104, 0.1 * t)
  oval('#dadce2', 0, 0, 57)
  oval('#a9aebc', -15, -9, 44, 54)
  oval('#f9faf9', 16, -10, 35, 43)
  oval('#eff2f0', 0, 12, 40, 27)
  oval('#ffffff', -24, -18, 10, 6)
  for (let i = 0; i < 12; i++) {
    const q = (i * Math.PI) / 6
    oval('#ffffff30', 69 * Math.cos(q), 69 * Math.sin(q), 4)
  }
  pop()
  star('#fb3d53', 67, 59 + 8 * s(t * 5), 30, 12, t, 0.56)
  txt('NO EDGES!', 67, 59 + 8 * s(t * 5), 12, milk, 1)
  txt('THE ORB', 160, 176, 17, gold, 1)
  txt('$19.99 + S&H', 160, 196, 13, milk)
  say(
    [
      'Our first model was a cube.',
      'We have taken the corners off.',
      'It rotates so you do not have to.',
      'The corners are sold separately.',
      'No edges means no paper cuts from destiny.',
      'Hold it. Feel the complete absence of corners.',
      'The orb does not judge. The cube judged.',
      'Do not put the orb in a square drawer.',
      'It rolls toward the thing you were avoiding.',
      'Shine optional. Mystery included.',
      'Operators are standing by, also rotating.',
      'The orb fits in any hand that is not a drawer.',
      'We polished it until it forgot it was a rock.',
      'Children love it. Squares tolerate it.',
      'Amaze your friends. Confuse your shelves.',
      'Not a crystal ball. A ball that is honest.',
      'The orb has no beginning. Start anyway.',
      'Batteries not included. Batteries would add edges.',
      'Drop it and it continues the conversation.',
      'Satisfaction guaranteed, or another orb.',
      'The cube sales team has left the building.',
      'Place on mantel. Watch guests become quieter.',
      'It is spherical. That is the whole pitch.',
      'Act now and receive a pamphlet about spheres.',
      'The orb does not come with a map. It is the map.',
      'Wipe with a soft cloth and a softer opinion.',
      'Limited run. The factory only knows circles.',
      'Call the number that is not a number. We are the orb.',
    ],
    t,
    'pitchman',
  )
}
export function attic(t: number, b: number) {
  bg('#5c5364')
  box('#453e55', 0, 0, 320, 133)
  poly('#c3ac91', 0, 138, 160, 33, 320, 138, 320, 241, 0, 241)
  for (let j = 0; j < 4; j++) box(j % 2 ? '#746475' : '#665e70', 0, 149 + j * 24, 320, 2)
  poly('#292b3c', 79, 92, 243, 92, 256, 213, 66, 213, '#211e30', 4)
  poly('#b69875', 87, 99, 235, 99, 244, 207, 77, 207, '#443c45', 2)
  line('#f8e1a2', 2, 160, 90, 160, 206)
  for (let i = 0; i < 7; i++) line('#5b494a', 2, 87 + i * 22, 136, 91 + i * 19, 136)
  oval('#b4e3dd', 229, 75, 8)
  oval('#e5dac4', 229, 77, 3)
  for (let j = 0; j < 5; j++) {
    const x = 35 + j * 58
    oval('#dfd3cb88', x, 75 - 16 * s(t + j), 17, 31)
    oval('#b4e3dd', x - 6, 70 - 16 * s(t + j), 2)
    oval('#b4e3dd', x + 6, 70 - 16 * s(t + j), 2)
  }
  box('#47374a', 22, 171, 38, 44)
  box('#bca48a', 25, 170, 32, 39)
  txt('OPEN\nHOUSE', 41, 184, 7, milk)
  txt('12 BEDROOMS*', 257, 38, 10, gold)
  txt('*MOSTLY ECHO', 257, 52, 8, milk)
  say(
    [
      'Please ignore the breathing wallpaper.',
      'The attic is technically below the roof.',
      'The previous owner is included.',
      'It has excellent natural moonlight.',
      'The floorboards applaud when you enter.',
      'Closet space: infinite, if you do not look.',
      'The chandelier is three spoons and a hope.',
      'Ghosts prefer south-facing cobwebs.',
      'School district: haunt-optional.',
      'The stairs go up, then reconsider.',
      'Basement not included. Basement is visiting.',
      'Quiet neighbors. They have been quiet since 1912.',
      'Fresh air available on windy afterlives.',
      'The mirror shows the room you almost bought.',
      'HOA rules: no garlic after midnight.',
      'Kitchenette: one kettle, many opinions.',
      'The previous owner left a note. The note left too.',
      'Inspected by moonlight and one nervous clipboard.',
      'A lovely draft that knows your name.',
      'Parking for one hearse, maybe two bicycles.',
      'The attic door opens itself. Saves time.',
      'Crown molding original. Crown optional.',
      'Pet friendly, including translucent pets.',
      'The rent is due in whispers.',
      'Windows rattle in iambic pentameter.',
      'Bring a flashlight and a small apology.',
      'Open house until the house opens you.',
      'Call if you can find the phone. It is shy.',
    ],
    t,
    'anchor',
  )
}
export function iron(t: number, b: number) {
  bg('#9bbde2')
  for (let i = 0; i < 7; i++)
    poly(
      i % 2 ? '#e6f5ff' : '#eff8fc',
      i * 52 - 37,
      157,
      i * 52 + 7,
      70 + hash(i) * 70,
      i * 52 + 54,
      157,
    )
  poly('#69887d', 0, 211, 159, 116, 320, 210, 320, 240, 0, 240)
  line('#473f3b', 4, 104, 162, 225, 154)
  for (let i = 0; i < 3; i++) {
    const x = 146 + i * 14
    line('#303946', 4, x, 190, x + 4, 152)
    oval('#df5639', x + 4, 155, 4, 2)
    line('#d2d7de', 6, x - 5, 183, x + 5, 182)
  }
  box('#22263b', 12, 12, 132, 37)
  txt('EXTREME IRONING', 78, 23, 11, milk, 1)
  txt('WIND 49 MPH', 78, 38, 9, '#f9d46c')
  box('#22263b', 224, 12, 84, 38)
  txt('SCORE', 266, 23, 9, milk)
  txt(('000' + (f(b * 41) % 10000)).slice(-4), 266, 38, 15, gold, 1)
  txt('IRONING ON A MOUNTAIN', 160, 198, 11, milk)
  say(
    [
      'A crisp collar at 900 metres.',
      'The trousers are gaining altitude.',
      'He has pressed the summit.',
      'His ironing board is sponsored by wind.',
      'Steam meets snow. Fashion wins.',
      'The crease is visible from the valley.',
      'A gust tried to wrinkle the champion.',
      'He packed starch and a tiny flag.',
      'The board is level. The mountain is not.',
      'Judges deduct points for scenic distractions.',
      'One sleeve, two switchbacks, three cheers.',
      'The cord is longer than the confidence.',
      'He ironed a cloud by accident. Partial credit.',
      'Altitude: high. Wrinkles: personal enemy.',
      'The goat is judging his collar.',
      'Spray bottle empty. Resolve full.',
      'A picnic blanket attempted a sneak attack.',
      'He pressed the trail map for navigation.',
      'Wind 49. Style 50. Math is on his side.',
      'The summit photo requires a sharp pleat.',
      'He lost a sock. He ironed the remaining sock.',
      'Rope team requests less steam, more rope.',
      'The iron clicked like a tiny starting pistol.',
      'No wrinkles past this cairn.',
      'He thanked the mountain for being flat enough.',
      'Scoreboard still confused by laundry.',
      'Next event: extreme folding, indoors, cowards.',
      'And the collar remains undefeated.',
    ],
    t,
    'anchor',
    6,
  )
}
export function fruit(t: number, b: number) {
  bg('#131b33')
  for (let y = 50; y < 210; y += 27) line('#314560', 1, 0, y, 320, y)
  txt('MANGOSTEEN / DUR / KUMQ', 156, 20, 12, mint)
  for (let i = 0; i < 16; i++) {
    const x = wrap(18 + i * 35, 320)
    line('#243348', 1, x, 44, x, 210)
  }
  const values = ['+18.42', '-91.07', '+0.03']
  for (let i = 0; i < 3; i++) {
    const v = Number(values[i]) + 3 * s(t * 0.4 + i)
    txt(['MANGOSTEEN', 'DURIAN', 'KUMQUAT'][i], 53, 76 + i * 42, 9, milk)
    txt((v > 0 ? '+' : '') + v.toFixed(2), 128, 76 + i * 42, 12, v < 0 ? rose : mint)
    const h = wrap(t * 26 + i * 71, 140)
    for (let j = 0; j < 4; j++)
      box(j % 2 ? '#18283c' : '#263548', 183 + j * 26, 55 + h + j * 22, 21, 18)
    poly(
      v < 0 ? rose : mint,
      292,
      88 + i * 40,
      301,
      98 + i * 40,
      292,
      108 + i * 40,
      284,
      98 + i * 40,
    )
  }
  box('#e64155', 0, 184, 320, 20)
  txt('SELL DUR IAN   /   BUY A SMALL SAFE', 160, 194, 11, milk, 1)
  say(
    [
      'Markets open. Kumquat is nervous.',
      'Mangosteen futures have developed legs.',
      'Durian halted after a strong odor.',
      'Analysts blame the little red arrow.',
      'Kumquat up two. Nobody knows why. Kumquat knows.',
      'Mangosteen split three for one rind.',
      'Durian futures now require a hazmat intern.',
      'The ticker is sticky. That is the juice.',
      'Buy the rumor. Sell the peel.',
      'Floor traders report a rogue segment.',
      'Kumquat sneezed. Volume spiked.',
      'Mangosteen declared a dividend of napkins.',
      'Durian opened a bakery. Markets fled.',
      'The little green arrow is feeling brave.',
      'After hours: fruit continues to have feelings.',
      'A rumor of salad moved the whole board.',
      'Kumquat is thinly traded and thickly worried.',
      'Analysts recommend a small safe and a larger napkin.',
      'Mangosteen short sellers slipped on the rind.',
      'Durian volatility measured in open windows.',
      'The opening bell was a melon.',
      'Fruit futures closed early for snack.',
      'Index down. Spirits oddly citrus.',
      'Kumquat called a press conference and brought juice.',
      'Mangosteen married a spreadsheet. Markets shrugged.',
      'Durian halted again. The halt smelled confident.',
      'Please remain calm. The arrows are decorative.',
      'Closing thought: peel slowly. Markets too.',
    ],
    t,
    'anchor',
    5,
  )
}
export function ufo(t: number, b: number) {
  bg('#091511')
  for (let i = 0; i < 300; i++) box('#75fa6940', hash(i) * 320, hash(i + 11) * 220, 1, 1)
  for (let j = 0; j < 5; j++) pine(j * 83 - 30, 225, 60 + hash(j) * 60, '#10271d')
  const x = 159 + 54 * s(t * 0.39),
    y = 95 + 22 * k(t * 0.53)
  for (let i = 0; i < 3; i++) oval('#87fa5722', x, y, 17 + i * 13, 7 + i * 6)
  push(x, y, Math.PI + 0.16 * s(t * 2))
  poly('#bac4bc', -42, 3, -21, -7, -9, -20, 8, -20, 24, -7, 42, 3, 23, 9, -23, 9, '#82f778', 2)
  oval('#d6e5cb', 0, -6, 13, 7)
  for (let i = 0; i < 5; i++) line('#a4ff78', 1, -23 + i * 11, 7, -27 + i * 11, 23)
  pop()
  txt('REC ●', 43, 28, 12, rose, 1)
  txt('IS IT REAL?', 238, 199, 15, '#94ff7e', 1)
  say(
    [
      'The camera was perfectly still.',
      'Something moved the camera.',
      'That is probably a cloud.',
      'The cloud has a blinking light.',
      'Zoom in. The zoom made it blurrier. Science.',
      'If it honks, it is a goose. If it hums, maybe.',
      'The saucer parked in a no-parking cloud.',
      'Night vision makes everything look guilty.',
      'I stabilized the footage. It got worse.',
      'Three lights. Or one light with friends.',
      'The pines are pretending not to notice.',
      'A cone of light requested a landing snack.',
      'That could be Venus. Venus could be that.',
      'Battery low. Wonder high.',
      'The saucer did a little spin for the camera.',
      'I asked it to blink twice. It blinked thrice.',
      'Wind noise, or a very small engine.',
      'The timestamp says 3:47. Of course it does.',
      'Enhance. Enhance. Now it is a bigger blur.',
      'My cousin saw one. My cousin also saw a hat.',
      'The light moved left, then remembered stage fright.',
      'No birds. Birds would be less suspicious.',
      'If this is a balloon, the balloon has errands.',
      'I waved. Something waved with too many lights.',
      'The recording contains a beep that was not mine.',
      'Clouds do not usually file flight plans.',
      'I will stay until it leaves or I become folklore.',
      'Is it real? The camera is real. Start there.',
    ],
    t,
    'uhf',
    5,
  )
}
