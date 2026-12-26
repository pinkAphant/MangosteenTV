import {probe,obj,str,num} from './probe.mjs'
const tasks=[
  ['harbor','a harbor where a bell rings underwater and a boat is waiting for a signal','a tide cartographer','a green mitten'],
  ['market','a mountain farmers market on the day all the shadows point uphill','a traveling shadow tailor','a cracked yellow cup']
]
for(const [id,world,job,item] of tasks){
 const design=await probe(id+'-character',`Design an original adult protagonist for an illustrated adventure in ${world}. Job: ${job}. No existing characters. Make a practical, drawable design recognizable in silhouette. Give 3 distinctive visual anchors, one physical habit, a flaw that creates plot, and a useful tool with a strict limitation. Specify height in meters (1.4 to 2.0) and three #RRGGBB colors. Keep concise.`,obj({name:str,heightM:num,silhouette:str,anchors:{type:'array',items:str},colors:{type:'array',items:str},habit:str,flaw:str,tool:str,limit:str}))
 await probe(id+'-story',`Write a read-aloud mystery for ages 7-9, set in ${world}. Character bible: ${JSON.stringify(design)}. Body exactly 160-200 words, 4 paragraphs separated by blank lines. Open with ${item} and bring it back to solve the puzzle. Show the habit and at least two anchors. The flaw causes a setback. Respect the tool limit. End with a funny spoken line. No moral or explanation outside the story.`,obj({title:str,body:str}))
}
