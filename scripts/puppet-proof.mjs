import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
const out = resolve(process.argv[2] ?? 'dist/puppet-proof')
mkdirSync(out, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage({ viewport: { width: 1200, height: 628 }, deviceScaleFactor: 1.5 })
  await p.route('**/eyes.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<style>body{margin:0;background:#211b32;color:#fff2db;font:650 16px system-ui;text-align:center;display:grid;grid-template-columns:repeat(5,1fr)}section{height:208px;background:radial-gradient(ellipse,#504471,transparent 72%)}img{display:block;width:240px;height:176px}</style>',
    }),
  )
  await p.goto((process.env.TV_URL ?? 'http://localhost:4448') + '/eyes.html')
  await p.evaluate(async () => {
    const { makeCritter } = await import('/src/components/critterRig.ts')
    const { PRESETS } = await import('/src/engine/showScript.ts')
    const T = await import('/@id/three')
    const { CRITTERS, SPECIES } = await import('/src/engine/critters.ts')
    const { MOODS } = await import('/src/components/faces.ts')
    const { makePuppet } = await import('/src/components/puppetRig.ts')
    const { resolveHost } = await import('/parts-lab/host.mjs')
    window.verify = () => {
      const looks = [...CRITTERS, 'guy', 'bug', 'dog']
      for (const look of looks) {
        const host = SPECIES[look] ? resolveHost({ version: 'puppet/1', name: 'Test', species: look }) : null
        const puppet = host
          ? makeCritter(host.member, host.species)
          : makePuppet({ look, name: 'Test', color: '#995544' })
        const eyes = puppet.head.children.filter((obj) => obj.name === 'eye')
        if (eyes.length !== 2) throw Error('Missing eyes on ' + look)
        for (const mood of Object.keys(MOODS)) {
          puppet.face.apply(mood, 1, 1.12)
          puppet.group.updateMatrixWorld(true)
          puppet.head.traverseVisible((obj) => {
            if (!obj.matrixWorld.elements.every(Number.isFinite))
              throw Error(look + ' invalid transform in ' + mood)
          })
          if (mood !== 'panicked' && mood !== 'sleepy') continue
          for (const eye of eyes) {
            // Looking through the optical axis, the pupil should be in front of
            // the white when startled and behind the lid when looking sleepy.
            const origin = eye.localToWorld(new T.Vector3(0.0001, 0.0001, 1))
            const ray = new T.Raycaster(origin, new T.Vector3(0, 0, -1))
            const visible = []
            eye.traverseVisible((obj) => {
              if (obj.isMesh) visible.push(obj)
            })
            const hit = ray.intersectObjects(visible, false)[0]?.object.name
            if (hit !== (mood === 'panicked' ? 'pupil' : 'eyelid'))
              throw Error(look + ' ' + mood + ' hit ' + hit)
          }
        }
        puppet.face.apply('neutral', 1, 0.055)
        if (eyes.some((e) => e.visible)) throw Error('Incomplete blink on ' + look)
        const antlers = puppet.head.children.filter((o) => o.name === 'antler')
        if (host?.species.antlers && antlers.length !== 2 * (3 + host.species.antlers.branches))
          throw Error('Incomplete rack on ' + look)
        puppet.dispose()
      }
      return { rigs: looks.length, moods: Object.keys(MOODS).length }
    }
    const cam = new T.OrthographicCamera(-0.51, 0.51, 0.395, -0.353, 0.01, 20)
    cam.position.z = 5
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
    renderer.setSize(480, 352, false)
    window.sheet = async (portraits) => {
      document.body.replaceChildren()
      if (portraits) {
        document.body.style.gridTemplateColumns = 'repeat(3,1fr)'
        Object.assign(cam, { left: -0.735, right: 0.735, top: 0.91, bottom: -0.49 })
        cam.updateProjectionMatrix()
        renderer.setSize(800, 762, false)
      }
      for (const id of ['hank', 'fern', 'blitz']) {
        const m = PRESETS[id],
          puppet = makeCritter(m),
          scene = new T.Scene()
        const light = new T.DirectionalLight(0xffefd8, 2.05)
        light.position.set(3, 5, 4)
        const rim = new T.DirectionalLight(0xffebce, 2)
        rim.position.set(-3, 4, -3)
        scene.add(puppet.head, new T.HemisphereLight(0xffeeef, 0xffc9bd, 1.65), light, rim)
        puppet.head.position.set(0, 0, 0)
        for (const mood of portraits ? ['neutral'] : ['neutral', 'gloomy', 'sleepy', 'panicked', 'blink']) {
          puppet.face.apply(mood === 'blink' ? 'neutral' : mood, 1, mood === 'blink' ? 0.055 : 1.12)
          renderer.render(scene, cam)
          const section = document.createElement('section'),
            img = document.createElement('img')
          if (portraits) {
            section.style.height = '420px'
            img.style.cssText = 'width:400px;height:381px'
          }
          img.src = renderer.domElement.toDataURL()
          section.append(img, portraits ? m.name + ' · ' + m.look : m.name + ' · ' + mood)
          document.body.append(section)
        }
        puppet.dispose()
      }
      await Promise.all([...document.images].map((i) => i.decode()))
    }
  })
  if (!process.argv.includes('--snapshots-only')) console.log(await p.evaluate(() => window.verify()))
  for (const portraits of [false, true]) {
    await p.evaluate((flag) => window.sheet(flag), portraits)
    await p.screenshot({
      path: resolve(out, portraits ? 'portraits.png' : 'eyes.png'),
      clip: { x: 0, y: 0, width: 1200, height: portraits ? 420 : 628 },
    })
  }
} finally {
  await b.close()
}
