import type { View } from './components/WatchScene'
import type { ActiveSourceId } from './components/StudioBar'
import type { useScreenEditor } from './components/ScreenEditor'
import { saveHarp } from './components/CradleGlass'
import { currentSpecial, dinerKey } from './engine/ant47Diner'
import { ant47Runtime } from './engine/ant47Model'
import { handleStudioKey, readAntStudio } from './engine/ant47Studio'
import { DISPLAY_ARCHETYPES } from './engine/displayCadCompiler'
import { CABLE_CHANNELS, consoleStatus, consoleButton } from './engine/interdimensionalCable'
import { glass, mark, session } from './engine/sharedGlass'
import { choice, integer, tool, useWebMCP } from './engine/webmcp'
import { playShow, puppetState } from './engine/showBus'
import { LOOKS, VOICES } from './engine/showScript'
import { labSnapshot, setLab } from './engine/voiceLab'

const guide = CABLE_CHANNELS.map(({ id, title, label, fps, tuning }) =>
  ({ id, title, label, fps, adjustable: !!tuning }))
const channelId = { type: 'integer', enum: guide.map(c => c.id) } as const
const x = integer(5, 315), y = integer(5, 214)

export function useWorkspace(app: {
  view: View; channel: typeof CABLE_CHANNELS[number]; audioEnabled: boolean
  voiceMode: string; operatorId: string; showWireframe: boolean
  activeSource: ActiveSourceId; uploaded: boolean; editor: ReturnType<typeof useScreenEditor>
  switchRF(): void; station: number
  selectChannel(index: number): void; setView(view: View): void
  setActiveSource(id: ActiveSourceId): void; setShowWireframe(value: boolean): void
  handleCycleOperator(): void; handleToggleAudio(): void; handleToggleVoiceMode(): void
  handleCycleCartridge(): void; handleBootConsole(): void; sendBreakfast(): void
  stepBreakfast(direction: 1 | -1): void
}) {
  const { channel, view, editor } = app
  const { id, tuning } = channel
  const plate = () => currentSpecial() ?? ant47Runtime.getActiveBreakfast()
  const frame = () => glass.frame?.channel === id ? glass.frame : null
  function requireChannel(expected: number) {
    if (id !== expected || glass.channel !== id) throw Error('Inspect TV again. Channel changed or glass loading.')
  }
  function harp() {
    requireChannel(44)
    const h = frame()?.harp
    if (!h || view === 'studio') throw Error('Wait for CH 44 in watch or picture view')
    if (h.editing) throw Error('A player is dragging a string')
    return h
  }
  function studio() {
    if (view !== 'studio') throw Error('Open studio view first')
  }
  function idle() {
    if (editor.mode !== 'orbit') throw Error('Screen edit in progress')
  }
  function viewerPoint() {
    const p = glass.marks.get('you')
    if (p?.channel === id) return { x: p.x, y: p.y, secondsAgo: Math.floor((performance.now() - p.until + 5000) / 1000) }
  }
  function inspect() {
    const h = frame()?.harp
    return {
      rf: { input: id === 0 ? 'game' : 'tv', station: app.station },
      channel: guide.find(c => c.id === id), view,
      glassReady: glass.channel === id, frameAvailable: !!frame(),
      agentControlsPaused: session.paused,
      guideOpen: !!document.querySelector('dialog[open]'),
      lastViewerPoint: viewerPoint(),
      pointers: Object.fromEntries([...glass.marks].filter(([, p]) =>
        p.channel === id && p.until > performance.now()).map(([who, { x, y }]) => [who, { x, y }])),
      audioEnabled: app.audioEnabled, voice: app.voiceMode,
      display: { source: app.activeSource, uploadedAvailable: app.uploaded, wireframe: app.showWireframe,
        operator: app.operatorId, mode: editor.mode, placement: editor.placement, canUndo: editor.canUndo },
      tuning: tuning && { speed: tuning.speed.value, chaos: tuning.chaos.value, palette: tuning.paletteLabel.value },
      console: id === 0 ? consoleStatus() : undefined,
      diner: id === 41 ? { name: plate()?.name, key: plate()?.key, special: !!currentSpecial() } : undefined,
      antStudio: id === 43 ? readAntStudio() : undefined,
      puppet: id === 45 || id === 46 ? { ...puppetState, lab: id === 46 ? labSnapshot() : undefined } : undefined,
      cradle: id === 44 ? {
        cat: { location: 'Top center, on the cloud above the harp', x: 160, y: 26 },
        purring: h && h.purrUntil > h.time, editing: h?.editing, canUndo: h?.canUndo,
        strings: h?.strings.map(({ a, b, hz, color }) => ({ a, b, hz, color })),
      } : undefined,
    }
  }

  useWebMCP({
    inspect_tv: tool('Read the shared MangosteenTV tab, program, viewer and agent pointers, studio and live instruments. Coordinates are 320×240 from top left.', {}, inspect, true),
    list_channels: tool('Read cable stations. Use switch_rf for the separate game console.', {}, () => guide.slice(1), true),
    switch_rf: tool('Slide the RF adapter between TV and RambutanOS. Keeps the tuned station and current game.', {
      input: choice('tv', 'game'),
    }, p => {
      idle()
      if ((p.input === 'game') !== (id === 0)) app.switchRF()
    }),
    read_scene: tool('Read one rendered 3D TV scene including bowling, calibration, pointers and cabinet. Returns JPEG data URL and projected glass corners in image pixels. Excludes HTML overlays.', {}, () => {
      requireChannel(id)
      if (!glass.capture) throw Error('Scene loading')
      return glass.capture()
    }, true),
    read_picture: tool('Read current 2D broadcast as PNG data URL, excluding room and overlays. Unavailable for 3D or calibration.', {}, () => {
      const f = frame()
      if (!f) throw Error('No 2D frame available yet for this channel')
      return { channel: id, png: f.canvas.toDataURL() }
    }, true),
    point_at_tv: tool('Show a cyan ring on this channel for five seconds. Viewer can Alt-click a yellow ring. 320×240 from top left.', {
      channel: channelId, x: integer(0, 319), y: integer(0, 239),
    }, p => {
      requireChannel(p.channel)
      mark('agent', p.x, p.y)
    }),
    tune_channel: tool('Tune by channel ID from list_channels. Legacy ID 0 cold-boots the console. Prefer switch_rf.', { channel: channelId }, p => {
      idle()
      if (id !== p.channel) app.selectChannel(guide.findIndex(c => c.id === p.channel))
    }),
    set_view: tool('Frame the room, picture alone or editing studio.', { view: choice('watch', 'picture', 'studio') }, p => {
      idle()
      app.setView(p.view)
    }),
    set_audio: tool('Enable or mute TV sound. Browser playback may require a user gesture.', { enabled: { type: 'boolean' } as const },
      p => { if (app.audioEnabled !== p.enabled) app.handleToggleAudio() }),
    cycle_voice: tool('Advance speech engine between Parlando, Browser and Synth.', {}, app.handleToggleVoiceMode),
    adjust_program: tool('Change one live control on an adjustable broadcast.', {
      channel: channelId, action: choice('faster', 'slower', 'more chaos', 'less chaos', 'palette'),
    }, p => {
      requireChannel(p.channel)
      if (!tuning) throw Error('This broadcast has no tuning controls')
      if (p.action.endsWith('chaos') && id !== 107) throw Error('Chaos is available on CH 107')
      if (p.action === 'palette') tuning.togglePalette()
      else if (p.action.endsWith('chaos')) tuning.changeChaos(p.action === 'more chaos' ? 1 : -1)
      else tuning.changeSpeed(p.action === 'faster' ? 1 : -1)
    }),
    play_console: tool('RF GAME. Arrows select a cartridge, fire skips BIOS or starts the game. Menu returns to the deck. Reboot resets game.', {
      action: choice('up', 'down', 'left', 'right', 'fire', 'menu', 'swap', 'reboot'),
    }, ({ action }) => {
      requireChannel(0)
      if (action === 'swap') app.handleCycleCartridge()
      else if (action === 'reboot') app.handleBootConsole()
      else consoleButton(action)
    }),
    diner: tool('CH 41. Browse plates, toggle specials, eat again or send current breakfast to CH 43.', {
      action: choice('previous', 'next', 'menu', 'eat', 'send'),
    }, ({ action }) => {
      requireChannel(41)
      if (action === 'send') {
        idle()
        if (!plate()) throw Error('Breakfast loading')
        app.sendBreakfast()
      } else if (action === 'menu') dinerKey('Escape')
      else if (action === 'eat') { if (!dinerKey(' ')) ant47Runtime.clearPin() }
      else {
        const dir = action === 'next' ? 1 : -1
        if (!dinerKey(dir === 1 ? 'ArrowRight' : 'ArrowLeft')) app.stepBreakfast(dir)
      }
    }),
    append_prompt: tool('CH 43. Type into the current ANT-47 prompt, replacing demo text or a plate.', {
      text: { type: 'string', pattern: "^[a-zA-Z0-9 ,:?!&.'-]{1,80}$" } as const,
    }, ({ text }) => {
      requireChannel(43)
      const state = readAntStudio()
      if (!state.demo && !state.plate && state.prompt.length + text.length > 80) throw Error('Prompt exceeds 80 characters')
      for (const char of text) handleStudioKey(char)
    }),
    ant_controls: tool('CH 43. Change mode, remix or split with Enter, erase one character or resume demo with Escape.', {
      key: choice('ArrowLeft', 'ArrowRight', 'Enter', 'Backspace', 'Escape'),
    }, p => { requireChannel(43); handleStudioKey(p.key) }),
    tap_harp: tool('CH 44. Pet the cat at (160,26), pluck a string or drop rain on empty glass.', { x, y }, p => {
      const h = harp()
      h.begin(p)
      h.end(p)
    }),
    draw_string: tool('CH 44. Drag between points. Starting on a peg moves it. Shortening below 10 pixels removes it.', {
      x, y, endX: x, endY: y,
    }, p => {
      const h = harp()
      if (Math.hypot(p.x - p.endX, p.y - p.endY) < 10) throw Error('Drag at least 10 pixels')
      h.begin({ x: p.x, y: p.y })
      if (!h.end({ x: p.endX, y: p.endY })) throw Error('Harp full. Move an existing peg.')
      saveHarp(h)
    }),
    undo_string: tool('CH 44. Undo the last shared string edit.', {}, () => {
      const h = harp()
      if (!h.undo()) throw Error('No string edit to undo')
      saveHarp(h)
    }),
    play_show: tool('CH 45. Air a new episode from a one-line brief, such as "dogs and bugs: argue about a snack". Mention dogs, bugs or news to pick the cast. Replaces the current show.', {
      brief: { type: 'string', pattern: "^[a-zA-Z0-9 ,:?!&.'-]{3,160}$" } as const,
    }, ({ brief }) => {
      requireChannel(45)
      playShow(brief)
    }),
    voice_lab: tool('CH 46. Set the lab puppet and its Parlando voice, then optionally speak. styles is a blend like "happy:0.6,angry:0.3" (empty for none; names: happy sad angry loud soft slow fast tender excited tired whisper). Pitch is semitones, speed and range are percent.', {
      look: choice(...LOOKS), voice: choice(...VOICES),
      styles: { type: 'string', pattern: '^([a-z]+:[0-9.]+(,[a-z]+:[0-9.]+)*)?$' } as const,
      pitch: integer(-8, 8), speed_pct: integer(80, 130), range_pct: integer(30, 200),
      say: { type: 'boolean' } as const,
    }, p => {
      requireChannel(46)
      const style = Object.fromEntries(p.styles.split(',').filter(Boolean).map(kv => {
        const [name, weight] = kv.split(':')
        return [name, Number(weight)]
      }))
      setLab({ look: p.look, voice: p.voice, style, pitch: p.pitch, speed: p.speed_pct / 100, range: p.range_pct / 100 }, p.say)
    }),
    select_display: tool('Studio. Load another TV and reset screen placement. Uploaded means the current local import.', {
      source: choice('glb:trisotron', 'glb:uploaded', ...DISPLAY_ARCHETYPES.map(a => a.id)),
    }, p => {
      studio()
      idle()
      if (p.source === 'glb:uploaded' && !app.uploaded) throw Error('No imported TV')
      app.setActiveSource(p.source)
    }),
    studio_control: tool('Studio. Cycle tactile operator or toggle wireframe.', {
      action: choice('operator', 'wireframe'),
    }, p => {
      studio()
      if (p.action === 'operator') app.handleCycleOperator()
      else app.setShowWireframe(!app.showWireframe)
    }),
    nudge_screen: tool('Studio adjust mode. Move or resize by broadcast pixels. Positive dx goes right or wider, positive dy up or taller.', {
      action: choice('move', 'resize'), dx: integer(-320, 320), dy: integer(-240, 240),
    }, p => {
      studio()
      if (editor.mode !== 'adjust' || !editor.placement) throw Error('Start adjust mode first')
      editor.nudge(p.action, p.dx, p.dy)
    }),
    screen_edit: tool('Studio. Start fitting, drawing or adjusting the glass. Undo, commit or cancel the shared edit.', {
      action: choice('pick', 'draw', 'adjust', 'undo', 'commit', 'cancel', 'forward', 'back'),
    }, ({ action }) => {
      studio()
      if (action === 'pick' || action === 'draw') return editor.start(action)
      if (editor.mode === 'orbit' && action !== 'adjust') throw Error('Start a screen edit first')
      if (action === 'cancel') return editor.close(true)
      if (action === 'undo' && editor.canUndo) return editor.undo()
      if (!editor.placement || action === 'undo') throw Error('No placement or undo available')
      if (action === 'commit') editor.close()
      else if (action === 'adjust') editor.start(action)
      else editor.depth(action === 'forward' ? 1 : -1)
    }),
  })
}
