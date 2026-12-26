"""Local LoRA for reviewed single-turn chat pairs. Run from the repo root."""
import argparse
import json
import subprocess
import sys
from pathlib import Path
from tempfile import mkdtemp

def split_data(files):
    groups = {}
    seen = {}
    for path in files:
        for number, line in enumerate(path.read_text().splitlines(), 1):
            if not line.strip():
                continue
            row = json.loads(line)
            messages = row.get('messages', [])
            if (len(messages) != 2 or any(
                m.get('role') != role or not isinstance(m.get('content'), str)
                or not m['content'].strip()
                for m, role in zip(messages, ['user', 'assistant'])
            )):
                raise ValueError(f'{path}:{number} expected a user and assistant pair')
            prompt, answer = [m['content'].strip() for m in messages]
            if prompt in seen:
                if seen[prompt] != answer:
                    raise ValueError(f'{path}:{number} conflicting answers')
                continue
            seen[prompt] = answer
            root = prompt.split('\n\nRevision request:')[0]
            key = ' '.join(root.casefold().split())
            groups.setdefault(key, []).append({'messages': messages})
    if len(groups) < 2:
        raise ValueError('Need at least two independent briefs for validation')
    keys = sorted(groups)
    cut = max(1, len(keys) // 5)
    return {name: [row for key in subset for row in groups[key]]
            for name, subset in [('train', keys[cut:]), ('valid', keys[:cut])]}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('files', nargs='+', type=Path)
    parser.add_argument('--recipes', action='store_true', help='Rebuild every Studio answer before training')
    parser.add_argument('--model', default='HuggingFaceTB/SmolLM2-135M-Instruct')
    parser.add_argument('--iters', type=int, default=10)
    parser.add_argument('--length', type=int, default=4096)
    args = parser.parse_args()
    if args.iters < 1:
        parser.error('iters must be positive')
    splits = split_data(args.files)
    if args.recipes:
        answers = [r['messages'][1]['content'] for rows in splits.values() for r in rows]
        subprocess.run(['node', 'training/check-recipes.mjs'], check=True, text=True,
                       input=''.join(json.dumps(json.loads(a))+'\n' for a in answers))
    from transformers import AutoConfig, AutoTokenizer
    tokenizer = AutoTokenizer.from_pretrained(args.model)
    longest = max(len(tokenizer.apply_chat_template(row['messages'], return_dict=False))
                  for rows in splits.values() for row in rows)
    context = getattr(AutoConfig.from_pretrained(args.model), 'max_position_embeddings', None)
    if context and longest > context:
        parser.error(f'Longest pair needs {longest} tokens but model supports {context}')
    if longest > args.length:
        parser.error(f'Longest pair needs {longest} tokens. Check context limits before raising --length.')
    Path('.training').mkdir(exist_ok=True)
    run = Path(mkdtemp(dir='.training'))
    print(f'Run directory: {run}', flush=True)
    for name, rows in splits.items():
        (run / f'{name}.jsonl').write_text(''.join(json.dumps(r)+'\n' for r in rows))
    subprocess.run([sys.executable, '-m', 'mlx_lm', 'lora', '--model', args.model,
                    '--train', '--mask-prompt', '--data', str(run),
                    '--adapter-path', str(run / 'adapter'), '--num-layers', '4',
                    '--batch-size', '1', '--iters', str(args.iters),
                    '--max-seq-length', str(args.length), '--steps-per-report', '5',
                    '--val-batches', '-1', '--seed', '42'], check=True)

if __name__ == '__main__':
    main()
