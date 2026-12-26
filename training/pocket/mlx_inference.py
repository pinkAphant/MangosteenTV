from mlx_lm import load, generate
import json, sys, pathlib, time

root = pathlib.Path(".training/pocket")
arm = sys.argv[1]
model, tok = load(
    str(root / "base"),
    adapter_path=None
    if arm == "base"
    else str(root / ("second" if arm == "second" else ".") / "adapter"),
)
with (root / (arm + ".jsonl")).open("x") as output:
    for line in (root / "test.jsonl").read_text().splitlines():
        case = json.loads(line)
        prompt = tok.apply_chat_template(
            case["messages"], add_generation_prompt=True, tokenize=False
        )
        start = time.monotonic()
        content = generate(model, tok, prompt=prompt, max_tokens=480, verbose=False)
        print(json.dumps(dict(id=case["id"], content=content)), file=output, flush=True)
        print(case["id"], round(time.monotonic() - start, 1), len(content))
