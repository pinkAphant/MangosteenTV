# MangosteenTV

Procedural N64-style 3D puppet television, pixel-stage edition, and 24 kHz KittenTTS voice synthesis.

Episodes live in `src/shows/` and movies live in `src/movies/`. Both directories accept **flat `.script` screenplays** and legacy `.json` cue files natively across the 3D TV player, Writers Room (`/writers-room.html`), Vite manifest, and pixel catalog builder.

---

## Flat Screenplay Format (`.script`)

One beat per line, zero curly braces. Comments start with `#`; blank lines are ignored.

### Episode Example (`src/shows/<slug>.script`)

```text
TITLE: BORING BOB
EP: S1E1 The Curly Braces
CHANNEL: 76
SET: workshop
SEED: 447
CAST: bobby, clod, ant, tun

[title S1E1  THE CURLY BRACES]
[cam wide]
bobby (neutral): I wrote down my Tuesday plan. Four plain lines on one index card.
[act clod hop 0.8]
clod (panicked): Bare lines! Out in the open! Without a single cushioning bracket!
[face tun smug 1.2]
tun (smug): Watch your toes. He brought out the nested velvet punctuation.
[fx 1.2]
[title ZERO BRACES | Four lines. Still standing.]
```

### Movie Example (`src/movies/<slug>.script`)

Adding any `[set <scene>]` line promotes a script to `mangosteen-movie/1` (Channel 35):

```text
TITLE: THE LONG WAY ROUND
RATING: G
SEED: 300
CAST: bobby, ant, tun, gerald=frog

[title A TINY ADVENTURE]

[set orchard]
[cam wide]
bobby (neutral): One red apple, please.
[hold 1]

[set workshop]
[cam wide]
tun (giddy): Drop it on the bench and look.
[title PLAIN. UNOPENED. |]
```

---

## Reference

### Header Fields

| Header | Scope | Description |
|---|---|---|
| `TITLE:` | Show & Movie | Series title (e.g. `BORING BOB`, `TECHNICALLY BEARS`) or film title. |
| `EP:` | Show | Episode code and title, e.g. `S1E1 The Curly Braces`. |
| `CHANNEL:` | Show | Cable station number matching `stations` in `src/engine/showScript.ts` (omit to resolve from `TITLE:`). Movies always air on Channel `35`. |
| `SET:` | Show | Single built scene from `SETS` (e.g. `workshop`, `counter`, `beigemansion`, `camp`). |
| `RATING:` | Movie | `G` (default) or `PG`. |
| `SEED:` | Show & Movie | Deterministic unsigned integer seed for camera, idle motion, and voice delivery. |
| `FOOD:` | Show & Movie | Optional 1–2 snack/prop names (`pizza`, `fries`, `camera, onigiri`) dropped on `[fx]`. |
| `CAMERA:` | Show & Movie | Optional `manual` (hold shots across speakers verbatim without auto-cuts) or `auto`. |
| `CAST:` | Show & Movie | Comma-separated global preset IDs (`bobby, clod, ant, tun, hank, pickles`) or one-off characters as `id=look` (`gerald=frog`). |
| `ACTOR <id>:` | Show & Movie | Optional diff-only overrides (`name="Lady Beatrice" color=#c46a2a accent=#f0d0a0 hair=#6b5137 scale=1.1 glasses=true wear=scarf+shades voice=EN_M1 native=true speed=0.98 pitch=-4 range=0.65 style=tired:0.3+soft:0.4`). |

### Cue Tags & Dialogue

| Syntax | Meaning |
|---|---|
| `[title SUBTITLE]` | Title card using `TITLE:` as the headline and `SUBTITLE` underneath (3s hold). |
| `[title HEADLINE \| SUBTITLE]` | Title card with a custom headline (use `[title HEADLINE \|]` for headline-only closing cards, or `[title HEADLINE \| SUBTITLE \| 3.5]` for a custom hold). |
| `[set <scene> <garland?> <#rrggbb?>]` | Scene change (movies only), with optional `dark`/`spark`/`lit` garland state and `#rrggbb` tint override. |
| `[cam wide]` / `[cam <id> <hold?>]` / `[cam auto]` | Hold a wide shot, cut to `<id>` (with optional hold seconds), or hand framing to automatic camera cuts. Spoken lines automatically cut to their speaker unless the current shot is `wide`, `auto`, or `CAMERA: manual`. |
| `<id> (<emote?> <2.34s?>): <text>` | Spoken dialogue line. `<emote>` may be an emote name or its emoji; measured speech duration (`2.34s`) is optional. |
| `[act <id> <anim> <hold?>]` | Puppet animation (`0.8`s default hold). |
| `[face <id> <emote> <hold?>]` | Silent reaction shot (`1.2`s default hold). |
| `[fx <hold?>]` | Trigger the current set's procedural party trick (cash register bell, confetti burst, speed bump, brass doors). |
| `[hold <seconds>]` | Quiet beat without speech (movies only, `1`s default). |

### Valid Emotes & Animations

- **`EMOTES`**: `neutral`, `smug`, `panicked`, `sleepy`, `shout`, `whisper`, `giddy`, `gloomy`, `furious`, `excited`
- **`ANIMS`**: `nod`, `shrug`, `bonk`, `hop`, `spin`, `wiggle`, `wave`, `dance`, `clap`
- **Full `CAST`, `LOOKS`, and `SETS` cheat sheet**:
  ```bash
  node --experimental-strip-types scripts/show-script.mjs cheatsheet
  ```

### Dialogue & Pacing Rules

1. **Line length**: Keep spoken lines at **`<= 90` characters** (`96` is the hard TTS cutoff).
2. **TTS character set**: Use only `[a-zA-Z0-9 ,.!?'’"—…:;-]`. Spell numbers out in words (`three dollars and forty-seven cents`) so KittenTTS pronounces them cleanly.
3. **Turn-taking**: Nobody speaks 3 times in a row (except solo stand-up on `club`). Every declared cast member must speak at least once.
4. **Stage size**: Keep each episode or movie scene to at most **4 active characters**.
5. **Unique slugs**: Each slug in `src/shows/` and `src/movies/` maps to either `<slug>.script` or `<slug>.json`, never both.

---

## Authoring & Validation Commands

 All CLI tools run directly on Node 22.6+ / 24+ via `--experimental-strip-types`:

```bash
# Print full CAST / LOOKS / EMOTES / ANIMS / SETS cheat sheet
node --experimental-strip-types scripts/show-script.mjs cheatsheet

# Validate an episode (.script or .json)
node --experimental-strip-types scripts/validate-show.mjs src/shows/boring-bob-e1.script

# Validate a movie draft or enforce the production asset gate (.script or .json)
node --experimental-strip-types scripts/validate-movie.mjs --gate src/movies/bobby-orders-a-bagel.script

# Convert back and forth between flat .script and .json (single file or whole directory)
node --experimental-strip-types scripts/show-script.mjs to-json src/shows/boring-bob-e1.script --strict --out /tmp/boring-bob-e1.json
node --experimental-strip-types scripts/show-script.mjs to-script /tmp/boring-bob-e1.json
node --experimental-strip-types scripts/show-script.mjs verify-roundtrip

# Run catalog, manifest, and timeline verification tests
npm run test:tv
```

In local development (`npm run dev`), open `/writers-room.html` to edit flat screenplays with live line diagnostics, preview them on the TV stage (`Cmd/Ctrl+Enter`), and save `.script` files straight into `src/shows/` or `src/movies/` (`Cmd/Ctrl+S`).
