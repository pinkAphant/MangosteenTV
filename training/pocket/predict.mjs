import fs from 'node:fs'
import { spawnSync } from 'node:child_process'
import { cases } from './cases.mjs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

const root = '.training/pocket'
const arm = process.argv[2]
assert(['base', 'tuned', 'second'].includes(arm))
const prompts = cases.map((c) => JSON.stringify(c)).join('\n') + '\n'
assert.equal(
  createHash('sha256').update(prompts).digest('hex'),
  'b014d86289fd0b027d9ee53b675803a90ecd17f961ece577a2faf101cfd81e8f',
)
const frozen = root + '/test.jsonl'
if (fs.existsSync(frozen)) assert.equal(fs.readFileSync(frozen, 'utf8'), prompts)
else fs.writeFileSync(frozen, prompts, { flag: 'wx' })
const child = spawnSync('.venv/bin/python', ['training/pocket/mlx_inference.py', arm], { stdio: 'inherit' })
process.exitCode = child.status ?? 1
