import fs from 'node:fs'
import {parse} from './parse.mjs'
const cases=JSON.parse(fs.readFileSync('holdout.json'))
for(const file of ['base.jsonl','truncated-pilot.jsonl']){
 const rows=fs.readFileSync(file,'utf8').trim().split('\n').map(JSON.parse)
 if(rows.every(r=>'first' in r))continue
 const clean=rows.map(({content,...r})=>JSON.stringify('first' in r?r:{...r,...parse(cases[r.index].scene,content)}))
 fs.writeFileSync(file,clean.join('\n')+'\n')
}
