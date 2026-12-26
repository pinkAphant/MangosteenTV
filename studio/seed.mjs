// Seed only the four known public prototypes, never generated owner data.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const dir = new URL('../parts-lab/', import.meta.url)
const generator = fs.readFileSync(new URL('generate.mjs', dir), 'utf8')
const prompt = generator.split('const brief = `')[1]?.split('`')[0]
if (!prompt?.includes('midnight')) throw Error('Original brief missing')
const quote = (v) => (v === null ? 'NULL' : "'" + v.replaceAll("'", "''") + "'")
const commands = []
for (let i = 1; i <= 4; i++) {
  const file = 'runs/midnight/v' + i + '.json'
  const { model, usage, direction = '', ...result } = JSON.parse(fs.readFileSync(new URL(file, dir)))
  const fields = [
    'midnight-' + i,
    fs.statSync(new URL(file, dir)).mtime.toISOString(),
    i === 1 ? null : 'midnight-' + (i - 1),
    prompt,
    direction,
    'Imported prototype from ' + file,
    model,
    JSON.stringify(result),
    JSON.stringify(usage),
  ]
  commands.push(
    'INSERT OR IGNORE INTO designs(id,created,parent,prompt,direction,request,model,result,usage) VALUES(' +
      fields.map(quote).join(',') +
      ')',
  )
}
execFileSync('cf', ['d1', 'query', '83f9991f-3960-4d24-9cf5-adcdcca69ad9', '--sql', commands.join(';')], {
  stdio: 'ignore',
})
