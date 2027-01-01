import assert from 'node:assert/strict'
import {pathRatio,broadExponent,effective,retainedEmission,addNonEmittingDelta} from './broad-far-profile.mjs'
let seed=713392,eligibleCount=0,unchangedCount=0,nonzero=0,maxResidual=0
const rnd=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
for(let i=0;i<16384;i++){
 const d=50+900*rnd(),y=-20+500*rnd(),dy=2*rnd()-1,amount=rnd(),peak=4*rnd(),role=i%3!==0
 assert(pathRatio(d,y,dy)>=.32&&pathRatio(d,y,dy)<=1)
 const q=broadExponent(d,y,dy,amount,peak,role);assert(q>=.32&&q<=1)
 const oldPass=Math.exp(-.001*d),burn=rnd()*.5,t0=effective(oldPass,burn),t1=effective(Math.pow(oldPass,q),burn)
 const output=Array.from({length:3},()=>rnd()*2),e=output.map(v=>v*rnd()*.7),air0=output.map(()=>rnd()),air1=air0.map(v=>v*(.9+.2*rnd()))
 const stock=output.map((v,j)=>air0[j]*(1-t0)+v*t0).concat([rnd()])
 const out=addNonEmittingDelta(stock,output,e,air0,air1,t0,t1,role,amount)
 assert.deepEqual(addNonEmittingDelta(stock,output,e,air0,air1,t0,t1,role,0),stock)
 assert(out[3]===stock[3]);if(q===1||!role){assert.deepEqual(out,stock);unchangedCount++;continue}
 eligibleCount++;const origE=retainedEmission(e,t0)
 for(let j=0;j<3;j++){const expected=air1[j]*(1-t1)+(output[j]-e[j])*t1+origE[j];maxResidual=Math.max(maxResidual,Math.abs(expected-out[j]))}
 if(out.slice(0,3).some((x,j)=>x!==stock[j]))nonzero++
}
assert(eligibleCount>0&&unchangedCount>0&&nonzero>0&&maxResidual<2e-15)
console.log(JSON.stringify({cases:16384,eligibleCount,unchangedCount,nonzero,maxResidual,allAmountZeroAlphaExact:true,scope:'Generic artificial math only, not native source or actual scene proof.'},null,2))
