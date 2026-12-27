// Print the captioned, silent loop for Kolmo's drive-in. Run against npm run dev.
// node scripts/print-traffic.mjs ../Kolmo/site/public/traffic.mp4
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { chromium } from 'playwright-core'

const fps = 15
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  await page.route('**/traffic.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto((process.env.TV_URL ?? 'http://localhost:4448') + '/traffic.html')
  const duration = await page.evaluate(async () => {
    const T = await import('/@id/three')
    const { makeSet, makePuppet, animatePuppet, frameCloseUp } = await import('/src/components/puppetRig.ts')
    const { drawHud, W, H } = await import('/src/components/puppetHud.ts')
    const { busCrossing } = await import('/src/components/subtitleBus.ts')
    const { validateShow } = await import('/src/engine/showScript.ts')
    const { timeline, locate } = await import('/src/engine/timeline.ts')
    const { reactionTo } = await import('/src/components/faces.ts')
    const { loadRepoShow } = await import('/src/engine/repoScripts.ts')
    const episode = await loadRepoShow('the-sky-has-been-patched')
    const show = validateShow(episode)
    const starts = timeline(show)
    const scene = new T.Scene()
    const set = makeSet(show.set)
    scene.background = new T.Color(set.background)
    const sun = new T.DirectionalLight(set.sun, 2.5)
    sun.position.set(3, 6, 4)
    const rim = new T.DirectionalLight(0xb4baff, 2.2)
    rim.position.set(-2, 3, -4)
    scene.add(set.group, sun, rim, new T.HemisphereLight(0xfff5f0, 0xaf89c5, 1.45))
    const cam = new T.PerspectiveCamera(45, W / H, 0.1, 60)
    const gl = new T.WebGLRenderer({ antialias: true })
    gl.setSize(W, H)
    gl.toneMapping = T.ACESFilmicToneMapping
    const cast = Object.fromEntries(Object.entries(show.cast).map(([id, spec], n) => {
      const p = makePuppet(spec)
      p.group.position.set((n - 0.5) * 1.85, 0.24, 0)
      scene.add(p.group)
      return [id, p]
    }))
    const buffer = () => {
      const c = document.createElement('canvas')
      c.width = W
      c.height = H
      return c.getContext('2d')
    }
    const hud = buffer(), output = buffer()
    window.frame = time => {
      const { i, offset, shot } = locate(show, starts, time)
      const cue = show.cues[i]
      const talk = cue.do === 'say'
      const speaker = talk ? show.cast[cue.who].name : ''
      const mood = cue.emote ?? 'neutral'
      for (const [id, p] of Object.entries(cast)) {
        const lead = cue.who === id
        const speaking = talk && lead
        const env = speaking ? Math.min(1, offset * 10, (starts[i + 1] - time) * 7) *
          (0.52 + 0.36 * Math.sin(offset * 24) + 0.12 * Math.sin(offset * 13)) : 0
        const toward = !lead && talk ? -Math.sign(p.group.position.x) * 0.42 : 0
        animatePuppet(p, lead && cue.do === 'act' ? cue.anim : null, offset, speaking,
          time + p.group.position.x, false, { mood: lead ? mood : reactionTo(mood, i, offset), age: offset, toward }, env)
        p.jaw.rotation.x = env * 0.43
        p.group.rotation.y -= p.group.position.x * 0.09
      }
      if (cast[shot]) {
        frameCloseUp(cam, cast[shot])
      } else {
        cam.position.set(0, 1.63, 3.85)
        cam.lookAt(0, 1.37, 0)
      }
      gl.render(scene, cam)
      drawHud(hud, { title: cue.do === 'title' ? cue : undefined, caption: talk ? cue.text : '',
        speaker, busX: busCrossing(show, starts, time) }, 'CH 48   MANGOSTEEN TV', time)
      output.drawImage(gl.domElement, 0, 0)
      output.drawImage(hud.canvas, 0, 0)
      return output.canvas.toDataURL('image/jpeg', 0.94).split(',')[1]
    }
    return starts.at(-1)
  })
  const encoder = spawn(process.env.FFMPEG ?? 'ffmpeg', ['-nostdin', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', 'pipe:0',
    '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', '-y', process.argv[2] ?? 'traffic.mp4'], { stdio: ['pipe', 'ignore', 'inherit'] })
  const finished = once(encoder, 'exit')
  for (let n = 0; n < Math.ceil(duration * fps); n++) {
    const jpeg = await page.evaluate(t => window.frame(t), n / fps)
    if (!encoder.stdin.write(Buffer.from(jpeg, 'base64'))) await once(encoder.stdin, 'drain')
    if (n % (fps * 5) === 0) console.log(n / fps, 'of', duration)
  }
  encoder.stdin.end()
  if ((await finished)[0] !== 0) throw new Error('Could not encode traffic.mp4')
} finally {
  await browser.close()
}
