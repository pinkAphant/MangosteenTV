# Sand3D to native KHR3 CAD

Use the MangosteenTV repository root. The pinned train shards in fetch.py come from [Sandflow](https://huggingface.co/Sandflow). Keep the per-row manifest and credits with derived assets. The current filter accepts attributed CC BY 4.0 or CC0 sources in selected household categories with no joints. See [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The Objaverse and SimReady releases supply the examples in this version. Additional CAD, Nature and Articraft shards were indexed for coverage. Their formats, metadata or joints need different handling.

## Local build on macOS

Use Node 26 with the project's installed packages, the Blender Python environment in training/sand, and a new empty .training/native folder. Rendering runs public Python programs inside a restricted macOS sandbox with temporary working files, restricted reads and no network or credentials. Run only on an isolated machine suitable for untrusted inputs.

```sh
uv venv --python 3.13 .training/native/env
uv pip install --python .training/native/env/bin/python pyarrow
.training/native/env/bin/python training/native/fetch.py objaverse simready
for batch in simple loft food; do
  python3 training/native/render.py 'objaverse*' "$batch"
  python3 training/native/render.py simready0 "$batch"
done
node training/native/convert.mjs
node training/native/check.mjs
.training/fw/env/bin/python training/native/preflight.py
node training/native/props.mjs
node training/native/preview.mjs
```

The last three commands use the Fireworks cookbook environment for offline token counts, a sibling Kolmo checkout for admission checks, and Chrome for previews. No fine-tune or upload is performed. The three rendering batches cover simple operations, loft candidates and remaining food entries. Only completed batches enter conversion. Cached files are keyed by shard and batch. Start with a fresh output directory if changing the converter or renderer.

## What survives

Each accepted module builds a Three.js group using CAD lathes, extrusions or closed lofts. Repeated circle and rectangle boundaries are compacted when the CAD profile matches. The converter reads the final mesh and recorded revolve profiles, reconstructs each part, moves Z-up coordinates into a Y-up meter frame, grounds the group and preserves relative placement. It bakes the source program's default parameters. The original procedural logic, joints, textures and material graphs are outside this pass.

Checks compare part vertices in both directions within one micrometer and require less than 0.1% relative difference in area and absolute enclosed volume. These checks do not prove identical topology or semantic accuracy. check.mjs rebuilds the generated modules and verifies size, centering, floor and part count. Long, complex, reflected or unmatched results are logged in rejected.jsonl. The 9,000-character cap is a compactness filter. Check tokens.json for actual GLM lengths.

The train and dev JSONL files contain prompts and native JS completions. Source credits, licenses, SHA-256, original model scores, dimensions and conversion errors live in the matching manifest line. Deduplication uses local CAD operation arguments, ignoring colors and placement. Splitting by the Sand3D entry name keeps a name on one side. Similar objects may occur on both sides. Review prompts and renders before training. This corpus is separate from the frozen 44-case Sand3D Python evaluation.

The snack GLBs use an approximate mass of 250 kg per cubic meter of bounding-box volume and one convex hull per part. A hull can fill a hole or recess. These are play props. The check uses Kolmo's admitGameAsset and verifies size, body and collider counts. credits.json identifies every original and modification.

## Image pairs

Run `node training/native/pairs.mjs` after the module checks. It renders a two-view JPEG for each native program and checks the GLB dimensions against the native manifest. Each *.vision.jsonl record points to its local image and supplies one absolute dimension, since an image alone cannot establish scale. Keep the split manifests and image folders together. These are local training examples, with an image placeholder to resolve in the chosen trainer. They have not been uploaded or trained. The source views are synthetic and use fixed cameras and lighting.
