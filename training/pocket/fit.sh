#!/bin/sh
set -eu
run=.training/pocket
data=$run
steps=222
rate=0.00015
if [ "${1:-}" = second ]; then
  data=$run/second
  steps=120
  rate=0.0001
  node training/pocket/remix.mjs
else
  node training/pocket/data.mjs
fi
test ! -e "$data/adapter"
.venv/bin/python - "$data" <<'CHECK'
from transformers import AutoTokenizer
from pathlib import Path
import json,sys
root=Path('.training/pocket')
tok=AutoTokenizer.from_pretrained(root/'base',local_files_only=True)
for split in ['train','valid']:
    lengths=[len(tok.apply_chat_template(json.loads(line)['messages'],return_dict=False)) for line in (Path(sys.argv[1])/(split+'.jsonl')).read_text().splitlines()]
    print(split,len(lengths),sum(lengths),max(lengths))
    assert max(lengths)<=768
assert len((root/'base.jsonl').read_text().splitlines())==12
CHECK
exec .venv/bin/mlx_lm.lora --model "$run/base" --data "$data" --adapter-path "$data/adapter" \
  --train --mask-prompt --batch-size 3 --num-layers 12 --iters "$steps" --learning-rate "$rate" \
  --max-seq-length 768 --steps-per-report 10 --steps-per-eval "$((steps / 2))" --save-every "$((steps / 2))" --val-batches -1 --seed 47
