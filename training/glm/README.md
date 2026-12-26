# GLM-5.3-Flash creative evaluation

Ten live Fireworks calls, two related worlds, one independent character brief. This is an exploratory sample. The two scenes share settings with the stories but were separately briefed. This does not test automatic story-to-scene conversion. All requests used low reasoning effort, temperature 0.65 and JSON schema constraints. All ten answers parsed and validated. Files record prompts, schema, settings, latency, token counts and final output. No secret, child data or private Studio examples went into these prompts.

## What worked

| Task | Observation | Decision |
|---|---|---|
| Character concepts | All three met height, palette and anchor-count constraints. Maren's helmet tapping and Mirela's wrist turn carry into both stories. | Good for early design briefs. Ask for contrasting shapes across a cast. |
| Four-paragraph stories | Harbor 195 → 199 words. Market 247 → 213. Target 160–200. Word count treats hyphenated compounds as one and excludes standalone punctuation. | Keep a word counter and editorial pass. |
| Scene layouts | Harbor 34,778 triangles. Market 52,742. Five placements each. Every asset reloaded with the Workshop document and body count intact. | Use measured dimensions after construction. |
| Targeted repair | The market marquee's 2.613 m width put its edge 0.306 m into the path. GLM moved x from −2.5 to −3.5 m. All other placement fields stayed identical. | Feed the model specific validator failures before considering a training run. |

The first two characters independently converged on long coats, a wrapped leg or heel and compulsive correction. Asking for a compact silent-comic orchard keeper broke the pattern. Vess has a moss spiral, shutter eye and anchoring toes. Her limitation concerns gravity rather than the grafting wand. A field called “limit” needs an explicit subject. These are written designs. No character mesh, wardrobe fit, voice or visual continuity test was performed.

The harbor draft says Maren watches the mitten and later misses it entirely. The rewrite makes her miss the rope's movement instead and lets her ring the bell. It still leaves the original pulling unexplained. The market rewrite clarifies who lent the shadow. Dense wording such as “bandolier of numbered shadow-spools” still warrants a read-aloud test. Neither story has been tested with children.

The renders are sparse site plans. The register lacks a counter, the marquee has no modeled support, and the prose about lit lettering and museum cradles exceeds the catalog. Collision-free spacing does not establish composition, support, accessibility or physical stability. Add support sockets, text surfaces, a camera visibility test and front/oblique human review. This experiment uses static bounds, no Rapier simulation.

## Kolmo integration notes

Reviewed the sibling Kolmo checkout at e8978b2 (0.32.0), its AGENTS, README, docs/HANDOFF, workshop-plan, stock report, workstation, dimensions, people types and verification code. Its saved report has 87 reloaded entries. We exercised a small subset with fresh data. MangosteenTV uses 0.26.1 CAD and gate imports. The standalone probe leaves both repositories' dependencies unchanged.

- Keep one catalog and WorkshopStation. Derive allowed parameters from workshopJsonSchema. Build through newWorkshop and buildWorkshop. Preserve document identity in extras. Quantized genes are unsuitable as document IDs.
- The probe selects ten catalog entries, exposes one construction field per entry, measures stock dimensions, and gives GLM a restricted layout vocabulary. The model chooses assets, metric coordinates, quarter turns, one parameter and palette. Kolmo constructs the actual meshes. The viewer centers each footprint and aligns its bottom to the site. It never stretches a finished mesh.
- The current stack delegates geometry to @khr3/cad, GLB and lifetime management to @khr3/core, and runtime physics to Kolmo. Using the TV checkout's older core to dispose a reloaded bundle failed because it expected a wheels array. The probe resolves the sibling's matching core. Test actual export and reload before migrating the player.
- People Workshop exposes stature. Character Maker and its wardrobe fitter are separate. Bind compatible designs to those tools with explicit clothing and attachment IDs. An alien like Vess needs a separate authored body. Character prose alone does not supply a fitted mesh.
- Kolmo car stencils already learn correlated numeric dimensions with conditioned sampling. Preserve that mechanism for fit. The language model is better placed to choose an archetype, express intent and revise measurements.

## Reproduce

From this directory, run the following commands with the built sibling Kolmo checkout or set KOLMO_DIST to its absolute dist directory. The scripts reuse named JSON files. Missing responses cause live Fireworks calls with FIREWORKS_API_KEY. Use a separate clean copy for a new trial. The evaluation asserts this specific snapshot, including its known failure.

```sh
node writing.mjs
node transfer.mjs
node revise.mjs
node scenes.mjs
node scenes.mjs --repair
node evaluate.mjs
node preview.mjs
```

The last step uses Chrome and esbuild to produce offline interactive HTML and PNG previews under build. Individual GLBs retain their Workshop documents. The HTML includes the revised stories and renders the corrected market. The loose GLBs and self-contained viewer are ignored by Git.

## Fine-tuning decision

Start with a hosted layout-repair LoRA. Keep the base model for character and story work until a larger blind comparison shows a recurring failure that editing cannot cheaply solve. Do not train on these ten evaluation responses. Preserve this set for regression. Keep the earlier SmolLM2 pipeline separate.

1. Collect 24–40 independent training briefs across museums, transit, festivals and other spaces. Create 2–3 reviewed repairs per brief. Include valid cases requiring no change. Hold out at least 16 unrelated sites and their entire revision histories. These are pilot targets, not provider minimums.
2. Store chat JSONL with user brief, allowed catalog, original layout, measured violation and frozen fields. The assistant target is the full corrected JSON. Retain measurement reports, version, renders, provenance and approval in a separate manifest. Require permission for each example. Exclude unreviewed outputs. Use text and JSON for this pilot.
3. Before training, compare prompting, one measured retry and a deterministic coordinate fix. A simple sign shift is easy to solve in code. Prioritize cases that need tradeoffs between several objects and preservation of artistic intent.
4. Use the Fireworks training SDK and its serverless SFT recipe. The published pilot uses rank 16, batch 4 and 48 steps (192 example presentations). At 64 rows this is about three passes. At 1,500 tokens per presentation, plan for roughly 288,000 training tokens plus evaluation. Check account eligibility, current rates, effective token counts and deployment compatibility before submitting. No data upload for training, job or deployment was performed.
5. Compare each method on the same 16 held-out briefs, four draws each. Score exact frozen-field preservation, actual bounds and supports, GLB reload, words and story consistency where applicable, blinded visual preference, latency and cost per accepted result. Keep the adapter only if it beats the best nontraining workflow. Test a shared adapter later with separate per-domain holdouts.

The ten calls used 5,220 prompt and 4,471 completion tokens. At posted uncached rates of $0.15 and $0.50 per million, estimated inference was $0.00302, excluding any other fees. This is not a billing statement.

[Fireworks model and pricing](https://fireworks.ai/models/fireworks/glm-5p3-flash) · [Training announcement and promotion](https://fireworks.ai/blog/train-inkling-2-small-and-glm-5.3-flash-for-free) · [Training cookbook](https://github.com/fw-ai-external/cookbook/tree/main/training/examples/skill_to_weights) · [Serving compatibility](https://docs.fireworks.ai/models/serving-compatibility)
