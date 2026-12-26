// Kolmo 0.32 exposes physical stroke on the exported wheel nodes. Older
// versions store radius + sag in travel and require a different calibration.
import fs from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const dir = '.training/pocket/vehicles/'
fs.mkdirSync(dir, { recursive: true })
const kolmo = process.env.KOLMO_ROOT ?? '../Kolmo-TV'
const { disposeKhrBundle } = await import(
  pathToFileURL(resolve(kolmo, 'node_modules/@khr3/core/dist/index.js'))
)
const pkg = JSON.parse(fs.readFileSync(resolve(kolmo, 'package.json')))
assert.equal(pkg.version, '0.32.0')
const { buildVehicle, rigToKhrBundle, disposeRigBundle, exportKhrBundleToGlb, loadKhrGlb } = await import(
  pathToFileURL(resolve(kolmo, 'dist/cars.js'))
)
const types = ['pickup', 'pickup-ext', 'car-2door-trunk', 'car-4door-trunk', 'minivan', 'suv-4door']
function measurements(wheels) {
  assert.equal(wheels.length, 4)
  const span = (i) =>
    Math.max(...wheels.map((w) => w.position[i])) - Math.min(...wheels.map((w) => w.position[i]))
  const stroke = Math.min(...wheels.map((w) => w.travel))
  assert(wheels.every((w) => w.staticSag > 0 && w.staticSag < w.travel && w.springK > 0 && w.dampingC > 0))
  return [span(2), span(0), stroke].map((value) => value * 1000)
}
async function measure(type, options, file) {
  const rig = buildVehicle(type, options)
  const bundle = rigToKhrBundle(rig)
  try {
    if (!file) return measurements(bundle.wheels)
    const data = await exportKhrBundleToGlb(bundle)
    const asset = await loadKhrGlb(data)
    try {
      const wheels = asset.json.nodes
        .filter((n) => /^wheel_(fl|fr|rl|rr)$/.test(n.name))
        .map((n) => {
          const wheel = n.extras.ecctrl
          const point = asset.scene.getObjectByName(n.name).position.toArray()
          assert(point.every((x, i) => Math.abs(x - wheel.position[i]) < 1e-6))
          return wheel
        })
      const actual = measurements(wheels)
      fs.writeFileSync(dir + file + '.glb', data)
      return actual
    } finally {
      disposeKhrBundle(asset)
    }
  } finally {
    disposeRigBundle(bundle)
    rig.dispose()
  }
}
function regress(points) {
  const avg = (col) => points.reduce((s, p) => s + p[col], 0) / points.length
  const x = avg(0),
    y = avg(1)
  const slope =
    points.reduce((s, p) => s + (p[0] - x) * (p[1] - y), 0) / points.reduce((s, p) => s + (p[0] - x) ** 2, 0)
  assert(Number.isFinite(slope) && slope > 0)
  return { slope, offset: y - slope * x }
}
async function train() {
  const models = {},
    rows = []
  for (const type of types) {
    const points = [[], [], []]
    for (const wheelbaseScale of [0.86, 1, 1.18])
      for (const trackScale of [0.9, 1, 1.12])
        for (const rideHeightM of [0, 0.04, 0.08, 0.12]) {
          const options = { wheelbaseScale, trackScale, rideHeightM, suspensionTravelM: 0.5 }
          const measured = await measure(type, options)
          for (const [i, param] of [wheelbaseScale, trackScale, rideHeightM].entries())
            points[i].push([measured[i], param])
          rows.push({ type, options, measured })
        }
    models[type] = points.map(regress)
  }
  fs.writeFileSync(dir + 'calibration.jsonl', rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
  fs.writeFileSync(dir + 'weights.json', JSON.stringify(models, null, 2))
  console.log(rows.length, 'calibration builds')
  return models
}
async function fit(models, type, mm, file) {
  assert(types.includes(type) && mm.length === 3 && mm.every(Number.isFinite))
  const [wheelbaseScale, trackScale, minLift] = models[type].map(
    ({ slope, offset }, i) => slope * mm[i] + offset,
  )
  // Round upward on the garage's 1 cm lift grid and leave one mm of stroke margin.
  const rideHeightM = Math.max(0, Math.ceil((minLift + 0.001) * 100) / 100)
  const suspensionTravelM = mm[2] / 1000
  if (
    wheelbaseScale < 0.82 ||
    wheelbaseScale > 1.25 ||
    trackScale < 0.85 ||
    trackScale > 1.25 ||
    rideHeightM > 0.32 ||
    suspensionTravelM < 0.14 ||
    suspensionTravelM > 0.5
  )
    throw Error('Outside the garage settings')
  const options = { wheelbaseScale, trackScale, rideHeightM, suspensionTravelM }
  const actual = await measure(type, options, file)
  const error = actual.map((x, i) => Math.abs(x - mm[i]))
  assert(
    error.every((value) => value < 1),
    JSON.stringify({ type, mm, actual }),
  )
  return { type, target: mm, options, actual, error, file: file + '.glb' }
}
if (process.argv.length > 2) {
  const [type, ...numbers] = process.argv.slice(2)
  const mm = numbers.map(Number)
  console.log(await fit(JSON.parse(fs.readFileSync(dir + 'weights.json')), type, mm, [type, ...mm].join('-')))
} else {
  const models = await train()
  const report = []
  for (const type of types) {
    for (const [i, mm] of [
      [2850, 1620, 320],
      [3010, 1710, 390],
      [2760, 1540, 235],
    ].entries()) {
      report.push(await fit(models, type, mm, type + '-' + i))
    }
  }
  fs.writeFileSync(dir + 'results.json', JSON.stringify(report, null, 2))
  console.log(
    report.length,
    'GLBs measured, maximum error in mm',
    Math.max(...report.flatMap((r) => r.error)),
  )
}
