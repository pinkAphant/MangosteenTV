# Mangosteen TV and native CAD

Studio accepts screenplays and native KHR3 CAD JSON. The TV parses screenplays. The TypeScript assembly compiler calls `@khr3/cad` to build the geometry and `@khr3/core` to export the corresponding rigid body. The training SDK runs outside the TV. No model output is executed as code.

## Build the training set

Run `npm run data:writer` from the repository root with Node 26. The exporter writes train.jsonl, valid.jsonl, manifest.json and a Hugging Face dataset card under .training/screenwriter. Each row contains system, user and assistant messages. Inspect the task counts printed after validation. The frozen pilot below uses a different output format and separate files.

## Watch or edit locally

Run `npm run cinema` to watch Eleven Seconds of Dot. In Studio CAD, choose **Match local prop** with a brief like `beac0n 90cm tall`. This searches 34 designs offline and scales uniformly to one dimension. Edit the JSON before exporting if you need different proportions.

Run `npm run dev` and open [Studio](http://localhost:4448/take-room). **Compose locally** makes a script from emoji with no model request. **Play** validates the visible text and sends the resulting show to the embedded TV. [CAD](http://localhost:4448/take-room?task=cad) has an orbit preview, a recipe editor and KHR GLB export. Click **Use as prop** and switch to Movie or Episode. The first `[fx 2]` drops that object. The JSON download includes its editable recipe. Text downloads contain just the visible source.

**Generate · GLM** makes one metered call with the current brief. It uses the local Vite server and the Fireworks model selected by MANGOSTEEN_MODEL (default accounts/fireworks/models/glm-5p3-flash). The API key stays in the server process. The viewer, example picker, replays, editing and exports run locally. Serverless inference availability depends on the deployment. The editor marks invalid responses and leaves them editable.

| Emoji | Movie |
| --- | --- |
| 🦉🐺☕📻 | [Dead Air](http://localhost:4448/?channel=45&view=picture&emoji=🎬🦉🐺☕📻) |
| 🦝🐸🍕🚀🌕 | [Signed for Yesterday](http://localhost:4448/?channel=45&view=picture&emoji=🎬🦝🐸🍕🚀🌕) |
| 🦊🐻🍩🏛️🕳️🌋 | [Exhibit Zero](http://localhost:4448/?channel=45&view=picture&emoji=🎬🦊🐻🍩🏛️🕳️🌋) |

## What went wrong earlier

The earlier workflow treated a reference implementation as the requested output language. A green result from its build checker answered whether the reference program ran. That evidence did not establish that the TV could load an editable CAD object. The supplied history also records a separate layout experiment where parseable responses rose from 25 to 64 of 64 while exact solutions fell from 19 to 11. Format and task success need separate scores.

The current run uses project screenplays and newly authored solids. Its targets contain no reference-dataset programs, mesh dumps or generated diagnostics. The parser, KHR export, reimport and prompt checks can reject a row without rewriting the creative brief. The raw responses remain separate from edited productions.

## Frozen pilot

- 27 episode examples and five movie examples. Long movies supply up to their first three scenes. Some examples end before the original story resolves.
- 48 CAD examples from 16 distinct assemblies at three sizes. The held-out cake shares the general tiered-cake concept with a training design. The six CAD prompts measure new briefs, with no claim of six novel object categories.
- 80 rows, 42,712 rendered tokens. Rank 16, one epoch, batches of five, 16 steps, learning rate 0.0001. The run requests the free serverless tier. All steps train on the mixed set.
- 12 fixed tests. Both models receive the same system prompts, user briefs, temperature, token cap, stop sequence and reasoning setting. No retries for content failures or selection among multiple outputs.
- The screenplay evaluation asks for the specified format, cast, set sequence, 18 spoken lines and one prop cue for the pizza film. CAD checks include a KHR round trip, registered collider count, floor height, exact named parts, connectivity and the requested dimension rounded to millimeters. The measures leave dialogue quality, silhouette, colors and functional suitability for visual review.

Each CAD line gives the operation, unique name, RGB color, integer center in XYZ millimeters, then dimensions. Boxes take width, height and depth. Vertical cylinders take diameter and height. Spheres take diameter. The TV fits a prop to its stand with a uniform display scale, locks rotation during the drop and records a 240 Hz Rapier simulation at 60 frames per second. GLB downloads keep design dimensions. Mass assumes 500 kg/m³ and sums the part volumes, including overlaps.

## Reproduce the checks

Use Node 26 from the repository root. The existing SDK environment uses the [Fireworks cookbook at 31ac78c](https://github.com/fw-ai-external/cookbook/tree/31ac78c/training/examples/skill_to_weights) and a cached GLM tokenizer.

1. `node training/dual/data.mjs --verify` rebuilds both files under `.training/dual-check` and verifies the frozen hashes. The regular command writes them in `.training/dual` before a new run.
2. `.training/fw/env/bin/python training/dual/preflight.py` checks the rendered training tokens. `node training/dual/predict.mjs base` collects the baseline. The predictor caches each response.
3. `.training/fw/env/bin/python -u training/dual/fit.py >.training/dual/train.log 2>&1` submits the training run. The job checks for an existing model first. `sh training/dual/compare.sh` checks for 16 steps and registration before using serverless inference to collect the tuned responses. No dedicated deployment is created.
4. `node training/dual/evaluate.mjs` and `node training/dual/report.mjs` recompute scores, GLBs and an offline comparison page from saved responses without API calls.
5. `node training/dual/check-physics.mjs` exercises the native drop simulation. With Vite running, use `node scripts/test-emoji.mjs`, `node training/dual/check-movies.mjs` and `node training/dual/check-studio.mjs` to test Chrome playback, scene changes, editing, attachment and exports.

[Fireworks training offer](https://fireworks.ai/blog/train-inkling-2-small-and-glm-5.3-flash-for-free) · [Base inference rates](https://fireworks.ai/models/fireworks/glm-5p3-flash)

## Results and releases

| Requested output | Clean base | Clean tuned | Exact base | Exact tuned |
| --- | ---: | ---: | ---: | ---: |
| Episodes | 1/3 | 3/3 | 0/3 | 2/3 |
| Movies | 0/3 | 0/3 | 0/3 | 0/3 |
| CAD | 6/6 | 5/6 | 2/6 | 1/6 |

The adapter improved episode formatting on these prompts. None of the three tuned movie outputs contained scene tags. They still had dialogue, titles and camera direction. The tuned CAD responses missed overall dimensions twice, left gaps in two assemblies and omitted a cup dimension in one. Neither arm demonstrates reliable exact geometry. Keep geometry checks and a separate screenplay staging step.

The paired requests cost an estimated $0.00519 in total. The tuned episode requests averaged about $0.000272 each. Those are token estimates using [serverless adapter pricing](https://fireworks.ai/pricing).

The GLM cuts shelf includes four films and four episodes. Six came from the held-out responses. The release script supplies cast, cuts, camera handling and prop cues for those six while checking every line against the original. The other two came from separate Studio requests. The Case of the Melted Alibi supplied all its own locations when given the literal scene tags. It wrote 16 spoken lines. This is one example and is excluded from the benchmark.

Run `node training/dual/release.mjs` to build the releases and price table from local responses. Run `node training/dual/finish.mjs` for the production CAD versions. The desk is unchanged. The five edits are listed in finished.json and do not enter training or scoring. With Vite running, `node training/dual/check-releases.mjs` checks the shelf, each link, the actual stage transitions and the drops.
