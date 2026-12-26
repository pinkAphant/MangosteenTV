import {features} from './view.ts'
import {decode} from './recipes.ts'

type Tensor = {shape:number[], data:number[]}
export type Model = {weights:Tensor[]}

export function infer(model:Model, pixels:HTMLCanvasElement,width=100){
  let state=features(pixels)
  for(let i=0;i<model.weights.length;i+=2){
    const kernel=model.weights[i],bias=model.weights[i+1]
    const out=bias.data.slice()
    if(kernel.shape[0]!==state.length||kernel.shape[1]!==out.length)throw Error('Model dimensions mismatch')
    for(let j=0;j<state.length;j++){
      const row=j*out.length
      const x=state[j]
      if(x===0)continue
      for(let k=0;k<out.length;k++)out[k]+=x*kernel.data[row+k]
    }
    state=i+2===model.weights.length?out:out.map(x=>Math.max(0,x))
  }
  return decode(state,width)
}
