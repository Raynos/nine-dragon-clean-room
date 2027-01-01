/** Read current native Cells and original CityFronts rows. Rendering-only trial, never edits collision or game source. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {gunzipSync,gzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const {Cells,joinMesh}=await mod('src/page/cells.ts');
const {showsFar,THIN_PHONE}=await mod('src/far/far.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const {builtCity}=await mod('src/page/city-file.ts');
const {undress}=await mod('src/zone/city/undress.ts');
const {hollows}=await mod('src/zone/city/bodies.ts');
const {cutRooms}=await mod('src/zone/city/cut.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {nameOf,ownOf}=await mod('src/fronts/plain.ts');
const sha=execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.equal(sha,'1ff66fe307719e5b73676a0d892389c37bbbfe28');
const read=p=>JSON.parse(execFileSync('git',['-C',root,'show','HEAD:'+p],{encoding:'utf8',maxBuffer:32*1024*1024}));
const compressed=readFileSync(process.argv[3]),releaseSHA256=createHash('sha256').update(compressed).digest('hex');assert.equal(releaseSHA256,'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const raw=gunzipSync(compressed),city=isPacked(raw)?unpackCity(raw):JSON.parse(raw.toString());
const rawFront=execFileSync('git',['-C',root,'show','HEAD:src/zone/city/fronts/878defec.fronts'],{maxBuffer:8*1024*1024});
assert.equal(createHash('sha1').update(Buffer.from('blob '+rawFront.length+'\0')).update(rawFront).digest('hex'),'df3b6a8fbfb0a56bdd1ccdddf0155b511fb3aa98');
const f=gunzipSync(rawFront),v=new DataView(f.buffer,f.byteOffset,f.byteLength),frontCount=v.getUint32(0,true);
assert.equal(f.length,8+frontCount*44+v.getUint32(4,true));
const canonical=new Map();
for(let i=0;i<frontCount;i++){
 const a=Array.from({length:9},(_,k)=>v.getFloat32(8+i*44+k*4,true));
 const h={idx:i,x:a[0],y:a[1],z:a[2],hx:a[3],hy:a[4],hz:a[5],yaw:a[6],as:a[7],own:a[8]};
 if(h.as<64||h.as>80)continue;const key=nameOf(h);const l=canonical.get(key)??[];l.push(h);canonical.set(key,l);
}
undress(city);city.raised=read('src/zone/city/land/878defec.raised.json');
const built=builtCity(city,read('pages/city/places.json'));hollows(built.geo.solids);
const cuts=read('src/zone/city/cuts/878defec.json');cutRooms(built.geo.solids,cuts.map(roomOfRow));
const cells=new Cells(built,new Map()); // no land triangles necessary to check the actual cell box partition
const stats={current:sha,releaseSHA256,cuts:cuts.length,canonicalPrivateFrontHouseRows:[...canonical.values()].reduce((a,r)=>a+r.length,0),eligibleFarFragments:0,eligibleFarPhoneFragments:0,sourceUniqueMatched:0,sourceMissingOrAmbiguous:0,sourceKindOrYawMismatch:0,ownerMismatchFragments:0,ownerMatchedFragments:0,phoneMismatchFragments:0,windowCoordinateDiffFragments:0,trialPaintOnlyChanges:0,sourcePropertyOwnDifferentFromArchive:0,verifiedBufferIdenticalGeometry:0,sourcePiecesMatched:new Set(),sourcePiecesMismatch:new Set(),canonicalFrontRowsMatched:new Set(),canonicalFrontRowsMismatch:new Set(),scope:'Native current base geometry and render attributes after undress/cuts/cell partition; no live masks or GPU. Does not prove complete shader/worker equality.'};
const groups=new Map(),rows=[],byID=new Map();
const num=x=>Number(x.toFixed(4));
for(const id of cells.ids)for(const b of cells.solid(id).boxes){
 if(!showsFar(b)||!b.paint?.pitch||b.paint.as<64||b.paint.as>80||b.inside||b.hull)continue;
 stats.eligibleFarFragments++;const phone=showsFar(b,THIN_PHONE);if(phone)stats.eligibleFarPhoneFragments++;
 // Match actual original source-piece centre in worker archive; also handle painted boards only if unambiguous exact box key.
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;
 if(!p){stats.sourceMissingOrAmbiguous++;continue;}
 const key=nameOf({x:p.c[0],y:p.c[1],z:p.c[2]}),list=canonical.get(key)??[];
 if(list.length!==1){stats.sourceMissingOrAmbiguous++;continue;}
 const h=list[0],yaw=b.rot?2*Math.atan2(b.rot.y,b.rot.w):0;
 if(h.as!==b.paint.as||Math.abs(Math.atan2(Math.sin(yaw-h.yaw),Math.cos(yaw-h.yaw)))>1e-4){stats.sourceKindOrYawMismatch++;continue;}
 stats.sourceUniqueMatched++;stats.sourcePiecesMatched.add(p.id);stats.canonicalFrontRowsMatched.add(h.idx);
 if(ownOf({x:p.c[0],y:p.c[1],z:p.c[2]})!==h.own)stats.sourcePropertyOwnDifferentFromArchive++;
 const stock=joinMesh([b],undefined,[0,0,0]),canonicalOrigin={x:h.x,y:h.y,z:h.z,hx:h.hx,hy:h.hy,hz:h.hz};
 // This mirror is only passed into joinMesh. Do not replace the native physical "was" record.
 // Override rendered seed precisely from original source center where f32 rounding differs.
 const trial=joinMesh([{...b,was:canonicalOrigin}],undefined,[0,0,0]);
 const own=stock.paint[2];
 const seedMismatch=own!==h.own;
 let phase=false,tint=false;
 for(let j=0;j<stock.paint.length;j+=3){if(stock.paint[j]!==trial.paint[j])tint=true;if(stock.paint[j+1]!==trial.paint[j+1])phase=true;}
 assert.equal(tint,false);
 assert.deepEqual(stock.pos,trial.pos);assert.deepEqual(stock.nrm,trial.nrm);assert.deepEqual(stock.idx,trial.idx);stats.verifiedBufferIdenticalGeometry++;
 if(seedMismatch){stats.ownerMismatchFragments++;stats.sourcePiecesMismatch.add(p.id);stats.canonicalFrontRowsMismatch.add(h.idx);if(phone)stats.phoneMismatchFragments++;}else stats.ownerMatchedFragments++;
 if(phase)stats.windowCoordinateDiffFragments++;
 if(seedMismatch||phase)stats.trialPaintOnlyChanges++;
 const g=groups.get(p.g)??{group:p.g,fragments:0,seedMismatch:0,phaseMismatch:0,pieces:new Set(),mismatchPieces:new Set(),cells:new Set()};g.fragments++;g.pieces.add(p.id);g.cells.add(id);if(seedMismatch){g.seedMismatch++;g.mismatchPieces.add(p.id);}if(phase)g.phaseMismatch++;groups.set(p.g,g);
 const record={cell:id,row:b.nth,piece:p.id,group:p.g,frontRow:h.idx,stockOwner:own,workerOwner:h.own,trialOwner:trial.paint[2],seedMismatch,phaseMismatch:phase,worldCenter:[num(b.x),num(b.y),num(b.z)],size:[num(b.hx*2),num(b.hy*2),num(b.hz*2)],expectedCenter:[h.x,h.y,h.z],paint:b.paint.as,phone};
 if(seedMismatch||phase)rows.push(record);
 if(p.id===city.city.pieces[b.piece]?.id&&Math.abs(p.c[0]+162.6)<.03&&Math.abs(p.c[1]-215.15)<.03&&Math.abs(p.c[2]-10.6)<.03)byID.set(id,record);
}
const grouped=[...groups.values()].map(q=>({...q,pieces:q.pieces.size,mismatchPieces:q.mismatchPieces.size,cells:[...q.cells]})).sort((a,b)=>b.seedMismatch-a.seedMismatch||b.phaseMismatch-a.phaseMismatch);
const report={...stats,sourcePiecesMatched:stats.sourcePiecesMatched.size,sourcePiecesMismatch:stats.sourcePiecesMismatch.size,canonicalFrontRowsMatched:stats.canonicalFrontRowsMatched.size,canonicalFrontRowsMismatch:stats.canonicalFrontRowsMismatch.size,nightMarketReference:[...byID.values()],topGroups:grouped.slice(0,50)};
assert.equal(stats.sourceUniqueMatched,stats.ownerMismatchFragments+stats.ownerMatchedFragments);assert.ok(stats.ownerMismatchFragments>0);assert.equal(stats.verifiedBufferIdenticalGeometry,stats.sourceUniqueMatched);
writeFileSync(process.argv[4],JSON.stringify(report,null,2)+'\n');writeFileSync(process.argv[5],gzipSync(JSON.stringify({groups:grouped,disagreementRows:rows}),{level:9}));console.log(JSON.stringify({...report,topGroups:report.topGroups.slice(0,10)},null,2));
