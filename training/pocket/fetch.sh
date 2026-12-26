#!/bin/sh
# Fetch pinned Qwen weights for MLX and the matching quantized browser graph.
set -eu
root=.training/pocket
mkdir -p "$root/base" "$root/onnx"
hf=https://huggingface.co
base=$hf/Qwen/Qwen2.5-0.5B-Instruct/resolve/7ae557604adf67be50417f59c2c2f167def9a775
graph=$hf/onnx-community/Qwen2.5-0.5B-Instruct/resolve/22942cb7d7ba4cc81bb4673549ca4d4614469b5e
download() {
  url=$1
  dest=$2
  digest=${3:-}
  if [ -s "$dest" ]; then
    if [ -n "$digest" ]; then
      printf '%s  %s\n' "$digest" "$dest" | shasum -a 256 -c -
    fi
    return 0
  fi
  curl --fail --location --silent --show-error --retry 3 "$url" -o "$dest.part"
  if [ -n "$digest" ]; then
    printf '%s  %s\n' "$digest" "$dest.part" | shasum -a 256 -c -
  fi
  mv "$dest.part" "$dest"
}
for file in config.json generation_config.json tokenizer_config.json tokenizer.json LICENSE; do
  download "$base/$file" "$root/base/$file"
done
download "$base/model.safetensors" "$root/base/model.safetensors" fdf756fa7fcbe7404d5c60e26bff1a0c8b8aa1f72ced49e7dd0210fe288fb7fe
download "$graph/onnx/model_q4.onnx" "$root/onnx/model_q4.onnx" 09235a3b1c135cd04ef570e5053b5c079e028078a2cc5f76ba6a251e91bf3296
