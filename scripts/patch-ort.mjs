// Converts stock `ort-wasm-simd-threaded.{mjs,wasm}` from shared 4 GiB WebAssembly.Memory
// to non-shared growable memory so iOS Safari WebKit does not OOM even with `numThreads = 1`.
// Parses the WebAssembly binary Import Section per spec instead of matching hardcoded byte sequences.
import fs from 'node:fs'
import path from 'node:path'

const WASM_MAGIC = Buffer.from([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00])
const SECTION_IMPORT = 2
const KIND_FUNC = 0x00
const KIND_TABLE = 0x01
const KIND_MEMORY = 0x02
const KIND_GLOBAL = 0x03
const KIND_TAG = 0x04
const LIMIT_HAS_MAX = 0x01
const LIMIT_IS_SHARED = 0x02
const MAX_NON_SHARED_PAGES = 32768 // 2 GiB cap (iOS Safari safe without 4 GiB reservation)

function createReader(buf, start = 0) {
  let pos = start
  return {
    get pos() { return pos },
    set pos(v) { pos = v },
    byte() {
      if (pos >= buf.length) throw new Error('Unexpected end of WASM binary')
      return buf[pos++]
    },
    leb() {
      let value = 0
      let shift = 0
      for (;;) {
        const b = this.byte()
        value += (b & 0x7f) * 2 ** shift
        if (!(b & 0x80)) return value
        shift += 7
        if (shift > 63) throw new Error('LEB128 integer too wide')
      }
    },
    skip(n) {
      if (pos + n > buf.length) throw new Error('Unexpected end of WASM binary')
      pos += n
    },
  }
}

function skipLimits(r) {
  const flagsPos = r.pos
  const flags = r.byte()
  const initial = r.leb()
  const max = flags & LIMIT_HAS_MAX ? r.leb() : undefined
  return { flagsPos, flags, initial, max }
}

/**
 * Clears `IS_SHARED` (0x02) on every imported memory descriptor in a WASM module.
 * Throws if no memory import is found or if the resulting binary fails `WebAssembly.validate`.
 */
export function patchOrtWasmMemory(raw, label = 'ORT WASM') {
  if (raw.length < 8 || !raw.subarray(0, 8).equals(WASM_MAGIC)) {
    throw new Error(`${label}: invalid WebAssembly header`)
  }
  const wasm = Buffer.from(raw)
  const r = createReader(wasm, 8)
  let memoryImports = 0
  let patched = 0

  while (r.pos < wasm.length) {
    const id = r.byte()
    const size = r.leb()
    const sectionEnd = r.pos + size
    if (sectionEnd > wasm.length) throw new Error(`${label}: truncated section ${id}`)
    if (id === SECTION_IMPORT) {
      const count = r.leb()
      for (let i = 0; i < count; i++) {
        r.skip(r.leb()) // module name
        r.skip(r.leb()) // field name
        const kind = r.byte()
        if (kind === KIND_FUNC) {
          r.leb()
        } else if (kind === KIND_TABLE) {
          r.byte() // reftype
          skipLimits(r)
        } else if (kind === KIND_MEMORY) {
          memoryImports++
          const { flagsPos, flags } = skipLimits(r)
          if (flags & LIMIT_IS_SHARED) {
            wasm[flagsPos] = flags & ~LIMIT_IS_SHARED
            patched++
          }
        } else if (kind === KIND_GLOBAL) {
          r.skip(2) // valtype + mutability
        } else if (kind === KIND_TAG) {
          r.byte() // attribute
          r.leb() // type index
        } else {
          throw new Error(`${label}: unknown WASM import kind 0x${kind.toString(16)}`)
        }
      }
      r.pos = sectionEnd
      break
    }
    r.pos = sectionEnd
  }

  if (!memoryImports) throw new Error(`${label}: no WASM memory import descriptor found`)
  if (!WebAssembly.validate(wasm)) throw new Error(`${label}: patched WASM failed WebAssembly.validate`)
  return { wasm, memoryImports, patched }
}

const SAB_FALLBACK_RE =
  /globalThis\.SharedArrayBuffer\s*\?\?\s*\(new WebAssembly\.Memory\(\{\s*initial:\s*0,\s*maximum:\s*0,\s*shared:\s*(?:!0|true)\s*\}\)\)\.buffer\.constructor/g
const SHARED_MEMORY_RE =
  /new WebAssembly\.Memory\(\{\s*initial:\s*(\d+),\s*maximum:\s*(\d+),\s*shared:\s*(!0|true)\s*\}\)/g

/**
 * Rewrites non-zero shared `WebAssembly.Memory` allocations in `ort-wasm-simd-threaded.mjs`
 * to non-shared memory capped at `MAX_NON_SHARED_PAGES` (2 GiB).
 */
export function patchOrtMjs(raw, label = 'ORT MJS') {
  let mjs = raw
    .replace(SAB_FALLBACK_RE, 'globalThis.SharedArrayBuffer')
    .replace('!Atomics.waitAsync', '!0')

  let patched = 0
  mjs = mjs.replace(SHARED_MEMORY_RE, (full, initial, max) => {
    const initPages = Number(initial)
    const maxPages = Number(max)
    if (initPages === 0 && maxPages === 0) return full
    patched++
    const cappedMax = Math.min(maxPages, MAX_NON_SHARED_PAGES)
    return `new WebAssembly.Memory({initial:${initPages},maximum:${cappedMax},shared:!1})`
  })

  if (!patched) throw new Error(`${label}: no shared WebAssembly.Memory allocation found`)
  return { mjs, patched }
}

export function buildIosSafeSingleThreadOrt(dir) {
  const mjsRaw = fs.readFileSync(path.join(dir, 'ort-wasm-simd-threaded.mjs'), 'utf8')
  const wasmRaw = fs.readFileSync(path.join(dir, 'ort-wasm-simd-threaded.wasm'))
  const { wasm } = patchOrtWasmMemory(wasmRaw, dir)
  const { mjs } = patchOrtMjs(mjsRaw, dir)
  return {
    'ort-wasm-simd-threaded.mjs': Buffer.from(mjs, 'utf8'),
    'ort-wasm-simd-threaded.wasm': wasm,
  }
}
