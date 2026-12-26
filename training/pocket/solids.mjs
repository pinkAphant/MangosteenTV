// Each layer has a nominal height and diameter. Vary each dimension independently
// and derive joint centers from the actual preceding surface.
const stacks = {
  'moka pot':
    'boiler 90 78 #555568|waist 46 22 #20232f|pot 104 94 #c0c3cf|lid 110 8 #727282|knob 22 16 #201712',
  'bell jar': 'foot 190 12 #522922|glass 164 210 #9dcbe4|cap 170 10 #bf9b58|ball 32 32 #cfa55a',
  'puck of film in its can': 'can 220 34 #526586|rim 226 10 #b5b9bf|label 132 2 #fff3df|spindle 18 8 #333845',
  'ceramic milk jug': 'heel 90 12 #94604d|belly 112 154 #f2e7cd|neck 64 32 #f2e7cd|stopper 54 18 #844421',
  'wax candle on a dish': 'dish 128 10 #0c7a81|wax 62 128 #f9d076|wick 6 12 #282b32|flame 18 18 #ff9011',
  'brass hotel service bell':
    'plinth 136 20 #321a14|bell 114 54 #eab530|pin 12 24 #704133|button 32 10 #ffe898',
  'chess pawn': 'base 44 8 #252641|stem 20 34 #373851|collar 34 6 #a58339|head 30 30 #373851',
  'fountain pen ink bottle':
    'glass 68 58 #223baf|shoulder 52 8 #19318a|thread 36 8 #182973|cap 42 20 #28242d',
  'pedestal microphone': 'foot 172 20 #252839|shaft 24 286 #999ba1|head 100 100 #4a4f59',
  'round bar stool': 'base 372 26 #212934|shaft 52 610 #847976|seat 376 46 #bd3648',
  'tiny drum': 'base 190 12 #deb543|shell 186 120 #a92d24|rim 194 12 #dfaf40|skin 174 4 #ffe8c0',
  'clay planter': 'saucer 224 20 #803021|pot 186 168 #d96e42|rim 206 28 #f28a5d|soil 178 6 #542f19',
}
const balls = new Set(['head', 'ball', 'flame'])
const factor = (value, delta) => 2 * Math.max(1, Math.round((value * (1 + delta / 100)) / 2))
function* turned() {
  for (const [family, pattern] of Object.entries(stacks)) {
    for (let i = 0; i < 100; i++) {
      const lines = []
      let y = 0
      for (const [k, part] of pattern.split('|').entries()) {
        const [name, width, height, color] = part.split(' ')
        const d = factor(width, ((i % 10) - 4) * 5 + (((k * i) % 7) - 3))
        const h = balls.has(name) ? d : factor(height, (Math.floor(i / 10) - 4) * 6 + (((k * i) % 9) - 4))
        const solid = balls.has(name) ? 'sphere' : 'cylinder'
        lines.push([solid, name, color, 0, y + h / 2, 0, d, ...(solid === 'sphere' ? [] : [h])].join(' '))
        y += h
      }
      yield { family, description: 'A ' + family, source: lines.join('\n'), index: i }
    }
  }
}
function* furniture() {
  for (const [family, color, leg, extra] of [
    ['map table', '#985630', '#61351b', ''],
    ['arcade table', '#343450', '#ff6e7b', 'screen'],
    ['workbench', '#e2ac53', '#253249', 'shelf'],
    ['window seat', '#945536', '#31273a', 'cushion'],
  ]) {
    for (let i = 0; i < 100; i++) {
      const width = 720 + 80 * (i % 10)
      const height = (extra === 'cushion' ? 300 : 560) + 20 * Math.floor(i / 10)
      const depth = 400 + 40 * ((i * 7) % 9)
      const lines = [['box', 'top', color, 0, height + 20, 0, width, 40, depth]]
      for (const [name, sx, sz] of [
        ['fl', -1, 1],
        ['fr', 1, 1],
        ['bl', -1, -1],
        ['br', 1, -1],
      ]) {
        lines.push([
          'box',
          'leg_' + name,
          leg,
          sx * (width / 2 - 50),
          height / 2,
          sz * (depth / 2 - 50),
          60,
          height,
          60,
        ])
      }
      if (extra === 'screen')
        lines.push(['box', extra, '#1ebbc7', 0, height + 42, 0, width - 140, 4, depth - 120])
      if (extra === 'shelf') lines.push(['box', extra, color, 0, 130, 0, width - 40, 20, depth - 40])
      if (extra === 'cushion')
        lines.push(['box', extra, '#55ae91', 0, height + 80, 0, width - 20, 80, depth - 20])
      yield { family, description: 'A ' + family, source: lines.map((l) => l.join(' ')).join('\n'), index: i }
    }
  }
}
export function* solids() {
  yield* turned()
  yield* furniture()
}
