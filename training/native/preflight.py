"""Offline only. Use the Fireworks cookbook environment from training/glm/pilot."""

import json
import os
from pathlib import Path

os.environ["HF_HUB_OFFLINE"] = "1"
from training.examples.skill_to_weights.common import load_tokenizer_and_renderer
from training.utils.supervised import render_messages_to_datums

_, renderer = load_tokenizer_and_renderer()
root = Path(__file__).resolve().parents[2] / ".training/native/dataset"
summary = {}
for split in ["train", "dev"]:
    sizes = []
    for line in (root / f"{split}.jsonl").read_text().splitlines():
        (datum,) = render_messages_to_datums(
            json.loads(line)["messages"], renderer=renderer, reduction="mean"
        )
        assert any(w > 0 for w in datum.token_weights)
        sizes.append(len(datum.token_ids))
    summary[split] = {
        "rows": len(sizes),
        "tokens": sum(sizes),
        "max_tokens": max(sizes),
        "over_4096": sum(n > 4096 for n in sizes),
        "over_2048": sum(n > 2048 for n in sizes),
    }
    print(split, summary[split])
(root / "tokens.json").write_text(json.dumps(summary, indent=2) + "\n")
