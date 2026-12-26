// Every puppet's mouth closes, opens and stays closed while listening, and hair grows from the skull.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  // Four pages share the puppets, so 61 of them take seconds.
  const reports = await Promise.all([0, 1, 2, 3].map(async (part) => {
  const page = await browser.newPage()
  await page.route('**/puppets.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto((process.env.TV_URL ?? 'http://localhost:4448') + '/puppets.html')
  return page.evaluate(async (part) => {
    const T = await import('/@id/three')
    const { makePuppet } = await import('/src/components/puppetRig.ts')
    const { MOODS } = await import('/src/components/faces.ts')
    const { CRITTERS, SPECIES } = await import('/src/engine/critters.ts')
    const inside = /^(4a0c1e|3a0710|4c0c1e|e8627a|ea6880|e26c7c)$/
    const hex = (o) => o.material.color?.getHexString() ?? ''
    const ray = new T.Raycaster()
    const out = { leaks: {}, stuck: [], hair: 0, gapers: Object.keys(MOODS).filter((m) => MOODS[m].gape && m !== 'startled') }
    // How much of the inside of the mouth shows from the front and from both close-up angles.
    const showing = (puppet, open) => {
      puppet.jaw.rotation.x = open
      puppet.group.updateMatrixWorld(true)
      const solids = []
      puppet.head.traverseVisible((o) => o.isMesh && solids.push(o))
      const at = puppet.jaw.getWorldPosition(new T.Vector3())
      let hits = 0
      for (const turn of [-0.45, 0, 0.45]) {
        const back = new T.Vector3(Math.sin(turn), 0, Math.cos(turn)), side = new T.Vector3(back.z, 0, -back.x)
        for (let i = -24; i <= 24; i++) for (let j = -16; j <= 12; j++) {
          // Off-center, so no ray runs along a seam between two triangles.
          const from = at.clone().addScaledVector(side, i * 0.016 + 0.0007).addScaledVector(back, 5)
          from.y += j * 0.01 + 0.0013
          ray.set(from, back.clone().negate())
          const hit = ray.intersectObjects(solids, false)[0]
          if (hit && inside.test(hex(hit.object))) hits++
        }
      }
      return hits
    }
    for (const look of [...CRITTERS, 'guy', 'dog', 'bug'].filter((_, i) => i % 4 === part)) {
      const puppet = makePuppet({ look, name: 'Test', color: SPECIES[look]?.color ?? '#995544', voice: { voice: 'am_michael' } })
      const shut = showing(puppet, 0)
      if (shut) out.leaks[look] = shut
      if (showing(puppet, 0.42) < 12) out.stuck.push(look)
      puppet.dispose()
    }
    // The open edge of the hair must lie on the skull all the way around.
    for (const glasses of [false, true]) {
      const guy = makePuppet({ look: 'guy', name: 'Test', color: '#3b7a57', hair: '#123456', glasses, voice: { voice: 'am_michael' } })
      const skull = guy.head.children.find((o) => o.isMesh)
      for (const mesh of guy.head.children.filter((o) => o.isMesh && hex(o) === '123456')) {
        const { position, index } = mesh.geometry.attributes.position ? { position: mesh.geometry.attributes.position, index: mesh.geometry.index } : {}
        mesh.updateMatrix()
        const point = (k) => new T.Vector3().fromBufferAttribute(position, k).applyMatrix4(mesh.matrix)
        const id = (k) => point(k).toArray().map((v) => Math.round(v * 1e4) + 0).join()
        const edges = new Map()
        for (let k = 0; k < index.count; k += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
          const u = index.getX(k + a), v = index.getX(k + b)
          if (id(u) === id(v)) continue
          const key = [id(u), id(v)].sort().join('|')
          edges.set(key, [...(edges.get(key) ?? []), u])
        }
        for (const [, uses] of edges) if (uses.length === 1) {
          const p = point(uses[0]).sub(skull.position)
          out.hair = Math.max(out.hair, Math.abs(p.clone().divide(skull.scale).length() - 1) * p.length())
        }
      }
      guy.dispose()
    }
    return out
  }, part)
  }))
  const report = {
    leaks: Object.assign({}, ...reports.map((r) => r.leaks)), stuck: reports.flatMap((r) => r.stuck),
    hair: reports[0].hair, gapers: reports[0].gapers,
  }
  console.log(`mouths that show their insides while shut: ${Object.keys(report.leaks).length}`, JSON.stringify(report.leaks))
  console.log(`mouths that fail to open: ${report.stuck.length}`, report.stuck.join(' '))
  console.log(`moods that listen with an open mouth: ${report.gapers.join(' ') || 'none'}`)
  console.log(`widest gap under the hairline: ${(report.hair * 100).toFixed(2)} cm`)
  assert.deepEqual(report.leaks, {})
  assert.deepEqual(report.stuck, [])
  assert.deepEqual(report.gapers, [])
  assert.ok(report.hair < 0.003, 'hair floats off the skull')
} finally {
  await browser.close()
}
