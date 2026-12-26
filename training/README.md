# Local writer training

Run from the repository root on Apple Silicon. The local environment is already set up on this Mac. To recreate it, run the following commands.

```sh
uv venv --python 3.12 .venv
uv pip install mlx-lm==0.32.2 transformers==5.27.1
npm run train:writer -- training/sample.jsonl
```

The first use downloads HuggingFaceTB/SmolLM2-135M-Instruct from Hugging Face. The trainer uses MLX LoRA on the final four layers, masks the prompt, and writes a new private directory under .training on each run. The log prints its path. Replace RUN below with that directory name.

```sh
.venv/bin/mlx_lm.generate --model HuggingFaceTB/SmolLM2-135M-Instruct --adapter-path .training/RUN/adapter --prompt 'Write a two-sentence story for age seven about a kite.' --max-tokens 100
```

## Train on Studio work

Review the front, side angle and prop views. Approve only examples you have permission to use. Choose **Export training data** in Studio. Store the downloaded file under .training and run

```sh
npm run train:writer -- --recipes .training/mangosteen-approved.jsonl --iters 30
```

This mode rebuilds every answer with the Parts Lab schema, geometry and contact checks. A warning stops the run. Inspect that recipe and correct or exclude it. The trainer rejects conflicting answers for an identical prompt, which can happen with undirected revisions. Keep the strongest answer or add a meaningful direction in Studio. Never feed the full archive into training.

## Other projects

Use one or more local JSONL files in the format shown in sample.jsonl. Each line contains one user request and one assistant answer. Name the task and desired format explicitly. Omit --recipes for prose. Use separate runs for different tasks until a mixed run beats the individual ones. Use --model for a compatible MLX chat model and supply the same base when generating. Check its license and memory needs first.

At least two distinct briefs are required. The first fifth of sorted normalized briefs (minimum one) is used for validation. Revisions stay together. Check the split by hand for near duplicates and topic bias. This is a development split. Keep an independent test set outside the input files. The default 4096-token cap rejects overlong pairs. Increase --length only within context and memory limits.

The run directory contains plain text copies of examples. Keep it private and remove runs when no longer needed. The player does not collect examples or load adapters. The existing ONNX browser writer cannot directly consume an MLX adapter.

## Checks

```sh
.venv/bin/python -B -m unittest discover training
node --test studio/studio.test.mjs parts-lab/build.test.mjs
```
