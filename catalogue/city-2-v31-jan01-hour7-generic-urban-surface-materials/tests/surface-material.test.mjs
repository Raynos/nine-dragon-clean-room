import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coherentNoise, createSurfaceTreatment, validateStyle, NEUTRAL_STYLE, MATERIAL_STYLES } from '../src/surface-material.ts';
const R=(seed=1)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/0x100000000;};
const near=(a,b,t=1e-12)=>assert.ok(Math.abs(a-b)<=t,`${a} vs ${b}`);
const at=(over={})=>({uv:[.4,.6],edgeDistance:.5,normalY:1,footprint:0,seed:17,...over});
function sample(r){return {uv:[r()*6-3,r()*6-3],edgeDistance:r(),normalY:r()*2-1,footprint:r()*.09,seed:Math.floor(r()*0x100000000)};}
const base=[.8,.6,.3];
test('zero mix and neutral style are exact identities, including negative zero',()=>{
 const r=R(3),off=createSurfaceTreatment(MATERIAL_STYLES.limestone),neutral=createSurfaceTreatment(NEUTRAL_STYLE);
 for(let i=0;i<1000;i++){const b=[r(),r(),i===0?-0:r()];const p=sample(r);assert.deepEqual(off(b,p,0).colour,b);assert.deepEqual(neutral(b,p,r()).colour,b);assert.deepEqual(neutral(b,p,1).gain,[1,1,1]);}
});
test('deterministic field, same connected coordinate, changed seed variation, continuous negative-coordinate boundaries',()=>{
 const r=R(4),f=createSurfaceTreatment(MATERIAL_STYLES.slate);let changed=0;
 for(let i=0;i<1500;i++){const p=sample(r);assert.deepEqual(f(base,p),f(base,{...p,uv:[...p.uv]}));if(f(base,p).colour.some((x,j)=>x!==f(base,{...p,seed:(p.seed+1)>>>0}).colour[j]))changed++;const n=coherentNoise(p.uv,11,p.seed);assert.ok(n>=0&&n<=1);}
 assert.ok(changed>1000);for(let i=-8;i<=8;i++){const a=coherentNoise([i-1e-7,.34],1,9),b=coherentNoise([i+1e-7,.34],1,9);near(a,b,1e-10);}
});
test('material edge is monotone, filtered with footprint, horizontal/vertical response has correct limits',()=>{
 const baseStyle={...MATERIAL_STYLES.limestone,weatherStrength:0,grainStrength:0},f=createSurfaceTreatment(baseStyle);const p=at();
 assert.deepEqual(f([1,1,1],{...p,edgeDistance:0}).gain,baseStyle.palette.edge);
 assert.deepEqual(f([1,1,1],{...p,edgeDistance:1}).gain,baseStyle.palette.field);
 assert.deepEqual(f([1,1,1],{...p,normalY:0}).gain,baseStyle.palette.upright);
 assert.deepEqual(f([1,1,1],{...p,normalY:-1}).gain,baseStyle.palette.upright);
 let prev=2;for(let k=0;k<=100;k++){const w=f(base,{...p,edgeDistance:k/100}).edgeWeight;assert.ok(w<=prev+1e-15);prev=w;}
 for(const footprint of [0,.002,.02,.1]){const w=f(base,{...p,edgeDistance:baseStyle.edgeWidth,footprint}).edgeWeight;near(w,.5);}
});
test('detail fades monotonically for larger pixels; truly distant grain is removed',()=>{
 const f=createSurfaceTreatment(MATERIAL_STYLES.brick);let v=2,w=2;for(let i=0;i<=200;i++){const p=at({footprint:i/100}),x=f(base,p);assert.ok(x.grainVisibility<=v+1e-15&&x.weatherVisibility<=w+1e-15);v=x.grainVisibility;w=x.weatherVisibility;}
 const a=f(base,at({footprint:100,seed:1})),b=f(base,at({footprint:100,seed:999}));assert.equal(a.grainVisibility,0);assert.equal(a.weatherVisibility,0);assert.deepEqual(a.colour,b.colour);
});
test('randomized finite bounded gain, linear strength, and original base texture modulation',()=>{
 const r=R(42);for(const style of Object.values(MATERIAL_STYLES)){const f=createSurfaceTreatment(style);for(let i=0;i<5000;i++){const p=sample(r),b=[r(),r(),r()],a=r(),full=f(b,p,1),mix=f(b,p,a);for(let c=0;c<3;c++){assert.ok(Number.isFinite(full.gain[c])&&full.gain[c]>=0&&full.gain[c]<=2);near(mix.colour[c],b[c]+a*(full.colour[c]-b[c]));near(mix.colour[c],b[c]*mix.gain[c]);}assert.ok(mix.edgeWeight>=0&&mix.edgeWeight<=1);assert.ok(mix.horizontalWeight>=0&&mix.horizontalWeight<=1);}}
});
test('snapshot protects against accidental parameter mutation and invalid values are rejected',()=>{
 const mutable=structuredClone(MATERIAL_STYLES.slate),f=createSurfaceTreatment(mutable),a=f(base,at());mutable.palette.field[0]=999;mutable.edgeWidth=1;assert.deepEqual(f(base,at()),a);
 assert.throws(()=>validateStyle({...MATERIAL_STYLES.slate,slopeStart:.9,slopeEnd:.1}),RangeError);assert.throws(()=>createSurfaceTreatment({...MATERIAL_STYLES.slate,grainStrength:1.1}),RangeError);
 assert.throws(()=>f(base,at({seed:1.5})),RangeError);assert.throws(()=>f(base,at({footprint:-.1})),RangeError);assert.throws(()=>f(base,at({normalY:NaN})),RangeError);assert.throws(()=>f(base,at(),Infinity),RangeError);
});

test('extreme valid inputs remain finite; checked public noise and immutable neutral vector',()=>{
 const f=createSurfaceTreatment({...NEUTRAL_STYLE,palette:{field:[4,4,4],edge:[4,4,4],upright:[4,4,4],weatherLow:[4,4,4],weatherHigh:[4,4,4]},weatherStrength:1,grainStrength:1});
 const a=f([1e12,1e12,1e12],at({uv:[1e6,-1e6],seed:0xffffffff}));assert.ok(a.colour.every(Number.isFinite));
 assert.throws(()=>f([Number.MAX_VALUE,1,1],at()),RangeError);assert.throws(()=>coherentNoise([NaN,0],2,1),RangeError);assert.throws(()=>coherentNoise([0,0],0,1),RangeError);
 const identity=createSurfaceTreatment(NEUTRAL_STYLE);const gain=identity(base,at(),0).gain;assert.ok(Object.isFrozen(gain));assert.throws(()=>{gain[0]=2;},TypeError);assert.deepEqual(identity(base,at()).colour,base);
});
