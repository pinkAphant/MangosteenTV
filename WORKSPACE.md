# Sharing a MangosteenTV tab

The viewer and a collaborator work on the same running TV. A second tab has a separate session. No agent, account, relay or automatic streaming is bundled.

In Watch, open **… → Point at TV**, then tap the glass. Alt-click works in all views. Yellow is the viewer, cyan is the agent. Both rings last five seconds. The latest viewer point and its age remain readable until the glass changes. **… → Pause agent controls** stops tool actions while allowing inspection. Human controls remain live.

## Working with the picture

Start with `inspect_tv`. It reports the current channel, view, glass readiness, pointers, display and channel-specific state. Use `list_channels` to find a station without retuning. The channel number is its ID. After a change, inspect again if the 3D glass is still loading. The tuner and 3D renderer commit independently.

On CH 44, `inspect_tv` reports the cat's position and string endpoints. Use `point_at_tv` with the current channel and the cat's coordinates to show where it is. Use `tap_harp` to actually pet it. Drawing and undoing use the viewer's string history and URL. A drag starting on an existing peg moves that peg.

`read_picture` returns a PNG of the current 2D broadcast. `read_scene` returns a JPEG of the WebGL scene with projected glass corners, including 3D programs and local models. HTML overlays and the CSS skyline are outside that image. Neither read includes audio. Image reads happen on demand. The agent host must support processing image data URLs.

Studio changes share the viewer's edit history. Start with `screen_edit` and action `adjust`, use `nudge_screen`, then commit or cancel. Cancel restores the start of the shared edit. File import and export stay with the viewer.

## Connecting

On supported browsers the app registers tools through the [WebMCP imperative API](https://developer.chrome.com/docs/ai/webmcp/imperative-api). An agent needs access to that browser tab through a WebMCP host. If the browser lacks registration support, same-page scripts can use the local API. It is accessible to scripts already running in the page and opens no network port.

```js
const tv = window.mangosteenTV
const tools = tv.list()
const state = await tv.call('inspect_tv')
if (state.cradle && state.glassReady) {
  const { x, y } = state.cradle.cat
  await tv.call('point_at_tv', { channel: state.channel.id, x, y })
}
```

## Browser tests

Run `npm run dev`, then run these commands in a separate shell with Google Chrome installed. The tests launch an isolated Chrome profile. Set TV_URL to override the default http://localhost:4448.

```sh
test_dir=$(mktemp -d)
npm install --prefix "$test_dir" playwright-core@1.66.0
cp scripts/test-workspace.mjs "$test_dir/"
node "$test_dir/test-workspace.mjs"
TV_FALLBACK=1 node "$test_dir/test-workspace.mjs"
```

## Puppet TV: CH 45 and CH 46

CH 45 airs 3D puppet shows. CH 46 is the Voice Lab. Both render into one exact 640x480 buffer with the captions and buttons drawn inside it, then pass through a CRT shader. Tap the glass: on CH 45 it re-rolls the speaker's voice, on CH 46 it presses the lab's buttons.

Making a show, from least to most effort:

```
?channel=45&brief=dogs and bugs: argue about a haunted sandwich
```

A brief mentioning dogs, bugs or news picks the cast. Everything after the colon becomes the subject. The agent tool `play_show` takes the same one-line brief. Same-page scripts can also pass a full `mangosteen-show/1` object (see `src/shows/dogs-and-bugs.json`):

```js
window.mangosteenShow.play({ format: 'mangosteen-show/1', title: 'MY SHOW', set: 'yard', cast: {...}, cues: [...] })
```

Cues are `title`, `cam`, `say` and `act`. `src/engine/showScript.ts` validates and clamps every field, so a bad script plays badly instead of breaking.

Add `&writer=model` to let a small in-browser model (SmolLM2-135M, about 100 MB, downloaded once) write the next episode in a Web Worker while the current one airs. It writes one line at a time and takes a couple of minutes on CPU. If it fails, the channel falls back to the seeded mad-lib writer.

Voice Lab: pick a Parlando voice, a puppet, a style blend, pitch, speed and range, then press COPY CAST JSON to paste the settings into a show's cast. The agent tool `voice_lab` sets the same things. `inspect_tv` reports the current show, speaker, line and lab settings.
