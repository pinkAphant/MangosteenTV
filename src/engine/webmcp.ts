import { session, updateSession } from './sharedGlass'
import { useLayoutEffect, useRef } from 'react'
import { flushSync } from 'react-dom'

type Field = { type: 'integer' | 'string' | 'boolean'; enum?: readonly (string | number)[]
  minimum?: number; maximum?: number; pattern?: string }
type Properties = Record<string, Field>
type Args<P extends Properties> = {
  [K in keyof P]: P[K] extends { enum: readonly (infer V)[] } ? V :
    P[K]['type'] extends 'integer' ? number : P[K]['type'] extends 'boolean' ? boolean : string
}
export const choice = <const T extends readonly string[]>(...values: T) =>
  ({ type: 'string', enum: values } as const)
export const integer = (minimum: number, maximum: number) =>
  ({ type: 'integer', minimum, maximum } as const)

export function tool<P extends Properties>(description: string, properties: P,
  run: (args: Args<P>) => unknown, readOnlyHint = false) {
  const required = Object.keys(properties)
  return {
    description,
    inputSchema: { type: 'object', properties, required, additionalProperties: false },
    annotations: { readOnlyHint, untrustedContentHint: true },
    run(input: Record<string, unknown>) {
      if (!input || Object.keys(input).some(k => !Object.hasOwn(properties, k)))
        throw Error('Unexpected arguments')
      for (const k of required) {
        const f = properties[k], value = input[k]
        if (!Object.hasOwn(input, k) ||
          (f.type === 'integer' ? !Number.isSafeInteger(value) : typeof value !== f.type) ||
          (f.enum && !f.enum.some(v => v === value)) ||
          (typeof value === 'number' && (value < f.minimum! || value > f.maximum!)) ||
          (f.pattern && !new RegExp(f.pattern).test(String(value)))) throw Error('Invalid ' + k)
      }
      return run(input as Args<P>)
    },
  }
}

type Tool = ReturnType<typeof tool>
type ModelHost = { modelContext?: {
  registerTool(definition: object, options: { signal: AbortSignal }): Promise<void> | void
  waitForToolsUntil?(promise: Promise<unknown>): void
} }

export function useWebMCP(tools: Record<string, Tool>) {
  const live = useRef(tools)
  useLayoutEffect(() => { live.current = tools })
  useLayoutEffect(() => {
    const host = (document as ModelHost).modelContext ?? (navigator as ModelHost).modelContext
    const batch = new AbortController()
    // Allow StrictMode's probe mount to finish before registering with Chrome.
    const ready = Promise.resolve().then(async () => {
      if (batch.signal.aborted) return
      const definitions = Object.entries(live.current).map(([name, spec]) => {
        const { description, inputSchema, annotations } = spec
        return {
          name, description, inputSchema, annotations,
          async execute(input = {}, options?: { signal?: AbortSignal }) {
            batch.signal.throwIfAborted()
            options?.signal?.throwIfAborted()
            const current = live.current[name]
            if (annotations.readOnlyHint) {
              const result = await current.run(input)
              options?.signal?.throwIfAborted()
              batch.signal.throwIfAborted()
              return structuredClone(result)
            }
            if (session.paused) throw Error('Viewer paused agent controls')
            if (document.querySelector('dialog[open]')) throw Error('Channel guide is in use')
            flushSync(() => current.run(input))
            return structuredClone(live.current.inspect_tv.run({}))
          },
        }
      })
      if (host?.registerTool) {
        await Promise.all(definitions.map(definition =>
          host.registerTool(definition, { signal: batch.signal })))
      } else {
        // Local scripting only. No transport, cross-window messages or remote listener.
        const api = Object.freeze({
          list: () => structuredClone(definitions.map(({ execute, ...schema }) => schema)),
          async call(name: string, input = {}) {
            const definition = definitions.find(t => t.name === name)
            if (!definition) throw Error('Unknown MangosteenTV tool')
            return definition.execute(input)
          },
        })
        Object.defineProperty(window, 'mangosteenTV', { value: api, configurable: true })
        batch.signal.addEventListener('abort', () => Reflect.deleteProperty(window, 'mangosteenTV'))
      }
      if (!batch.signal.aborted) updateSession({ ready: true })
    }).catch(error => {
      if (batch.signal.aborted) return
      batch.abort()
      console.error('MangosteenTV WebMCP registration failed', error)
    })
    host?.waitForToolsUntil?.(ready)
    return () => {
      batch.abort()
      updateSession({ ready: false })
    }
  }, [])
}
