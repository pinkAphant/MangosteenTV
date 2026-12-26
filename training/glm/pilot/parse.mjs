import {grade} from './geometry.mjs'
export function parse(scene,content){
 const text=content??''
 let obj
 try{obj=JSON.parse(text)}catch{}
 const score=grade(scene,obj)
 // Recover only an initial complete object immediately before a duplicate turn.
 // Never choose between multiple candidate answers by correctness.
 const sep=text.indexOf('<|assistant|>')
 if(sep>=0&&!score.valid){
  try{obj=JSON.parse(text.slice(0,sep))}catch{}
 }
 return {score,first:grade(scene,obj),answer:obj??null,duplicate:sep>=0}
}
