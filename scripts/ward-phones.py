"""Rebuild the CH 09 pronunciation table after editing wardCases.ts. See CODEX.md."""
from pathlib import Path
import json
import os
import subprocess
import sys

root = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(os.environ["DIZIONE_SRC"]).resolve() / "src"))
# Append, so Python's own inspect module wins over Parlando's inspect.py.
sys.path.append(str(Path(os.environ["PARLANDO_SRC"]).resolve() / "src/parlando"))
import text as frontend

frontend.set_frontend("own")
folder = root / "public/parlando"
config = json.loads((folder / "config.json").read_text())
if frontend.frontend_fingerprint() != config["frontend_fingerprint"]:
    raise SystemExit("Phonemizer mismatch. Use the versions and dictionary in CODEX.md.")
script = "import {wardCases} from './src/engine/wardCases.ts'; console.log(JSON.stringify(wardCases))"
cases = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", script], cwd=root))
table = {}
for case in cases:
    for line in case[1:5]:
        phones = frontend.phonemize(line)
        if phones.unknown or len(phones.ids) > config["max_tokens"]:
            raise ValueError((line, phones.unknown))
        table[line] = [phones.ids, phones.stress]
(folder / 'ward.json').write_text(json.dumps(table, ensure_ascii=False, separators=(',', ':')) + "\n")
print(f"{len(cases)} complete cases, {len(table)} distinct lines")
