import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {root,loaded,target} from './hooks.mjs'
const mod=p=>import(pathToFileURL(join(root,p)))
const {Cells,joinMesh}=await mod('src/page/cells.ts')
const {showsFar,THIN_PHONE}=await mod('src/far/far.ts')
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts')
const {builtCity}=await mod('src/page/city-file.ts')
const {undress}=await mod('src/zone/city/undress.ts')
const {hollows}=await mod('src/zone/city/bodies.ts')
const {cutRooms}=await mod('src/zone/city/cut.ts')
const {roomOfRow}=await mod('src/zone/city/cuts.ts')
const {nameOf,keyOf,CityFronts}=await mod('src/fronts/plain.ts')
const {Passages}=await mod('src/fronts/passages.ts')
const {EVERY}=await mod('src/zone/city/district.ts')
const readbin=p=>{loaded.add(p);return execFileSync('git',['-C',root,'show',target+':'+p],{maxBuffer:16*1024*1024})}
const read=p=>JSON.parse(readbin(p).toString())
const packed=readFileSync(process.argv[3]),releaseSha256=createHash('sha256').update(packed).digest('hex');assert.equal(releaseSha256,'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c')
const raw=gunzipSync(packed),city=isPacked(raw)?unpackCity(raw):JSON.parse(raw.toString())
const originalCount=city.city.pieces.length;undress(city);const active=city.city.pieces
city.raised=read('src/zone/city/land/878defec.raised.json');const built=builtCity(city,read('pages/city/places.json'));hollows(built.geo.solids)
const cuts=read('src/zone/city/cuts/878defec.json').map(roomOfRow);cutRooms(built.geo.solids,cuts)
const cells=new Cells(built,new Map()),dir=process.argv[4]
const mounts=JSON.parse(gunzipSync(readFileSync(join(dir,'placements.json.gz'))));
const mask=JSON.parse(gunzipSync(readFileSync(join(dir,'blindback-mask-addresses.json.gz'))))
const hit=JSON.parse(gunzipSync(readFileSync(process.argv[5]))).rows.filter(r=>String(r.group)==='5053'&&r.viewScore>0),placedKeys=new Set(mounts.map(r=>r.piece));
const keys=new Map(active.filter(p=>placedKeys.has(p.id)).map(p=>[nameOf({x:p.c[0],y:p.c[1],z:p.c[2]}),p.id]))
assert.equal(active.filter(p=>placedKeys.has(p.id)).length,placedKeys.size,'all active source pieces present')
const ps=new Passages(cuts,EVERY.flatMap(c=>c.interiors??[])),fa=new CityFronts(gunzipSync(readbin('src/zone/city/fronts/878defec.fronts')))
let archiveFronts=0,archiveOpeningCount=0,archiveBays=0,archiveDoorShopCount=0;
for(const cell of fa.cells)for(const f of fa.in(cell))if(keys.has(keyOf(f))){
 archiveFronts++; const bays=ps.bays(f);archiveBays+=bays.length;
 for(const b of bays){if(b.hole)archiveOpeningCount++;if(['door','shop'].includes(b.fill.is)||b.walk)archiveDoorShopCount++}
}
assert.equal(archiveOpeningCount,0,'any existing archived aperture must be held');assert.equal(archiveDoorShopCount,0,'no door/shop source may be changed')
const toKey=r=>[r.cell,r.row,r.piece,...r.center,...r.half].join('|')
const lookup=new Map();for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const p=Number.isInteger(b.piece)?active[b.piece]:undefined;
 if(p?.g!=='5053')continue;
 const k=[cell,b.nth,p.id,b.x,b.y,b.z,b.hx,b.hy,b.hz].join('|');
 assert(!lookup.has(k),'unique stock address');lookup.set(k,b)
}
const hashMesh=b=>{const m=joinMesh([b],undefined,[0,0,0]);const sha=createHash('sha256');for(const z of [m.pos,m.nrm,m.idx,m.paint])sha.update(Buffer.from(z.buffer));return sha.digest('hex')}
let stockRows=0,protectedRows=0,maskRows=0;const srcMeshes={}
for(const r of mounts){
 const b=lookup.get(toKey(r));assert(b,'exact stock row address');assert.equal(b.piece,r.activePieceIndex)
 assert.equal(b.paint?.pitch,undefined);assert(showsFar(b)&&showsFar(b,THIN_PHONE)&&!b.inside&&!b.hull&&!b.was);assert(!b.room&&!b.since,'unmodified structural component only');
 assert.deepEqual(b.rot??{x:0,y:0,z:0,w:1},r.rot);assert.deepEqual(b.paint,r.paint);assert.equal(hashMesh(b),r.stockGeometryHash)
 stockRows++;srcMeshes[toKey(r)]=hashMesh(b)
}
for(const r of hit){
 const hs=mask.targets.filter(q=>q.row===r.row&&q.piece===r.piece);assert(hs.length===4);const b=lookup.get(toKey(hs[0]));assert.equal(b.paint?.as,80);assert(!placedKeys.has(r.piece));assert.deepEqual([b.x,b.y,b.z],r.at);protectedRows++;
}
for(const r of mask.targets){
 const b=lookup.get(toKey(r));assert(b,'exact material face source row');assert.equal(b.piece,r.activePieceIndex);assert.equal(hashMesh(b),r.meshHash);maskRows++;
}
const hashes=Object.fromEntries([...loaded].sort().map(p=>[p,execFileSync('git',['-C',root,'rev-parse',target+':'+p],{encoding:'utf8'}).trim()]))
for(const [p,h] of Object.entries(hashes)){const q=execFileSync('git',['-C',root,'show',target+':'+p],{maxBuffer:24e6});assert.equal(createHash('sha1').update('blob '+q.length+'\0').update(q).digest('hex'),h)}
const out={pin:target,releaseSha256,originalPieces:originalCount,activePostUndressPieces:active.length,matchedRows:stockRows,uniqueMountedPieces:placedKeys.size,protectedDirectHitRows:protectedRows,matchedMaterialFaceRecords:maskRows,archiveFronts,archiveBays,archiveOpeningCount,archiveDoorShopCount,sourceHashes:hashes,stockMeshHashes:srcMeshes,scope:'Independent exact native stock rebuild and archived worker opening exclusion. No renderer mutation or live GPU proof.'}
writeFileSync(join(dir,'current-fit-proof.json'),JSON.stringify(out,null,2)+'\n');console.log({...out,sourceHashes:Object.keys(hashes).length,stockMeshHashes:Object.keys(srcMeshes).length})
