import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {buildCatalog,readScripts} from './build-catalog.mjs'
const {catalog,programs}=buildCatalog(readScripts())
const slug='eleven-seconds-of-dot'
const movie=catalog.find(e=>e.slug===slug)
const assets=new Map([
  ['/', ['text/html; charset=utf-8',readFileSync(new URL('../studio/cinema.html',import.meta.url))]],
  ['/shows.js',['text/javascript',readFileSync(new URL('../pixel/shows.js',import.meta.url))]],
  ['/assets/sets.webp',['image/webp',readFileSync(new URL('../public/pixel/sets.webp',import.meta.url))]],
  ['/feature.json',['application/json',JSON.stringify([movie,programs[slug]])]]
])
createServer((req,res)=>{
  const asset=assets.get(req.url)
  if(!asset){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':asset[0]})
  res.end(asset[1])
}).listen(4535,'127.0.0.1',()=>console.log('http://127.0.0.1:4535/'))
