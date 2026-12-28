// Run: node scan-city.mjs /path/to/pinned/release.city.gz /path/to/cell-output.csv
// Inventory of placement records, NOT collision, visible draw calls or a count of unique art assets.
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const [, , input, output] = process.argv;
if (!input || !output) throw Error('Pass the pinned JSON-gzip city data and output CSV.');
const bytes=readFileSync(input);
const {city,drawn}=JSON.parse(gunzipSync(bytes));
const n=8,s=64,xz=-256;
const rows=Array.from({length:n**3},(_,i)=>({i:i%8,j:Math.floor(i/8)%8,k:Math.floor(i/64),pieceCenters:0,structureAABBTouches:0,paintCenters:0,barMidpoints:0}));
const ix=(v,o)=>Math.min(7,Math.max(0,Math.floor((v-o)/s)));
const of=(x,y,z)=>rows[ix(x,xz)+8*ix(y,0)+64*ix(z,xz)];
const count=(a,fn)=>Object.fromEntries([...a.reduce((m,t)=>(m.set(fn(t),(m.get(fn(t))??0)+1),m),new Map())].sort((a,b)=>b[1]-a[1]));
let invalidBoxes=0;for(const p of city.pieces){
 const [x,y,z]=p.c;of(x,y,z).pieceCenters++;
 const [l,h,w]=p.size;
 if(![x,y,z,l,h,w].every(Number.isFinite)){invalidBoxes++;continue;}
 const a=(p.yaw??0)*Math.PI/180, u=Math.abs(Math.cos(a)),v=Math.abs(Math.sin(a)),rx=(l*u+w*v)/2,rz=(l*v+w*u)/2;
 for(let i=ix(x-rx,xz);i<=ix(x+rx,xz);i++)for(let j=ix(y-h/2,0);j<=ix(y+h/2,0);j++)for(let k=ix(z-rz,xz);k<=ix(z+rz,xz);k++)rows[i+8*j+64*k].structureAABBTouches++;
}
for(const p of drawn.rows) of(...p.slice(0,3)).paintCenters++;
for(const p of drawn.bars) of(...[0,1,2].map(i=>(p[i]+p[i+3])/2)).barMidpoints++;
const keys=Object.keys(rows[0]), ssum=k=>rows.reduce((n,v)=>n+v[k],0);
if(ssum('pieceCenters')!==city.pieces.length || ssum('paintCenters')!==drawn.rows.length || ssum('barMidpoints')!==drawn.bars.length)throw Error('Nonconserving placement index');
writeFileSync(output,keys.join(',')+'\n'+rows.map(r=>keys.map(k=>r[k]).join(',')).join('\n')+'\n');
console.log(JSON.stringify({city:city.city,releaseSHA256:createHash('sha256').update(bytes).digest('hex'),pieces:city.pieces.length,paint:drawn.rows.length,bars:drawn.bars.length,pieceCategories:count(city.pieces,p=>p.kind||'unspecified'),shapeTypes:count(city.pieces,p=>p.shape||'unknown'),paintSolidFlags:count(drawn.rows,p=>p[9]),landRoomRecords:city.land.rooms.length,waterRecords:city.land.water.length,cellCenterHits:rows.filter(r=>r.pieceCenters||r.paintCenters||r.barMidpoints).length,cellAnyRecords:rows.filter(r=>r.structureAABBTouches||r.paintCenters||r.barMidpoints).length,structureTouchCells:rows.filter(r=>r.structureAABBTouches).length,invalidBoxes,verticalBands:Array.from({length:8},(_,j)=>({range:[j*64,j*64+64],cells:rows.filter(r=>r.j===j&&(r.structureAABBTouches||r.paintCenters||r.barMidpoints)).length,pieces:rows.filter(r=>r.j===j).reduce((n,v)=>n+v.pieceCenters,0),paint:rows.filter(r=>r.j===j).reduce((n,v)=>n+v.paintCenters,0),bars:rows.filter(r=>r.j===j).reduce((n,v)=>n+v.barMidpoints,0)}))},null,2))
