import {root,commit} from './hooks.mjs';
import {pathToFileURL} from 'node:url';import {join} from 'node:path';import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const {oppositeBank,waterfront,coast}=await import(pathToFileURL(join(root,'src/look/light/harbour.ts')));
const {oppositeBankCombined}=await import(pathToFileURL(join(root,'src/look/light/harbour-h20.ts')));
const {oppositeBankCombinedH21}=await import(pathToFileURL(join(root,'src/look/light/harbour-h21.ts')));
const {pavement}=await import(pathToFileURL(join(root,'src/look/light/kowloon/pavement.ts')));
const {float,vec3,vec4}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.tsl.js')));
const out=process.argv[3],h20=process.argv[4],old=JSON.parse(gunzipSync(readFileSync(join(h20,'current-native-stock-register.json.gz')))),cfg=JSON.parse(readFileSync(join(h20,'source-selection-receipt.json'))),proof=JSON.parse(gunzipSync(readFileSync(join(out,'elevated-parent-receipt.json.gz'))));
const sha=b=>createHash('sha256').update(b).digest('hex'),bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),attrs=['position','normal','iHarbour','iPlot','iTurn','iEast','iWest','iReturn','index'],args=[vec3(.3,.8,.3),vec3(1,1,1),float(0)];
const read=(g,k)=>k==='index'?g.index:g.getAttribute(k);
const toRows=(g)=>{const items={};for(const k of attrs.slice(2,-1))items[k]=[...read(g,k).array];const rows=[];for(let i=0;i<g.instanceCount;i++){const a=items.iHarbour.slice(4*i,4*i+4),p=items.iPlot.slice(4*i,4*i+4),s=items.iTurn.slice(4*i,4*i+4);rows.push({index:i,center:a.slice(0,3),seed:a[3],size:p.slice(0,3),pier:p[3],turn:s.slice(0,2),velocity:s[2],part:s[3],east:items.iEast.slice(4*i,4*i+4),west:items.iWest.slice(4*i,4*i+4),returnSide:items.iReturn[i]});}return rows;};
const asRegister=(mesh,phone)=>{const g=mesh.geometry;return {phone,rows:toRows(g),basePositions:[...g.getAttribute('position').array],baseNormals:[...g.getAttribute('normal').array],indices:[...g.index.array]};};
const meshContract=m=>({material:m.material.constructor.name,depthWrite:m.material.depthWrite,depthTest:m.material.depthTest,renderOrder:m.renderOrder,frustumCulled:m.frustumCulled});
const key=r=>JSON.stringify([r.center[0],r.center[2],r.seed]),bottom=r=>Math.fround(r.center[1]-Math.fround(r.size[1]*.5));
const classify=r=>{
 if(r.velocity!==0||r.pier < -1||bottom(r)<.5)return 0;
 if(Math.abs(r.part)<=.016)return 1;
 if(Math.abs(r.part+1)<=.016&&Math.min(r.size[0],r.size[2])>=10&&r.size[1]>=10)return 2;
 if(Math.abs(r.part+.75)<=.025)return 3;
 return 0;
};
const className={plant_room:1,raised_tower_mass:2,hip_crown:3};
const results=[],nextCfg={};
for(const phone of [false,true]){
 const tier=phone?'phone':'desktop',lots=waterfront(phone),lotHash=sha(JSON.stringify(lots)),tide=float(0),bolt=vec4(0),priorCfg=cfg[tier];
 const stock=oppositeBank(...args,phone,false,tide,bolt,lots),reg=asRegister(stock,phone),rows=reg.rows;assert.deepEqual(reg,old[phone?1:0]);
 const expected=proof[tier].acceptedRows.map(x=>x.index),expectedClass=new Map(proof[tier].acceptedRows.map(x=>[x.index,className[x.class]]));
 assert.deepEqual(rows.filter(r=>classify(r)!==0).map(r=>r.index),expected);
 assert(rows.every(r=>classify(r)===(expectedClass.get(r.index)??0)),'shader class tolerance to exact CPU source owner classification disagreement');
 const H20=oppositeBankCombined(...args,phone,false,tide,bolt,lots,priorCfg.selectedIndices,float(1),float(0),float(1),phone,true);
 const H21off=oppositeBankCombinedH21(...args,phone,false,tide,bolt,lots,priorCfg.selectedIndices,float(1),float(0),float(1),phone,true);
 const H21on=oppositeBankCombinedH21(...args,phone,false,tide,bolt,lots,priorCfg.selectedIndices,float(1),float(0),float(1),phone,true,expected,float(1));
 const H21zero=oppositeBankCombinedH21(...args,phone,false,tide,bolt,lots,priorCfg.selectedIndices,float(1),float(0),float(1),phone,true,expected,float(0));
 const H21iso=oppositeBankCombinedH21(...args,phone,false,tide,bolt,lots,[],float(0),float(0),float(0),phone,true,expected,float(1));
 const H21default=oppositeBankCombinedH21(...args,phone,false,tide,bolt,lots);
 const H21disabled=phone?oppositeBankCombinedH21(...args,phone,false,tide,bolt,lots,priorCfg.selectedIndices,float(1),float(0),float(1),false,true,expected,float(1)):null;
 const meshes=[H20,H21off,H21on,H21zero,H21iso,H21default,...(H21disabled?[H21disabled]:[])];
 for(const m of meshes){assert.deepEqual(reg,asRegister(m,phone));assert.deepEqual(meshContract(stock),meshContract(m));}
 const at=(m,k)=>[...m.geometry.getAttribute(k).array];const slot=rows.map(r=>expectedClass.get(r.index)??0);
 assert.deepEqual(at(H21on,'iElevatedAudit'),slot);assert.deepEqual(at(H21zero,'iElevatedAudit'),slot);assert.deepEqual(at(H21iso,'iElevatedAudit'),slot);
 for(const m of [H21off,H21default,...(H21disabled?[H21disabled]:[])])assert(at(m,'iElevatedAudit').every(x=>x===0))
 assert.deepEqual(at(H20,'iMacro'),at(H21on,'iMacro'));assert(at(H21iso,'iMacro').every(x=>x===0));assert(!stock.geometry.getAttribute('iElevatedAudit'));assert(!H20.geometry.getAttribute('iElevatedAudit'));
 let partialRejected=false,wrongRejected=false;try{oppositeBankCombinedH21(...args,phone,false,tide,bolt,lots,priorCfg.selectedIndices,float(1),float(0),float(1),phone,true,expected.slice(0,-1),float(1));}catch(e){partialRejected=true;}
 try{oppositeBankCombinedH21(...args,phone,false,tide,bolt,lots,priorCfg.selectedIndices,float(1),float(0),float(1),phone,true,priorCfg.selectedIndices,float(1));}catch(e){wrongRejected=true;}
 assert(partialRejected&&wrongRejected,'H21 full exact source gate failed to reject wrong or partial selection');
 const parity=attrs.map(k=>{const a=read(stock.geometry,k);for(const m of meshes){const b=read(m.geometry,k);assert.deepEqual(bytes(a.array),bytes(b.array));assert.equal(a.itemSize,b.itemSize);assert.equal(a.normalized,b.normalized);assert.equal(a.array.constructor,b.array.constructor);}return{name:k,bytes:a.array.byteLength,sha256:sha(bytes(a.array)),itemSize:a.itemSize,normalized:a.normalized,type:a.array.constructor.name,allCurrentStockH20H21VariantsExact:true};});
 const rootMap=new Map(rows.filter(r=>r.returnSide===0&&r.part===-1&&bottom(r)<.01).map(r=>[key(r),r]));
 let rootCount=0,minRootHeight=Infinity;
 for(const q of proof[tier].acceptedRows.filter(q=>q.class==='raised_tower_mass'||q.class==='hip_crown')){
  const r=rootMap.get(key(q.sourceRow));assert(r&&priorCfg.selectedIndices.includes(r.index));assert(r.size[1]>=68);minRootHeight=Math.min(minRootHeight,r.size[1]);rootCount++;
  // H20 base local y=world y at base zero. Current source original family
  // office predicate on tall root agrees with proposed H21 source seed family.
  const kind=(r.seed*57.77)%1,office=Math.max(Number(kind>=.69&&r.size[1]>=68),Number(r.seed>=.936&&r.part<=-.5));const familyOffice=Math.max(Number(kind>=.69),Number(r.seed>=.936));assert.equal(office,familyOffice);
 }
 const hip=proof[tier].acceptedRows.filter(q=>q.class==='hip_crown'),hips=new Map();
 for(const q of hip){const k=key(q.sourceRow);(hips.get(k)??(hips.set(k,[]),hips.get(k))).push(q.sourceRow.returnSide);}
 assert([...hips.values()].every(x=>x.length===2&&x.includes(0)&&x.includes(1)));
 assert(rows.filter(r=>r.returnSide===1&&slot[r.index]!==0).every(r=>slot[r.index]===3));
 const map=pavement(lots,phone,coast),oldGround=gunzipSync(readFileSync(join(h20,tier+'-pavement.bin.gz')));assert.deepEqual(bytes(map.image.data),oldGround);assert.equal(sha(JSON.stringify(lots)),lotHash);
 results.push({tier,currentSourceInstanceCount:rows.length,sourceIndexCount:stock.geometry.index.count,sourceTriangles:rows.length*stock.geometry.index.count/3,sourceH20SelectedCount:priorCfg.selectedIndices.length,elevatedSelectedCount:expected.length,elevatedClassCounts:Object.fromEntries([1,2,3].map(c=>[c,slot.filter(x=>x===c).length])),physicalHipCrowns:hips.size,selectedOriginalHipReturnFaces:rows.filter(r=>r.returnSide===1&&slot[r.index]===3).length,parentContactProofExact:proof[tier].parentMatchedCount===expected.length,maximumParentContactError:proof[tier].maxContactError,raisedAndHipRowsRootBandProofCount:rootCount,minRootHeight,parentFamilyOfficeMatchesOriginalH20TallRoot:true,sourceNativePartToleranceExact:true,partialAndWrongOrdinalRejected:true,originalDrawContract:meshContract(stock),attributeParity:parity,currentOriginalPavementSHA256:sha(oldGround),currentOriginalPavementBytes:oldGround.length,currentOriginalSharedLotsHash:lotHash,currentOriginalSourceRegisterMatchesH20:true});
 nextCfg[tier]={...priorCfg,elevatedSelectedIndices:expected,elevatedClassByIndex:Object.fromEntries(expected.map(i=>[i,slot[i]])),elevatedRows:proof[tier].acceptedRows.map(x=>({index:x.index,class:x.class,parentIndex:x.parentIndex})),scope:'H21 CPU draft exact current source elevated structural scope; previous H20 material unchanged, current stock geometry/pavement/iReturn preserved.'};
 for(const m of [stock,...meshes]){m.geometry.dispose();m.material.dispose();}map.dispose();
}
writeFileSync(join(out,'h21-cpu-parity-receipt.json'),JSON.stringify({sourcePin:commit,scope:'CPU only exact current native source stock vs H20 actual candidate vs H21 default/off/zero/on/isolated and disabled phone. Exact source parent classes, stale partial rejection, original current source pavement preserved. No GPU or gameplay proof.',results},null,2)+'\n');
writeFileSync(join(out,'h21-config-draft.json'),JSON.stringify(nextCfg)+'\n');console.log(JSON.stringify(results.map(({attributeParity,...x})=>x),null,2));
