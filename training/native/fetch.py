"""Pin the source and keep attribution in every record."""

import subprocess, json, hashlib, re, sys
from pathlib import Path
import pyarrow.parquet as pq

base = Path(".training/native")
sources = {
    "nature": ("740f8e5971174df9652935adca632b113180302e", 2),
    "articraft": ("1d07bdac8b8206556ad506d10872ed23e702e37c", 2),
    "simready": ("ba1baf9d89ddf57433d7c47cb461f6d8883067a1", 1),
    "objaverse": ("92dd5858c177734782734c20f20b2de522b229bf", 13),
    "cad": ("e67fb4cff2dd2ceda037c2511128c053e62ba523", 5),
}
families = {
    "food and drink",
    "tableware",
    "furniture",
    "container",
    "lighting",
    "bathroom fixture",
    "home appliance",
    "packaging",
    "building",
    "architectural element",
}


def prepare(name, i):
    sha, n = sources[name]
    dest = base / f"{name}{i}.parquet"
    url = f"https://huggingface.co/datasets/Sandflow/sand3d-{name}/resolve/{sha}/data/{name}/train-{i:05}-of-{n:05}.parquet"
    if not dest.exists():
        tmp = dest.with_suffix(".partial")
        subprocess.run(
            ["curl", "--retry", "3", "-fsSL", url, "-o", str(tmp)], check=True
        )
        pq.ParquetFile(tmp)
        tmp.rename(dest)
    keys = "id family entry program split n_joints license source_license license_status attribution program_sha256 sand3d_version f_score".split()
    data = pq.read_table(dest, columns=keys).to_pylist()
    rows = []
    for x in data:
        if (
            x["family"] not in families
            or x["split"] != "train"
            or x["n_joints"]
            or x["license_status"] != "ok"
            or x["source_license"] not in ("CC0-1.0", "CC-BY-4.0")
            or not x["attribution"]
        ):
            continue
        if re.search(
            r"weapon|ammo|ammunition|pistol|gun|rifle|sword|bullet|grenade|missile|cannon|dagger|combat|bomb|military|knife|rocket|trigger|suppressor|bayonet|mortar|crossbow|cartridge|magazine|armour|firearm",
            str(x),
            re.I,
        ):
            continue
        if hashlib.sha256(x["program"].encode()).hexdigest() != x["program_sha256"]:
            continue
        rows.append(dict(x, url=url))
    rows.sort(key=lambda x: x["family"] != "food and drink")
    dest.with_suffix(".jsonl").write_text("".join(json.dumps(x) + "\n" for x in rows))
    print(name, i, len(data), len(rows), flush=True)


if __name__ == "__main__":
    for name in sys.argv[1:] or ["objaverse"]:
        for i in range(sources[name][1]):
            prepare(name, i)
