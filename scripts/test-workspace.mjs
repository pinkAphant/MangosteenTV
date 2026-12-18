// Run against a Vite server with playwright-core and Chrome installed.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const fallback = !!process.env.TV_FALLBACK
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-blink-features=WebMCP,WebMCPTesting', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  if (fallback) await page.addInitScript(() => {
    for (const target of [document, navigator]) Object.defineProperty(target, 'modelContext', { value: undefined })
  })
  await page.goto((process.env.TV_URL ?? 'http://localhost:4448') + '/?channel=44')
  if (fallback) await page.waitForFunction(() => window.mangosteenTV?.list().length)
  else await page.waitForFunction(async () => (await document.modelContext?.getTools())?.length)
  const call = (name, args = {}) => page.evaluate(async ({ name, args }) => {
    if (window.mangosteenTV) return window.mangosteenTV.call(name, args)
    const context = document.modelContext
    const tool = (await context.getTools()).find(t => t.name === name)
    const result = await context.executeTool(tool, args)
    return typeof result === 'string' ? JSON.parse(result) : result
  }, { name, args })
  async function ready(id) {
    for (let i = 0; i < 80; i++) {
      const state = await call('inspect_tv')
      if (state.channel.id === id && state.frameAvailable && state.glassReady) return state
      await page.waitForTimeout(100)
    }
    throw Error('No live picture for CH ' + id)
  }
  const button = name => page.getByRole('button', { name })
  const initial = await ready(44)
  await button('Switch RF to Game').click()
  assert.equal((await ready(0)).rf.station, 44)
  await button('Switch RF to TV').click()
  await ready(44)
  assert.match((await call('read_picture')).png, /^data:image\/png/)
  assert.equal((await call('point_at_tv', { channel: 44, x: 160, y: 26 })).pointers.agent.y, 26)
  await button('More options').click()
  await button('Pause agent controls').click()
  assert.equal((await call('inspect_tv')).agentControlsPaused, true)
  await assert.rejects(call('tune_channel', { channel: 0 }))
  await button('Resume agent controls').click()
  await button('Point at TV').click()
  await page.mouse.click(650, 350)
  const firstPoint = (await call('inspect_tv')).pointers.you
  assert.ok(firstPoint)
  await page.keyboard.down('Alt')
  await page.mouse.click(640, 360)
  await page.keyboard.up('Alt')
  assert.notDeepEqual((await call('inspect_tv')).pointers.you, firstPoint)
  assert.equal((await call('inspect_tv')).cradle.canUndo, false)
  assert.equal((await call('tap_harp', { x: 160, y: 26 })).cradle.purring, true)
  await call('draw_string', { x: 10, y: 60, endX: 90, endY: 66 })
  assert.match(page.url(), /strings=/)
  assert.deepEqual((await call('undo_string')).cradle.strings, initial.cradle.strings)
  await page.getByRole('button', { name: 'Next channel' }).click()
  assert.notEqual((await call('inspect_tv')).channel.id, 44)
  await assert.rejects(call('tap_harp', { x: 160, y: 26 }))
  await assert.rejects(call('tune_channel', { channel: -100 }))
  const station = (await call('inspect_tv')).channel.id
  assert.ok(!(await call('list_channels')).some(c => c.id === 0))
  await button('Switch RF to Game').click()
  await ready(0)
  await call('play_console', { action: 'reboot' })
  const boot = await ready(0)
  assert.equal(boot.rf.station, station)
  assert.equal(boot.console.phase, 'boot')
  for (let i = 0; i < 100 && (await call('inspect_tv')).console.phase === 'boot'; i++)
    await page.waitForTimeout(100)
  assert.equal((await call('inspect_tv')).console.phase, 'menu')
  await page.keyboard.press('ArrowDown')
  assert.equal((await call('inspect_tv')).console.cartridge, 'THE JAM EXPRESS')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowLeft')
  assert.equal((await call('inspect_tv')).console.cartridge, boot.console.cartridge)
  await page.keyboard.press('Enter')
  assert.equal((await call('inspect_tv')).console.phase, 'playing')
  await button('Switch RF to TV').click()
  await ready(station)
  await call('switch_rf', { input: 'game' })
  assert.equal((await ready(0)).console.phase, 'playing')
  await page.keyboard.press('Escape')
  assert.equal((await call('inspect_tv')).console.phase, 'menu')
  await page.keyboard.press('Escape')
  await ready(station)
  for (const channel of [0, 41, 43, 107]) {
    await call('tune_channel', { channel })
    await ready(channel)
    if (channel === 0) await call('play_console', { action: 'fire' })
    if (channel === 41) await call('diner', { action: 'next' })
    if (channel === 43) assert.equal((await call('append_prompt', { text: 'soup' })).antStudio.prompt, 'soup')
    if (channel === 107) assert.equal((await call('adjust_program', { channel, action: 'faster' })).tuning.speed, 1.1)
  }
  const studio = await call('set_view', { view: 'studio' })
  await call('screen_edit', { action: 'adjust' })
  const moved = await call('nudge_screen', { action: 'move', dx: 3, dy: -1 })
  assert.notDeepEqual(moved.display.placement, studio.display.placement)
  await call('screen_edit', { action: 'forward' })
  await assert.rejects(call('set_view', { view: 'watch' }))
  assert.deepEqual((await call('screen_edit', { action: 'cancel' })).display.placement, studio.display.placement)
  for (const channel of [99, 10]) {
    await call('tune_channel', { channel })
    await page.waitForTimeout(500)
    const scene = await call('read_scene')
    assert.equal(scene.channel, channel)
    assert.match(scene.jpeg, /^data:image\/jpeg/)
    assert.ok(scene.corners.topLeft[0] < scene.corners.topRight[0])
  }
  assert.deepEqual(errors, [])
  console.log(fallback ? 'Local workspace tests passed' : 'Native WebMCP workspace tests passed')
} finally {
  await browser.close()
}
