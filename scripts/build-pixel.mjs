// Compile the 3D adapter and refresh the offline snapshot in a pixel Site checkout.
// Existing licensed fonts, artwork, game scripts and sound files stay in that checkout.
import { build } from 'esbuild'
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { createRequire } from 'node:module'
import { buildCatalog, readScripts } from './build-catalog.mjs'

const repo = resolve(import.meta.dirname, '..')
const out = resolve(process.argv[2] || 'dist-pixel')
if (!existsSync(join(out, 'games.js')) || !existsSync(join(out, 'assets/room.webp'))) {
  throw new Error('Pass the existing pixel Site dist folder to preserve its game engine and assets.')
}
const { catalog, programs, revision } = buildCatalog(readScripts())
const groups = new Map()
for (const row of catalog) {
  const key = row.channel === 35 ? row.slug : String(row.channel)
  if (!groups.has(key)) groups.set(key, Object.create(null))
  groups.get(key)[row.slug] = programs[row.slug]
}
mkdirSync(join(out,'programs'), { recursive: true })
for (const [key, batch] of groups) writeFileSync(join(out,'programs',key+'.json'), JSON.stringify(batch)+'\n')
writeFileSync(join(out,'catalog.js'), 'export const catalog = '+JSON.stringify(catalog)+'\n')
for (const name of ['main.js','index.html','shows.js','tv.css']) copyFileSync(join(repo,'pixel',name),join(out,name))
const three = dirname(createRequire(import.meta.url).resolve('three'))
copyFileSync(join(three, '..', 'LICENSE'), join(out, 'assets/THREE-LICENSE.txt'))
await build({
  absWorkingDir: repo, bundle: true, format: 'esm', target: 'es2022',
  minify: true, legalComments: 'inline', outdir: out,
  entryPoints: { stage: 'src/components/standaloneStage.ts', 'catalog-feed': 'src/engine/catalogFeed.ts' },
})
console.log('Built pixel player', catalog.length, 'programs', revision)
