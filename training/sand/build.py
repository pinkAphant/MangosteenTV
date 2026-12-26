"""Build from the trusted, local CubicWave checkout only. Never execute model responses here."""

import ast
import hashlib
import json
import os
import re
import struct
import subprocess
import sys
import tempfile
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
CW = Path(os.getenv("CUBICWAVE", HERE.parents[2] / "CubicWave")).resolve()
OUT = HERE.parents[1] / ".training/sand-data"
OUT.mkdir(exist_ok=True, parents=True)


def read(p):
    return [json.loads(line) for line in p.read_text().splitlines() if line.strip()]


def digest(text):
    return hashlib.sha256(text.encode()).hexdigest()


queue = {
    r["id"]: r
    for r in read(CW / "docs/metropolis-work-orders/mega_wishlist_queue.jsonl")
}
bench = {r["id"] for f in (CW / "renders/bench_v6").glob("*.jsonl") for r in read(f)}
categories = {
    "arcade_coinop",
    "bathroom_hygiene",
    "bedroom_storage",
    "carnival_fair",
    "concert_stage",
    "cozy_garden",
    "crt_terminal",
    "desk_clutter",
    "holidays_christmas",
    "holidays_easter_spring",
    "holidays_halloween",
    "holidays_thanksgiving",
    "holidays_valentines",
    "junk_drawer",
    "lighting",
    "maker_craft",
    "merchant_carts",
    "music_gear",
    "nightstand_tech",
    "novelty_decor",
    "parties_birthday_nye",
    "parties_festival_booths",
    "personal_care",
    "pets_habitats",
    "retro_audio_media",
    "retro_office_lab",
    "rooftop_props",
    "seasonal_easter",
    "seasonal_halloween",
    "seasonal_thanksgiving",
    "seasonal_valentine",
    "sports_awards",
    "sports_outdoor",
    "street_exterior",
    "street_food",
    "vending_dispenser",
}
blocked = re.compile(
    r"weapon|sword|rifle|pistol|cannon|grenade|firearm|ammunition|\bgun\b|launcher|turret|missile|rocket|explosive|dagger|knife|blaster",
    re.IGNORECASE,
)
sources = {}
for run in ["wishlist_run", "wishlist_retry"]:
    root = CW / "renders" / run
    for s in read(root / "rescore/fixed_scores.jsonl"):
        k = s["id"]
        if k in bench or k not in queue:
            continue
        q = queue[k]
        if q["category"] not in categories and not q["category"].startswith(
            "festival_"
        ):
            continue
        code = (root / "accepted" / f"{k}.py").read_text().strip()
        if blocked.search((q["prompt"] + " " + code).replace("_", " ")):
            continue
        sources.setdefault(k, {})[run] = (code, s)


def clean(s):
    return s["new"] == 1 and not s["reasons"] and s["island_count"] == 1


selected = {
    k: next((run for run, (_, s) in variants.items() if clean(s)), None)
    for k, variants in sources.items()
}
selected = {k: v for k, v in selected.items() if v}
print(
    "candidates",
    len(selected),
    Counter(queue[k]["category"] for k in selected),
    flush=True,
)

# Reuse the versioned Blender worker, but require the KHR export path, retain the
# geometry for inspection and measure the original floor before its auto-snap.
source = (CW / "tools/hf_train_sand3d_v6_rlvr.py").read_text()
worker = next(
    ast.literal_eval(n.value)
    for n in ast.parse(source).body
    if isinstance(n, ast.Assign)
    and getattr(n.targets[0], "id", "") == "_BPY_REWARD_SUBPROCESS"
)


def patch(old, new):
    global worker
    assert worker.count(old) == 1, old
    worker = worker.replace(old, new)


patch(
    "s3d.at(obj, z=0)",
    'floor_before = float(s3d.bbox(obj, "-Z").origin[2])\n            s3d.at(obj, z=0)',
)
patch('"exec_ok": True,', '"exec_ok": True, "floor_before": floor_before,')
patch("s3d.export(obj, str(glb_p))", 'raise RuntimeError("missing KHR exporter")')
patch(
    "glb_p.unlink(missing_ok=True)",
    'if glb_p.exists(): Path(item["save"]).write_bytes(glb_p.read_bytes())',
)
cache = OUT / "cache"
cache.mkdir(exist_ok=True)


def path(k, run):
    code = sources[k][run][0]
    return cache / digest(worker + code + json.dumps(queue[k], sort_keys=True))


def batch(items):
    payload = []
    for k, run in items:
        q = queue[k]
        payload.append(
            dict(
                code=sources[k][run][0],
                save=str(path(k, run).with_suffix(".glb")),
                **{key: q.get(key) for key in ("prompt", "dims_mm", "joints")},
            )
        )
    with tempfile.TemporaryDirectory() as d:
        ip, op = Path(d) / "in.json", Path(d) / "out.json"
        ip.write_text(json.dumps(payload))
        proc = subprocess.run(
            [sys.executable, "-c", worker, str(CW / "sand3d"), str(ip), str(op)],
            capture_output=True,
            check=True,
            text=True,
            timeout=60 + 10 * len(items),
            env={"PATH": os.environ["PATH"], "HOME": d, "OPENBLAS_NUM_THREADS": "1"},
        )
        if not op.exists():
            raise RuntimeError((proc.stderr or proc.stdout)[-900:])
        metrics = json.loads(op.read_text())
        for (k, run), m in zip(items, metrics, strict=True):
            if "missing KHR exporter" in str(m):
                raise RuntimeError(m)
            path(k, run).with_suffix(".json").write_text(json.dumps(m))
        return len(metrics)


jobs = [
    (k, run)
    for k in selected
    for run in sources[k]
    if not path(k, run).with_suffix(".json").exists()
]
if jobs:
    batch(jobs[:3])
    print(
        "smoke",
        [json.loads(path(*item).with_suffix(".json").read_text()) for item in jobs[:3]],
        flush=True,
    )
    with ThreadPoolExecutor(max_workers=3) as pool:
        print(
            "additional builds",
            sum(pool.map(batch, [jobs[i : i + 20] for i in range(3, len(jobs), 20)])),
        )


def metrics(k, run):
    return json.loads(path(k, run).with_suffix(".json").read_text())


def problems(k, run):
    m = metrics(k, run)
    q = queue[k]
    bad = list(m["problems"])
    if not m["exec_ok"]:
        return ["execution failure"]
    if abs(m["floor_before"]) > 1:
        bad.append("base offset")
    if m["part_count"] < 3:
        bad.append("too few parts")
    if m["tri_count"] > q["tri_budget"]:
        bad.append("over triangle budget")
    if sorted(q.get("joints") or []) != sorted(m["joints"]):
        bad.append("joint mismatch")
    if m["island_count"] != 1:
        bad.append("disconnected")
    if m["stated_opening_clear"] is False:
        bad.append("blocked opening")
    if max(abs(a - b) / b for a, b in zip(m["dims_mm"], sorted(q["dims_mm"]))) > 0.03:
        bad.append("dimension miss")
    if not path(k, run).with_suffix(".glb").is_file():
        bad.append("missing export")
    return bad


def structure(code):
    tree = ast.parse(code)
    for n in ast.walk(tree):
        if isinstance(n, ast.Constant):
            n.value = type(n.value).__name__
        if isinstance(n, ast.Name):
            n.id = "v"
        if isinstance(n, ast.arg):
            n.arg = "v"
        if isinstance(n, ast.FunctionDef):
            n.name = "f"
    return digest(ast.dump(tree))


def split(category):
    if category in {"street_food", "concert_stage", "pets_habitats", "cozy_garden"}:
        return "test"
    if category in {
        "music_gear",
        "seasonal_easter",
        "desk_clutter",
        "holidays_easter_spring",
    }:
        return "dev"
    return "train"


system = "Write one deterministic Sand3D 1.7.0 Python program in a python code fence. Define build(). Use integer millimetres, Z up, floor at zero. Name and color the parts. Keep everything connected and avoid overlapping coplanar surfaces."


def dialog(prompt, code):
    return {
        "messages": [
            {"role": role, "content": text}
            for role, text in [
                ("system", system),
                ("user", prompt),
                ("assistant", "```python\n" + code + "\n```"),
            ]
        ]
    }


def grounded_brief(k, run):
    # Only describe parts actually present. Work orders sometimes ask for
    # fine details that even high-reward programs leave out.
    glb = path(k, run).with_suffix(".glb").read_bytes()
    header = json.loads(glb[20 : 20 + struct.unpack_from("<I", glb, 12)[0]])
    names = Counter()
    for node in header["nodes"]:
        if node.get("name") and "mesh" in node:
            part = re.sub(r"(_-?[0-9]+)+$", "", node["name"]).replace("_", " ")
            names[part] += 1
    palette = ", ".join(m["name"] for m in header["materials"])
    parts = ", ".join(f"{n} x {part}" if n > 1 else part for part, n in names.items())
    q = queue[k]
    dims = metrics(k, run)["dims_mm"]
    return (
        f"Build a low-poly {k.replace('_', ' ')}. Assembly ID {k}. "
        f"Sorted dimensions {dims} mm. At most {q['tri_budget']} triangles. Required joints {q.get('joints') or []}.\n"
        f"Parts: {parts}. Materials: {palette}."
    )


manifest = []
reject = Counter()
seen = set()
# Give held-out families first claim on templates.
for k in sorted(
    selected,
    key=lambda k: ({"test": 0, "dev": 1, "train": 2}[split(queue[k]["category"])], k),
):
    run = selected[k]
    issues = problems(k, run)
    if issues:
        reject[issues[0].split(":")[0]] += 1
        continue
    q = queue[k]
    code = sources[k][run][0]
    signature = structure(code)
    if signature in seen:
        reject["duplicate structure"] += 1
        continue
    seen.add(signature)
    prompt = grounded_brief(k, run)
    meta = {
        "id": k,
        "category": q["category"],
        "split": split(q["category"]),
        "source": run,
        "structure": signature,
        "code_hash": digest(code),
        "geometry": metrics(k, run),
        "artifact": path(k, run).name,
    }
    manifest.append((dict(meta, task="build"), dialog(prompt, code)))
    if run == "wishlist_retry" and "wishlist_run" in sources[k]:
        before = sources[k]["wishlist_run"][0]
        failures = problems(k, "wishlist_run")
        if (
            failures
            and failures != ["execution failure"]
            and structure(before) != signature
        ):
            task = (
                prompt
                + "\nRepair this failed draft. Blender reported "
                + "; ".join(failures)
                + "\n```python\n"
                + before
                + "\n```"
            )
            manifest.append(
                (
                    dict(
                        meta,
                        task="repair",
                        before=digest(before),
                        issues=failures,
                        prior_shape=structure(before),
                    ),
                    dialog(task, code),
                )
            )

# Exclude repairs whose input template is a target or draft in another partition.
owners = {}
for m, _ in manifest:
    for field in ["structure", "prior_shape"]:
        if field in m:
            owners.setdefault(m[field], set()).add(m["split"])
manifest = [
    (m, d)
    for m, d in manifest
    if "prior_shape" not in m or len(owners[m["prior_shape"]]) == 1
]


def write(name, rows):
    (OUT / name).write_text(
        "".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows)
    )


for partition in ["train", "dev", "test"]:
    rows = [(m, d) for m, d in manifest if m["split"] == partition]
    rows.sort(key=lambda pair: digest(pair[0]["id"] + pair[0]["task"]))
    write(partition + ".jsonl", [d for _, d in rows])
    write(partition + ".manifest.jsonl", [m for m, _ in rows])
    if partition != "train":
        write(
            partition + ".prompts.jsonl",
            [
                {"id": m["id"], "task": m["task"], "messages": d["messages"][:2]}
                for m, d in rows
            ],
        )
    print(partition, Counter(m["task"] for m, _ in rows))
    assert rows
print("rejected targets", reject)
print("Code and receipts in", OUT)
