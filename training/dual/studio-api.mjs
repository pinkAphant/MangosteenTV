// Vite development only. Only explicit clicks on the local Studio page can
// make paid inference requests. The secret and account path stay in Node.
import fs from 'node:fs'
import { propSystem } from '../../src/engine/propDocument.ts'
import { prompt, tests } from './prompts.mjs'
import { localTakes } from '../pocket/takes.mjs'
const dir = '.training/dual/'
export function studioApi() {
  let busy = false
  return {
    name: 'mangosteen-studio',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__mango-studio', async (req, res) => {
        const send = (status, data) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify(data))
        }
        if (
          !['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) ||
          !/^(localhost|127\.0\.0\.1|\[::1\]):\d+$/.test(req.headers.host ?? '')
        )
          return send(403, { error: 'Local Studio only' })
        const model = process.env.MANGOSTEEN_MODEL || 'accounts/fireworks/models/glm-5p3-flash'
        const ready = Boolean(process.env.FIREWORKS_API_KEY)
        if (req.method === 'GET' && req.url === '/status')
          return send(200, { ready, configured: ready })
        if (req.method === 'GET' && req.url === '/takes') {
          const takes = localTakes()
          for (const arm of ['tuned', 'base']) {
            const file = dir + arm + '.jsonl'
            if (!fs.existsSync(file)) continue
            const lines = fs.readFileSync(file, 'utf8').trim().split('\n')
            if (lines.length !== tests.length) continue
            for (const raw of lines) {
              const { i, id, content } = JSON.parse(raw)
              const test = tests[i]
              if (!test || id !== test.id) continue
              const brief = test.emoji ?? test.messages[1].content
              takes.push({
                id,
                arm,
                task: test.task,
                brief,
                title: (arm === 'base' ? 'Base' : 'Tuned') + ' · ' + (test.emoji ?? id),
                source: content,
              })
            }
          }
          return send(
            200,
            takes.sort((a, b) => a.id.localeCompare(b.id)),
          )
        }
        if (
          req.method !== 'POST' ||
          req.url !== '/generate' ||
          req.headers.origin !== 'http://' + req.headers.host ||
          req.headers['content-type'] !== 'application/json'
        )
          return send(403, { error: 'Use the local Studio' })
        if (!ready) return send(503, { error: 'Set FIREWORKS_API_KEY for local Studio.' })
        if (busy) return send(429, { error: 'Another take is rendering.' })
        let args
        try {
          let body = ''
          for await (const part of req) {
            body += part
            if (body.length > 4000) throw Error()
          }
          args = JSON.parse(body)
          if (
            !args ||
            !['episode', 'movie', 'cad'].includes(args.task) ||
            typeof args.brief !== 'string' ||
            !args.brief.trim() ||
            args.brief.length > 1000
          )
            throw Error()
        } catch {
          return send(400, { error: 'Invalid brief' })
        }
        if (busy) return send(429, { error: 'Another take is rendering.' })
        busy = true
        try {
          const reply = await fetch('https://api.fireworks.ai/inference/v1/chat/completions', {
            method: 'POST',
            headers: {
              Authorization: 'Bearer ' + process.env.FIREWORKS_API_KEY,
              'Content-Type': 'application/json',
            },
            signal: AbortSignal.timeout(120000),
            body: JSON.stringify({
              model,
              messages: args.task === 'cad'
                ? [{role:'system', content:propSystem}, {role:'user', content:args.brief}]
                : prompt(args.task, args.brief),
              temperature: args.task === 'cad' ? 0.15 : 0.68,
              reasoning_effort: 'low',
              max_tokens: 2400,
              stop: ['<|assistant|>'],
            }),
          })
          if (!reply.ok) return send(502, { error: 'Fireworks returned HTTP ' + reply.status })
          const result = await reply.json()
          if (result.model !== model) throw Error()
          const choice = result.choices[0]
          return send(200, {
            content: choice.message.content ?? '',
            finish: choice.finish_reason,
            input: result.usage.prompt_tokens,
            output: result.usage.completion_tokens,
            cached: result.usage.prompt_tokens_details?.cached_tokens ?? 0,
          })
        } catch {
          return send(502, { error: 'No verified model response. Your previous draft is still here.' })
        } finally {
          busy = false
        }
      })
    },
  }
}
