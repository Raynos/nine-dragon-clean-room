// Source-owned brake and story pace: no separate ticking replacement state.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';import {matrixFor,shouldShow} from './far-engine.mjs';
globalThis.window={location:{search:''}};globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})}),fonts:{load:async()=>[]}};
const mod=p=>import(pathToFileURL(join(root,p)));
const THREE=await import('three/webgpu'),where=await mod('src/districts/engine-row/where.ts'),{moving}=await mod('src/districts/engine-row/moving.ts'),{SIX}=await mod('src/districts/engine-row/plate.ts'),{STEP}=await mod('src/districts/engine-row/beat.ts');
const M=moving(), late=moving(true,true),f=M.wheels[3],six=M.wheels[4],initial=f.pace,checks=[];
function sameSource(m,i){
 const a=new THREE.Matrix4(),b=new THREE.Matrix4();matrixFor(THREE,where,where.ENGINES[i],'rotating',m.movers[i],a);m.movers[i].at(0,b);assert.ok(a.equals(b));return a.toArray();
}
try{
 M.brakes(true);for(let i=0;i<60;i++)M.draw(1/60);
 checks.push({stage:'brake one second',engine:'five',pace:f.pace,phase:f.turned,matrix:sameSource(M,3)});assert.ok(f.pace<initial&&f.pace>0);
 for(let i=0;i<360;i++)M.draw(1/60);
 checks.push({stage:'brake stopped',engine:'five',pace:f.pace,phase:f.turned,matrix:sameSource(M,3)});assert.equal(f.pace,0);const phase=f.turned;M.draw(1);assert.equal(f.turned,phase);
 M.brakes(false);for(let i=0;i<60;i++)M.draw(1/60);assert.ok(f.pace>0);checks.push({stage:'brake released',engine:'five',pace:f.pace,phase:f.turned,matrix:sameSource(M,3)});
 SIX.pace=.35;const start=six.turned;M.draw(.5);assert.ok(Math.abs(six.turned-start-STEP*.35*.5)<1e-9);checks.push({stage:'story-authoritative SIX.pace=.35',engine:'six',phaseDelta:six.turned-start,matrix:sameSource(M,4)});
 const before=late.wheels[2].turned;late.draw(1);assert.equal(late.wheels[2].turned,before);checks.push({stage:'late mission no motion',engine:'three',pace:late.wheels[2].pace,phase:late.wheels[2].turned,matrix:sameSource(late,2)});
 assert.equal(matrixFor(THREE,where,where.ENGINES[0],'rotating',null,new THREE.Matrix4()),false);assert.equal(shouldShow({fullDistrictDrawn:false,farCellDrawn:true,fromStock:true,sourceMotionReady:false}),false);
}finally{SIX.pace=null;M.end();late.end();}
writeFileSync(process.argv[3],JSON.stringify({checks,sourceStateOnly:true,noNewSimulation:true,noCollisionHook:true},null,2))
