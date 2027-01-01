const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function smooth(lo,hi,x){const t=clamp((x-lo)/(hi-lo),0,1);return t*t*(3-2*t)}
export function pathRatio(distance,eyeY,dirY){
 if(distance<=45)return 1
 let old=0,next=0
 for(let i=0;i<16;i++){
  const h=eyeY+dirY*(45+(distance-45)*(i+.5)/16),a=Math.max(0,h-120)
  old+=Math.max(.0006,.004*Math.exp(-a*Math.LN2/130))
  next+=Math.max(.00035,.004*Math.exp(-a*Math.LN2/42)*(1-.50*smooth(85,180,h)))
 }
 return clamp(next/Math.max(old,1e-9),.32,1)
}
export function broadExponent(d,y,dy,amount,peak,role){
 if(!role||amount===0||d<=170)return 1
 const w=smooth(170,240,d)*clamp(amount,0,1)*(1-smooth(2.99,3.01,peak))
 return 1+(pathRatio(d,y,dy)-1)*w
}
export function effective(pass,burn){return pass+(Math.sqrt(pass)-pass)*clamp(burn,0,1)}
export function retainedEmission(e,t0){return e.map(x=>x*t0)}
export function addNonEmittingDelta(stock,sourceOutput,sourceE,oldAir,newAir,t0,t1,role,amount){
 if(!role||amount===0||t0===t1)return stock.slice()
 const out=stock.slice()
 for(let i=0;i<3;i++){
  const r=sourceOutput[i]-sourceE[i]
  if(r<0||sourceE[i]<0)return stock.slice()
  out[i]+=newAir[i]*(1-t1)+r*t1-oldAir[i]*(1-t0)-r*t0
 }
 return out.every(Number.isFinite)&&out.slice(0,3).every(x=>x>=0)?out:stock.slice()
}
