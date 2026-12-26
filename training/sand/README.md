# Sand3D prop dataset · December 2026

The target is one executable Sand3D 1.7.0 Python program from an object description, bill of materials, dimensions and triangle budget. A repair prompt also includes the original draft and its measured failures. The source is the local CubicWave checkout at 457f6105e266822d8d1c3aca1890a793f90ce364. Its wishlist programs are synthetic. This is a local pilot inspired by [Sandflow's Dust research](https://sandflow.ai/research/dust/). It does not include Sandflow's training corpus or use their benchmark scores.

| Split | New builds | Measured repairs | Rows | GLM tokens |
| --- | ---: | ---: | ---: | ---: |
| Train | 202 | 73 | 275 | 232,073 |
| Development | 17 | 8 | 25 | 21,444 |
| Test | 32 | 12 | 44 | 35,431 |

Use only train.jsonl for fitting. Each repair shares its target with a build in the same split. A category belongs to one split, as do normalized program structures, IDs and source hashes. Test categories are street food, concert stage, pets and garden. Distinct categories can still use similar parts. Old Qwen benchmark IDs were excluded. Earlier models may have encountered other CubicWave work, so only claim separation within this dataset.

## What failed before

The MangosteenTV Kolmo pilot trained 64 location repairs. The first client log ends at 31. A concurrent restart was rejected. The continuation picked up checkpoint 16 and reached 48. Steps 17–31 were recomputed. The registered adapter was READY. The provider's expired sessions and cancelled status after session deletion do not identify who stopped a client. The saved metrics in training/glm/pilot/results.json show that the adapter improved parseability from 25 to 64 of 64 but strict exact answers fell from 19 to 11. It produced 38 legal answers, including 27 unnecessary or nonminimal edits. Of 16 paired scenes it improved three and worsened seven. Under the secondary first-plan evaluation base scored 47 and adapted 11. Duplicate turns affected 36 base responses. These are spatial editing results.

CubicWave's v6 Qwen4-35B-A3B handoff reports 5,066 synthetic diagnostic examples out of 10,707 Stage 2 rows. In tools/build_v6_dataset.py, make_single_turn_repair_rows invents failures without supplying a broken draft and emits the same clean source. The v7 screening tool already addresses that issue. On the 50 available v6 pairs I recomputed mean rewards of 0.74440 for SFT and 0.73765 for SFT with 25 GRPO steps. That comparison cannot isolate the effect of those synthetic examples or establish how SFT compares with the original base model.

## Data checks

The builder selects eligible categories and single-island candidates scored 1.0 without recorded issues, re-executes trusted source programs in Blender, checks the original floor before the worker repositions it, and requires the KHR export path. Of 384 candidate targets, 106 first failed the tighter 3% per-axis sorted size check, 20 the exact triangle cap and seven the 1 mm floor tolerance. The worker also checks disconnected parts, overlapping coplanar surfaces, material assignments and joints. A repair needs a measured failed draft and a structurally different passing target. Target component names and palette come from the exported GLB because the original prose can request features missing in the actual object.

The 251 surviving props have manifests and two rendered views per prop in review.html. Geometry and name checks cannot ensure visual taste, semantic fidelity, physical stability, or every requested mechanical function. Review the images before scaling. The viewer uses node names and measured properties. Colors and part names are imperfect evidence of appearance.

## Reproduce locally from the MangosteenTV root

Use the trusted sibling CubicWave checkout or set CUBICWAVE to its path. The builder imports Python programs from the checkout. It is not a sandbox for arbitrary predictions. The review script uses Chrome and the installed Node dependencies. Preflight uses the existing Fireworks cookbook environment and cached tokenizer. It makes no training submission.

```sh
uv venv --python 3.13 .training/sand
uv pip install --python .training/sand/bin/python sand3d==1.7.0 bpy==5.2.0
.training/sand/bin/python training/sand/build.py
node training/sand/review.mjs
.training/fw/env/bin/python training/sand/preflight.py
node training/sand/score.mjs dev --self-test
```

Generated data lives under .training/sand-data. Start with an empty output folder for a different Blender or exporter version. One training row reaches 2,089 tokens. Use a 4,096 token limit with the tested low-effort GLM renderer. The earlier pilot's 2,048 setting would discard that row. [Fireworks advertises GLM-5.3-Flash training through January 7](https://fireworks.ai/blog/train-inkling-2-small-and-glm-5.3-flash-for-free). Use an explicit free tier and verify availability at submission. Inference is separately metered.

## Evaluation

Use dev.prompts.jsonl with the base model and candidate adapter under identical decoding settings. Freeze choices before test. Keep targets and manifests out of prompts. Export reviewed predictions in isolation to build/ID.glb and repair/ID.glb under the prediction directory. Run `node training/sand/score.mjs test PREDICTION_DIRECTORY`. Missing, invalid, oversized, off-floor and over-budget outputs count as zero. The local score uses surface Dice overlap on a centered grid of 32 cells along the reference's longest axis. It preserves orientation and absolute scale. It does not score materials, joints or appearance, and can penalize plausible alternatives. Inspect those separately in a blind review. Compare build and repair rates separately, and pair by object ID before drawing conclusions. Identical references scored 1.0 in both test tasks. Different development references averaged about 0.09 in the shuffled overlap check. These are scorer controls only.
