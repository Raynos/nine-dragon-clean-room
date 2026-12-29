import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const {Cells}=await mod('src/page/cells.ts');
const {showsFar}=await mod('src/far/far.ts');
const {CellStream}=await mod('src/core/stream.ts');
const {cellOf}=await mod('src/core/space.ts');
const {toGeometry}=await mod('src/page/draw.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const {builtCity}=await mod('src/page/city-file.ts');
const {undress}=await mod('src/zone/city/undress.ts');
const {hollows}=await mod('src/zone/city/bodies.ts');
const {unpackLand}=await mod('src/zone/city/land.ts');
const {cutRooms}=await mod('src/zone/city/cut.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const {standing,thingsOf,KINDS,thing}=await mod('src/zone/city/roofs.ts');
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
const compressed=readFileSync(process.argv[3]);
const releaseSHA256=createHash('sha256').update(compressed).digest('hex');
assert.equal(releaseSHA256,'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const fileBytes=gunzipSync(compressed);
const city=isPacked(fileBytes)?unpackCity(new Uint8Array(fileBytes)):JSON.parse(fileBytes.toString());
undress(city);
city.raised=read('src/zone/city/land/878defec.raised.json');
const built=builtCity(city,read('pages/city/places.json')); hollows(built.geo.solids);
cutRooms(built.geo.solids,read('src/zone/city/cuts/878defec.json').map(roomOfRow));
const raw=read('src/zone/city/roofs/878defec.json'), roofs=standing(raw,EVERY), index=new Map(raw.map((row,i)=>[row,i]));
assert.equal(roofs.length,3277);
built.geo.solids.push(...thingsOf(roofs,city.palette));
const lb=readFileSync(join(root,'src/zone/city/land/878defec.land'));
const blob=lb[0]===31&&lb[1]===139?gunzipSync(lb):lb;
const cells=new Cells(built,unpackLand(blob.buffer.slice(blob.byteOffset,blob.byteOffset+blob.byteLength)));
const {spread,inside}=await mod('src/zone/city/district.ts');
const family=(code)=>code===25?'glass':code===80?'blind-back':code>=64&&code<=79?'homes':null;
const horizontal=new Set(['0','1','4','5']);
const map=new Map();let eligible=0;
for(const id of cells.ids){for(const [i,b] of cells.solid(id).boxes.entries()){
 const f=family(b.paint?.as), size=Math.max(b.hx,b.hz);
 if(!f||!showsFar(b)||b.inside||b.hull||b.hy<2||4*b.hy*size<60||size<2.5||b.nth===undefined)continue;
 if(b.rot&&(Math.abs(b.rot.x)>1e-5||Math.abs(b.rot.z)>1e-5))continue;
 const k=[id,i].join('/');map.set(k,{id,i,b,f,k});eligible++;
}}
console.log('eligible fragments',eligible,'source rows',new Set([...map.values()].map(v=>v.b.nth)).size,
 Object.fromEntries([...new Set([...map.values()].map(x=>x.f))].map(f=>[f,[...map.values()].filter(x=>x.f===f).length])));
import {runInNewContext} from 'node:vm';
import {gzipSync} from 'node:zlib';
const shots=[], MS={along(pos,facing,pitch,d=20){const f=facing*Math.PI/180,p=pitch*Math.PI/180;return [pos[0]+Math.sin(f)*Math.cos(p)*d,pos[1]+Math.sin(p)*d,pos[2]+Math.cos(f)*Math.cos(p)*d];},lens(_m,_a,pos,at,o){return{pos,at,o}}};
runInNewContext(readFileSync(join(root,'tools/media/shots/v3.js'),'utf8'),{MS,MEDIA_SECTIONS:{},MEDIA_SHOTS:shots},{timeout:1000});
assert.equal(shots.length,9);
const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
const stream=new CellStream({}, {has:id=>cells.has(id)}), cache=new Map();
const candidate=new Map();
for(const item of map.values()){
 const xs=candidate.get(item.id)??new Map();xs.set(item.b,item);candidate.set(item.id,xs);
}
function getMesh(id,near){
 const key=id+':'+near;if(cache.has(key))return cache.get(key);
 const filtered=cells.solid(id).boxes.filter(b=>near||showsFar(b)), m=cells.make(id,near?undefined:b=>!showsFar(b)).mesh;
 const g=toGeometry(m);g.computeBoundingSphere();g.computeBoundingBox();
 const mesh=new THREE.Mesh(g,material);mesh.position.fromArray(m.at);mesh.updateMatrixWorld(true);
 const bounds=g.boundingBox.clone().translate(mesh.position), kind=candidate.get(id);
 const out={id,near,mesh,bounds,targets:new Map(kind?filtered.flatMap((b,i)=>kind.has(b)?[[i,kind.get(b)]]:[]):[])};
 cache.set(key,out);return out;
}
const distance=(p,b)=>Math.hypot(...['x','y','z'].map((k,i)=>Math.max(b.min[k]-p[i],p[i]-b.max[k],0)));
const pointIn=(p,b)=>p.every((x,i)=>x>=b.min[['x','y','z'][i]]&&x<=b.max[['x','y','z'][i]]);
const cardVolume=c=>['x','y','z'].reduce((a,k)=>a*(c.box.max[k]-c.box.min[k]),1);
const cards=EVERY.filter(c=>c.id!=='skyline'&&!c.story&&c.open).sort((a,b)=>cardVolume(a)-cardVolume(b)||a.id.localeCompare(b.id));
const coverLists=cards.filter(c=>c.covers?.length);
const byRow=new Map();
for(const k of map.values()){
 const group=byRow.get(k.b.nth)??[];group.push(k);byRow.set(k.b.nth,group);
}
const classified=[];
for(const [row,fragments] of byRow) {
 const f=fragments[0], b=f.b, src=b.was??b, srcPt=[src.x,src.y,src.z];
 const area=4*src.hy*Math.max(src.hx,src.hz);
 const cands=cards.filter(c=>pointIn(srcPt,c.box));
 const cover=coverLists.filter(c=>c.covers.some(r=>inside(spread(src),r)));
 const rec={row,family:f.f,paint:src.paint??b.paint,at:srcPt,dimensions:[2*src.hx,2*src.hy,2*src.hz],
   widthArea:area,parts:fragments.length,cells:[...new Set(fragments.map(x=>x.id))].sort(),smallestCard:cands[0]?.id??null,coverCards:cover.map(c=>c.id),samples:{}};
 for(const part of fragments)part.rec=rec;
 classified.push(rec);
}
// Apply the actual always-on Skyline cover rectangles to the candidate source boxes.
// The original grid is not retraced through the replacements: background behind these
// hits stays unresolved, not silently promoted.
const {skylineCard}=await mod('src/zone/city/skyline.ts');
const out=process.argv[4], data=JSON.parse(gunzipSync(readFileSync(join(out,'walls.json.gz'))).toString());
const hidden=new Set();
for(const [row, fragments] of byRow){
 if(fragments.every(({b})=>{const src=b.was??b,s=spread(src);return skylineCard.covers.some(box=>['x','y','z'].every(k=>src[k]>=box.min[k]&&src[k]<=box.max[k])&&inside(s,box));}))hidden.add(row);
}
assert(hidden.has(257300),'known Goodnight Bridge always-on cover');
assert(!hidden.has(259702),'known ballroom outside always-on cover');
const records=data.rows.map(r=>({...r,alwaysCovered:hidden.has(r.row)}));
const ranked=records.filter(r=>r.viewScore>0&&!r.alwaysCovered);
const q=s=>JSON.stringify(s??'');
const flatten=r=>[r.row,r.family,...r.samples[Object.keys(r.samples).sort((a,b)=>r.samples[b].n-r.samples[a].n)[0]].pts[0].slice(2,5),r.placementFragments.length,r.smallestCard,r.coverCards.join(';'),r.viewScore,Object.entries(r.samples).map(([k,v])=>k+':'+v.n).join(';')];
writeFileSync(join(out,'shortlist.csv'),[['row','family','sample_x','sample_y','sample_z','fragments','smallest_open_box_for_first_fragment','district_cover','score','first_hits_by_camera'],...ranked.map(flatten)].map(r=>r.map(q).join(',')).join('\n')+'\n');
const report={eligibleRows:records.length, eligibleFragments:data.fragments, skylineCovers:skylineCard.covers.length, firstHitRows:records.filter(r=>Object.keys(r.samples).length).length, skylineCoveredRows:[...hidden].sort((a,b)=>a-b), skylineCoveredHits:records.filter(r=>r.alwaysCovered&&Object.keys(r.samples).length).map(r=>r.row), rankedRows:ranked.length, sampleCount:data.report.reduce((a,r)=>a+r.rays,0), top12:ranked.slice(0,12)};
writeFileSync(join(out,'screen.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({...report,top12:report.top12.map(r=>[r.row,r.family,r.at,r.viewScore])}));
