import assert from 'node:assert/strict';
import{density,avg,transmission}from'./analytic-atmosphere.mjs';
let seed=3907;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const profiles=[{anchorM:100,halfHeightM:140,densityAtAnchor:.004,densityFloor:.0006},{anchorM:110,halfHeightM:42,densityAtAnchor:.003,densityFloor:.00035},{anchorM:0,halfHeightM:25,densityAtAnchor:.002,densityFloor:.002},{anchorM:75,halfHeightM:15,densityAtAnchor:.003,densityFloor:0}];
let n=0,maxRel=0,maxAbs=0;
for(const p of profiles)for(let i=0;i<2048;i++){const h0=-120+rand()*800,h1=i%5===0?h0+(rand()-.5)*.01:-120+rand()*800;const q=avg(h0,h1,p);let v=0;for(let j=0;j<4096;j++)v+=density(h0+(h1-h0)*(j+.5)/4096,p);v/=4096;const abs=Math.abs(q-v),rel=abs/Math.max(v,1e-12);maxRel=Math.max(maxRel,rel);maxAbs=Math.max(maxAbs,abs);assert(abs<=2e-8||rel<=.00015);assert(Math.abs(q-avg(h1,h0,p))<=1e-12);assert(q>=p.densityFloor-1e-15&&q<=p.densityAtAnchor+1e-15);n++;}
const t={start:100,full:220,horizon:700,end:1000,minRatio:.25};let m=0;
for(let i=0;i<10000;i++){const v=rand(),d=rand()*1200,h0=rand()*600,h1=rand()*600;for(const [ok,emit]of [[false,false],[true,true],[false,true]])assert(Object.is(transmission(v,h0,h1,d,profiles[0],profiles[1],t,ok,emit),v));const x=transmission(v,h0,h1,d,profiles[0],profiles[1],t,true,false);assert(x>=v&&x<=1);if(d<=100||d>=1000)assert(Object.is(x,v));assert(Object.is(transmission(v,h0,h1,d,profiles[1],profiles[1],t,true,false),v));m++;}
console.log(JSON.stringify({analyticReferenceComparisons:n,numericIntegrationStepsPerRay:4096,maxAbsoluteDensityError:maxAbs,maxRelativeDensityError:maxRel,transmissionInvariantCases:m,stockOptOutBitExact:true,monotonicClearTransmission:true,sourceNeutral:true},null,2));
