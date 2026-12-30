/** Current native Shape -> exact existing cell mesh ABI, strict 178 only. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';
import {join} from 'node:path';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';
import {root,commit} from './hooks.mjs';import {cells,nativeInfo,city,mod,showsFar,THIN_PHONE,currentHashes} from './native.mjs';import {form} from './tower-forms.mjs';
const {Shape}=await mod('src/look/parts/shape.ts');
const old=JSON.parse(gunzipSync(readFileSync(process.argv[4]))),out=process.argv[5],selected=old.selected.filter(m=>m.strictNominalPaintClear===true);
assert.equal(old.selected.length,818);assert.equal(selected.length,178);assert(old.selected.filter(m=>!m.strictNominalPaintClear).every(m=>m.paintMaskCrossings>0));
const lookup={}; const eq=(x,y)=>Math.abs(x-y)<1e-6; const xyz=b=>[b.x,b.y,b.z];const half=b=>[b.hx,b.hy,b.hz];
const rot=b=>[b.rot?.x??0,b.rot?.y??0,b.rot?.z??0,b.rot?.w??1];
function sourceMatch(b,m){return b.near===true&&!b.was&&!b.hull&&!b.inside&&!b.of&&b.piece===undefined&&!b.room&&!b.since&&b.paint?.as===m.paint.as&&b.paint?.tint===m.paint.tint&&xyz(b).every((x,i)=>eq(x,m.originalCenter[i]))&&half(b).every((x,i)=>eq(x,m.originalHalf[i]))&&rot(b).every((x,i)=>eq(x,[m.rot.x,m.rot.y,m.rot.z,m.rot.w][i]));}
const rgb=v=>[16,8,0].map(k=>Math.min(.85,(((v>>k)&255)/255)**2*1.2));const palette=city.palette.map(rgb);
const nearest=c=>{let i0=-1,d0=Infinity;for(let i=0;i<palette.length;i++){let d=palette[i].reduce((s,v,k)=>s+(v-c[k])**2,0);if(d<d0){i0=i;d0=d}}return [i0,Math.sqrt(d0)]};
const encode=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
const rows=[],native=new Shape(),stats={desktopVertices:0,desktopIndices:0,phoneVertices:0,phoneIndices:0,maxMaterialPaletteError:0,maxBoundaryOverrunM:0,correctedRowIds:0};
for(const m of selected){
 assert.equal(m.actualOpeningOverlap,0);assert.equal(m.paintMaskCrossings,0);
 const sourceRows=cells.solid(m.cell).boxes.filter(b=>sourceMatch(b,m));assert.equal(sourceRows.length,1,JSON.stringify(m));const b=sourceRows[0];assert(!showsFar(b)&&!showsFar(b,THIN_PHONE));assert.equal(b.nth,m.row,'stable row changed, must reverify archive');
 const key=m.cell+':'+m.row+':'+m.segment;assert(!lookup[key]);lookup[key]=true;
 const at=cells.make(m.cell,()=>true).mesh.at;
 const row={cell:m.cell,row:b.nth,id:m.id,segment:m.segment,center:xyz(b),half:half(b),rot:rot(b),kind:b.paint.as,tint:b.paint.tint,at,segmentCenter:m.center,segmentHalf:m.half};
 for(const tier of ['far','phone']){
   const shape=new Shape();shape.at(m.center.map((v,i)=>v-at[i]),m.turn,()=>form(shape,m.id,m.half,m.color,tier));const g=shape.build();
   const pos=g.attributes.position.array, nrm=g.attributes.normal.array.slice(), tin=g.attributes.aTint.array,idx=Uint32Array.from(g.index.array),paint=new Uint8Array(pos.length),ang=m.turn*Math.PI/180,co=Math.cos(ang),si=Math.sin(ang);
   assert.equal(pos.length/3,m[tier+'VertexCount']);assert.equal(idx.length/3,m[tier+'TriangleCount']);
   const own=(Math.abs(Math.round(b.x*7.3+b.y*13.7+b.z*5.9))*37)%256;
   for(let k=0;k<pos.length;k+=3){const q=k/3*4,x=pos[k]+at[0]-m.center[0],y=pos[k+1]+at[1]-m.center[1],z=pos[k+2]+at[2]-m.center[2],lx=x*co-z*si,lz=x*si+z*co;
    stats.maxBoundaryOverrunM=Math.max(stats.maxBoundaryOverrunM,Math.abs(lx)-m.half[0],Math.abs(y)-m.half[1],Math.abs(lz)-m.half[2]);assert([x,y,z,lx,lz].every(Number.isFinite));
    const col=Array.from(tin.slice(q,q+3),v=>v/127.5),[tint,err]=nearest(col);
    stats.maxMaterialPaletteError=Math.max(stats.maxMaterialPaletteError,err);
    // use packed native solid concrete (16) for unlit slit casing too; no false neon
    nrm[q+3]=16+((Math.abs(nrm[q+1])>76?lz:y)>0?128:0);
    paint[k]=tint;paint[k+1]=lx>0?1:0;paint[k+2]=own;
   }
   for(let i=0;i<idx.length;i+=3){const [a,b,c]=[idx[i],idx[i+1],idx[i+2]].map(i=>Array.from(pos.slice(i*3,i*3+3)));const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];assert(Math.hypot(...cross)>1e-9);assert(idx[i]<pos.length/3&&idx[i+1]<pos.length/3&&idx[i+2]<pos.length/3)}
   const pl={vertices:pos.length/3,indices:idx.length,pos:encode(pos),nrm:encode(nrm),idx:encode(idx),paint:encode(paint)};row[tier]=pl;
   stats[tier==='far'?'desktopVertices':'phoneVertices']+=pl.vertices;stats[tier==='far'?'desktopIndices':'phoneIndices']+=pl.indices;
 }
 native.at(m.center,m.turn,()=>form(native,m.id,m.half,m.color,'far'));
 rows.push(row);
}
assert(stats.maxBoundaryOverrunM<.0001);
const deps=currentHashes();const sourcePaths=['src/zone/city/fronts/878defec.fronts','src/fronts/plain.ts','src/fronts/eyes.ts','src/fronts/form.ts','src/fronts/passages.ts','src/fronts/households.ts','src/zone/city/cuts/878defec.json','pages/city/look.ts','pages/city/facade.ts','src/districts/new-tower/card.ts','src/districts/new-tower/plan.ts'];
const proof=sourcePaths.map(path=>{const before=execFileSync('git',['-C',root,'rev-parse','6918843a7f12cf77fc128d400de2a045e9885719:'+path],{encoding:'utf8'}).trim(),after=execFileSync('git',['-C',root,'rev-parse',commit+':'+path],{encoding:'utf8'}).trim();assert.equal(before,after,'archive or paint hazard source changed '+path);return {path,before,after}});
for(const p of proof)deps[p.path]=p.after;
const changedCards=execFileSync('git',['-C',root,'diff','--name-only','6918843',commit,'--','src/districts'],{encoding:'utf8'}).trim().split('\n').filter(p=>p.endsWith('/card.ts'));assert.equal(changedCards.length,0);
const receipt={...nativeInfo,strictSegments:rows.length,conditionalHeld:640,uniqueSourceRows:new Set(rows.map(r=>r.row)).size,affectedCells:new Set(rows.map(r=>r.cell)).size,...stats,apertureSourceHashMatches:proof,sourceHashes:deps,materialBridge:'Original native Shape geometry converted to Cells position, signed normal + kind byte, paint palette nearest in linear RGB, Uint32 indices; all candidates concrete kind16 including unlit former light slits; actual live city material and appearance unverified.'};
writeFileSync(join(out,'strict-data.ts'),'// Generated strictly from 178 vetted existing source geometry segments. No conditional data.\nexport const strictData = '+JSON.stringify(rows)+';\n');
writeFileSync(join(out,'strict-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
const g=native.build();writeFileSync(join(out,'strict-native-shape.json.gz'),gzipSync(JSON.stringify({index:Array.from(g.index.array),attrs:Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,{stride:v.itemSize,array:Array.from(v.array)}]))}),{level:9}));
console.log(JSON.stringify({...receipt,sourceHashes:Object.keys(deps).length},null,2));
