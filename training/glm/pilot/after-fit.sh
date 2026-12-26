#!/bin/bash
# Run only with spending authorization for inference. Training is separate.
set -eu
cd "$(dirname "$0")"
fw=../../../.training/fw
lock="$fw/evaluation.lock"
mkdir "$lock" || { echo "Evaluation already owned"; exit 1; }
trap 'rm -f "$lock/pid"; rmdir "$lock"' EXIT
echo "$$" > "$lock/pid"
if [ -f tuned.jsonl ] && [ -f tuned-clear.jsonl ] && [ "$(wc -l < tuned.jsonl)" -eq 64 ] && [ "$(wc -l < tuned-clear.jsonl)" -eq 16 ]; then
  node summarize.mjs
  node report.mjs
  exit 0
fi
echo "Waiting for step 48 and confirmed registry readiness"
if [ -n "${1:-}" ]; then
  while kill -0 "$1" 2>/dev/null; do sleep 10; done
fi
grep -q '"step": 48,' "$fw/continuation.log" || { echo "Missing final step"; exit 1; }
for i in {1..40}; do
  if "$fw/env/bin/python" -u reconcile.py > "$fw/audit.json"; then break; fi
  if [ "$i" -eq 40 ]; then echo "Final registry verification failed"; exit 1; fi
  sleep 15
done
python3 verify.py | diff - frozen.sha256
"$fw/env/bin/python" -u serve.py >> "$fw/serve.log" 2>&1
node compare.mjs tuned
node compare.mjs tuned --clear
node summarize.mjs
node report.mjs
