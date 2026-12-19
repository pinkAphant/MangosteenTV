import {
  c,
  s,
  bg,
  box,
  txt,
  oval,
  line,
  poly,
  star,
  push,
  pop,
  say,
  milk,
  ink,
  gold,
  rose,
  mint,
} from './ink.ts'
const names = [
  'ORCHESTRAL',
  'BOOM BAP',
  'EDM / DJ',
  'SALSA',
  'THE MISSING BATON',
  'MODULAR NOISE',
  'LO-FI SYNTHWAVE',
  'JAZZ FUSION',
  'PUNK / GARAGE',
  'CHIPTUNE',
  'AMBIENT / DRONE',
  'HONKY-TONK',
  'REGGAE / DUB',
]
const scenes = [
  ['#26264b', '#f7c66b', 'ORCHESTRA SEAT 3'],
  ['#39263d', '#e94b67', 'MIC CHECK / CHECK'],
  ['#291f4b', '#5ff5df', 'DJ PULP ON DECK'],
  ['#8c293c', '#ffcf68', 'ONE MORE CLAVE!'],
  ['#f3eee2', '#121116', 'ROOM TONE'],
  ['#141927', '#ff634f', 'CABLES ARE NOT SNARES'],
  ['#282052', '#fc8967', 'TAPE WARP 1.04X'],
  ['#173c49', '#f1b45b', 'CHORDS ON PROBATION'],
  ['#e5c35d', '#26202a', 'GARAGE BAND #4'],
  ['#191b49', '#75f5c7', 'INSERT COIN?'],
  ['#172033', '#b88bff', 'INHALE...'],
  ['#59371f', '#f2ce8a', 'SALOON / NO WIFI'],
  ['#172b36', '#61e9cc', 'ECHO ECHO ECHO'],
]
export function music(t: number, b: number, id: number) {
  const n = id - 109,
    [sky, accent, sub] = scenes[n] ?? scenes[0]
  bg(sky)
  if (id === 113) {
    box('#c9c6bd', 0, 0, 320, 240)
    for (let i = 0; i < 14; i++) box('#d4d1c8', i * 26, 0, 1, 240)
    for (let i = 0; i < 10; i++) box('#d4d1c8', 0, i * 26, 320, 1)
    txt('INTERMISSION', 160, 36, 15, '#282530', 1)
    txt(names[n], 160, 59, 14, '#282530', 2)
    for (let j = 0; j < 4; j++) box('#25232e', 96 + j * 34, 95, 4, 48)
    oval('#16151d', 160, 143, 69, 9)
    const tip = 136 + Math.sin(t * 0.6) * 43
    box('#282530', tip, 146, 42, 2)
    box(gold, tip, 145, 10, 4)
    txt('HAS ANYONE CHECKED UNDER THE STAGE?', 160, 172, 10, '#57535a')
    const left = 227 - (Math.floor(t) % 228)
    box('#25232e', 57, 203, 206, 24)
    txt(
      'BACK IN   ' + Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2),
      160,
      215,
      13,
      milk,
    )
    say(MUSIC_LINES[113], t, 'anchor', 8)
    return
  }
  for (let i = 0; i < 17; i++)
    poly(
      i % 2 ? '#ffffff0a' : '#00000013',
      i * 21 - 20,
      0,
      i * 21 - 2,
      0,
      i * 21 + 6,
      240,
      i * 21 - 30,
      240,
    )
  for (let j = 0; j < 5; j++) {
    const y = 50 + j * 14
    line('#ffffff22', 1, 22, y, 298, y)
    for (let x = 0; x < 44; x++)
      box(accent, x * 6.3 + 23, y + 4 * Math.sin(x * 0.53 + t * 2 + j), 3, 2)
  }
  if (id === 109) {
    for (let j = 0; j < 5; j++) {
      const x = 82 + j * 38
      oval('#c68b70', x, 146, 4, 19)
      line('#e3c5a8', 2, x, 117, x, 94)
      for (let q = 0; q < 4; q++) line('#edddca', 1, x, 102 + q * 6, x + 23, 104 + q * 6)
      line('#edddca', 2, x - 13, 142, x - 13, 171)
      line('#edddca', 2, x + 13, 142, x + 13, 171)
    }
  } else if (id === 110 || id === 111) {
    box('#15111d', 38, 109, 246, 66)
    box('#4b283b', 44, 115, 234, 53)
    for (let j = 0; j < 14; j++)
      box(
        (j + Math.floor(b)) % 2 ? accent : milk,
        51 + j * 16,
        119 + 6 * Math.sin(j + t * 3),
        10,
        3,
      )
    if (id === 110) {
      oval('#242334', 160, 139, 15, 31, milk)
      for (let j = 0; j < 3; j++) star(accent, 112 + j * 48, 137, 14, 4, t, 0.55)
    } else {
      oval('#27233b', 164, 134, 43, 37, milk, 3)
      oval(ink, 164, 134, 30, 26)
      oval(accent, 164, 134, 11 + 6 * (b % 1))
    }
  } else if (id === 112) {
    oval('#fd653c', 160, 112, 50)
    for (let j = 0; j < 13; j++)
      poly('#ebbf83', 136, 139 + j * 7, 182, 139 + j * 7, 244, 182 + j * 7, 74, 182 + j * 7)
    for (let j = 0; j < 3; j++) star('#ffd066', 40 + j * 125, 70, 17, 5, t + j)
  } else if (id === 114) {
    for (let j = 0; j < 6; j++) {
      box('#394357', 43 + j * 42, 77, 27, 48)
      for (let q = 0; q < 4; q++)
        oval(q === j % 4 ? rose : mint, 49 + (q % 2) * 14 + j * 42, 86 + Math.floor(q / 2) * 21, 3)
    }
    for (let j = 0; j < 15; j++) {
      c.strokeStyle = ['#f17155', '#62e5d4', '#eed36c', '#be8bef'][j % 4]
      c.lineWidth = 2 + (j % 2)
      c.beginPath()
      c.moveTo(56 + (j % 6) * 42, 124)
      c.bezierCurveTo(
        8 + j * 27,
        182 + 27 * Math.sin(t + j),
        298 - j * 15,
        32 + 28 * Math.sin(t + j),
        48 + (j % 6) * 42,
        154,
      )
      c.stroke()
    }
  } else if (id === 115) {
    for (let j = 0; j < 6; j++) box(j % 2 ? '#413670' : '#67517f', 138, 123 + j * 13, 44, 14)
    box('#231c42', 0, 179, 320, 61)
    for (let j = 0; j < 19; j++) {
      const x = j * 20 - 30
      line('#44e8e8', 1, x, 238, x + 120, 179)
      line('#e789be', 1, 160, 179, x, 240)
    }
    oval('#ffbf76', 160, 116, 34)
  } else if (id === 116) {
    for (let j = 0; j < 7; j++) {
      const x = 72 + j * 28
      oval('#d99547', x, 142, 4, 28)
      line('#f3cf86', 2, x, 123, x, 101)
      line('#eecc88', 1, x - 13, 102, x + 14, 102)
    }
  } else if (id === 117 || id === 118) {
    if (id === 117) {
      poly('#ddb181', 80, 106, 223, 106, 228, 169, 83, 169, ink, 3)
      for (let j = 0; j < 6; j++) line('#543a36', 1, 102 + j * 20, 126, 102 + j * 20, 164)
    } else {
      box('#9f364a', 64, 113, 194, 64)
      for (let j = 0; j < 8; j++) box(j % 2 ? '#262239' : '#f5c44f', 80 + j * 21, 123, 13, 29)
    }
  } else if (id === 119) {
    for (let j = 0; j < 4; j++)
      oval(j % 2 ? '#6ee0cb' : '#ba82ff', 160, 133, 69 + j * 17, 26 + j * 11, '#ffffff33', 1)
    oval('#f7e4b4', 160, 128, 31)
    for (let j = 0; j < 5; j++)
      oval('#f7e4b4', 160 + Math.cos(t + j) * 54, 132 + Math.sin(t + j) * 22, 3)
  } else if (id === 120) {
    poly('#b77841', 58, 94, 254, 94, 240, 139, 71, 139, ink, 3)
    for (let j = 0; j < 5; j++) oval('#e1bb82', 83 + j * 38, 112, 8, 7)
    line(milk, 3, 160, 84, 160, 62)
    line(milk, 1, 140, 64, 180, 58)
  } else {
    box('#242737', 39, 80, 55, 86)
    box('#242737', 226, 80, 55, 86)
    for (let j = 0; j < 4; j++)
      oval(
        j % 2 ? accent : '#e4d6c3',
        66 + (j % 2) * 191,
        96 + Math.floor(j / 2) * 42,
        13,
        13,
        ink,
        2,
      )
    for (let j = 0; j < 5; j++)
      line(accent, 2, 124 + j * 17, 70 + 14 * Math.sin(t * 1.3 + j), 124 + j * 17, 172)
  }
  txt(names[n] ?? names[0], 160, 29, 17, milk, 1)
  txt(sub, 160, 189, 10, accent)
  if (id !== 113) say(MUSIC_LINES[id] ?? MUSIC_LINES[109], t, 'anchor', 8)
}

const MUSIC_LINES: Record<number, string[]> = {
  109: [
    'ORCHESTRA SEAT 3',
    'The timpani is late. The timpani is always late.',
    'Please turn to the page with the polite thunder.',
    'Violin two has a crush on the triangle.',
    'The conductor lost the downbeat in the couch.',
    'Cello section requests more rosin and less drama.',
    'This rest is not a nap. It is a very long rest.',
    'French horn, you are in the wrong fairy tale.',
    'Snare drum, softer. The mouse is sleeping.',
    'The flute is doodling a bird in the margin.',
    'Seat 3 has the best view of the missing baton.',
    'Piccolo, indoor voice. This is a concert hall.',
    'The bassoon coughed in 3/4 time.',
    'Strings, please stop racing the woodwinds.',
    'Harp, that glissando knocked over a music stand.',
    'Brass, save the fanfare for the snack table.',
    'The score says pianissimo. The tuba says no.',
    'Oboe, tune to the sad pickle.',
    'Percussion brought a cowbell. Of course.',
    'We will start when the triangle finds its ding.',
    'Audience, the cough you hear is written in.',
    'Second movement: slightly more soup.',
    'The violas are holding a very small meeting.',
    'Encore means we play until the lights get shy.',
    'Please welcome the triangle. It has one job.',
    'And a one, and a two, and a tiny confused three.',
    'ORCHESTRA SEAT 3 / PLEASE CLAP ON THE REST',
  ],
  110: [
    'MIC CHECK / CHECK',
    'Check check. The mic is a shy potato.',
    'If you can hear me, clap once and then nap.',
    'The beat dropped. We found it under the couch.',
    'Kick drum wants a snack. We gave it a snack.',
    'This verse is about a sandwich that believed.',
    'Scratch the record. Not the furniture.',
    'Boom bap is just a polite explosion.',
    'The hi-hat is gossiping with the snare.',
    'Mic check. The check bounced. The mic stayed.',
    'Please spit bars, not actual bars of soap.',
    'The DJ nodded. That is a legal document.',
    'Bass so low it found a basement apartment.',
    'I wrote this rhyme on a napkin at 3:47.',
    'The crowd is one folding chair and a plant.',
    'Head nod if you have ever lost a left sock.',
    'The 808 is wearing indoor shoes.',
    'Freestyle about the weather inside a hat.',
    'Rewind. The beat wants another chance.',
    'Sample clearance: the sample is a spoon.',
    'Put your hands up. Then put them down. Safety.',
    'The chorus is the word snack, sixteen times.',
    'Vinyl crackle is the secret ingredient.',
    'If the mic squeals, that is the song now.',
    'One more take. The first take became folklore.',
    'Boom. Bap. Thank you. Drink water.',
    'MIC CHECK / THE CHECK IS IN THE MAIL',
  ],
  111: [
    'DJ PULP ON DECK',
    'The drop is fashionably late.',
    'Hands up. Then wash them. Then hands up.',
    'This kick drum pays rent in the basement.',
    'Filter sweep. The filter found a quarter.',
    'Glow sticks are just shy lightsabers.',
    'The MIDI pad blinked first. We blinked back.',
    'Sidechain means the bass is being polite.',
    'DJ Pulp requests more pulp, less peril.',
    'If you hear a beep, dance at the beep.',
    'The laser is decorative. Please do not high-five it.',
    'Build up. Build up. We are still building.',
    'The drop happened in another zip code.',
    'BPM 128, mood 129.',
    'Turntable left is the serious turntable.',
    'Turntable right is the snack turntable.',
    'Somebody unplugged the fog. We used steam.',
    'This breakdown is a nap with a kick drum.',
    'Clap on two and four and occasionally seven.',
    'The booth smells like orange soda and destiny.',
    'EQ the highs until the hats apologize.',
    'A USB stick contains the entire night.',
    'If the lights strobe, blink in 4/4.',
    'The wobble is intentional. The wobble is art.',
    'Last song. Then one more last song.',
    'DJ Pulp thanks the speakers for their service.',
    'EDM / PLEASE DO NOT LICK THE MIDI PADS',
  ],
  112: [
    'ONE MORE CLAVE!',
    'The clave is the boss. The clave knows.',
    'Maracas, not too spicy. Medium spicy.',
    'Cowbell entered. Cowbell will not leave.',
    'Salsa means the floor is a conversation.',
    'One two three, then a little shoulder.',
    'The piano montuno is gossiping in major.',
    'Brass hit. Everyone pretends they planned it.',
    'Please leave room for the imaginary partner.',
    'Conga slap. Conga apologize. Conga slap.',
    'The clave missed a beat and blamed the hat.',
    'Spin once. Spin twice. Do not spin into soup.',
    'Bass guitar is walking to the snack table.',
    'If you forget the step, invent a better step.',
    'The güiro is a frog with a day job.',
    'Heat: medium. Rhythm: extra.',
    'Trombone slide into the weekend.',
    'Clap on two. Clap on the offbeat if brave.',
    'The dance floor is a frying pan. Stay loose.',
    'Somebody yelled azucar. We brought actual sugar.',
    'The clave is three notes and a whole personality.',
    'Partner optional. Rhythm mandatory.',
    'Timbalero requests more coffee and less advice.',
    'One more clave. Then one more one more.',
    'Shoes off if the shoes are arguing.',
    'Thank the band. Thank the cowbell. Go home dancing.',
    'SALSA / THE COWBELL HAS THE FLOOR',
  ],
  113: [
    'HAS ANYONE CHECKED UNDER THE STAGE?',
    'The baton is on intermission. Permanently.',
    'We found a pencil. Not the baton. A pencil.',
    'Room tone is the orchestra holding its breath.',
    'Under the stage: dust, a shoe, no baton.',
    'The countdown is decorative. So is the hope.',
    'A violin case contained a sandwich. Still no baton.',
    'Please remain seated. The silence is the program.',
    'Lost baton, answers to Maestro Stick.',
    'We checked the tuba. The tuba checked us.',
    'Intermission snack: one nervous mint.',
    'The stage manager is whispering to a chair.',
    'If you see a thin stick, do not conduct with it.',
    'The podium is lonely. We put a hat on it.',
    'Back in 3:47, or when the baton feels like it.',
    'Someone conducted with a breadstick. Close.',
    'The missing baton may be conducting elsewhere.',
    'Quiet please. We are listening for a tiny wood click.',
    'The usher found a baton. It was a carrot.',
    'Orchestra still on break. Break still on orchestra.',
    'A note on the stand: GONE FOR A WALK.',
    'We will resume when the stick returns from lunch.',
    'The empty stage is doing its best.',
    'Has anyone checked the hat check?',
    'The timer is lying. Time is also lying.',
    'Thank you for waiting with professional patience.',
    'If the baton returns, clap with dignity.',
  ],
  114: [
    'CABLES ARE NOT SNARES',
    'The patch cable wants to be a snake.',
    'Please do not pet the modular. It bites in C.',
    'Oscillator one is having a feeling.',
    'The LFO is late and proud of it.',
    'I plugged the output into yesterday.',
    'Noise is just a choir of tiny mistakes.',
    'The rack is overflowing. The floor is the rack now.',
    'Filter open. Filter closed. Filter gossiping.',
    'That scream is a sine wave that saw a bill.',
    'Clock sync failed. We used a metronome potato.',
    'The red cable is spicy. The blue cable is soup.',
    'Do not unplug the cable labeled DO NOT.',
    'White noise, pink noise, beige noise, Tuesday noise.',
    'The sequencer is stuck on a very brave blip.',
    'CV in. CV out. CV lost in the couch.',
    'I turned a knob. The room changed species.',
    'Modular means the song is a wiring diagram.',
    'The speaker asked for a smaller scream.',
    'Patch until the lights blink in agreement.',
    'That click is the module thinking.',
    'Feedback is the sound eating itself politely.',
    'If it smells like toast, unplug something.',
    'The noise floor is actually a very messy floor.',
    'One more cable. There is always one more cable.',
    'Thank you for listening to organized static.',
    'MODULAR NOISE / CABLES ARE NOT PETS',
  ],
  115: [
    'TAPE WARP 1.04X',
    'The sunset grid is slightly crooked. Mood.',
    'Cassette hiss is the ocean for indoor kids.',
    'This pad is detuned on purpose. Trust the warp.',
    'Rewind the night. Play it slower.',
    'The car on the cover is going nowhere, beautifully.',
    'VHS tracking: acceptable, haunted, warm.',
    'Synthwave means the 80s sent a postcard.',
    'The snare has too much reverb and not enough shame.',
    'Palm trees drawn by a tired triangle.',
    'Night drive. No destination. Extra chorus.',
    'The tape wobbled. We called it vibrato.',
    'Chrome sky, plastic ocean, one brave saxophone.',
    'Please dim the dashboard. The song is driving.',
    'Side B is the same feelings, different jacket.',
    'The drum machine is wearing sunglasses indoors.',
    'A mullet of sound. Respect the mullet.',
    'Fade out. The sunset is not done.',
    'The equalizer is a tiny city at dusk.',
    'If the tape eats itself, that is a feature.',
    'Neon rain on a windshield that is not there.',
    'Bassline cruising in the slow lane.',
    'The mix is warm because the tape was in a pocket.',
    'Do not fast forward the melancholy.',
    'Last track: title unknown, feelings specific.',
    'Thank you for parking under the fake moon.',
    'LO-FI SYNTHWAVE / TAPE WARP IS A LIFESTYLE',
  ],
  116: [
    'CHORDS ON PROBATION',
    'The saxophone is thinking out loud.',
    'Walking bass means the bass has errands.',
    'This chord borrowed a note and never returned it.',
    'Jazz fusion: when the solo takes the scenic route.',
    'The drummer is arguing with the metronome. Gently.',
    'Please clap on the one. The one is hiding.',
    'Upright bass, please stand up straight.',
    'The piano played a color that is not on the chart.',
    'Solo starts now. Solo is still going. Solo lives here.',
    '7 sharp 11, or as we call it, the spicy Tuesday.',
    'The ride cymbal is gossiping in triplets.',
    'Somebody shouted yeah. The band took it personally.',
    'Fusion means the funk wore a turtleneck.',
    'The chord chart has coffee rings and secrets.',
    'Bass solo. The room became a submarine.',
    'If you understand it, you are early.',
    'The sax quoted a nursery rhyme. Accidentally cool.',
    'Comp the piano like you are tucking it in.',
    'Odd meter: seven, because four was too easy.',
    'The guitar is playing weather.',
    'Take five. Take six. Take the long way home.',
    'Jazz hands optional. Jazz ears required.',
    'The coda is a rumor we keep believing.',
    'Last chorus, unless the sax disagrees.',
    'Thank you. Tip the walking bass.',
    'JAZZ FUSION / CHORDS STILL ON PROBATION',
  ],
  117: [
    'GARAGE BAND #4',
    'One two three four, and then we panic.',
    'The amp is louder than the plan.',
    'Power chord. Then the same power chord, angrier.',
    'Please ignore the lawnmower. It is in the band.',
    'The singer forgot the words and invented better ones.',
    'Distortion is just enthusiasm with a pedal.',
    'Garage door open. Neighbors warned. Neighbors ignored.',
    'The drummer counted in with a sandwich.',
    'Bass line: two notes, infinite confidence.',
    'If it feeds back, lean into the squeal.',
    'Safety pin guitar strap. Fashion and first aid.',
    'This song is ninety seconds. We will play it twice.',
    'The setlist is written on a pizza box.',
    'Punk means the chorus arrives before you are ready.',
    'Kick drum, please stay in the garage.',
    'We tuned to the smoke alarm. Close enough.',
    'Crowd of three. One of them is a cat.',
    'Breakdown. Everybody jumps. Somebody hits the shelf.',
    'The bridge is a scream with manners.',
    'Encore means we play the first song again, faster.',
    'The van is the green room. The van is also the venue.',
    'Turn it up until the tools rattle.',
    'Thank you garage. Thank you amp. Go home ringing.',
    'Last chord. Let it ring until the ice cream truck.',
    'Punk / garage / the neighbors have opinions',
    'GARAGE BAND #4 / STILL NOT INVITED TO THE FESTIVAL',
  ],
  118: [
    'INSERT COIN?',
    'The game cart is humming the title screen.',
    'Press start. Then press it again, for luck.',
    'Square wave is a beep that went to college.',
    'The hero has three lives and one sandwich.',
    '8-bit means the pixels have opinions.',
    'Jump on the beat. Collect the little notes.',
    'The boss music started. The boss is a toaster.',
    'High score: still held by AAA.',
    'Insert coin. The coin was a bottle cap. Accepted.',
    'Continue? Yes. Always yes.',
    'The overworld theme is stuck in my head. Good.',
    'Pause menu. Stretch. Unpause into chaos.',
    'Power-up obtained: slightly louder beep.',
    'The chiptune choir is four blips in a trench coat.',
    'Secret warp: down the pipe, left, then snack.',
    'Game over is just a dramatic intermission.',
    'The cartridge was blown on. It felt respected.',
    'Arpeggio means the chord is running up the stairs.',
    'Pixel explosion. Dignity intact.',
    'Player two is a very determined houseplant.',
    'Save point is a glowing tile and a promise.',
    'The final level is just the first level, night version.',
    'Credits roll. The credits are also 8-bit.',
    'Thank you for playing. Please take your quarter.',
    'CHIPTUNE / INSERT SNACK',
    'INSERT COIN? THE MACHINE SAID MAYBE',
  ],
  119: [
    'INHALE...',
    'Exhale. The drone will hold the note for you.',
    'This pad is a cloud that learned harmony.',
    'No drums. The heartbeat volunteered.',
    'Please float. Chairs optional.',
    'The sine wave is doing yoga.',
    'A slow chord change, like a plant growing.',
    'If you hear a cricket, the cricket is in key.',
    'Ambient means the song is the room.',
    'The orb is breathing in 4/4, very slowly.',
    'Inhale the mint. Exhale the Tuesday.',
    'This drone has been going since breakfast.',
    'A distant bell. Then a closer hush.',
    'The mix is a blanket with speakers.',
    'Do not clap. The drone is shy.',
    'Overtones arriving like polite guests.',
    'The low end is a warm floorboard.',
    'Time is optional. The note is not.',
    'A shimmer. Then the shimmer sits down.',
    'Please dim the thoughts. The pad has this.',
    'The drone changed key while you blinked.',
    'Sleep is allowed. Snoring should try to match pitch.',
    'Long tone. Longer tone. Longest polite tone.',
    'The fade is so slow it might be a lifestyle.',
    'Thank you for listening to almost nothing, beautifully.',
    'AMBIENT / DRONE / PLEASE REMAIN A CLOUD',
    'INHALE... THE NOTE WILL WAIT',
  ],
  120: [
    'SALOON / NO WIFI',
    'The banjo is faster than the rumor.',
    'Howdy. The piano is slightly out of tune and proud.',
    'Two-step. Then two more steps. Then pie.',
    'The hat is doing most of the singing.',
    'Fiddle, please do not saw the barstool.',
    'This song is about a horse who paid his tab.',
    'Yeehaw is a complete sentence here.',
    'The saloon doors squeak in G.',
    'Boot scoot. Mind the spittoon. It is decorative.',
    'Banjo roll. The roll is also a dinner roll.',
    'The upright bass is wearing boots.',
    'Somebody lost a spur. The spur is keeping time.',
    'Chorus: the same four chords, friendlier.',
    'The bartender nodded. Song approved.',
    'No wifi. Plenty of twang.',
    'If the piano keys stick, sing louder.',
    'A tumbleweed crossed the stage. Guest appearance.',
    'The singer yodeled by accident. We kept it.',
    'Last call for pie. Music continues.',
    'Dust on the boots, shine on the chorus.',
    'The harmonica is a tiny train with feelings.',
    'Clap on two and four and the good jokes.',
    'This ballad is about a cactus with a crush.',
    'Thank you pardner. Tip your hat to the banjo.',
    'HONKY-TONK / THE PIANO HAS SEEN THINGS',
    'SALOON / PLEASE CHECK YOUR SPURS AT THE DOOR',
  ],
  121: [
    'ECHO ECHO ECHO',
    'The spring reverb is a tiny ocean.',
    'Bass so deep the floor filed a complaint.',
    'Offbeat skank. Then a little more skank.',
    'Dub means the echo is the lead singer.',
    'The delay repeats your hello until it becomes weather.',
    'Speaker stack tall enough to have weather too.',
    'One drop. Then wait. Then one more drop.',
    'The echo of the snare is still on vacation.',
    'Please sway. Jumping is also legal.',
    'The mixer is painting with mute buttons.',
    'Siren delay. Then a polite apology delay.',
    'Bassline walking through a canyon of repeats.',
    'The hi-hat is a rainstick with a day job.',
    'Version two: same song, more space.',
    'If you hear yourself twice, the dub is working.',
    'The echo chamber is just a very confident hallway.',
    'Organ bubble. Then the bubble pops in stereo.',
    'Toast the engineer. The engineer is a knob.',
    'The delay time is set to one thoughtful blink.',
    'Roots, rock, then a canyon.',
    'Mute the vocal. The echo will finish the sentence.',
    'Heavy bass. Light feet.',
    'The last repeat takes the long way home.',
    'Thank you. The echo thanks you too. Too. Too.',
    'REGGAE / DUB / ECHO HAS THE LAST WORD',
    'ECHO ECHO ECHO / PLEASE WAIT FOR THE REPEAT',
  ],
}
