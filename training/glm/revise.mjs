import {probe} from './probe.mjs'
import fs from 'node:fs'
for(const [id,notes] of Object.entries({
 harbor:'She watches the mitten and then misses it entirely. The rope is moving but we never learn why the bell is silent or how the ferry receives a signal. Give a visible cause, a feasible action and a result. Keep everyone safely on land.',
 market:'252 whitespace tokens. The shadow is described as both borrowed and her own. Make that distinction clear and show why the cup fixes the direction of the shadows. Introduce the cup immediately.'
})){
 const {answer,prompt,schema}=JSON.parse(fs.readFileSync(id+'-story.json'))
 await probe(id+'-rewrite',prompt+'\nFirst draft: '+JSON.stringify(answer)+'\nEditorial feedback: '+notes+' Aim for 175 words. Keep vocabulary simple. Return the full revised story.',schema)
}
