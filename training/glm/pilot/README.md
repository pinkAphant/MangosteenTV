# Kolmo repair pilot

This experiment measures constrained spatial repair. The model receives a site, aisle, one permitted translation axis and measured footprints. It must return the complete plan with the smallest legal edit. A deterministic solver is already sufficient for this exact task. A learned adapter would need to earn its place on less structured work.

## Data

The generator calls the sibling Kolmo Workshop build in the local 0.32.0 checkout. Each of 15 archetypes is constructed at three parameter values. Each of those 45 bundles is exported to GLB and reloaded. Workshop documents and body counts must match. The measured XZ extents are rounded up to centimeters and rotated by quarter turns. Geometry checks are planar, conservative bounding-box checks. These are synthetic site plans, with no human labels or dynamic physics validation.

64 training cases consist of 16 aisle intrusions, 24 pairwise clearance failures, 16 site boundary violations and eight already legal layouts. Each evaluation scene uses a different asset combination. The movable asset is always one of four types absent from training. All cases share the same underlying generator and task. The test measures transfer to unseen layouts and asset types within that task. It cannot establish general storytelling, character or scene composition quality.

- train.jsonl contains only chat pairs. train.json and holdout.json include variant indices, yaw, source scene and answers. The catalog maps these to exact Workshop documents.
- geometry.mjs finds the nearest solution. verify.py independently checks all 80 targets with integer interval arithmetic. Its hashes in frozen.sha256 were recorded before submission. The hosted trainer reads only train.jsonl. The evaluator sends only user messages.
- The original wording left the aisle axis implicit. The intended meaning is the constrained coordinate. The secondary clear condition spells this out and states the site origin.

## Run details

Use this directory as working directory. Fireworks training cookbook revision 31ac78c is installed editable under ../../../.training/fw/cookbook/training in a separate Python 3.12 environment with fireworks-ai 1.2.49. The environment, private account resource and provider logs are ignored by Git. No key belongs in these files. The free-tier setting is explicit in fit.py. No dedicated capacity is requested. Serverless inference is metered separately.

1. Read-only verification with `python3 verify.py | diff - frozen.sha256`. To reproduce the generator use a scratch copy of this directory and run `node generate.mjs` with KOLMO_DIST pointing to the built sibling dist. Do not overwrite the frozen evidence.
2. fit.py submits a real serverless SFT run. It refuses to overwrite an existing registered model. The configuration is rank 16, batch 4, 3 epochs, 48 steps, 2048 context limit, learning rate 0.0001, GLM-5.3-Flash low-effort renderer. serve.py loads the registered adapter on serverless inference.
3. compare.mjs accepts base or tuned. Four draws per scene use temperature 0.6, low reasoning effort, 8192 maximum tokens and unconstrained text output. The exploratory --clear variant takes one draw per scene. Trial numbering is zero-based, modulo 16. The only cache key is the trial per result file. Use a fresh output directory for a new run.
4. Six early base calls capped at 1024 were excluded before the full comparison, after five hit the cap. Those are in truncated-pilot.jsonl. normalize.mjs converted historical raw records to the same sanitized form as later calls. Only parsed plans, flags, timing and usage are retained.
5. Strict exact success requires a parseable complete response with the correct row array. Legal requires preservation, clearance, boundaries and grid but allows unnecessary displacement. First-plan scores additionally accept a complete JSON prefix immediately before a duplicate assistant-turn marker. No best-of selection. First-plan recovery and the clarified prompt are secondary diagnostics added after seeing early failures. Report both, including truncations. Four draws from one site are correlated, so compare paired scene counts too.
6. `node summarize.mjs` recomputes scores. `node report.mjs` builds comparison.html for offline inspection. The exact solver has the answer by construction. The relevant operational baseline is a validated solver or a well specified prompt, not only the unassisted base response.

[Fireworks training announcement](https://fireworks.ai/blog/train-inkling-2-small-and-glm-5.3-flash-for-free) · [Reference cookbook](https://github.com/fw-ai-external/cookbook/tree/31ac78c/training/examples/skill_to_weights) · [Serverless pricing](https://fireworks.ai/models/fireworks/glm-5p3-flash)
