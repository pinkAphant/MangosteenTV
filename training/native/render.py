import re, gzip, json, sys, subprocess, tempfile
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

base = Path(".training/native")
python = Path.cwd() / ".training/sand/bin/python"
worker = Path("training/native/worker.py").read_text()


def batch(rows):
    with tempfile.TemporaryDirectory(dir="/private/tmp") as tmp:
        d = Path(tmp)
        paths = [
            str(d),
            str(python.parents[1]),
            str(python.resolve().parents[1]),
            "/System",
            "/usr/lib",
            "/usr/share",
            "/Library/Apple",
            "/private/var/db/timezone",
            "/dev",
        ]
        allow = " ".join("(subpath " + json.dumps(p) + ")" for p in paths)
        profile = f'''(version 1)(deny default)(import "system.sb")
(allow process-exec (literal "{python.resolve()}"))
(allow iokit-open)(allow iokit-get-properties)(allow file-map-executable)(allow process-info*)(allow signal (target self))(allow mach-lookup)(allow sysctl-read)(allow file-read-metadata)
(allow file-read* {allow} (subpath "/private/preboot")(subpath "/private/var/db/dyld") (subpath "/usr/libexec") (subpath "/Library/Preferences"))(allow file-write* (subpath "{tmp}") (literal "/dev/null"))'''
        (d / "input").write_text(json.dumps(rows))
        try:
            p = subprocess.run(
                [
                    "/usr/bin/sandbox-exec",
                    "-p",
                    profile,
                    str(python),
                    "-IB",
                    "-c",
                    worker,
                ],
                cwd=d,
                env={
                    "HOME": tmp,
                    "TMPDIR": tmp,
                    "PATH": "/usr/bin:/bin",
                    "OPENBLAS_NUM_THREADS": "1",
                    "OMP_NUM_THREADS": "1",
                },
                timeout=65,
                capture_output=True,
                text=True,
            )
            if not (d / "output").exists():
                raise RuntimeError(p.stderr[-500:])
        except subprocess.TimeoutExpired:
            pass
        out = (d / "output").read_text().splitlines() if (d / "output").exists() else []
        if len(out) < len(rows):
            out.append(json.dumps(dict(id=rows[len(out)]["id"], error="timeout/crash")))
            if len(out) < len(rows):
                out.extend(batch(rows[len(out) :]))
        return out


def render(src):
    data = [json.loads(x) for x in src.read_text().splitlines()]
    mode = sys.argv[2] if len(sys.argv) > 2 else "all"
    fast = mode in ("simple", "loft", "food")
    target = src.with_suffix("." + mode + ".gz")
    marker = target.with_suffix(".done")
    marker.unlink(missing_ok=True)
    seen = set()
    if target.exists():
        with gzip.open(target, "rt") as f:
            for line in f:
                seen.add(json.loads(line)["id"])
    if fast:
        skip = re.compile(
            r"s3d\.(?:wire|fillet|pocket|hole|cut|shell|chamfer|join|hull|sweep|intersect|waves|field|noise|merge|bend|twist|dent|displace|taper|soften|gear|knurl|thread|loft)\("
        )
        if mode == "simple":
            data = [x for x in data if not skip.search(x["program"])]
        elif mode == "loft":
            data = [
                x
                for x in data
                if "s3d.loft(" in x["program"]
                and not skip.search(x["program"].replace("s3d.loft(", "("))
            ]
        else:
            data = [
                x
                for x in data
                if x["family"] == "food and drink"
                and skip.search(x["program"].replace("s3d.loft(", "("))
            ]
    rows = [
        x
        for x in data
        if x["id"] not in seen and (fast or mode == "all" or x["family"] == sys.argv[2])
    ]
    with (
        ThreadPoolExecutor(max_workers=2) as pool,
        gzip.open(target, "at", compresslevel=2) as out,
    ):
        for lines in pool.map(
            batch, [rows[i : i + 24] for i in range(0, len(rows), 24)]
        ):
            out.write("\n".join(lines) + "\n")
            out.flush()
    marker.touch()
    print(src, len(rows), flush=True)


for path in sorted(base.glob(sys.argv[1] + ".jsonl")):
    render(path)
