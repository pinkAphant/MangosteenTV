import {ask,obj,str,arr} from './fire.mjs'
// Predeclared criteria: 12 alternating turns, <=90 chars, single set, no external solution,
// prop setup + changed meaning, distinct voices, visual payoff, no explicit moral.
const prompt='Write exactly twelve alternating lines for a family puppet film. Two cats at a frozen outdoor rink on Christmas Eve. Dot (first, brisk, runs the skate rental booth) is closing. Pea (second, literal, her younger brother) returns a single warm skate. They cannot leave the rink. Give the skate a second, surprising meaning. Earn a visible final gag through their choices without bringing anyone else on, narration or a spoken moral. Each line must be speakable English, max 90 characters. Include one short silent puppet gesture field per turn, or empty. Distinct voices. Finish the story.'
for(const m of ['glm-5p3-flash','inkling-2-small','minimax-m4','kimi-k3p1-pro']){
 try{await ask((process.argv[2]?'extended-':'test-')+m,prompt,obj({turns:arr(obj({speaker:str,line:str,gesture:str}),12)}),process.argv[2]?8192:2400,m,.8)}catch(e){console.log(e.message)}
}
