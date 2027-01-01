import {root,accessed} from './hooks.mjs';import {DESIGN,candidates,checks,over} from './modules.mjs';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';import {pathToFileURL} from 'node:url';import {join,resolve} from 'node:path';import assert from 'node:assert/strict';
const mod=p=>import(pathToFileURL(join(root,p)));const dir=process.argv[5],reg=process.argv[4];
const {CityFronts,nameOf,keyOf,thrown,washOf}=await mod('src/fronts/plain.ts');
const {Passages}=await mod('src/fronts/passages.ts');const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {inCity}=await mod('src/fronts/form.ts');const {Middle}=await mod('src/fronts/middle.ts');const {Shape}=await mod('src/look/parts/shape.ts');
const {SCANS}=await mod('src/look/scans/scans.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');const {builtCity}=await mod('src/page/city-file.ts');const {undress}=await mod('src/zone/city/undress.ts');
const {hollows}=await mod('src/zone/city/bodies.ts');const {cutRooms}=await mod('src/zone/city/cut.ts');const {Cells,joinMesh}=await mod('src/page/cells.ts');
const {standing,thingsOf}=await mod('src/zone/city/roofs.ts');const {showsFar,THIN_PHONE}=await mod('src/far/far.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const {Matrix4,Quaternion,Vector3}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
function git(...a){return execFileSync('git',['-C',root,...a],{maxBuffer:48e6,encoding:'utf8'}).trim()}
const pin=git('rev-parse','HEAD'),current='6918843a7f12cf77fc128d400de2a045e9885719',prev='1ff66fe307719e5b73676a0d892389c37bbbfe28';
const mapTree=c=>new Map(git('ls-tree','-r',c).split('\n').map(line=>{const [meta,p]=line.split('\t');return [p,meta.split(' ')[2]]}));
const currentTree=mapTree(current),prevTree=mapTree(prev);
const read=p=>{accessed.add(p);return JSON.parse(execFileSync('git',['-C',root,'show',pin+':'+p],{maxBuffer:48e6,encoding:'utf8'}))};
const raw=readFileSync(process.argv[3]);assert.equal(createHash('sha256').update(raw).digest('hex'),'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const u=gunzipSync(raw),city=isPacked(u)?unpackCity(u):JSON.parse(u.toString()),pieces=city.city.pieces;
const housing=JSON.parse(gunzipSync(readFileSync(join(reg,'housing-blocks.json.gz')))).filter(x=>x[1]==='4931');
assert.equal(housing.length,418);
const srcByName=new Map(),regById=new Map(housing.map(x=>[x[0],x]));const pieceIndex=new Map();
pieces.forEach((p,i)=>{if(p.g!=='4931'||p.shape!=='homes')return;const key=nameOf({x:p.c[0],y:p.c[1],z:p.c[2]});assert(!srcByName.has(key));srcByName.set(key,p);pieceIndex.set(p.id,i)});
const frontBlob=execFileSync('git',['-C',root,'show',pin+':src/zone/city/fronts/878defec.fronts'],{maxBuffer:3e6});accessed.add('src/zone/city/fronts/878defec.fronts');
const c=new CityFronts(gunzipSync(frontBlob));
const cuts=read('src/zone/city/cuts/878defec.json').map(roomOfRow);
const sills=EVERY.flatMap(k=>(k.interiors??[]).map(s=>({card:k.id,...s})));
const ps=new Passages(cuts,sills);
undress(city);const activePieces=city.city.pieces;const activeIndexById=new Map(activePieces.map((p,i)=>[p.id,i]));city.raised=read('src/zone/city/land/878defec.raised.json');
const built=builtCity(city,read('pages/city/places.json'));hollows(built.geo.solids);cutRooms(built.geo.solids,cuts);
built.geo.solids.push(...thingsOf(standing(read('src/zone/city/roofs/878defec.json'),EVERY),city.palette));
const cells=new Cells(built,new Map());
const hits=JSON.parse(gunzipSync(readFileSync(process.argv[6])));assert.equal(hits.pin,pin);
const hitRows=hits.rows.filter(r=>r.group==='4931'&&r.viewScore>0),hitSet=new Set(hitRows.map(r=>r.row));assert.equal(hitRows.length,107);assert(hitRows.every(x=>x.family==='blind-back'));
const targets=[];const hitMapped=new Set();
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 if(b.of!=='4931'||b.paint?.as!==80||b.inside||b.hull||!showsFar(b)||!b.rot||Math.abs(b.rot.x)+Math.abs(b.rot.z)>1e-5)continue;
 const R=Math.hypot(b.x,b.z+140),yaw=2*Math.atan2(b.rot.y,b.rot.w),radial=(b.x*Math.sin(yaw)+(b.z+140)*Math.cos(yaw))/R;
 if(R<28.45||R>29.15||radial<.97||b.hy*2<1.2)continue;
 const mesh=joinMesh([b],undefined,[0,0,0]);const r=activePieces[b.piece];if(r?.g!=='4931')continue;
 const painter=mesh.paint;assert.equal(painter.length,72);
 const a=[16,17,18,19],coords=a.map(i=>painter[i*3+1]),own=painter[16*3+2];
 const low=Math.min(...coords),high=Math.max(...coords),y0=b.y-b.hy,y1=b.y+b.hy;
 assert.equal(high>low,true);const bays=[];
 for(let j=Math.floor(y0/3.2);j<=Math.floor(y1/3.2);j++)for(let i=low;i<high;i++){
  const t=thrown(i,j,own,j*3.2),base=city.palette[b.paint.tint];bays.push({i,j,...t,base:washOf((()=>{return 0.5})(),j*3.2,base)});
 }
 targets.push({piece:r.id,sourceIndex:b.piece,row:b.nth,cell,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],yaw,paint:b.paint,own,coords:[low,high],meshHash:createHash('sha256').update(Buffer.from(mesh.pos.buffer)).update(Buffer.from(mesh.nrm.buffer)).update(Buffer.from(mesh.idx.buffer)).update(Buffer.from(mesh.paint.buffer)).digest('hex'),facePos:a.map(i=>Array.from(mesh.pos.slice(i*3,i*3+3))),faceCoord:coords,bays,firstHit:hitSet.has(b.nth)});
 if(hitSet.has(b.nth))hitMapped.add(b.nth);
}
assert.equal(hitMapped.size,hitRows.length,'all current historical-exposure anchors mapped');
const hash=createHash('sha256').update(JSON.stringify(targets.map(q=>[q.row,q.cell,q.meshHash]))).digest('hex');
const meta={source:pin,group:'4931',releaseSha:createHash('sha256').update(raw).digest('hex'),faces:targets.length,sourcePieces:new Set(targets.map(t=>t.piece)).size,firstHitRows:hitMapped.size,weightedFirstHits:hitRows.reduce((n,q)=>n+q.viewScore,0),stage:'same current source geometry and original paint coord/owner; color-only candidate; no added tris/physical change, no shader wall calibration or gameplay claim',geometryHash:hash};
writeFileSync(join(dir,'casing-material-addresses.json.gz'),gzipSync(JSON.stringify({meta,targets}),{level:9}));console.log(meta);
