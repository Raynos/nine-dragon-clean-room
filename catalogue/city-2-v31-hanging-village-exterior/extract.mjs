import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const {Cells}=await mod('src/page/cells.ts');
const {joinMesh}=await mod('src/page/cells.ts');
const {showsFar,THIN_PHONE}=await mod('src/far/far.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const {builtCity}=await mod('src/page/city-file.ts');
const {undress}=await mod('src/zone/city/undress.ts');
const {hollows}=await mod('src/zone/city/bodies.ts');
const {unpackLand}=await mod('src/zone/city/land.ts');
const {cutRooms}=await mod('src/zone/city/cut.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {EVERY,inside,spread}=await mod('src/zone/city/district.ts');
const {card}=await mod('src/districts/hanging-village/card.ts');
const {standing,thingsOf,KINDS,thing}=await mod('src/zone/city/roofs.ts');
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const sourceBytes=p=>existsSync(join(root,p))?readFileSync(join(root,p)):execFileSync('git',['-C',root,'show','HEAD:'+p],{maxBuffer:30*1024*1024});
const read=p=>JSON.parse(sourceBytes(p).toString('utf8'));
const compressed=readFileSync(process.argv[3]);
const releaseSHA256=createHash('sha256').update(compressed).digest('hex');
assert.equal(releaseSHA256,'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const fileBytes=gunzipSync(compressed);
const city=isPacked(fileBytes)?unpackCity(new Uint8Array(fileBytes)):JSON.parse(fileBytes.toString());
undress(city);
city.raised=read('src/zone/city/land/878defec.raised.json');
const built=builtCity(city,read('pages/city/places.json')); hollows(built.geo.solids);
const cuts=process.argv[5] ? JSON.parse(readFileSync(process.argv[5],'utf8')) : read('src/zone/city/cuts/878defec.json');
cutRooms(built.geo.solids,cuts.map(roomOfRow));
const raw=read('src/zone/city/roofs/878defec.json'), roofs=standing(raw,EVERY), index=new Map(raw.map((row,i)=>[row,i]));
assert(roofs.length>3000);
built.geo.solids.push(...thingsOf(roofs,city.palette));
const lb=sourceBytes('src/zone/city/land/878defec.land');
const blob=lb[0]===31&&lb[1]===139?gunzipSync(lb):lb;
const cells=new Cells(built,unpackLand(blob.buffer.slice(blob.byteOffset,blob.byteOffset+blob.byteLength)));

const {HOUSES,topOf}=await mod('src/districts/hanging-village/where.ts');
const {SECOND}=await mod('src/districts/hanging-village/second.ts');
const hs=[...HOUSES,...SECOND].map(h=>({...h,y:topOf(h)}));
let out=[], all=[];
for(const id of cells.ids)for(const b of cells.solid(id).boxes){
 if(b.inside||b.nth===undefined||b.hull)continue;
 if(b.x<-188||b.x>-167||b.y<327||b.y>371||b.z<-164||b.z>-85)continue;
 all.push(b);out.push({row:b.nth,owner:b.of??null,cell:id,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},paint:b.paint??null,tone:b.tone??null,far:showsFar(b),phoneFar:showsFar(b,THIN_PHONE),cover:card.covers.findIndex(k=>inside(spread(b.was??b),k)),room:b.room??null,was:!!b.was});
}
const match=hs.map(h=>{
 const a=out.filter(r=>Math.abs(r.center[0]-h.x)<.025&&Math.abs(r.center[2]-h.z)<.025&&Math.abs(r.center[1]-(h.y-r.half[1]))<.02&&r.tone==='floor'&&Math.abs(r.half[0]-h.wide/2)<.025&&r.owner);
 assert.equal(a.length,1,h.id);
 const group=out.filter(r=>r.owner===a[0].owner);
 return {id:h.id,floorRow:a[0].row,owner:a[0].owner,rows:group};
});
assert.equal(new Set(match.map(q=>q.owner)).size,hs.length);
const selected=new Set(match.map(q=>q.owner));
const origin=[-176,345,-124];
const data=all.filter(b=>selected.has(b.of)&&showsFar(b));
const g=joinMesh(data,undefined,origin), b=a=>Array.from(a), pos=b(g.pos), norm=[],color=[],surf=[],wet=[];
for(let i=0;i<g.nrm.length;i+=4){
 const v=b(g.nrm.slice(i,i+3)),l=Math.hypot(...v)||1;norm.push(...v.map(x=>x/l));const pi=i/4*3;
 const h=city.palette[g.paint?.[pi]??0]??0x8b8781, kind=g.nrm[i+3]&127;
 let c=[h>>16&255,h>>8&255,h&255].map(v=>(v/255)**2*.86);
 if(kind===16)c=c.map(v=>.6*v+.1);
 color.push(...c,1);surf.push(255,100,0,0);wet.push(17);
}
const mesh={pos,norm,color,index:b(g.idx),surf,wet,rows:data.map(b=>b.nth)};
writeFileSync(process.argv[4],JSON.stringify({hs,rows:out,match,origin,palette:city.palette,mesh,currentNativeRoofRows:roofs.length,cutReceipt:{rows:cuts.length,sha256:createHash('sha256').update(JSON.stringify(cuts)).digest('hex')}}));

console.log('rows',out.length,hs.length);
