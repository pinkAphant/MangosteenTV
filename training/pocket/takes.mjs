import fs from 'node:fs'
import { cases } from './cases.mjs'

export function localTakes() {
  const root = '.training/pocket/'
  const takes = []
  const read = (name) => fs.readFileSync(root + name, 'utf8')
  const lines = (name) => read(name).trim().split('\n').filter(Boolean).map(JSON.parse)
  if (fs.existsSync(root + 'second/manifest.json')) {
    const { rows } = JSON.parse(read('second/manifest.json'))
    const training = lines('second/train.jsonl')
    for (const i of [97, 71, 76, 102]) {
      const pos = rows.findIndex((r) => r.source === 'teacher/' + i)
      if (pos < 0 || !fs.existsSync(root + 'teacher/' + i + '.json')) continue
      const { t } = JSON.parse(read('teacher/' + i + '.json'))
      const source = training[pos].messages.at(-1).content
      if (training[pos].messages[1].content !== t.brief) continue
      takes.push({
        task: t.task,
        brief: t.emoji,
        id: 'cut-' + i,
        arm: 'sample',
        title: 'GLM draft · ' + source.split('\n')[0].slice(7),
        source,
      })
    }
  }
  for (const arm of ['tuned', 'second']) {
    const file = arm + '.jsonl'
    if (!fs.existsSync(root + file)) continue
    const rows = lines(file)
    if (rows.length !== cases.length) continue
    for (const [i, { id, content }] of rows.entries()) {
      const t = cases[i]
      if (t.id !== id) continue
      const title = '0.5B ' + (arm === 'tuned' ? 'A' : 'B') + ' · ' + (t.emoji ?? t.id)
      takes.push({ task: t.task, brief: t.emoji ?? t.brief, id: 'local-' + id, arm, title, source: content })
    }
  }
  return takes
}
