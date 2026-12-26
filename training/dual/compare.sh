#!/bin/sh
# Runs after training finishes. No new training or paid hosts.
set -eu
root=.training/dual
test -f "$root/resource"
test "$(grep -c '"type": "metrics"' "$root/train.log")" = 16
grep -q '^Registered ' "$root/train.log"
.training/fw/env/bin/python training/dual/serve.py > "$root/serverless.log" 2>&1
node training/dual/predict.mjs tuned
node training/dual/evaluate.mjs
node training/dual/check-physics.mjs
