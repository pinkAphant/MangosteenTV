# MangosteenTV local writer

The Studio at [localhost:4448/take-room](http://localhost:4448/take-room) runs under the Vite dev server. Select an episode, movie or CAD brief and click **Write · 0.5B**. Chrome loads 369 MiB of weights locally. The other writer uses Fireworks. **Fit parts** runs locally on editable solids. Generated drafts and their pre-fit versions stay in the take list when you switch tabs until you reload the page. Save the text to keep it.

- [Fiscal Leap](http://localhost:4448/take-room?arm=sample&take=cut-97) and [Subpoena Season](http://localhost:4448/take-room?arm=sample&take=cut-71) are GLM training examples. They illustrate the intended writing.
- [Local lamp](http://localhost:4448/take-room?arm=tuned&take=local-lamp) loads the raw MLX prediction. Fit it, export the KHR GLB or use it as a prop on a screenplay's fx cue.
- The local writer learns flat MangosteenTV screenplays and native @khr3/cad assembly lines. The model never executes arbitrary programs. The Python files call MLX for inference and package ONNX weights. No Python or Sand3D programs appear as training answers.

## What the models learned

Raw MLX outputs on the same 12 frozen prompts for Qwen2.5-0.5B-Instruct, without directing scripts or fitting parts. Each column counts the number that passed. The final column measures a separate deterministic editing operation.

| Run | Episodes / 3 | Movies / 3 | CAD compiles / 6 | CAD dimensions and assembly / 6 | After Fit parts / 6 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Base | 0 | 0 | 0 | 0 | 0 |
| A, 222 steps | 3 | 3 | 5 | 0 | 4 |
| B, 120 steps | 2 | 1 | 3 | 0 | 1 |

A is installed because it reliably produced playable scripts on this small test. It repeated 66 of 72 spoken lines from training. The 156 training scripts varied 13 plots across cast, setting, and prop substitutions. That makes learning the format easy and gives a misleading impression of narrative variety. B used 96 distinct scripts, including 83 filtered GLM drafts and 13 originals. It copied zero of 32 parsed lines exactly but repeated itself within scenes and missed half the structural tests. Data size, mix, step count and learning rate changed together. This comparison cannot isolate the effect of one change.

Script checks cover syntax, requested format, cast, location order, populated scenes, spoken prop, one drop and eight distinct lines. They do not measure dramatic quality. The CAD check reloads a KHR GLB, checks one body, collider count, required part names, connectivity, floor contact and exact size on the requested axis. It does not score material, color or silhouette. Fit parts knows centered stacks and four-legged box tables. It can reuse authored proportions and primitives when the stack names match. It leaves missing parts and invalid source for editing. A failed on a missing butter part and invalid locker colors even after fitting.

The browser runs a Q4 graph with an int8 vocabulary matrix and 84 adapted projections. Browser scripts block repeated six-token sequences. The Studio can apply staging and exposes the original in the take list. Browser outputs can differ from the raw MLX benchmark. The Chrome test exports an episode, movie and fitted lamp and rejects external requests.

The earlier GLM-5.3-Flash trial has its own frozen prompts. Replaying its stored raw outputs with `node training/dual/evaluate.mjs` yielded 0/3 episodes, 0/3 movies and 2/6 exact CAD for base, then 2/3, 0/3 and 1/6 for tuned. Do not compare those percentages directly to the Qwen suite.

## Reproduce locally

Run from the MangosteenTV repository root with project dependencies installed. The capture used Node 26, Chrome, Apple silicon and a local .venv containing mlx-lm 0.32.2 and transformers 5.27.1. The separate export environment under .training/pocket/tools used onnx 1.24.0, numpy 2.5.5 and safetensors 0.8.0.

To inspect existing artifacts offline, run these commands. The first two regenerate and compare dataset hashes against saved rows. The first validates 1,591 CAD assemblies from 44 families. A used 177 for training, held out 11 for validation and kept 1,403 in reserve. Do not mix the reserve into training without excluding held-out families.

```sh
node training/pocket/data.mjs
node training/pocket/remix.mjs
node training/pocket/score.mjs
node training/pocket/check-fit.mjs
```

To train from scratch use a separate clean workspace. The scripts preserve existing checkpoints and predictions. Use the cached .training/pocket/teacher files for B. Regenerating missing teacher outputs with `node training/pocket/teacher.mjs 112` uses FIREWORKS_API_KEY and incurs paid inference. The recorded 112 synthetic requests cost an estimated $0.01933 at [Fireworks base rates](https://fireworks.ai/models/fireworks/glm-5p3-flash). The actual invoice was not queried.

```sh
sh training/pocket/fetch.sh
node training/pocket/data.mjs
node training/pocket/predict.mjs base
sh training/pocket/fit.sh
node training/pocket/predict.mjs tuned
sh training/pocket/fit.sh second
node training/pocket/predict.mjs second
node training/pocket/score.mjs
.training/pocket/tools/bin/python training/pocket/export_onnx.py
```

The export installs A under models/MangosteenTV/Qwen-0.5B. Passing `second` to export_onnx.py replaces the installed graph with B. Run `npm run dev -- --port 4448` and in another shell run `node training/pocket/check-studio.mjs`, `node training/dual/check-studio.mjs` and `node scripts/test-emoji.mjs`.

## Separate geometry experiments

- `node training/pocket/vehicles.mjs` reads the built sibling Kolmo-TV 0.32.0 project, configurable via KOLMO_ROOT. Six chassis, 216 calibration builds and 18 new dimension combinations. All reloaded exports matched wheelbase, track and stroke within 1 mm. These are inverse affine fits to a rig generator. They do not test road behavior or teach the language model to drive or design a new chassis.
- `node training/tiny/vision/evaluate.mjs` uses the existing vision model and compares its predictions with render-based fitting. On 480 held-out two-view renders, 239 matched initially and 454 after fitting, with the same initial predictions. A further 94/100 fresh renders passed. Each layer must have the expected primitive and color and all dimensions within 10%. Median time on the 480 rose from 2.4 to 314 ms. This setup assumes the calibrated camera pair, background and limited solid vocabulary. Arbitrary photographs remain untested. `node training/tiny/vision/bundle.mjs` bundles the offline workbench.
