import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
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
const {CityFronts,nameOf,keyOf,frontsOf,houseOf,sidesOf}=await mod('src/fronts/plain.ts');
const {Passages}=await mod('src/fronts/passages.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const {standing,thingsOf} = await mod('src/zone/city/roofs.ts');
const {Shape}=await mod('src/look/parts/shape.ts');
const sha=execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.equal(sha,'6918843a7f12cf77fc128d400de2a045e9885719');
const read=p=>JSON.parse(execFileSync('git',['-C',root,'show','HEAD:'+p],{encoding:'utf8',maxBuffer:32*1024*1024}));
const compressed=readFileSync(process.argv[3]),releaseSHA256=createHash('sha256').update(compressed).digest('hex');assert.equal(releaseSHA256,'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const raw=gunzipSync(compressed),city=isPacked(raw)?unpackCity(raw):JSON.parse(raw.toString());
const rawFront=execFileSync('git',['-C',root,'show','HEAD:src/zone/city/fronts/878defec.fronts'],{maxBuffer:16*1024*1024});
assert.equal(createHash('sha1').update(Buffer.from('blob '+rawFront.length+'\0')).update(rawFront).digest('hex'),'df3b6a8fbfb0a56bdd1ccdddf0155b511fb3aa98');
const frontarchive=new CityFronts(gunzipSync(rawFront));
const v=frontarchive.view,frontCount=v.getUint32(0,true);const archiveMap=new Map();
for(let i=0;i<frontCount;i++){
 const a=Array.from({length:9},(_,k)=>v.getFloat32(8+i*44+k*4,true));
 archiveMap.set(nameOf({x:a[0],y:a[1],z:a[2]}),{idx:i,center:a.slice(0,3),half:a.slice(3,6),yaw:a[6],as:a[7],own:a[8]});
}
// All source piece IDs and all full geometry remain exactly as shipped.
const pieces=city.city.pieces.filter(p=>p.g==='2700'||p.g===2700);
console.log('pieces',pieces.length,'first',JSON.stringify(pieces[0]),pieces.reduce((n,p)=>n+(p.s==='homes'),0));
const homes=pieces.filter(p=>p.s==='homes'||p.kind==='homes'||p.shape==='homes');
const pm=new Map(pieces.map(p=>[nameOf({x:p.c[0],y:p.c[1],z:p.c[2]}),p]));
const cuts=read('src/zone/city/cuts/878defec.json'); const sillsFile=JSON.parse(readFileSync(process.argv[5],'utf8'));assert.equal(cuts.length,sillsFile.cuts);
const ps=new Passages(cuts.map(roomOfRow),sillsFile.sills);
const fronts=[];
for(const c of frontarchive.cells)for(const f of frontarchive.in(c)){
 const p=pm.get(keyOf(f));if(!p||!f.id.endsWith('z+'))continue;
 const ang=f.turn*Math.PI/180,nx=Math.sin(ang),nz=Math.cos(ang),x=f.at[0]+nz*f.wide/2,z=f.at[2]-nx*f.wide/2;
 if(nx*(x-120)+nz*(z-140)<44.9 || f.at[1]<259.4)continue;
 const clipped=ps.bays(f); const bands=ps.bands(f); const rec={cell:c,piece:p.id,pieceSource:p,archive:archiveMap.get(keyOf(f)),front:{...f,bays:clipped},rawBays:f.bays,bands};
 fronts.push(rec);
}
console.log('fronts',fronts.length,fronts[0]?.piece,fronts[0]?.front.id,fronts.reduce((n,f)=>n+f.front.bays.filter(b=>b.hole).length,0));
undress(city);city.raised=read('src/zone/city/land/878defec.raised.json');
const built=builtCity(city,read('pages/city/places.json'));hollows(built.geo.solids);
cutRooms(built.geo.solids,cuts.map(roomOfRow));
const roofs=standing(read('src/zone/city/roofs/878defec.json'),EVERY);
built.geo.solids.push(...thingsOf(roofs,city.palette));
const cells=new Cells(built,new Map());
const rows=[];
for(const id of cells.ids)for(const b of cells.solid(id).boxes){
 if(b.x+Math.hypot(b.hx,b.hz)<64||b.x-Math.hypot(b.hx,b.hz)>176||b.y+b.hy<242||b.y-b.hy>472||b.z+Math.hypot(b.hx,b.hz)<82||b.z-Math.hypot(b.hx,b.hz)>198)continue;
 const pure={...b};
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;
 const obj={row:b.nth??null,cell:id,owner:b.of??null,piece:p?.id??null,group:p?.g??null,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},paint:b.paint??null,was:b.was??null,inside:b.inside??false,explicitNear:b.near??false,since:b.since??null,hull:b.hull??null,far:showsFar(b),phone:showsFar(b,THIN_PHONE),tone:b.tone??null};
 if(p?.g==='2700'||p?.g===2700){
  if(b.paint?.as>=64&&b.paint?.as<80&&b.paint.pitch&&!b.hull){const m=joinMesh([b],undefined,[0,0,0]);obj.faceZPlus={corners:Array.from(m.pos.slice(16*3,20*3)),paint:Array.from(m.paint.slice(16*3,20*3))};}
 }
 rows.push(obj);
}
console.log('rows',rows.length,'group',rows.filter(r=>String(r.group)==='2700').length,'native painted fragments',rows.filter(r=>r.faceZPlus).length);
const checks=['src/fronts/plain.ts','src/fronts/eyes.ts','src/fronts/form.ts','src/fronts/passages.ts','src/fronts/households.ts','src/zone/city/fronts/878defec.fronts','src/zone/city/cuts/878defec.json','src/zone/city/roofs/878defec.json','src/zone/city/land/878defec.raised.json','src/zone/city/district.ts','src/zone/city/undress.ts','src/zone/city/bodies.ts','src/zone/city/cut.ts','src/page/drawn.ts','src/page/city-pack.ts','src/page/city-file.ts','src/page/cells.ts','src/core/space.ts','src/core/place.ts','src/far/far.ts','src/districts/new-tower/card.ts','src/districts/new-tower/plan.ts','pages/city/places.json','pages/city/look.ts','pages/city/facade.ts','src/look/parts/shape.ts','tools/media/shots/v3.js'];
const gitref=p=>execFileSync('git',['-C',root,'rev-parse',sha+':'+p],{encoding:'utf8'}).trim();const hashes=Object.fromEntries(checks.map(p=>[p,gitref(p)]));
const oldSills=execFileSync('git',['-C',root,'diff','--name-only',sillsFile.sourceCommit,sha,'--','src/districts','src/zone/city/district.ts','src/zone/city/cuts/878defec.json'],{encoding:'utf8'}).split('\n').filter(p=>p.endsWith('/card.ts')||p.endsWith('/district.ts')||p.endsWith('/878defec.json'));assert.equal(oldSills.length,0,'card/cuts changed from published native sill extraction');
const receipt={source:sha,releaseSHA256,scope:'native actual Cells boxes after undress/hollows/cuts/roofs; current archive CityFronts post-Passages actual fronts; original layout unchanged. No game GPU.',originalGroupPieces:pieces.length,outerFaces:fronts.length,closedViews:fronts.reduce((n,f)=>n+f.front.bays.filter(b=>b.hole&&['window','balcony'].includes(b.fill.is)&&!b.walk).length,0),cuts:cuts.length,sills:sillsFile.sills.length,verifiedSillCardChangePaths:oldSills,rows:rows.length,groupRows:rows.filter(r=>String(r.group)==='2700').length,sourceBlobHashes:hashes};
writeFileSync(join(process.argv[4],'extraction.json.gz'),gzipSync(JSON.stringify({receipt,palette:city.palette,rows,fronts}),{level:9}));
writeFileSync(join(process.argv[4],'source-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
