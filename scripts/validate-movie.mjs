// Check a movie draft, and optionally fail the production gate.
//   node --experimental-strip-types scripts/validate-movie.mjs src/movies/my-movie.json
//   node --experimental-strip-types scripts/validate-movie.mjs --gate src/movies/my-movie.json
import { gateMovie, inspectMovie, readMovie } from './movie-gate.mjs'

const gate = process.argv.includes('--gate')
const files = process.argv.slice(2).filter((arg) => arg !== '--gate')
if (!files.length) {
  console.error('usage: validate-movie.mjs [--gate] <movie.json> [...]')
  process.exit(2)
}

let failed = false
for (const file of files) {
  try {
    const raw = readMovie(file)
    const report = gate ? gateMovie(raw) : inspectMovie(raw)
    const problems = gate ? report.gateErrors : report.errors
    if (problems.length) {
      failed = true
      console.error(`${file}: FAIL`)
      for (const problem of problems) console.error('  error: ' + problem)
    } else {
      console.log(`${file}: ${gate ? 'GATE OK' : 'DRAFT OK'}  "${raw.title}"`)
    }
    console.log(`  cast ${report.cast}, ${report.says} lines, about ${report.seconds}s`)
    if (report.missingLooks.length) console.log(`  needs characters: ${report.missingLooks.join(', ')}`)
    if (report.missingSets.length) console.log(`  needs scenes: ${report.missingSets.join(', ')}`)
    for (const warning of report.warnings) console.log('  warn: ' + warning)
    if (!gate && (report.missingLooks.length || report.missingSets.length)) {
      console.log('  note: draft may invent looks and sets; --gate fails until they exist')
    }
  } catch (error) {
    failed = true
    console.error(`${file}: ${error instanceof Error ? error.message : error}`)
  }
}
process.exit(failed ? 1 : 0)
