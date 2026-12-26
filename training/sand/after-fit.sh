#!/bin/bash
# Wait for final promotion, then evaluate only this run's serverless adapter.
set -euo pipefail
run=.training/sand-run
while ! grep -q '^Registered ' "$run/train.log"; do
  if grep -q '^Traceback ' "$run/train.log"; then echo 'Trainer error. Check the session and checkpoint before continuing.';exit 1;fi
  sleep 15
done
(cd .training/sand-data && shasum -a 256 -c ../../training/sand/frozen.sha256 >/dev/null)
.training/fw/env/bin/python training/sand/serve.py
node training/sand/predict.mjs tuned
python3 training/sand/render.py tuned
node training/sand/score.mjs test "$run/tuned" >"$run/tuned.scores"
python3 training/sand/results.py
