import {built,city,nativeInfo,mod,gitRead} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';import {join} from 'node:path';import assert from 'node:assert/strict';
const [pub]=process.argv.slice(4);
const source=JSON.parse(gunzipSync(readFileSync(join(pub,'source-archive-faces.json.gz'))));
const admission=JSON.parse(gunzipSync(readFileSync(join(pub,'actual-worker-admission.json.gz'))));
const {nameOf,houseOf,sidesOf,isHouse}=await mod('src/fronts/plain.ts');
const {Passages}=await mod('src/fronts/passages.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const {inCity}=await mod('src/fronts/form.ts');
const passages=new Passages(JSON.parse(gitRead('src/zone/city/cuts/878defec.json')).map(roomOfRow),EVERY.flatMap(c=>c.interiors??[]));
const rawExpected=new Map(admission.actual.map(r=>[r.id,r.solids.filter(b=>!b.box.since&&!b.box.was)]));
const priorIds=new Set(source.map(r=>r.prior.owner));
const out=[];
const exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sem=b=>({row:b.row,col:b.col,seed:b.seed,dice:b.dice??null,fill:b.fill,hasHole:!!b.hole,walk:!!b.walk,hung:b.hung.map(h=>[h.is,h.seed])});
const key=b=>JSON.stringify([b.row,b.col,b.seed,b.fill.is,!!b.hole,b.hung.map(h=>[h.is,h.seed])]);
const sorted=(a)=>a.map(key).sort();
const mapBay=(b,k)=>({...b,x:b.x*k,wide:b.wide*k,...(b.hole&&{hole:{...b.hole,x:b.hole.x*k,wide:b.hole.wide*k}}),hung:b.hung.map(h=>({...h,x:h.x*k,wide:h.wide*k}))});
const inRect=(f,l,b,r,t,out=0)=>[[l,b,out],[r,b,out],[r,t,out],[l,t,out]].map(v=>inCity(f,v));
const fixtures=(f,b)=>b.hung.map(h=>{
 const x=b.x+b.wide/2+h.x, y=b.y+h.y, left=x-h.wide/2,right=x+h.wide/2, high=y+h.high;
 return {type:h.is,seed:h.seed,rawSourceOffsets:[h.x,h.y,h.wide,h.high,h.out],guardRect:[left,y,right,high],worldPlaneCorners:inRect(f,left,y,right,high),worldOutCorners:inRect(f,left,y,right,high,h.out)};
});
for(const x of source){
 const {prior,raw,clipped,bands}=x;
 const base={owner:prior.owner,cell:prior.cell,archivedFace:prior.face,rawClosed:prior.rawClosedAddresses,activeWhenDragonGateReady:false};
 if(prior.owner==='3390'){out.push({...base,status:'HOLD parent removed; no source identity reassignment to porch children',children:['3390.0','3390.1','3390.2','3390.3']});continue}
 const solids=rawExpected.get(prior.owner);
 assert.equal(solids.length,1);const solid=solids[0];
 assert(isHouse(solid.box));assert.equal(nameOf(solid.box),prior.face.slice(0,prior.face.lastIndexOf(' ')));
 const h=houseOf(solid.box),rad=raw.turn*Math.PI/180;
 const side=sidesOf(h).sort((a,b)=>(b.nx*Math.sin(rad)+b.nz*Math.cos(rad))-(a.nx*Math.sin(rad)+a.nz*Math.cos(rad)))[0];
 assert(side.nx*Math.sin(rad)+side.nz*Math.cos(rad)>.99999999);
 const foot=h.y-h.hy,at=[side.x-Math.cos(side.a)*side.wide/2,foot,side.z+Math.sin(side.a)*side.wide/2];
 const corrected={...raw,at,wide:side.wide,high:2*h.hy,deep:side.deep,turn:side.a*180/Math.PI};
 const expected=prior.currentExpected;
 const near=(a,b,tol=.0001)=>Math.abs(a-b)<=tol;
 assert(at.every((a,i)=>near(a,expected.at[i]))&&near(corrected.wide,expected.wide)&&near(corrected.high,expected.high)&&near(corrected.deep,expected.deep));
 assert(near(raw.high,corrected.high));
 const k=corrected.wide/raw.wide;
 corrected.bays=raw.bays.map(b=>mapBay(b,k));
 // Identity and exact relative XY mapping: no regenerated seeds, no new rows/columns.
 assert(exact(raw.bays.map(sem),corrected.bays.map(sem)));
 assert(raw.seed===corrected.seed&&raw.id===corrected.id);
 let apertureBoundsOK=true,fixturesBoundsOK=true;
 for(const b of corrected.bays){
  if(b.x < -1e-4||b.x+b.wide>corrected.wide+1e-4||b.y< -1e-4||b.y+b.high>corrected.high+1e-4) apertureBoundsOK=false;
  if(b.hole&&(b.hole.x< -1e-4||b.hole.y< -1e-4||b.hole.x+b.hole.wide>b.wide+1e-4||b.hole.y+b.hole.high>b.high+1e-4||b.hole.high<=0||b.hole.wide<=0)) apertureBoundsOK=false;
  if(b.hung.some(h=>!(h.wide>0&&h.high>0&&h.out>=0)))fixturesBoundsOK=false;
 }
 const newClip=passages.bays(corrected),newBands=passages.bands(corrected);
 const closed=b=>b.hole&&['window','balcony'].includes(b.fill.is);
 const originalClosed=clipped.filter(closed),newClosed=newClip.filter(closed);
 const exactClosedKeys=exact(sorted(originalClosed),sorted(newClosed));
 const identityEqual=exact(sorted(clipped),sorted(newClip));
 const sameFixtures=exact(clipped.flatMap(b=>b.hung.map(h=>[b.row,b.col,b.seed,h.is,h.seed])).sort(),newClip.flatMap(b=>b.hung.map(h=>[b.row,b.col,b.seed,h.is,h.seed])).sort());
 // Cut/approach differences mean no promotion. Even if keys match, changed band placement isn't implied safe; reserve union and hold if nontrivial.
 const noCutBand=!(bands.length||newBands.length);
 const optionalSafe=apertureBoundsOK&&fixturesBoundsOK&&identityEqual&&exactClosedKeys&&sameFixtures&&noCutBand&&!raw.before;
 const guardedClosed=newClosed.map(b=>{
   const a=b.hole,l=b.x+a.x,y=b.y+a.y,r=l+a.wide,t=y+a.high;
   const corresponding=originalClosed.find(q=>q.row===b.row&&q.col===b.col&&q.seed===b.seed&&q.fill.is===b.fill.is);
   const c=corresponding?.hole;
   return {row:b.row,col:b.col,seed:b.seed,kind:b.fill.is,dice:b.dice,correctedHole:[l,y,r,t],correctedWorldCorners:inRect(corrected,l,y,r,t),archiveWorldCorners:c?inRect(raw,corresponding.x+c.x,corresponding.y+c.y,corresponding.x+c.x+c.wide,corresponding.y+c.y+c.high):null};
 });
 out.push({...base,sourceNative:{nth:solid.nth,name:solid.name,currentBox:{x:h.x,y:h.y,z:h.z,hx:h.hx,hy:h.hy,hz:h.hz,yaw:h.yaw,as:h.as}},correctedFace:{id:corrected.id,at,wide:corrected.wide,high:corrected.high,deep:corrected.deep,turn:corrected.turn,sourceSideName:side.name,seed:corrected.seed},horizontalScale:k,rawArchivedCount:raw.bays.length,rawMappedCount:corrected.bays.length,rawArchiveIdentitiesExact:true,apertureBoundsOK,fixturesBoundsOK,clippedOriginal:clipped.length,clippedCorrected:newClip.length,closedOriginal:originalClosed.length,closedCorrected:newClosed.length,identityEqual,exactClosedKeys,sameFixtures,noCutBand,archiveBands:bands,currentMappedBands:newBands,optionalSafe,status:optionalSafe?'OPTIONAL fallback guard transform only; currently suppressed by Dragon Gate cover':'HOLD identity/cut/fixture/plane ambiguity; stock geometry retained',correctedRaw:corrected.bays,correctedClipped:newClip,closedGuards:guardedClosed,correctedFixtureGuards:newClip.flatMap(b=>fixtures(corrected,b)),archivedFixtureGuards:clipped.flatMap(b=>fixtures(raw,b))});
}
assert.equal(out.length,54);
const n=out.filter(x=>x.optionalSafe),hold=out.filter(x=>!x.optionalSafe);
const res={nativeInfo,archiveFaceCount:out.length,archiveRawClosed:out.reduce((n,x)=>n+x.rawClosed,0),optionalSafeFaces:n.length,optionalSafeClosed:n.reduce((n,x)=>n+x.closedCorrected,0),optionalSafeFixtureCount:n.reduce((n,x)=>n+x.correctedFixtureGuards.length,0),optionalSafeIDs:[...new Set(n.map(x=>x.owner))],heldFaces:hold.length,heldRawClosed:hold.reduce((n,x)=>n+x.rawClosed,0),holdReasons:hold.map(x=>({owner:x.owner,face:x.archivedFace,status:x.status,rawClosed:x.rawClosed,apertureBoundsOK:x.apertureBoundsOK,fixturesBoundsOK:x.fixturesBoundsOK,identityEqual:x.identityEqual,exactClosedKeys:x.exactClosedKeys,sameFixtures:x.sameFixtures,noCutBand:x.noCutBand})),promotedActiveGeometry:false,scope:'Non-covered fallback guard coordinates proposed from current exact source box sides and archived row/col/household/fixture semantics; no live active guard promotion, no model changes. Archive and corrected positions kept separate, never relabel archived raw positions as corrected. Dragon Gate ready cover suppresses all these.'};
writeFileSync(join(pub,'optional-corrected-guard-mapping.json.gz'),gzipSync(JSON.stringify(out),{level:9}));writeFileSync(join(pub,'optional-mapping-receipt.json'),JSON.stringify(res,null,2)+'\n');
console.log(JSON.stringify(res,null,2));
