import { build } from '../parts-lab/build.mjs'
import { createInterface } from 'node:readline'

let line = 0
for await (const answer of createInterface({ input: process.stdin })) {
  line++
  try {
    const { report } = build(JSON.parse(answer))
    if (report.warnings.length) throw Error(report.warnings.join(', '))
  } catch (error) {
    throw Error('Recipe ' + line + ': ' + error.message)
  }
}
