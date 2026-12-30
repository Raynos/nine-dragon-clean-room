import {root,commit,loaded} from './hooks.mjs';
import {pathToFileURL} from 'node:url';import {join} from 'node:path';import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const {oppositeBank,waterfront,coast}=await import(pathToFileURL(join(root,'src/look/light/harbour.ts')));
const {oppositeBankCombined}=await import(pathToFileURL(join(root,'src/look/light/harbour-combined.ts')));
const {pavement,WATERFRONT}=await import(pathToFileURL(join(root,'src/look/light/kowloon/pavement.ts')));
const {PODIUM,FLATS}=await import(pathToFileURL(join(root,'src/look/light/kowloon/podium.ts')));
const {float,vec3,vec4}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.tsl.js')));
const out=process.argv[3],priorDir=process.argv[4],prior=JSON.parse(gunzipSync(readFileSync(join(priorDir,'current-stock-source.json.gz'))));
const priorCfg=JSON.parse(readFileSync(join(priorDir,'source-selection-receipt.json')));
const sha=b=>createHash('sha256').update(b).digest('hex'),bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),attrs=['position','normal','iHarbour','iPlot','iTurn','iEast','iWest','iReturn','index'],args=[vec3(.3,.8,.3),vec3(1,1,1),float(0)];
const read=(g,k)=>k==='index'?g.index:g.getAttribute(k);
const toRows=(g)=>{const items={};for(const k of attrs.slice(2,-1))items[k]=[...read(g,k).array];const rows=[];for(let i=0;i<g.instanceCount;i++){const a=items.iHarbour.slice(4*i,4*i+4),p=items.iPlot.slice(4*i,4*i+4),s=items.iTurn.slice(4*i,4*i+4);rows.push({index:i,center:a.slice(0,3),seed:a[3],size:p.slice(0,3),pier:p[3],turn:s.slice(0,2),velocity:s[2],part:s[3],east:items.iEast.slice(4*i,4*i+4),west:items.iWest.slice(4*i,4*i+4),returnSide:items.iReturn[i]});}return rows;};
const asRegister=(mesh,phone)=>{const g=mesh.geometry;return {phone,rows:toRows(g),basePositions:[...g.getAttribute('position').array],baseNormals:[...g.getAttribute('normal').array],indices:[...g.index.array]};};
const bottom=r=>Math.fround(r.center[1]-Math.fround(r.size[1]*.5)),top=r=>r.center[1]+r.size[1]*.5;
const common=r=>r.returnSide===0&&r.velocity===0&&r.pier>=-1&&r.size[1]>=10;
const ground=r=>r.part<=0&&bottom(r)<.01;
const strict=r=>common(r)&&ground(r);
const upperPolicy=r=>common(r)&&((ground(r)&&r.part!==PODIUM)||(r.part===FLATS&&bottom(r)>=.01));
const key=r=>JSON.stringify([r.center[0],r.center[2],r.seed,r.turn]);
const meshContract=m=>({material:m.material.constructor.name,depthWrite:m.material.depthWrite,depthTest:m.material.depthTest,renderOrder:m.renderOrder,frustumCulled:m.frustumCulled});
const result=[],registers=[],selectionCfg={};
for(const phone of [false,true]){
 const tier=phone?'phone':'desktop',lots=waterfront(phone),lotHash=sha(JSON.stringify(lots)),tide=float(0),bolt=vec4(0);
 const stock=oppositeBank(...args,phone,false,tide,bolt,lots),stockDefault=oppositeBank(...args,phone,false,tide,bolt);
 const rec=asRegister(stock,phone),old=prior[phone?1:0],strictIds=rec.rows.filter(strict).map(r=>r.index),upperIds=rec.rows.filter(upperPolicy).map(r=>r.index);
 const oldChosen=old.rows.filter(strict),oldKeys=oldChosen.map(key),newUpper=upperIds.map(i=>rec.rows[i]),newKeys=newUpper.map(key);
 assert.equal(new Set(oldKeys).size,oldKeys.length);assert.equal(new Set(newKeys).size,newKeys.length);assert.deepEqual(newKeys,oldKeys,'owner continuity: recommended upper preserve podium selector no longer equals H19 physical ground owner keys/order');
 const podiums=rec.rows.filter(r=>r.returnSide===0&&r.part===PODIUM),flats=rec.rows.filter(r=>r.returnSide===0&&r.part===FLATS),flatBy=new Map(flats.map(r=>[key(r),r])),oldBy=new Map(oldChosen.map(r=>[key(r),r]));
 const sourcePartTolerance=.016;
 assert(rec.rows.every(r=>(Math.abs(r.part-PODIUM)<=sourcePartTolerance)===(r.part===PODIUM)&&(Math.abs(r.part-FLATS)<=sourcePartTolerance)===(r.part===FLATS)),'native source part code ambiguity at original painter tolerance');
 const minimumPodiumPartSeparation=Math.min(...rec.rows.filter(r=>r.part!==PODIUM).map(r=>Math.abs(r.part-PODIUM)));
 const minimumFlatsPartSeparation=Math.min(...rec.rows.filter(r=>r.part!==FLATS).map(r=>Math.abs(r.part-FLATS)));
 assert.equal(podiums.length,flats.length);assert.equal(flatBy.size,flats.length);
 let maxTopError=0,maxJoinError=0,maxWingNarrowing=0,maxPodiumWidening=0;
 for(const b of podiums){const k=key(b),wing=flatBy.get(k),oldRow=oldBy.get(k);assert(wing&&oldRow);assert(bottom(b)<.01&&bottom(wing)>.01&&wing.pier===-1&&wing.size[1]>=13.59);const topErr=Math.abs(top(oldRow)-top(wing)),joinErr=Math.abs(top(b)-bottom(wing));maxTopError=Math.max(maxTopError,topErr);maxJoinError=Math.max(maxJoinError,joinErr);assert(topErr<.001&&joinErr<.001);assert(wing.size[0]<=oldRow.size[0]+.0001&&wing.size[2]<=oldRow.size[2]+.0001);
 maxWingNarrowing=Math.max(maxWingNarrowing,oldRow.size[0]-wing.size[0],oldRow.size[2]-wing.size[2]);maxPodiumWidening=Math.max(maxPodiumWidening,b.size[0]-oldRow.size[0],b.size[2]-oldRow.size[2]);}
 assert(newUpper.every(r=>r.part!==PODIUM&&r.returnSide===0));assert.equal(newUpper.filter(r=>r.part===FLATS).length,flats.length);
 const strictMesh=oppositeBankCombined(...args,phone,false,tide,bolt,lots,strictIds,float(1),float(0),float(1),phone,false);
 const upperMesh=oppositeBankCombined(...args,phone,false,tide,bolt,lots,upperIds,float(1),float(0),float(1),phone,true);
 const optoutMesh=oppositeBankCombined(...args,phone,false,tide,bolt,lots);
 const disabledPhone=phone?oppositeBankCombined(...args,phone,false,tide,bolt,lots,upperIds,float(1),float(0),float(1),false,true):null;
 let staleRejected=false;try{oppositeBankCombined(...args,phone,false,tide,bolt,lots,priorCfg[tier].selectedIndices,float(1),float(0),float(1),phone,true);}catch(e){staleRejected=true;}assert(staleRejected,'stale H19 selector unexpectedly accepted');
 const meshes=[stockDefault,strictMesh,upperMesh,optoutMesh,...(disabledPhone?[disabledPhone]:[])];
 for(const m of meshes){assert.deepEqual(rec,asRegister(m,phone));assert.deepEqual(meshContract(stock),meshContract(m));}
 const checkSelector=(mesh,ids)=>{const a=[...mesh.geometry.getAttribute('iMacro').array];assert(a.every(x=>x===0||x===1));assert.deepEqual(a.flatMap((s,i)=>s?[i]:[]),ids);};checkSelector(strictMesh,strictIds);checkSelector(upperMesh,upperIds);checkSelector(optoutMesh,[]);if(disabledPhone)checkSelector(disabledPhone,[]);assert(!stock.geometry.getAttribute('iMacro'));
 const parity=attrs.map(k=>{const a=read(stock.geometry,k);for(const m of meshes){const b=read(m.geometry,k);assert.deepEqual(bytes(a.array),bytes(b.array));assert.equal(a.itemSize,b.itemSize);assert.equal(a.normalized,b.normalized);assert.equal(a.array.constructor,b.array.constructor);}return{name:k,bytes:a.array.byteLength,sha256:sha(bytes(a.array)),itemSize:a.itemSize,normalized:a.normalized,type:a.array.constructor.name,stockDefaultSharedStrictUpperOptoutExact:true};});
 const map=pavement(lots,phone,coast),map2=pavement(waterfront(phone),phone,coast);
 const mb=map.image.data;assert.deepEqual(mb,map2.image.data);assert.equal(sha(JSON.stringify(lots)),lotHash);
 const oldPave=gunzipSync(readFileSync(join(priorDir,tier+'-pavement.bin.gz')));assert.equal(oldPave.length,mb.length);
 const nz=[0,0,0,0],sums=[0,0,0,0],deltaCount=[0,0,0,0],maxDelta=[0,0,0,0];for(let i=0;i<mb.length;i++){const x=mb[i];nz[i%4]+=x!==0;sums[i%4]+=x;const d=Math.abs(x-oldPave[i]);deltaCount[i%4]+=d!==0;maxDelta[i%4]=Math.max(maxDelta[i%4],d);}
 writeFileSync(join(out,tier+'-pavement.bin.gz'),gzipSync(mb,{level:9}));
 result.push({tier,sourceWaterfrontLotCount:lots.length,sourceWaterfrontPreciseLotHash:lotHash,sourceInstanceCount:stock.geometry.instanceCount,sourceOriginalPrimaryParts:rec.rows.filter(r=>r.returnSide===0).length,sourceReturnInstanceCount:rec.rows.filter(r=>r.returnSide===1).length,sourceTriangles:stock.geometry.instanceCount*stock.geometry.index.count/3,sourceIndexCount:stock.geometry.index.count,priorH19EligiblePhysicalOwners:oldChosen.length,strictGroundSelectorCount:strictIds.length,strictPodiumCount:strictIds.filter(i=>rec.rows[i].part===PODIUM).length,strictUpperFlatsCount:strictIds.filter(i=>rec.rows[i].part===FLATS).length,recommendedSelectorCount:upperIds.length,recommendedUpperFlatsCount:newUpper.filter(r=>r.part===FLATS).length,recommendedPodiumCount:newUpper.filter(r=>r.part===PODIUM).length,exactH19PhysicalOwnerKeyAndOrderPreservedByRecommended:true,newUpstreamPodiumFlatPairs:podiums.length,sourcePartTolerance,minimumPodiumPartSeparation,minimumFlatsPartSeparation,sourcePainterToleranceClassifiesExactNativePartCodes:true,upstreamTopYMaxAbsoluteError:maxTopError,upstreamPodiumWingContactMaxAbsoluteError:maxJoinError,upstreamWingMaxNarrowing:maxWingNarrowing,upstreamPodiumMaxWidening:maxPodiumWidening,staleH19OrdinalSelectorRejected:staleRejected,sourceIndexCount:stock.geometry.index.count,attributeParity:parity,originalDrawContract:meshContract(stock),currentOriginalPavement:{worldExtent:WATERFRONT,width:map.image.width,height:map.image.height,bytes:mb.length,sha256:sha(bytes(mb)),priorH19SHA256:sha(oldPave),deltaBytesByChannel:deltaCount,maxDeltaByChannel:maxDelta,nonzeroChannels:nz,channelSums:sums,exactIndependentBake:true,sharedLotsNotMutated:true,magFilter:map.magFilter,minFilter:map.minFilter}});
 selectionCfg[tier]={sourcePin:commit,sourceGeometryCount:stock.geometry.instanceCount,sourceIndexCount:stock.geometry.index.count,strictCurrentIndices:strictIds,recommendedCurrentIndices:upperIds,strictSelectedRows:strictIds.map(i=>rec.rows[i]),recommendedSelectedRows:newUpper};
 registers.push(rec);for(const m of [stock,...meshes]){m.geometry.dispose();m.material.dispose();}map.dispose();map2.dispose();
}
const z=gzipSync(JSON.stringify(registers),{level:9});writeFileSync(join(out,'current-native-stock-register.json.gz'),z);writeFileSync(join(out,'current-selection-policies.json'),JSON.stringify(selectionCfg)+'\n');
writeFileSync(join(out,'cpu-policy-parity-receipt.json'),JSON.stringify({sourcePin:commit,scope:'CPU only: latest exact native source register, strict H19 ground versus recommended upper FLATS hold PODIUM policy, exact all 9 native source attrs in stock/default/strict/upper/optout, stale H19 ordinal rejected, original current pavement independent bake; no GPU/gameplay proof.',nativeRegisterSHA:sha(z),result},null,2)+'\n');
console.log(JSON.stringify(result.map(({attributeParity,...x})=>x),null,2));
