import assert from 'node:assert/strict'
import {densityMean,effectiveTransmission,upperCityExponent,staticBankExponent,preserveAdditiveTransport,originalTransportedEmission} from './transport.mjs'
let seed=101953,nonzero=0,coveredCity=0,coveredBank=0,untouched=0,maxResidual=0;
const rng=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
for(let i=0;i<16384;i++){
 const h0=100+450*rng(),h1=100+450*rng(),dist=45+2050*rng(),amt=rng(),kind=i%4
 const surf=Array.from({length:3},()=>rng()*2),air=Array.from({length:3},()=>rng()*1.5),se=surf.map(x=>x*rng()*.25),ae=air.map(x=>x*rng()*.2)
 const basePass=Math.exp(-dist*(.0005+rng()*.001)),burn=rng()*.35,t0=effectiveTransmission(basePass,burn),stock=surf.map((x,j)=>x*t0+air[j]*(1-t0)).concat([rng()])
 const exp=kind===0?upperCityExponent(dist,h0,h1,amt):kind===1?staticBankExponent(dist,amt):1
 assert(exp>=.12&&exp<=1);assert(densityMean(h0,h1,120,.004,130,.0006)>=.0006)
 const t1=effectiveTransmission(Math.pow(basePass,exp),burn),newAirNonemission=kind===0?air.map((x,j)=>(x-ae[j])*(.95+.1*rng())):null,cfg={stock,surface:surf,air,surfaceEmission:se,airEmission:ae,newAirNonemission,originalTransmission:t0,newTransmission:t1,eligible:kind<2,amount:amt}
 const out=preserveAdditiveTransport(cfg),noop=preserveAdditiveTransport({...cfg,amount:0})
 assert.deepEqual(noop,stock);assert.equal(out[3],stock[3])
 if(kind>=2||exp===1){assert.deepEqual(out,stock);untouched++;continue}
 if(kind===0)coveredCity++;else coveredBank++
 const em=originalTransportedEmission(se,ae,t0)
 for(let j=0;j<3;j++){const desired=(surf[j]-se[j])*t1+(newAirNonemission?newAirNonemission[j]:air[j]-ae[j])*(1-t1)+em[j];maxResidual=Math.max(maxResidual,Math.abs(out[j]-desired))}
 if(out.slice(0,3).some((v,j)=>v!==stock[j]))nonzero++
}
assert(coveredCity>0&&coveredBank>0&&untouched>0&&nonzero>0&&maxResidual<2e-15)
console.log(JSON.stringify({cases:16384,coveredCity,coveredBank,untouched,nonzero,maxResidual,allNoopAndAlphaExact:true,scope:'Generic numerical test only; artificial inputs, no scene or original source data.'},null,2))
