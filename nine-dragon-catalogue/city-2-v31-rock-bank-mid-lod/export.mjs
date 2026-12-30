import './hooks.mjs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root=resolve(process.argv[2]),out=resolve(process.argv[3]),mod=p=>import(pathToFileURL(join(root,p)));
const {unpackRock,packRock,rockFront,rockBehind,HALF,seatOf,ROUND,LIP,SILL}=await mod('src/fronts/rock.ts');
const {FINE,Maker}=await mod('src/fronts/make.ts');
const {Shape}=await mod('src/look/parts/shape.ts');
const {SCANS}=await mod('src/look/scans/scans.ts');
const {p}=await mod('src/look/things/make.ts');
const {hash}=await mod('src/fronts/plain.ts');
const {unpackLand}=await mod('src/zone/city/land.ts');
const {cellOf}=await mod('src/core/space.ts');
const {whole,plain}=await mod('src/look/far/cells.ts');
const git=(...a)=>execFileSync('git',['-C',root,...a],{maxBuffer:32*1024*1024});
for(const path of git('ls-tree','-r','--name-only','HEAD','src/fronts/parts').toString().trim().split('\n').filter(p=>/^src\/fronts\/parts\/[^/]+\.ts$/.test(p))) await mod(path);
const source=git('rev-parse','HEAD').toString().trim(),city=JSON.parse(git('show','HEAD:pages/city/now.json')).city;
const rockPath='src/zone/city/fronts/'+city+'.rock',landPath='src/zone/city/land/'+city+'.land';
const compressed=git('show','HEAD:'+rockPath),raw=gunzipSync(compressed),rows=unpackRock(raw);
if(Buffer.compare(Buffer.from(packRock(rows)),raw)) throw Error('binary round trip mismatch');
const terrainBytes=git('show','HEAD:'+landPath),landraw=gunzipSync(terrainBytes),terrain=unpackLand(landraw.buffer.slice(landraw.byteOffset,landraw.byteOffset+landraw.byteLength));
const cells=['2,3,2','5,3,2','6,5,1','2,2,1','7,1,7'];
const sha=b=>createHash('sha256').update(b).digest('hex');
const SEAT={stone:p('concrete-stained',[1.15,1.12,1.05],{wet:.25,grime:.35}),wood:p('wood-planks',[1.5,1.5,1.6],{wet:.2,grime:.45}),moss:p('plaster-mossy',[.3,.42,.1],{grime:.3}),cut:p('rock-dark',[1,1,1.05],{wet:.2,grime:.3}),rock:p('rock-dark',[1.9,2,2],{wet:.1,grime:.2})};
const get=(m,n)=>m.attrs.find(a=>a.name===n)?.array;
const serial=(m,start=0,end=m.index.length)=>{const idx=m.index.subarray(start,end),names=m.attrs.map(a=>a.name),at=Object.fromEntries(m.attrs.map(a=>[a.name,[a.size,a.normalized,a.array.constructor.name,[]]])); const indices=[],verts=new Map();for(const old of idx){if(!verts.has(old)){verts.set(old,verts.size);for(const a of m.attrs){const d=at[a.name][3];for(let j=0;j<a.size;j++)d.push(a.array[old*a.size+j]);}}indices.push(verts.get(old));}return {attrs:at,index:indices};};
const bankset=[];
for(const [bi,cell] of cells.entries()){
 const rec={cell,design:bi+1,stock:[],terrain:[],source,city,scan:SCANS.map(s=>({id:s.id,mean:s.mean,lift:s.lift??1,rough:s.rough,metres:s.metres})),rows:[]};
 for(const [ordinal,h] of rows.entries()){if(cellOf(...h.at)!==cell)continue;
   const f=rockFront(h),b=f.bays[0],o=b.hole,hole=[b.x+o.x,b.y+o.y,b.x+o.x+o.wide,b.y+o.y+o.high];
   const maker=new Maker({in(){throw Error('housing asked')}},false),tiles=maker.digs(packRock([h]));if(tiles.length!==1)throw Error('tile count');const m=maker.dug(tiles[0]);
   const w=m.skins.walls;
   const s=new Shape();s.at(f.at,f.turn,()=>seatOf(hole,b.seed,s,SEAT,f.rock));const seat=plain(whole(s.build()));
   // Prefix exact matching indexed world coordinates and attributes, worker starts with seatOf.
   const n=seat.index.length;if(n>w.index.length)throw Error('seat range');
   const a=serial(seat),a2=serial(w,0,n);if(JSON.stringify(a)!==JSON.stringify(a2))throw Error('seat bytes differ '+ordinal+' '+Object.keys(a.attrs));
   const other={...Object.fromEntries(Object.entries(m.skins).filter(([k])=>k!=='walls').map(([k,v])=>[k,serial(v)])),walls:serial(w,n),panes:serial(m.panes)};
   rec.rows.push({...h,ordinal,address:city+'-rock@'+ordinal,frontId:f.id,tile:tiles[0],height:HALF[h.is][1]*2,stockSeat:a,kept:other,seed:b.seed,kind:hash(b.seed*3+1)<.35?'wood':'stone',behind:rockBehind(h.own),stockTriangles:m.triangles,seatTriangles:n/3,restHash:sha(JSON.stringify(other)),paneHash:sha(JSON.stringify(other.panes))});
 }
 const ids=cell.split(',').map(Number);
 for(const [k,t] of terrain){if(k.split(',').map((v,i)=>Math.abs(+v-ids[i])).some(v=>v>1))continue;rec.terrain.push({cell:k,pos:Array.from(t.verts),idx:Array.from(t.idx)});}
 writeFileSync(join(out,'bank-'+(bi+1)+'.json.gz'),gzipSync(JSON.stringify(rec),{level:4}));
 console.log(cell,rec.rows.length,rec.rows.reduce((s,r)=>s+r.stockTriangles,0),rec.terrain.length,rec.rows[0]?.stockSeat.attrs&&Object.keys(rec.rows[0].stockSeat.attrs));bankset.push({cell,rows:rec.rows.length,stockTriangles:rec.rows.reduce((s,r)=>s+r.stockTriangles,0),terrainCells:rec.terrain.map(t=>t.cell)});
}
const meta={source,city,rockPath,rockSHA256:sha(compressed),rockGitBlob:git('rev-parse','HEAD:'+rockPath).toString().trim(),landPath,landSHA256:sha(terrainBytes),landGitBlob:git('rev-parse','HEAD:'+landPath).toString().trim(),packedRows:rows.length,roundTrip:true,banks:bankset};writeFileSync(join(out,'source-receipt.json'),JSON.stringify(meta,null,2));
