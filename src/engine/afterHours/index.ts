import { begin, pop } from './ink'
import { kitchen, forest, race, temple, nursery, skate, alley, swamp, mall } from './shows'
import { music } from './music'
import { mars, knit, tank, orb, attic, iron, fruit, ufo } from './access'
import { fold, disk, train, spoon, paint, quiz, space, metro, fire, bars } from './late'
import { cableAudio } from '../cableAudio'

function station(
  label: string,
  title: string,
  draw: (t: number, beat: number, id: number, chaos: number) => void,
  bpm: number,
  fps = 24,
  bits = 5,
  width = 640,
) {
  return { label, title, draw, bpm, fps, bits, width, speed: 1, chaos: 0.3 }
}
export const afterHours = [
  station('Chef', 'MICROWAVE EUCLID', kitchen, 120),
  station('Glass', 'GLASS • GEOMETRY IN THE WILD', forest, 60, 20, 5, 320),
  station('Oval', 'OVAL OVERDRIVE', race, 156, 30),
  station('Temple', 'TRISTEMPLE • VERTEX HARMONY', temple, 72),
  station('Baby', 'SOFT FRIENDS', nursery, 80),
  station('Skate', 'EXTREME! KICKFLIP ZOO', skate, 144, 12),
  station('Alley', 'ALLEY 10 • RENT IS DUE', alley, 92, 12),
  station('Heck', 'HECK • PRIVATE SWAMP', swamp, 64, 15, 5, 320),
  station('Mall', 'VACANCY • LIMINAL SPACES', mall, 60, 24),
  station('Strings', 'ORCHESTRAL', music, 84),
  station('Rap', 'BOOM BAP', music, 92),
  station('DJ', 'EDM / DJ', music, 128),
  station('Salsa', 'SALSA', music, 108),
  station('Cage', '4\'33" • JOHN CAGE', music, 60),
  station('Noise', 'MODULAR NOISE', music, 173, 15, 3, 320),
  station('VHS', 'LO-FI SYNTHWAVE', music, 80),
  station('Jazz', 'JAZZ FUSION', music, 116),
  station('Punk', 'PUNK / GARAGE', music, 188, 12, 3, 320),
  station('Chip', 'CHIPTUNE', music, 150, 24, 3, 320),
  station('Drone', 'AMBIENT / DRONE', music, 48),
  station('Banjo', 'HONKY-TONK', music, 112),
  station('Dub', 'REGGAE / DUB', music, 76),
  station('Mars', 'MARS WEATHER', mars, 96),
  station('Knit', 'PUBLIC ACCESS KNITTING', knit, 88),
  station('Tank', 'AQUARIUM 24/7', tank, 60, 24, 5, 320),
  station('Orb', 'THE ORB • PAID PROGRAM', orb, 120),
  station('Ghost', 'GHOST REALTY', attic, 60),
  station('Iron', 'EXTREME IRONING', iron, 132),
  station('Fruit', 'FRUIT FUTURES', fruit, 120),
  station('UFO', 'UFO WATCH', ufo, 60, 15, 3, 320),
  station('Fold', 'ORIGAMI HOUR', fold, 80),
  station('Disk', 'DEFRAGMENTER TV', disk, 120, 15, 3, 320),
  station('Rail', 'CABOOSE CAM', train, 100, 30, 5, 320),
  station('Relics', 'CURSED ROADSHOW', spoon, 72),
  station('Paint', 'HAPPY LITTLE POLYGONS', paint, 68),
  station('Byte', 'GUESS THAT BYTE!', quiz, 120, 15, 3, 320),
  station('Space', 'SPACE TRAFFIC CONTROL', space, 60),
  station('Metro', 'SNACK TRANSIT', metro, 96),
  station('Yule', 'CRT YULE LOG', fire, 60, 20, 3, 320),
  station('End', 'MANGOSTEEN SIGN-OFF', bars, 60),
].map((spec, i) => ({
  ...spec,
  id: 100 + i,
  code: 'CH ' + (100 + i),
  label: 100 + i + ' ' + spec.label,
}))
let revision = 0

export function paletteBits(id: number) {
  return afterHours[id - 100]?.bits ?? 5
}

export function tuningRevision() {
  return revision
}

export function tune(id: number, control: 'speed' | 'chaos' | 'palette', change: number) {
  const show = afterHours[id - 100]
  if (!show) return
  if (control === 'speed') show.speed = Math.max(0.5, Math.min(2, show.speed + change * 0.1))
  else if (control === 'chaos') show.chaos = Math.max(0, Math.min(2, show.chaos + change * 0.25))
  else {
    show.bits = show.bits === 3 ? 5 : 3
    revision++
  }
}

export function broadcast(ctx: CanvasRenderingContext2D, id: number, time: number) {
  const show = afterHours[id - 100],
    t = time * show.speed
  cableAudio.score(id, show.bpm, t, show.speed)
  ctx.save()
  ctx.translate(Math.sin(t * 7) * show.chaos * 2, Math.cos(t * 5.1) * show.chaos * 2)
  begin(ctx)
  show.draw(t, (t * show.bpm) / 60, id, show.chaos)
  pop()
  ctx.restore()
}
