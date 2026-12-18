---
name: episode-writer
description: Write a whimsical puppet-TV episode for MangosteenTV CH 45 as a mangosteen-show/1 JSON script. Use when asked for an episode, script, show, sketch or "big whimsical mode" for the puppet channel, or when adding a new show to src/shows/.
---

# Episode writer

Write episodes for CH 45, the 3D puppet channel. An episode is one JSON file in `src/shows/`. It has no pixels or audio: the renderer turns `say` cues into Parlando voices and N64-style puppets with flapping mouths. The target is funny, confident nonsense. If it barely makes sense, that is fine.

## Workflow

1. Pick a slug, such as `hose-has-feelings`. Write `src/shows/<slug>.json`.
2. Validate it. Fix every error and read every warning:
   ```sh
   node --experimental-strip-types scripts/validate-show.mjs src/shows/<slug>.json
   ```
3. Optional but good: watch it. Run `npm run dev` (port 4448) and open `/?channel=45&show=<slug>`. `window.__puppetState.line` and `.speaker` show what is on screen. Stop the dev server afterward if you started it.
4. Tell the user the file name, the run time the validator printed, and the URL. Every file in `src/shows/` also airs automatically in the channel rotation, so no registration step exists.

Do not edit `showScript.ts`, `puppetRig.ts` or `PuppetChannel.tsx` to write an episode. Everything an episode needs is in the JSON.

## The format

```json
{
  "format": "mangosteen-show/1",
  "title": "DOGS AND BUGS",
  "episode": "S1E2 The Hose Has Feelings",
  "seed": 48,
  "set": "yard",
  "cast": { "<id>": { ...member } },
  "cues": [ ...cues ]
}
```

`set` is `yard` (fence, tree, grass; best for dogs and bugs) or `desk` (news desk; best for `guy` puppets).

### Cast members

Cast ids are lowercase keys. A `who` or camera `shot` always uses the id, never the display name. Use 2 to 4 members.

| field | values |
|---|---|
| `name` | display name, shown in caps, 14 chars max |
| `look` | `dog`, `bug` or `guy` |
| `color` | `#rrggbb` body color |
| `accent` | `#rrggbb` belly, wings, tie |
| `scale` | 0.3 to 2.5. Bugs read well at 0.8 to 1.0, dogs at 1.0 to 1.15 |
| `hair`, `glasses` | `guy` only. `#rrggbb` and `true` |
| `voice` | see below |

The cast in `src/shows/dogs-and-bugs.json` (Biscuit, Mortimer, Pip, Lady Beatrice) is a good set to reuse, so recurring characters sound the same. Copy their `voice` objects exactly.

### Voices

```json
"voice": { "voice": "EN_M1", "style": { "tired": 0.7, "sad": 0.3 }, "pitch": -5, "speed": 0.94, "range": 0.6 }
```

- `voice`: `EN_F1`, `EN_F2` or `EN_M1`. Only three exist, so **pitch is what separates characters.** Two `EN_M1` dogs at pitch -5 and -1 sound like two different dogs.
- `style` is a weighted blend of `happy sad angry loud soft slow fast tender excited tired whisper`. Use 1 to 3 styles at weights 0.3 to 1.2. Weights above 1.5 turn into caricature.
- `pitch` is semitones, -12 to 12. Characters usually sit between -6 and +6.
- `range` is intonation width: 0.5 is deadpan, 1.5 or more is sing-song.
- `speed`: **keep it between 0.95 and 1.05.** Fast voices and slow voices were both too extreme in testing, even after compression. The engine pulls every line into 0.94 to 1.09, so a cast speed outside 0.95 to 1.06 just wastes effort.
- **Do not stack pacing.** Avoid the `slow` and `fast` styles entirely, and keep `tired` at 0.5 or less: it drags the voice on its own. Personality comes from pitch, range and mood styles (`excited`, `tender`, `sad`), not from tempo.

### Cues

```json
{ "do": "title", "text": "DOGS AND BUGS", "sub": "S1E2  THE HOSE HAS FEELINGS", "hold": 3 }
{ "do": "cam",   "shot": "wide" }
{ "do": "cam",   "shot": "pip" }
{ "do": "say",   "who": "pip", "text": "The hose is awake!", "emote": "panicked" }
{ "do": "act",   "who": "biscuit", "anim": "hop", "hold": 0.8 }
```

- `title`: a card. `text` is 40 chars max, `sub` 48. Start every episode with one.
- `cam`: `shot` is `wide` or a cast id for a close-up. It cuts instantly and does not wait (unless it has `hold`).
- `say`: speaks and waits for the line to finish. The jaw follows the voice.
- `act`: `nod`, `shrug`, `bonk`, `hop`, `spin` or `wiggle`. It blocks for `hold` seconds (0.7 to 1.1 typical).
- `emote` (optional, on `say`) layers a delivery over the character's own voice: `smug`, `panicked`, `sleepy`, `shout`, `whisper`, `giddy`, `gloomy`, `furious`, `neutral`. An unknown emote is silently dropped.

Line text rules: **one sentence, 90 characters max, aim for 70.** Speakable characters only: letters, digits, spaces and `, . ! ? ' " : ; -`. No emoji, asterisks, parentheses, slashes or stage directions inside `text`. Write numbers as words. Contractions are fine.

## Writing the comedy

The tone is a cartoon told at full confidence by characters who do not understand the world. Prefer:

- **A confident, wrong claim, stated as common knowledge.** "The moon is a landlord. Everyone knows the moon is a landlord."
- **One want and one verbal habit per character.** Biscuit loves everything. Mortimer is tired and slightly wise. Pip panics at small things. Beatrice is posh and takes offense. Keep them consistent, because the voices already carry it.
- **Rule of three, then break it.** Escalate twice, then do something nobody saw coming.
- **A callback.** Reuse a noun from earlier (the crumb, the hose, the tiny trumpet) in a worse context. This is the cheapest laugh in the format.
- **Deadpan after loud.** Follow a `shout` or `panicked` line with a `sleepy` one.
- **Bad logic, delivered cleanly.** "Then the crumb is evidence, and you are a mattress."
- **A button ending.** Last line is a short, weird tag, often a promise about next time, set up in the final beat.

Structure for about 90 seconds (24 to 30 `say` cues): title, wide shot, cold open that states the problem, accusations, a reversal around the middle, an absurd escalation, a calm resolution that is wrong, a tag line.

Pacing and staging:

- Do not let one character speak three times in a row (the validator warns).
- Use `act` as punctuation straight after a punchline, usually by the speaker or the target of the joke.
- Cut to a close-up on the character who delivers the punchline. Use `wide` for group arguments and for setting up.
- Every cast member should speak at least twice.
- Vary emotes. Do not give a character the same emote twice in a row.

## "Go big" mode

When the user asks for a big, whimsical or unhinged episode, do more of everything and keep the format:

- 4 cast members, 30 to 36 `say` cues, two running gags that collide near the end.
- At least one character who changes their mind completely, and a twist in the last third.
- 8 or more `act` cues and a camera cut for most punchlines.
- Still one sentence per line and 90 characters max. Big means more jokes, not longer lines.

## Quick alternatives

- A one-line brief needs no file: `/?channel=45&brief=dogs and bugs: argue about a haunted sandwich`. It uses seeded templates, so it is good for variety but not for real writing.
- `&writer=model` lets a 135M in-browser model write the next episode. It is slower and weirder, which is the opposite of what this skill is for.
- To tune a voice by ear, use CH 46 (Voice Lab) and copy the cast JSON with its COPY CAST JSON button.

## Checklist before you finish

- [ ] `validate-show.mjs` prints OK with no warnings you disagree with.
- [ ] Every `who` and `shot` is a cast id.
- [ ] No line over 90 characters, none with stage directions or emoji.
- [ ] Run time is about 60 to 120 seconds.
- [ ] Reused characters use the exact voices from `dogs-and-bugs.json`.
