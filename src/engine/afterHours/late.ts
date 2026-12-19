import {
  s,
  k,
  f,
  wrap,
  hash,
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
  milk,
  ink,
  gold,
  rose,
  mint,
} from './ink.ts'
export function fold(t: number, b: number) {
  bg('#e6ddc8')
  box('#b8ae9a', 29, 38, 262, 166)
  box('#f9f2df', 36, 45, 248, 152)
  const step = f(t / 4) % 6
  txt('ORIGAMI / STEP ' + (step + 1), 160, 26, 13, ink, 1)
  for (let i = 0; i < 4; i++) {
    const x = 78 + (i % 2) * 151,
      y = 99 + Math.floor(i / 2) * 69
    oval('#ffffff', x, y, 35, 25, '#bdb5a9', 1)
    line('#777187', 1, x - 26, y + 16, x + 27, y - 14)
    line('#de524e', 1, x, y - 26, x, y + 23)
    if (i < step)
      poly(i % 2 ? '#ca705d' : '#8c9ba1', x - 27, y, x, y - 22, x + 29, y, x, y + 17, '#443944', 1)
    else poly('#eee3ca', x - 26, y, x, y - 18, x + 27, y, x, y + 18, '#443944', 1)
    txt(['VALLEY FOLD', 'TURN OVER', 'MOUNTAIN FOLD', 'TUCK EDGE'][i], x, y + 37, 7, ink)
  }
  if (step >= 4) {
    push(160, 126, 0.12 * s(t))
    box('#cc755d', -29, -11, 58, 30)
    poly('#e5ad77', -29, -11, -14, -34, 0, -10, 14, -34, 29, -11)
    oval('#aa5447', 0, 15, 6)
    line('#794239', 3, -29, -11, -46, -19)
    line('#794239', 3, 29, -11, 46, -19)
    pop()
    txt('A TEAPOT?', 160, 189, 14, rose, 1)
  }
  say(
    [
      'Fold the corner in.',
      'Do not ask where the spout came from.',
      'Rotate the paper, not the camera.',
      'We have a handle now. That is progress.',
      'Valley fold. The valley is imaginary. Fold anyway.',
      'If the paper screams, that is the crease working.',
      'Turn over. Wave at the other side.',
      'Mountain fold. Please do not bring climbing gear.',
      'Tuck the edge like it owes you money.',
      'Step four is where most teapots are born.',
      'The diagram is lying. Trust the diagram.',
      'Crease with a fingernail and a little hope.',
      'I folded a crane. It became a teapot. Nature.',
      'Keep the corners honest.',
      'If you see a spout, do not make eye contact.',
      'Press flat. The paper respects pressure.',
      'We skipped a step. The teapot noticed.',
      'Rotate. No, the other rotate.',
      'A handle is a promise you can pick up.',
      'The lid arrived uninvited. We kept it.',
      'Origami is cooking, but the meal is geometry.',
      'Do not unfold to check. That is how teapots escape.',
      'The last fold is always slightly smug.',
      'If it holds tea, we will call it finished.',
      'If it holds soup, we will call it ambitious.',
      'Paper remembers every fold. So do I. Barely.',
      'Thank you for folding. Please recycle your doubts.',
      'Next week: a frog that thinks it is a cup.',
    ],
    t,
    'bob',
    5,
  )
}
export function disk(t: number, b: number) {
  bg('#10172c')
  box('#212a43', 10, 24, 300, 201)
  for (let y = 31; y < 214; y += 9) box('#27324c', 17, y, 286, 1)
  const blocks = 42
  for (let i = 0; i < blocks; i++) {
    const source = wrap(i * 13 + f(t * 0.8) * 7, blocks),
      target = wrap(i + f(t * 0.8) * 3, blocks),
      x = 20 + (i % 14) * 20,
      y = 35 + f(i / 14) * 27
    const settled = wrap(i - f(t * 0.8) * 2, blocks) < wrap(f(t * 0.8) * 2, blocks)
    const col = settled ? '#72e3c8' : `hsl(${wrap(source * 23, 360)} 70% 64%)`
    box(col, x, y, 17, 22)
    box('#11172a', x + 3, y + 3, 2, 2)
    if (source !== target && i % 3 === 0) line('#ffcc66', 1, x + 8, y + 11, x + 8, 174)
  }
  for (let i = 0; i < 20; i++) {
    const x = 20 + i * 14
    box(i < wrap(f(t * 1.3), 21) ? mint : '#36374b', x, 184, 11, 8)
  }
  txt('DEFRAGMENTING C: / HEARTS.DAT', 160, 17, 12, mint)
  txt(Math.min(100, f(t * 2) % 101) + '% COMPLETE', 160, 199, 11, milk)
  say(
    [
      'Moving three blocks for one file.',
      'The red blocks are feelings.',
      'One cluster contains the mouse.',
      'Please do not interrupt the progress.',
      'Hearts.dat is mostly crumbs and passwords.',
      'The blue blocks are waiting their turn.',
      'I found a folder named MISC AND SECRETS.',
      'Defrag is just tidying with a progress bar.',
      'The cursor is hiding in cluster nine.',
      'Please do not open the fridge. I mean the file.',
      'Forty-two percent. The rest is vibes.',
      'A yellow block asked to be adopted.',
      'We moved the wallpaper. The wallpaper moved back.',
      'This disk remembers every game of solitaire.',
      'Fragmented feelings take longer to load.',
      'Do not unplug. The computer is mid-sentence.',
      'I alphabetized the colors. The colors objected.',
      'One block is labeled DO NOT CLICK. We clicked.',
      'The progress bar is a rumor that became true.',
      'Hearts.dat sighed when we sorted it.',
      'Cluster alignment complete. Emotion alignment pending.',
      'The trash is empty. The trash is lying.',
      'A lost shortcut wants to go home.',
      'We are 12 percent more organized than breakfast.',
      'The fan spun up. That means it cares.',
      'Please enjoy the satisfying little clicks.',
      'When it hits 100, we start again. Tradition.',
      'Thank you for watching a hard drive think.',
    ],
    t,
    'uhf',
    6,
  )
}
export function train(t: number, b: number) {
  bg('#84acd0')
  for (let i = 0; i < 6; i++)
    poly(
      '#c9d6c7',
      i * 79 - 40,
      109,
      i * 79 + 28,
      41 + 18 * s(t * 0.22 + i),
      i * 79 + 94,
      113,
      i * 79 + 55,
      127,
    )
  for (let z = 0; z < 24; z++) {
    const d = wrap(z * 31 + t * 46, 800),
      p = 1 / (1 + d / 120)
    const y = 93 + d * 0.4,
      x = 160 + (z % 2 ? 1 : -1) * (18 + d * 0.16)
    const size = 2 + d * 0.05
    poly(
      z % 2 ? '#426248' : '#536d50',
      x - size,
      y,
      x,
      y - size * 3,
      x + size,
      y,
      x,
      y + size,
      ink,
      0.5,
    )
  }
  box('#454851', 125, 129, 70, 56)
  box('#b69b5b', 132, 133, 56, 48)
  box('#34343d', 137, 133, 46, 8)
  for (let i = 0; i < 3; i++) box('#7c715c', 136 + i * 16, 145, 12, 25)
  for (let i = 0; i < 18; i++) {
    const x = wrap(i * 39 - t * 87, 700) - 180
    line('#443c3a', 3, x, 193, x + 19, 222)
    line('#82746a', 2, x - 8, 228, x + 28, 228)
  }
  box('#232737', 8, 8, 113, 27)
  txt('CABOOSE CAM', 64, 21, 12, mint, 1)
  txt(t % 16 < 8 ? 'FORWARD' : 'REARVIEW', 248, 20, 11, milk)
  for (let y = 32; y < 175; y += 16) line('#fbf1d4', 1, 121, y, 199, y)
  say(
    [
      'Mile marker 3. We are still on Earth.',
      'A pine tree has passed inspection.',
      'The next stop is a very long tunnel.',
      'That was the caboose waving.',
      'Clack clack. That is the whole announcement.',
      'A cow watched us like we owed rent.',
      'The rails are two long opinions in parallel.',
      'We passed a scarecrow with excellent posture.',
      'Tunnel in four minutes, or four songs.',
      'The caboose is the train looking backward on purpose.',
      'Mile marker twelve is shy. We nodded anyway.',
      'A cloud is racing us and losing politely.',
      'Please keep arms inside the afternoon.',
      'The pines have formed a receiving line.',
      'We are slightly late for a station that is early.',
      'A crossing bell dinged for a very small parade.',
      'The gravel is applause from the ground.',
      'Forward means the trees get bigger, then gone.',
      'Rearview means the trees get smaller, then legend.',
      'I packed a sandwich. The sandwich packed a pickle.',
      'The conductor waved from a train we are not on.',
      'Signal green. Mood greener.',
      'If you see the ocean, we took a wrong rail.',
      'A lonely mailbox saluted.',
      'The whistle is the train saying excuse me.',
      'Next stop: a town named after a snack.',
      'We will arrive when the rails decide.',
      'Thank you for riding the looking-out-the-back.',
    ],
    t,
    'anchor',
    7,
  )
}
export function spoon(t: number, b: number) {
  bg('#d8ceb4')
  for (let i = 0; i < 18; i++)
    star(
      i % 2 ? '#bb9f62' : '#faf1da',
      hash(i) * 320,
      hash(i + 7) * 220,
      2 + hash(i + 12) * 4,
      4,
      t * 0.05,
    )
  box('#776758', 35, 172, 250, 27)
  box('#a29073', 44, 160, 231, 20)
  for (let i = 0; i < 23; i++) oval(i % 2 ? '#b14e58' : '#e9bc57', 51 + i * 10, 169, 4, 4)
  push(160, 124, 0.34 * s(t * 0.38))
  oval('#f2dcec', 0, 0, 20, 55, '#833f66', 2)
  oval('#f2dcec', 0, -34, 28, 39, '#833f66', 2)
  for (let j = 0; j < 10; j++)
    oval(j % 2 ? '#d76489' : '#65baca', -20 + ((j * 13) % 41), -59 + f(j / 5) * 13, 3)
  oval('#9ae3ed', -8, -38, 4)
  oval('#9ae3ed', 7, -30, 3)
  pop()
  box('#202333', 14, 12, 136, 30)
  txt('HAUNTED LOTS', 82, 27, 11, gold, 1)
  txt('1997 PLASTIC SPOON', 157, 190, 11, milk)
  box('#202333', 157, 12, 80, 30)
  txt('$4,200,000', 197, 27, 13, '#ffe779', 1)
  say(
    [
      'The dots are individually haunted.',
      'An excellent spoon for a ghost.',
      'We have never seen this plastic before.',
      'The asking price is emotionally accurate.',
      'Lot 1997. The spoon that would not stir.',
      'Provenance: a birthday cake and a thunderstorm.',
      'The polka dots blink if you blink first.',
      'Condition: mint, with a hint of pudding.',
      'A ghost used this to eat soup in 1999.',
      'The handle has a tiny scratch named Linda.',
      'Bidding starts at a secret and a sandwich.',
      'Please do not tap the glass. The spoon taps back.',
      'This plastic has outlived three lunchboxes.',
      'The auctioneer is also slightly haunted.',
      'A matching fork exists. It is in another dimension.',
      'We authenticated the dots with a magnifying sigh.',
      'Display case climate: nostalgic.',
      'The spoon points north when soup is near.',
      'Not dishwasher safe. Dishwasher is afraid.',
      'A collector once offered a haunted napkin.',
      'The price includes the story. The story is extra sticky.',
      'Do not lick. The haunt is topical.',
      'Certificate of unease included.',
      'Lot closes when the dots agree.',
      'Someone in the back just raised a spectral paddle.',
      'Sold, to the person who flinched politely.',
      'Next lot: a 1998 straw with ambition.',
      'Thank you for haunting our auction.',
    ],
    t,
    'anchor',
  )
}
export function paint(t: number, b: number) {
  bg('#a6cbd5')
  poly('#f7ead6', 0, 166, 92, 86, 169, 162, 246, 65, 320, 172, 320, 240, 0, 240)
  poly('#69999b', 10, 174, 98, 107, 163, 177, 240, 91, 309, 177, 309, 240, 10, 240)
  poly('#e4b55c', 23, 180, 101, 123, 151, 181)
  poly('#467f87', 169, 181, 239, 112, 292, 181)
  for (let i = 0; i < 14; i++) {
    const x = wrap(i * 29 - t * 13, 360) - 20,
      y = 187 + hash(i + 2) * 43
    oval(i % 2 ? '#65a088' : '#4c8e94', x, y, hash(i + 4) * 8 + 3, 3)
  }
  for (let i = 0; i < 7; i++) {
    const x = wrap(i * 57 - t * 24, 400) - 35
    oval('#f4ecda', x, 75 + 12 * s(t * 0.3 + i), 15, 6)
    oval('#f4ecda', x + 15, 76 + 12 * s(t * 0.3 + i), 20, 7)
    oval('#f4ecda', x + 36, 75 + 12 * s(t * 0.3 + i), 12, 5)
  }
  txt('WET PAINT FORECAST', 160, 21, 14, ink, 2)
  txt('voice bar:  ▂▅▃▆▂▁▃', 160, 194, 10, milk)
  for (let i = 0; i < 9; i++)
    star(i % 2 ? '#fff2cf' : '#f3cc5b', 25 + i * 35, 150 + hash(i) * 61, 2 + hash(i + 2) * 3, 5)
  say(
    [
      'I painted two mountains this morning.',
      'By noon they had made their own weather.',
      'That cloud is heading for my lunch.',
      'The sandwich will need a small umbrella.',
      'Wet paint forecast: mountains with drizzle.',
      'The left peak is partly cloudy and smug.',
      'I used too much blue. Now it is a lake.',
      'Please do not touch the sky. It is still tacky.',
      'A bird landed and became part of the horizon.',
      'The weather in the painting is running late.',
      'I added a sun. The sun asked for a hat.',
      'Fog advisory for the lower brushstrokes.',
      'That cloud has my pickle on it.',
      'The mountains voted for rain. I abstained.',
      'Umbrella recommended for sandwiches and hikers.',
      'The valley is 70 percent turquoise, 30 percent rumor.',
      'A gust moved the treeline two inches left.',
      'I painted a path. The path painted footprints.',
      'High pressure over the yellow hill.',
      'Low pressure, high snack risk.',
      'The forecast calls for more paint.',
      'If the mountains sneeze, cover your canvas.',
      'Tonight: clear, with a chance of signature.',
      'The little clouds are practicing being big.',
      'I left the painting outside. It learned weather.',
      'Bring a jacket. The peak is showing off.',
      'The sandwich umbrella is sold separately.',
      'Stay tuned. The mountains have a five-day plan.',
    ],
    t,
    'bob',
    7,
  )
}
export function quiz(t: number, b: number, id: number) {
  bg('#120e33')
  for (let j = 0; j < 13; j++) box(j % 2 ? '#ce367d' : '#3446bf', j * 27, 0, 3, 240)
  box('#171333', 17, 23, 286, 185)
  box('#f6cd51', 28, 35, 264, 65)
  txt('GUESS THAT BYTE!', 160, 56, 21, '#21203a', 3)
  const value = wrap(f(b * 37) + 0xaa, 256)
  for (let i = 0; i < 8; i++) {
    const bit = (value >> (7 - i)) & 1
    box(bit ? '#57f9da' : '#262440', 53 + i * 28, 84, 21, 8)
    txt(bit ? '1' : '0', 63 + i * 28, 112, 16, milk, 1)
  }
  txt('HEX $' + value.toString(16).toUpperCase().padStart(2, '0'), 160, 142, 17, '#ffdc54', 1)
  for (let i = 0; i < 2; i++) {
    const x = 90 + i * 140
    box(i === f(t / 2) % 2 ? rose : '#443d67', x - 39, 157, 78, 24)
    txt(i === 0 ? 'BUZZ A' : 'BUZZ B', x, 169, 10, milk)
  }
  if (f(t * 2) % 2 === 0)
    txt(['A', 'B'][f(t / 2) % 2] + '!  THE BYTE IS ' + value, 160, 195, 11, mint)
  say(
    [
      'Contestant A is a calculator.',
      'Contestant B is a very fast rock.',
      'The byte is changing its answer.',
      'We will accept hex or interpretive dance.',
      'The bits are lined up like nervous ducks.',
      'Buzz in before the byte changes its mind again.',
      'A zero is just a one wearing a disguise.',
      'Contestant A beeped confidently and incorrectly.',
      'Contestant B rolled forward. That counts.',
      'Hexadecimal is just numbers in a costume.',
      'The audience is a row of blinking LEDs.',
      'If you know the byte, keep it to yourself. Or buzz.',
      'We had a contestant C. C was a potato. Disqualified.',
      'The scoreboard shows vibes, not points.',
      'Binary is easy. You only need two opinions.',
      'That bit flipped because the lights flickered.',
      'Please do not feed the calculator.',
      'The rock is undefeated in the speed round.',
      'A is thinking in decimal. Brave.',
      'B is thinking in gravel. Also brave.',
      'The byte would like a glass of water.',
      'Wrong answers still get a sad trombone in hex.',
      'Today the prize is a slightly used nibble.',
      'Double or nothing. Nothing is also a byte.',
      'The host has forgotten the question. Classic.',
      'Buzz B. The rock has a hunch.',
      'Final byte. Everybody pretend this is tense.',
      'Thank you for guessing. The byte thanks you too.',
    ],
    t,
    'anchor',
    6,
  )
}
export function space(t: number, b: number) {
  bg('#061322')
  for (let i = 0; i < 120; i++) box('#c9eafa', hash(i) * 320, hash(i + 40) * 190, 1, 1)
  oval('#a7d9bf', 253, 119, 46, 46)
  for (let j = 0; j < 4; j++) oval('#416d70', 241 + 9 * s(j * 3), 106 + j * 10, 6, 3)
  oval('#1f1d36', 232, 134, 9, 3)
  const q = t * 0.17,
    x = 160 + 80 * Math.cos(q),
    y = 104 + 49 * Math.sin(q)
  oval('transparent', 160, 105, 85, 53, '#f2c56160', 1)
  push(x, y, Math.atan2(49 * Math.cos(q), -80 * Math.sin(q)))
  poly('#db789a', -10, -4, 5, -10, 14, 0, 5, 10, -10, 4)
  oval('#ffd56a', 3, 0, 3)
  pop()
  for (let i = 0; i < 9; i++) {
    const d = wrap(i * 71 - t * 12, 720),
      z = 1 / (1 + d / 180),
      u = 160 + ((i % 3) - 1) * d * 0.12,
      v = 105 + ((i % 2) - 0.5) * d * 0.12
    oval('#7892ae', u, v, 3 + z * 5, 3 + z * 5)
    line('#94a8bd', 1, u, v, u + 4 * z, v)
  }
  box('#101d33', 12, 12, 125, 39)
  txt('SPACE TRAFFIC', 73, 25, 11, mint, 1)
  txt('FLIGHT 404  HOLD', 74, 39, 9, milk)
  say(
    [
      'Flight 404 is waiting at Station Seven.',
      'A tiny asteroid missed its appointment.',
      'Please merge left of the moon.',
      'Docking bay reports a missing comma.',
      'Hold pattern is just space walking in circles.',
      'Asteroid 12 requests a window seat.',
      'The moon is in the left lane again.',
      'Flight 404 has been delayed by a missing page.',
      'Please dim your headlights. Stars are trying to sleep.',
      'Station Seven is serving soup in zero gravity. Carefully.',
      'A comet cut in line. We logged it.',
      'Docking clamp three is shy today.',
      'Traffic is light, except for the light traffic.',
      'The little pink ship is signaling a picnic.',
      'Please do not honk. Sound is busy elsewhere.',
      'Asteroid belt congestion near exit 9.',
      'Flight 8 lost a decimal. Searching.',
      'The radar blip says hello in Morse snacks.',
      'Bay doors open. Bay doors reconsider.',
      'A satellite asked for directions to Tuesday.',
      'Keep a safe distance of one polite orbit.',
      'The missing comma was found in the cargo hold.',
      'Station Seven apologizes for the asteroid drizzle.',
      'Flight 404 may now taxi toward the anecdote.',
      'Please collect your gravity before exiting.',
      'Control tower is a very serious teapot today.',
      'All clear. Except that one rock. We named it.',
      'Space traffic thanks you for not speeding past Pluto.',
    ],
    t,
    'anchor',
    7,
  )
}
export function metro(t: number, b: number) {
  bg('#f4e9d6')
  box('#fcf8ec', 14, 27, 292, 184)
  const lines = [
    {
      c: '#ed6358',
      p: [
        [33, 57],
        [116, 57],
        [164, 96],
        [286, 96],
      ],
    },
    {
      c: '#428cc7',
      p: [
        [41, 180],
        [96, 131],
        [206, 131],
        [277, 168],
      ],
    },
    {
      c: '#60a879',
      p: [
        [158, 41],
        [158, 73],
        [123, 96],
        [123, 158],
        [203, 184],
      ],
    },
  ]
  for (const route of lines) {
    for (let i = 0; i < route.p.length - 1; i++)
      line(route.c, 6, route.p[i][0], route.p[i][1], route.p[i + 1][0], route.p[i + 1][1])
    for (let i = 0; i < route.p.length; i++) {
      const [x, y] = route.p[i]
      oval('#fff9eb', x, y, 5)
      oval(route.c, x, y, 2)
      txt(['MELON', 'DIP', 'MISO', 'BUN'][Math.floor(x / 75) % 4], x, y - 10, 6, ink)
    }
  }
  const x = wrap(t * 27, 278) + 21
  oval('#342e47', x, 57 + 18 * s(t * 3), 7, 5)
  box('#25263b', 13, 189, 294, 15)
  txt('SERVICE ALERT: BANANA LINE HAS SPLIT', 160, 197, 9, rose, 1)
  say(
    [
      'Transfer at Guacamole Junction.',
      'The pickle express is delayed.',
      'Please mind the gap between tacos.',
      'Snack fare is exact change only.',
      'Banana line has split. Bring a peel kit.',
      'Melon station is sticky but sincere.',
      'Dip platform slippery. Dance carefully.',
      'Miso local now serving extra steam.',
      'Bun express skipping crumbs until further notice.',
      'Please stand behind the mustard line.',
      'The olive branch is not a transfer.',
      'Train of thought arriving on track snack.',
      'Lost and found: one heroic crouton.',
      'Do not hold the doors. The doors are bread.',
      'Guacamole Junction elevators out. Stairs are chips.',
      'Pickle express delayed by a jar lid.',
      'Next train: three minutes, or three bites.',
      'Please keep snacks inside the car.',
      'The map is edible. Please do not eat the map.',
      'Service animal welcome. Service sandwich welcome.',
      'Fare machines accept nickels and compliments.',
      'Red line smells like adventure and ketchup.',
      'Blue line is running on leftover soup.',
      'Green line requests more lettuce.',
      'If you miss your stop, eat the next one.',
      'Transfer tickets punched with a tiny fork.',
      'End of the line is a picnic. Obviously.',
      'Snack transit thanks you for exact change and crumbs.',
    ],
    t,
    'anchor',
    6,
  )
}
export function fire(t: number, b: number) {
  bg('#272333')
  box('#624d42', 20, 21, 280, 203)
  box('#201d29', 31, 30, 258, 184)
  box('#4e3933', 42, 41, 236, 164)
  for (let i = 0; i < 40; i++) {
    const x = 48 + (i % 10) * 23,
      y = 49 + Math.floor(i / 10) * 34
    box(i % 3 ? '#533c35' : '#735348', x, y, 20, 30)
    line('#29232d', 2, x, y, x + 20, y + 30)
  }
  box('#171625', 66, 68, 188, 118)
  box('#392b31', 73, 75, 174, 105)
  for (let i = 0; i < 16; i++) {
    const x = 87 + (i % 6) * 27,
      y = 172 - ((i * 17 + f(t * 12) * 11) % 87),
      h = 17 + hash(i + f(t * 12)) * 42,
      w = 11 + hash(i + 8) * 10
    poly(
      ['#cc3e32', '#ef7439', '#f3b542', '#f7df76'][i % 4],
      x - w,
      y + h,
      x,
      y,
      x + w,
      y + h,
      x,
      y + h - 5,
    )
  }
  for (let i = 0; i < 7; i++) {
    const x = 102 + i * 18,
      y = 159 - 24 * s(t * 4 + i)
    oval('#ffd779', x, y, 5, 8)
  }
  box('#2e3037', 73, 182, 174, 14)
  txt('MANGOSTEEN • YULE 24/7', 160, 13, 11, mint, 1)
  txt('VOLUME: COZY', 160, 189, 10, '#f8c876')
  say(
    [
      'The log has excellent posture.',
      'That ember has been here all week.',
      'Someone put a marshmallow in the CRT.',
      'The fireplace accepts no remote input.',
      'Volume: cozy. Ambition: toast.',
      'The fire is practicing its crackle scales.',
      'A spark filed for a window seat.',
      'Please do not change the channel. The fire is the channel.',
      'This log has tenure.',
      'The hearth smells like a sweater.',
      'Marshmallow watch: still in the CRT. Still a bad idea.',
      'Coals rearranging themselves into a tiny city.',
      'The mantel clock is jealous of the warmth.',
      'If you listen, the fire says mostly fwoosh.',
      'A log rolled over and went back to sleep.',
      'Socks optional. Blankets mandatory.',
      'The flame bowed. We bowed back.',
      'No remote. Yell quietly if you need more cozy.',
      'Ember of the week: the shy one on the left.',
      'The CRT is warm. That is the whole feature.',
      'Please keep cocoa at a respectful distance.',
      'The fire does not do requests. It does vibes.',
      'Ashtray? No. This is a fireplace, not a noir film.',
      'Someone whispered ghost stories. The fire nodded.',
      'The log split with a sound like a polite drum.',
      'Stay until the last spark tells a joke.',
      'Goodnight, little flame. Keep the house company.',
      'Mangosteen yule: now with 12 percent more crackle.',
    ],
    t,
    'bob',
    9,
  )
}
export function bars(t: number, b: number, id: number) {
  bg('#111827')
  const colors = ['#b92127', '#e13d18', '#ee7626', '#e7c635', '#4ea64b', '#2671a8', '#51429a']
  for (let i = 0; i < 7; i++) box(colors[i], (i * 320) / 7, 0, 320 / 7 + 1, 168)
  box('#5a5b58', 0, 168, 320, 72)
  for (let i = 0; i < 7; i++) box(colors[i], (i * 320) / 7, 174, 320 / 7 + 1, 16)
  box('#d8d8d2', 0, 192, 320, 9)
  box('#645b61', 0, 205, 320, 16)
  box('#dad8cf', 0, 223, 320, 17)
  for (let i = 0; i < 40; i++) box(i % 2 ? ink : '#fbf7e8', i * 8, 239, 8, 1)
  txt('MANGOSTEEN TELEVISION', 160, 183, 9, ink, 1)
  txt('GOODNIGHT FROM', 160, 210, 12, milk, 1)
  txt('MANGOSTEEN TV', 160, 230, 19, gold, 1)
  txt('CH ' + id + '   •   END OF BROADCAST', 160, 91, 13, milk, 1)
  say(
    [
      'Goodnight, little signal.',
      'Thank you for watching the geometry.',
      'Please turn off your television.',
      'The test pattern will watch the house.',
      'The bars are going to bed in rainbow order.',
      'If you are still awake, the tone is too.',
      'This concludes our regularly scheduled nonsense.',
      'Please rewind your evening and set it on the shelf.',
      'The antenna is folding itself a tiny blanket.',
      'Static will keep you company until morning.',
      'We leave you with color, then with quiet.',
      'Do not adjust your dreams. They are already crooked.',
      'The station cat has punched out.',
      'Tomorrow we will invent a new triangle.',
      'Sign-off is just a wave with better lighting.',
      'If the screen snows, that is indoor weather.',
      'Thank you, remote. You did your little job.',
      'The volume knob is allowed to rest.',
      'Goodnight to the people inside the test pattern.',
      'Please place leftover jokes in the fridge.',
      'The broadcast is tucking in its corners.',
      'One last beep, for luck.',
      'We will be back after this polite darkness.',
      'If you hear the tone, you are not alone. You are watching.',
      'Fold the night in half. Put it away.',
      'Mangosteen TV is brushing its teeth.',
      'Sleep well. The geometry will still be here.',
      'End of line. End of lime. End of line.',
    ],
    t,
    'bob',
    8,
  )
}
