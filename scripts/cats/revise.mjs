import {ask,obj,str,arr,read,dir} from './fire.mjs'
import {bible} from './canon.mjs'
import fs from 'node:fs'
const queue=Array.from({length:36},(_,i)=>i+1)
async function worker(){
 while(queue.length){
 const n=queue.shift(),s=bible.scenes[n-1]
 const draft=read('scene'+n).turns.map(x=>x.who+': '+x.text).join('\n')
 const memo=`You wrote this original CHRISTMAS CATS movie. Here is the full plan. The continuityRules take precedence.\n${JSON.stringify(bible)}
You are now doing the final shooting dialogue polish for scene number ${n} ONLY: ${JSON.stringify(s)}
First draft (sometimes defective or blank):\n${draft}
Rewrite into about 335 spoken words, 34-40 natural lines. Save the best jokes and exchanges verbatim. Make the story clear by ear. Incomplete draft? Write a fresh scene. No narrator, no stage directions, no descriptions of characters' actions or shots, no speaker names inside dialogue. No scene labels. Keep stakes concrete and conversational. Cut repeated words and filler. Have characters actively try things; respond to what just happened. Every speaker listed for this scene participates. No inventing new characters, background facts or magic. Maintain continuity with adjacent scenes. No future spoilers. Neither "a wire" nor electricity: it is a soft rope of wool threaded with glass stars and charged by purring. No additional catchphrases. Every single string in the array must have this format, with exactly two vertical bars:
speaker|emotion|spoken words
For example: ${s.players[0]}|smug|You left a very expensive footprint.
Speaker must be one of ${s.players.join(', ')}. Emotion must be one of neutral smug panicked sleepy shout whisper giddy gloomy furious excited. Max 90 characters of actual speech per turn. Spell out numbers. Use contractions and ordinary English. No quotation marks or parentheses.`
 try{await ask('polish'+n,memo,obj({lines:arr(str)}),5100,'glm-5p3-flash',.68)}catch(e){console.log(n,e.message)}
 }}
await Promise.all(Array.from({length:6},worker))
