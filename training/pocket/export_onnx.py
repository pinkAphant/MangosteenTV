"""Offline graph packaging. A and B are MLX low-rank weights in input-first order."""

from pathlib import Path
import json
import shutil
import tempfile
import sys

import numpy as np
import onnx
from onnx import helper, numpy_helper
from safetensors.numpy import load_file

root = Path(".training/pocket")
if sys.argv[1:] not in ([], ["second"]):
    raise ValueError("Expected no argument for the pilot, or second")
adapter = (root / "second" if sys.argv[1:] else root) / "adapter"
weights = load_file(adapter / "adapters.safetensors")
config = json.loads((adapter / "adapter_config.json").read_text())
scale = config["lora_parameters"]["scale"]
model = onnx.load(root / "onnx/model_q4.onnx")
graph = model.graph
# The Q4 graph still stores a 519 MiB float32 embedding. Quantize each
# vocabulary row once, then share it between lookup and output projection.
embedding = next(t for t in graph.initializer if t.name == "model.embed_tokens.weight")
matrix = numpy_helper.to_array(embedding)
scales = np.maximum(abs(matrix).max(axis=1), 1e-10) / 127
quantized = np.rint(matrix / scales[:, None]).astype(np.int8)
graph.initializer.remove(embedding)
graph.initializer.extend(
    [
        numpy_helper.from_array(quantized, "vocab"),
        numpy_helper.from_array(scales, "row_scale"),
        numpy_helper.from_array(np.array([-1], dtype=np.int64), "last_axis"),
    ]
)
nodes = []
consumed = set()
for node in graph.node:
    if node.op_type == "Gather" and node.input[0] == embedding.name:
        nodes.extend(
            [
                helper.make_node("Gather", ["vocab", "input_ids"], ["lookup"]),
                helper.make_node(
                    "Cast", ["lookup"], ["float_lookup"], to=onnx.TensorProto.FLOAT
                ),
                helper.make_node("Gather", ["row_scale", "input_ids"], ["scale"]),
                helper.make_node("Unsqueeze", ["scale", "last_axis"], ["lookup_scale"]),
                helper.make_node(
                    "Mul", ["float_lookup", "lookup_scale"], [node.output[0]]
                ),
            ]
        )
        continue
    if node.op_type == "Transpose" and node.input[0] == embedding.name:
        nodes.append(helper.make_node("Transpose", ["vocab"], ["head"]))
        continue
    if node.name == "/lm_head/MatMul":
        nodes.extend(
            [
                helper.make_node(
                    "DynamicQuantizeLinear",
                    [node.input[0]],
                    ["hidden_q", "hidden_scale", "hidden_zero"],
                ),
                helper.make_node(
                    "MatMulInteger", ["hidden_q", "head", "hidden_zero"], ["scores"]
                ),
                helper.make_node(
                    "Cast", ["scores"], ["float_scores"], to=onnx.TensorProto.FLOAT
                ),
                helper.make_node("Mul", ["hidden_scale", "row_scale"], ["score_scale"]),
                helper.make_node("Mul", ["float_scores", "score_scale"], ["logits"]),
            ]
        )
        continue
    nodes.append(node)
    if node.op_type != "MatMulNBits":
        continue
    key = node.name.rsplit("/", 1)[0].strip("/").replace("/", ".")
    if key + ".lora_a" not in weights:
        continue
    dims = {a.name: a.i for a in node.attribute}
    a, b = [
        weights[key + suffix].astype(np.float32) for suffix in [".lora_a", ".lora_b"]
    ]
    assert a.shape[0] == dims["K"] and b.shape == (a.shape[1], dims["N"])
    consumed.update([key + ".lora_a", key + ".lora_b"])
    graph.initializer.extend(
        [
            numpy_helper.from_array(a, key + ".A"),
            numpy_helper.from_array(b * scale, key + ".B"),
        ]
    )
    output = node.output[0]
    node.output[0] = key + ".base"
    nodes.extend(
        [
            helper.make_node("MatMul", [node.input[0], key + ".A"], [key + ".down"]),
            helper.make_node("MatMul", [key + ".down", key + ".B"], [key + ".delta"]),
            helper.make_node("Add", [key + ".base", key + ".delta"], [output]),
        ]
    )
assert consumed == set(weights) and consumed
del graph.node[:]
graph.node.extend(nodes)
onnx.checker.check_model(model)
dest = Path("models/MangosteenTV/Qwen-0.5B")
dest.parent.mkdir(exist_ok=True, parents=True)
with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
    stage = Path(tmp) / "model"
    (stage / "onnx").mkdir(parents=True)
    for name in [
        "config.json",
        "tokenizer.json",
        "tokenizer_config.json",
        "generation_config.json",
        "LICENSE",
    ]:
        shutil.copy(root / "base" / name, stage / name)
    onnx.save(model, stage / "onnx/model_q4.onnx")
    (stage / "build.json").write_text(
        json.dumps({"adapter": str(adapter), "steps": config["iters"]})
    )
    if dest.exists():
        assert all(
            (dest / name).read_bytes() == (stage / name).read_bytes()
            for name in ["config.json", "tokenizer.json", "tokenizer_config.json"]
        )
        (stage / "onnx/model_q4.onnx").replace(dest / "onnx/model_q4.onnx")
        (stage / "build.json").replace(dest / "build.json")
    else:
        stage.rename(dest)
print(dest, len(consumed) // 2, "adapted projections")
