// Integer half-meter grid, measured widths rounded outward to centimeters.
export const rules = 'Repair this Kolmo site plan. All units meters. Each row is [asset,centerX,centerZ,widthX,depthZ]. Sizes already include rotation. Only the named asset may move, along the named axis only, in 0.5 m increments. All footprints must stay inside the site and completely outside the full-length aisle. Each pair must have at least 0.5 m edge clearance along X OR Z. Touching a site or aisle boundary is allowed. Use the closest legal position, choosing the smaller coordinate on ties. If already legal leave unchanged. Return only JSON {"rows":[...]} with all rows in original order and all other values identical.'
export function violations(s,rows){
 const issues=[]
 for(const [i,[name,x,z,w,d]] of rows.entries()){
  if(2*Math.abs(x)+w>s.width+1e-6||2*Math.abs(z)+d>s.depth+1e-6)issues.push('boundary')
  const a=s.aisle.axis==='X'
  if(2*Math.abs((a?x:z)-s.aisle.center)<s.aisle.width+(a?w:d)-1e-6)issues.push('aisle')
  for(const [,u,v,b,h] of rows.slice(0,i))
   if(2*Math.abs(x-u)<w+b+1-1e-6&&2*Math.abs(z-v)<d+h+1-1e-6)issues.push('clearance')
 }
 return issues
}
export function solve(s){
 const i=s.rows.findIndex(r=>r[0]===s.move),j=s.axis==='X'?1:2
 const rows=structuredClone(s.rows),start=rows[i][j]
 for(let n=0;n<=160;n++)for(const sign of [-1,1]){
  rows[i][j]=start+sign*n/2
  if(!violations(s,rows).length)return {rows}
 }
}
export function grade(s,out){
 const rows=out?.rows
 const i=s.rows.findIndex(r=>r[0]===s.move),j=s.axis==='X'?1:2
 const value=rows?.[i]?.[j]
 if(!Array.isArray(rows)||!Number.isFinite(value)||!Array.isArray(rows[i]))return {valid:false}
 const copy=structuredClone(rows)
 copy[i][j]=s.rows[i][j]
 const preserved=JSON.stringify(copy)===JSON.stringify(s.rows)
 const grid=Number.isInteger(value*2)
 const legal=preserved&&grid&&!violations(s,rows).length
 return {valid:true,preserved,grid,legal,exact:legal&&value===solve(s).rows[i][j]}
}
