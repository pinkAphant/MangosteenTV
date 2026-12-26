import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { buildIosSafeSingleThreadOrt, patchOrtMjs, patchOrtWasmMemory } from './patch-ort.mjs'

function encodeU32(n) {
  const out = []
  do {
    let b = n & 0x7f
    n >>>= 7
    if (n) b |= 0x80
    out.push(b)
  } while (n)
  return Buffer.from(out)
}

function section(id, body) {
  return Buffer.concat([Buffer.from([id]), encodeU32(body.length), body])
}

function str(s) {
  const b = Buffer.from(s, 'utf8')
  return Buffer.concat([encodeU32(b.length), b])
}

// Builds a minimal valid WASM module importing a function + a memory with arbitrary names/limits.
function syntheticWasm(mod, field, flags, initial, max) {
  const header = Buffer.from([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00])
  const types = section(1, Buffer.from([0x01, 0x60, 0x00, 0x00]))
  const funcImport = Buffer.concat([str('env'), str('noop'), Buffer.from([0x00, 0x00])])
  const limits = max === undefined
    ? Buffer.concat([Buffer.from([flags]), encodeU32(initial)])
    : Buffer.concat([Buffer.from([flags]), encodeU32(initial), encodeU32(max)])
  const memImport = Buffer.concat([str(mod), str(field), Buffer.from([0x02]), limits])
  const imports = section(2, Buffer.concat([encodeU32(2), funcImport, memImport]))
  return Buffer.concat([header, types, imports])
}

test('patchOrtWasmMemory clears IS_SHARED regardless of import names, order, or limits', () => {
  const raw = syntheticWasm('env', 'memory', 0x03, 512, 16384)
  assert.equal(WebAssembly.validate(raw), true)
  const { wasm, memoryImports, patched } = patchOrtWasmMemory(raw, 'synthetic')
  assert.equal(memoryImports, 1)
  assert.equal(patched, 1)
  assert.equal(WebAssembly.validate(wasm), true)
  // Running again is a valid idempotent no-op
  const second = patchOrtWasmMemory(wasm, 'synthetic-2')
  assert.equal(second.memoryImports, 1)
  assert.equal(second.patched, 0)
  assert.deepEqual(second.wasm, wasm)
})

test('patchOrtWasmMemory rejects invalid headers and modules without memory imports', () => {
  assert.throws(() => patchOrtWasmMemory(Buffer.from('not-wasm')), /invalid WebAssembly header/)
  const noMem = Buffer.from([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00])
  assert.throws(() => patchOrtWasmMemory(noMem), /no WASM memory import/)
})

test('patchOrtMjs handles different initial/max limits and keeps 0-page SAB probes out of count', () => {
  const src = [
    'var SAB=globalThis.SharedArrayBuffer??(new WebAssembly.Memory({initial:0,maximum:0,shared:!0})).buffer.constructor;',
    'if(!Atomics.waitAsync)return;',
    'var mem=new WebAssembly.Memory({initial:512,maximum:65536,shared:!0});',
  ].join('')
  const { mjs, patched } = patchOrtMjs(src, 'test-mjs')
  assert.equal(patched, 1)
  assert.equal(mjs.includes('shared:!0'), false)
  assert.equal(mjs.includes('new WebAssembly.Memory({initial:512,maximum:32768,shared:!1})'), true)
  assert.equal(mjs.includes('!0'), true)
  assert.throws(() => patchOrtMjs('var mem = new WebAssembly.Memory({initial:16,maximum:32,shared:!1})'), /no shared/)
})

test('installed onnxruntime-web dist binaries patch cleanly', () => {
  const root = path.resolve(import.meta.dirname, '..')
  const dirs = [
    'node_modules/@huggingface/transformers/node_modules/onnxruntime-web/dist',
    'node_modules/onnxruntime-web/dist',
  ]
    .map((d) => path.join(root, d))
    .filter((d) => fs.existsSync(path.join(d, 'ort-wasm-simd-threaded.wasm')))
  assert.ok(dirs.length >= 1)
  for (const dir of dirs) {
    const out = buildIosSafeSingleThreadOrt(dir)
    assert.equal(WebAssembly.validate(out['ort-wasm-simd-threaded.wasm']), true)
    assert.equal(out['ort-wasm-simd-threaded.mjs'].toString('utf8').includes('shared:!1'), true)
  }
})
