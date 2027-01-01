import type { KhrCadDocument } from '@khr3/cad'

// The drop rig simulates one body with analytic, axis-aligned colliders.
// Reject unsupported geometry instead of silently changing its physics.
export const propSystem = `Write a single @khr3/cad KhrCadDocument JSON object. No fences or commentary.
Use meters, +Y up, front +Z, floor at Y=0. Convert millimeters by dividing by 1000.
Use exactly one dynamic body with id Base and density 500. Use 1 to 64 touching solids.
Every solid has a unique lowercase snake_case name, color #rrggbb and center at [x,y,z].
Use box with size [width,height,depth], sphere with radius, or vertical cylinder with radiusBottom and height.
Use positive numeric dimensions. No programs, rotations, expressions or additional keys.
Example {"name":"Block","bodies":[{"id":"Base","motion":"dynamic","density":500,"solids":[{"kind":"box","name":"block","color":"#c85545","at":[0,0.1,0],"size":[0.4,0.2,0.3]}]}]}`

function fields(record: Record<string, unknown>, keys: string[]) {
  if (!record || typeof record !== 'object' || Array.isArray(record) ||
      Object.keys(record).length !== keys.length || !keys.every(k => Object.hasOwn(record, k)))
    throw Error('Expected fields ' + keys.join(', '))
}
function number(n: number, positive = false) {
  if (!Number.isFinite(n) || Math.abs(n) > 100 || (positive && n <= 0))
    throw Error('Invalid prop measurement in meters')
}
function vector(values: number[], positive = false) {
  if (!Array.isArray(values) || values.length !== 3) throw Error('Expected three coordinates')
  values.forEach(v => number(v, positive))
}

export function parseProp(text: string): KhrCadDocument {
  if (text.length > 32768) throw Error('Prop exceeds 32 KiB')
  const doc = JSON.parse(text)
  fields(doc, ['name', 'bodies'])
  if (typeof doc.name !== 'string' || !doc.name.trim() || doc.name.length > 80 ||
      !Array.isArray(doc.bodies) || doc.bodies.length !== 1) throw Error('Expected one named prop')
  const body = doc.bodies[0]
  fields(body, ['id','motion','density','solids'])
  if (body.id !== 'Base' || body.motion !== 'dynamic' || body.density !== 500 ||
      !Array.isArray(body.solids) || !body.solids.length || body.solids.length > 64)
    throw Error('Expected one dynamic Base body, density 500 and 1–64 solids')
  const names = new Set<string>()
  for (const s of body.solids) {
    const keys = ['kind','name','color','at']
    if (s?.kind === 'box') {
      fields(s, [...keys, 'size'])
      vector(s.size, true)
    } else if (s?.kind === 'sphere') {
      fields(s, [...keys, 'radius'])
      number(s.radius, true)
    } else if (s?.kind === 'cylinder') {
      fields(s, [...keys,'radiusBottom','height'])
      number(s.radiusBottom, true)
      number(s.height, true)
    } else throw Error('Unsupported prop solid')
    vector(s.at)
    if (typeof s.name !== 'string' || !/^[a-z][a-z0-9_]{0,39}$/.test(s.name) || names.has(s.name) ||
        typeof s.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(s.color))
      throw Error('Expected unique part names and hex colors')
    names.add(s.name)
  }
  return doc
}

// Import the shipped example cards and archived study fixtures at the boundary.
export function importCard(text: string) {
  if (text.trimStart().startsWith('{')) return text
  const solids = text.trim().split(/\r?\n/).map(line => {
    const [kind,name,color,...tokens] = line.trim().split(/\s+/)
    const count = kind === 'box' ? 6 : kind === 'cylinder' ? 5 : kind === 'sphere' ? 4 : 0
    if (!count || tokens.length !== count || tokens.some(v => !/^-?\d{1,5}$/.test(v)))
      throw Error('Invalid solid ' + line.slice(0,80))
    const [x,y,z,w,h,d] = tokens.map(v => Number(v)/1000)
    const dimensions = kind === 'box' ? {size:[w,h,d]} :
      kind === 'sphere' ? {radius:w/2} : {radiusBottom:w/2,height:h}
    return {kind,name,color,at:[x,y,z],...dimensions}
  })
  const json = JSON.stringify({name:'Assembly',bodies:[{id:'Base',motion:'dynamic',density:500,solids}]})
  parseProp(json)
  return json
}

// The fitting and connectivity tools operate on center and extent tuples in mm.
export function measurements(text: string) {
  const doc = parseProp(text)
  return doc.bodies[0].solids!.map(s => {
    if (s.kind !== 'box' && s.kind !== 'sphere' && s.kind !== 'cylinder') throw Error('Unsupported solid')
    const dims = s.kind === 'box' ? s.size : s.kind === 'sphere' ? [2*Number(s.radius)] :
      [2*Number(s.radiusBottom),s.height]
    return [s.kind,s.name,s.color,...[...s.at!,...dims].map(v=>Math.round(Number(v)*1e6)/1000)].join(' ')
  }).join('\n')
}
