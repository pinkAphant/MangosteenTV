import { importCard, parseProp } from '../../src/engine/propDocument.ts'
import { designs } from './examples.mjs'
import { counter } from '../../scripts/counter-recipes.mjs'
import finished from './finished.json' with { type: 'json' }

export const cards = [...designs, ...Object.values(counter), ...finished.map(r=>[r.brief,r.source])]
const stop = new Set('this that make show build model give please with from white black green blue brown dark yellow red tall high wide height width'.split(' '))
const words = s => new Set((s.toLowerCase().replace(/(?<=[a-z])0(?=[a-z])/g,'o').match(/[a-z]{3,}/g) || [])
  .filter(w => !stop.has(w)).map(w => w.replace(/s$/, '')))
const library = cards.map(([brief,source]) => ({brief,source,terms:words(brief.split('Parts:')[0])}))
const weight = new Map()
for (const {terms} of library) for (const word of terms) weight.set(word,(weight.get(word)||0)+1)

export function localProp(brief) {
  const terms = words(brief)
  const score = card => [...terms].reduce((sum,w)=>sum+(card.terms.has(w)?1/weight.get(w):0),0)
  const card = library.reduce((best,next)=>score(next)>score(best)?next:best)
  if (!score(card)) throw Error('No matching local design. Try a desk, stool, beacon or turntable.')
  const doc = parseProp(importCard(card.source))
  const matches = [...brief.matchAll(/(?:(height|width|depth|diameter)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(mm|cm|m)\b|(\d+(?:\.\d+)?)\s*(mm|cm|m)\s*(tall|high|wide|deep|diameter)\b)/gi)]
  if (matches.length>1) throw Error('Local templates scale uniformly. Specify one overall dimension.')
  if (matches.length) {
    const [,prefix,a,ua,b,ub,suffix] = matches[0]
    const axis = /height|tall|high/i.test(prefix||suffix)?1:/depth|deep/i.test(prefix||suffix)?2:0
    const target = Number(a||b)*({mm:.001,cm:.01,m:1})[(ua||ub).toLowerCase()]
    let low=Infinity, high=-Infinity
    for (const solid of doc.bodies[0].solids) {
      const radius = solid.kind==='box' ? solid.size[axis]/2 :
        solid.kind==='sphere' ? solid.radius : axis===1 ? solid.height/2 : solid.radiusBottom
      low=Math.min(low,solid.at[axis]-radius)
      high=Math.max(high,solid.at[axis]+radius)
    }
    const scale = n => Number((n*target/(high-low)).toFixed(8))
    for (const solid of doc.bodies[0].solids) {
      solid.at=solid.at.map(scale)
      if (solid.size) solid.size=solid.size.map(scale)
      for(const k of ['radius','radiusBottom','height']) if(k in solid) solid[k]=scale(solid[k])
    }
  }
  const text=JSON.stringify(doc)
  parseProp(text)
  return {text, matched:card.brief}
}
