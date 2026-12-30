import {root,commit,used} from './hooks.mjs';
import assert from 'node:assert/strict';import{readFileSync,writeFileSync,mkdirSync}from'node:fs';import{execFileSync}from'node:child_process';import{createHash}from'node:crypto';import{gunzipSync,gzipSync}from'node:zlib';import{join}from'node:path';import{pathToFileURL}from'node:url';
const mod=p=>import(pathToFileURL(join(root,p))); const {Cells}=await mod('src/page/cells.ts');
const {Cells:StockCells}=await import(pathToFileURL(join(root,'src/page/cells.ts')).href+'?stock');
const{FarView,showsFar,THIN_PHONE}=await mod('src/far/far.ts');
const{isPacked,unpackCity}=await mod('src/page/city-pack.ts');const{builtCity}=await mod('src/page/city-file.ts');const{undress}=await mod('src/zone/city/undress.ts');const{hollows}=await mod('src/zone/city/bodies.ts');const{cutRooms}=await mod('src/zone/city/cut.ts');const{roomOfRow}=await mod('src/zone/city/cuts.ts');
const{CityFronts,keyOf,thrown,washOf,hash}=await mod('src/fronts/plain.ts');
const{Passages}=await mod('src/fronts/passages.ts');
const out=process.argv[5];mkdirSync(out,{recursive:true});const read=p=>JSON.parse(execFileSync('git',['-C',root,'show',commit+':'+p],{encoding:'utf8',maxBuffer:32*1024*1024}));const sha=x=>createHash('sha256').update(x).digest('hex'),bytes=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength);
const raw=readFileSync(process.argv[3]);assert.equal(sha(raw),'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const un=gunzipSync(raw),city=isPacked(un)?unpackCity(un):JSON.parse(un.toString());undress(city);
assert.equal(city.city.pieces[18603].id,'18786');assert.equal(city.city.pieces[18603].g,'1963');
city.raised=read('src/zone/city/land/878defec.raised.json'); const built=builtCity(city,read('pages/city/places.json'));hollows(built.geo.solids);const cuts=read('src/zone/city/cuts/878defec.json');cutRooms(built.geo.solids,cuts.map(roomOfRow));
const all=built.geo.solids.filter(b=>b.piece===18603);assert.equal(all.length,1);
const source=all[0];const stock=new StockCells(built,new Map()),off=new Cells(built,new Map(),false),on=new Cells(built,new Map(),true);
assert.deepEqual(stock.ids,off.ids);assert.deepEqual(stock.ids,on.ids);
const targets=['1,2,4','1,3,4'];const faces={},counts={sourceCells:stock.ids.length,collisionListsChecked:0,desktopCells:0,phoneCells:0,unchangedDefault:0,changedCells:[],unchangedOptInCells:0,triangles:0,changedSeedBytes:0,allOtherPaintBytesSame:0};
function same(a,b,paint=true){for(const k of ['pos','nrm','idx',...(paint?['paint']:[])]){assert.equal(a[k]===undefined,b[k]===undefined,k);if(a[k])assert(bytes(a[k]).equals(bytes(b[k])),k)}}
const gate=b=>b.piece===18603;
for(const id of stock.ids){
  const a=stock.solid(id),b=off.solid(id),c=on.solid(id);
  const phys=JSON.stringify(a);assert.equal(JSON.stringify(b),phys);assert.equal(JSON.stringify(c),phys);counts.collisionListsChecked++;
  // whole native far per-cell mesh, including unrelated visible boxes and default patch off.
  for (const [tier,thin]of [['desktop',undefined],['phone',THIN_PHONE]]) {
    const hidden=b=>!showsFar(b,thin),sa=stock.make(id,hidden).mesh,ob=off.make(id,hidden).mesh,pc=on.make(id,hidden).mesh;
    same(sa,ob);counts.unchangedDefault++;counts[tier+'Cells']++;
    same(sa,pc,false);if(tier==='desktop')counts.triangles+=sa.idx.length/3;
    const included=a.boxes.filter(b=>!hidden(b)),q=included.findIndex(gate);let delta=0;
    for(let j=0;j<(sa.paint?.length??0);j++)if(sa.paint[j]!==pc.paint[j]){
      const vertex=Math.floor(j/3);assert.equal(j%3,2);assert(targets.includes(id));assert(vertex>=q*24&&vertex<q*24+24);assert(Math.abs(sa.nrm[vertex*4+1])<127);assert.equal(pc.paint[j],123);delta++;
    }
    if(tier==='desktop'){counts.changedSeedBytes+=delta;counts.allOtherPaintBytesSame+=(sa.paint?.length??0)-delta;if(delta)counts.changedCells.push(id);else counts.unchangedOptInCells++;}
    if(targets.includes(id)&&tier==='desktop'){
      assert.equal(delta,16);assert(q>=0);const p=q*24*3,n=q*24*4;
      faces[id]={row:included[q].nth,fragment:included[q],pos:Array.from(sa.pos.slice(p,p+72)).map((v,i)=>v+sa.at[i%3]),normal:Array.from(sa.nrm.slice(n,n+96)),stockPaint:Array.from(sa.paint.slice(p,p+72)),trialPaint:Array.from(pc.paint.slice(p,p+72)),nativeTriangles:sa.idx.length/3,seedDelta:delta};
    }
  }
}
assert.deepEqual(counts.changedCells.sort(),targets);assert.equal(counts.changedSeedBytes,32);
// Native filtered near fallback and painting/room masks. A hidden row is not reintroduced by metadata.
for(const id of targets){
  const sa=stock.make(id).mesh,pc=on.make(id).mesh;same(sa,pc,false);
  same(stock.make(id,gate).mesh,on.make(id,gate).mesh);
  for(const part of [off,on])assert.equal(part.most(id,gate).indices,stock.most(id,gate).indices);
}
// gate is deliberately fail-closed when an original body changes, shares only a cell, is horizontally split or otherwise absent.
for(const bad of [{...source,x:source.x+.02},{...source,hy:source.hy-.02},{...source,piece:source.piece+1},{...source,was:{...source}},{...source,paint:{...source.paint,tint:225}}]){
 const fake={geo:{...built.geo,solids:[bad],anchors:[],updrafts:[],labels:[]}};
 const f=new Cells(fake,new Map(),true),g=new StockCells(fake,new Map());
 for(const id of g.ids)same(g.make(id).mesh,f.make(id).mesh);
}
const duplicated={geo:{...built.geo,solids:[source,source],anchors:[],updrafts:[],labels:[]}};for(const id of targets)same(new Cells(duplicated,new Map(),true).make(id).mesh,new StockCells(duplicated,new Map()).make(id).mesh);
// Current upstream all:true far controls. The dirty replacement retains old mesh until fill; near invisibility is preserved;
// demolition removes immediately, as required. This is the actual current FarView class, with an observable fake renderer.
const got=new Map(),vis=new Map(),events=[];const outMesh={add(id,mesh){got.set(id,mesh);vis.set(id,true);events.push(['add',id])},remove(id){got.delete(id);vis.delete(id);events.push(['remove',id])},show(id,v){vis.set(id,v);events.push(['show',id,v])}};
const far=new FarView({ids:targets,all:true,make(id){return on.make(id,b=>!showsFar(b)).mesh}},outMesh,null),eye={x:5.6,y:228.6,z:87.4};far.look(eye);assert.equal(got.size,2);const old=got.get(targets[1]);far.again(targets[1],true);assert.equal(got.get(targets[1]),old);assert.equal(far.counts.missing,1);far.isNear(targets[1],true);assert.equal(vis.get(targets[1]),false);far.look(eye);assert.notEqual(got.get(targets[1]),old);assert.equal(vis.get(targets[1]),false);far.isNear(targets[1],false);assert.equal(vis.get(targets[1]),true);far.again(targets[1]);assert(!got.has(targets[1]));far.look(eye);assert(got.has(targets[1]));
// Actual worker archive, cuts, current approach register. Validate the native bay numbers at sample centers.
const binary=execFileSync('git',['-C',root,'show',commit+':src/zone/city/fronts/878defec.fronts'],{maxBuffer:8*1024*1024});
const archiveHash=createHash('sha1').update('blob '+binary.length+'\0').update(binary).digest('hex');assert.equal(archiveHash,'df3b6a8fbfb0a56bdd1ccdddf0155b511fb3aa98');
const archiveBytes=gunzipSync(binary),dv=new DataView(archiveBytes.buffer,archiveBytes.byteOffset,archiveBytes.byteLength),ar=Array.from({length:9},(_,i)=>dv.getFloat32(8+6080*44+i*4,true));assert.equal(ar[8],123);
const c=new CityFronts(archiveBytes),rawFronts=c.in('1,3,4').filter(f=>keyOf(f)==='-162.60 215.15 10.60');
const sills=JSON.parse(readFileSync(process.argv[4],'utf8'));const ps=new Passages(cuts.map(roomOfRow),sills.sills);assert.equal(rawFronts.length,4);
const actual=rawFronts.map(f=>({...f,bays:ps.bays(f)}));for(let i=0;i<4;i++)assert.deepEqual(actual[i].bays,rawFronts[i].bays);
let nativeBays=0,phaseMismatch=0,actualOpeningCount=0,sameKind=0,diceStockDiff=0,exactApertureMatches=0,clippedBayCount=0;
const details=[];
for(const f of actual){assert.equal(f.seed,123);for(const b of f.bays){nativeBays++;if(b.hole)actualOpeningCount++;if(!b.dice)continue;
 if(b.walk||f.before)continue;const storey=Math.floor((f.at[1]+b.y)/3-(68-64)/12+1e-4),y0=(storey+(68-64)/12)*3,y=f.at[1]+b.y+b.high/2,cell=y<192?'1,2,4':'1,3,4',oldOwn=cell==='1,2,4'?211:82;
 const no=b.dice.forward?b.col:Math.round(f.wide/b.wide)-1-b.col;if(no!==b.dice.no)phaseMismatch++;
 const before=thrown(no,storey,oldOwn,y0),after=thrown(no,storey,123,y0);if(before.kind!==after.kind)diceStockDiff++;
 if(b.fill.is==='window'||b.fill.is==='balcony'){const fill=b.fill.is==='window'?b.fill.kind:b.fill.is;if(fill===after.kind)sameKind++;
 const x0=(b.dice.forward?after.x0:1-after.x1)*b.wide,x1=(b.dice.forward?after.x1:1-after.x0)*b.wide,yy=y0+after.y0-(f.at[1]+b.y),h=after.y1-after.y0;
 if(b.hole&&Math.abs(b.hole.x-x0)<1e-5&&Math.abs(b.hole.wide-(x1-x0))<1e-5&&Math.abs(b.hole.y-yy)<1e-5&&Math.abs(b.hole.high-h)<1e-5)exactApertureMatches++;else clippedBayCount++;
 }
 details.push({front:f.id,cell,no,storey,stock:before,trial:after,bay:b});
}}assert.equal(phaseMismatch,0);
const faceDraw=[];
for(const id of targets)for(let face=0;face<6;face++){
 const F=faces[id],normal=F.normal.slice(face*16,face*16+3),n=normal.findIndex(n=>Math.abs(n)===127);if(n===1)continue;
 const pts=Array.from({length:4},(_,i)=>F.pos.slice(face*12+i*3,face*12+i*3+3)),side=n===0?2:0,lo=Math.min(...pts.map(p=>p[side])),hi=Math.max(...pts.map(p=>p[side])),yl=Math.min(...pts.map(p=>p[1])),yh=Math.max(...pts.map(p=>p[1])),count=Math.max(...[0,1,2,3].map(i=>F.stockPaint[face*12+i*3+1]));const stockSeed=F.stockPaint[face*12+2],trialSeed=F.trialPaint[face*12+2],rows=[];
 for(let s=Math.floor(yl/3-1/3);(s+1/3)*3<yh;s++)for(let no=0;no<count;no++){const y=(s+1/3)*3;const house=own=>hash(Math.floor((no+Math.floor(Math.fround(own*Math.fround(1.7))))/4)*13+Math.floor((s+own*3)/7)*71+own*29+1700); rows.push({no,storey:s,y,before:thrown(no,s,stockSeed,y),after:thrown(no,s,trialSeed,y),washBefore:washOf(house(stockSeed),y,0xa29987),washAfter:washOf(house(trialSeed),y,0xa29987)});}
 faceDraw.push({id,face,n,normal,pts,side,lo,hi,yl,yh,count,stockSeed,trialSeed,rows});
}
const receipt={pin:commit,releaseSha256:sha(raw),archiveHash,archiveRow:6080,source,cutCount:cuts.length,counts,targets:Object.fromEntries(Object.entries(faces).map(([id,f])=>[id,{row:f.row,fragment:f.fragment,nativeTriangles:f.nativeTriangles,seedDelta:f.seedDelta,sideSeeds:[f.stockPaint[2],f.trialPaint[2]],roofSeeds:[f.stockPaint[26],f.trialPaint[26]]}])),worker:{nativeBays,actualOpeningCount,phaseMismatch,nonWalkDicePairs:details.length,diceStockDiff,sameKind,exactApertureMatches,clippedBayCount,approaches:sills.sills.length},upstreamFar:{events,proof:'dirty held previous; refreshed without showing while near; demolition removed immediately'},scope:'Native current full cell boxes after undress/hollows/cuts; land and live district masks omitted. Opt-in patch only, no shader/GPU integration; default all paint, position, normal, index bytes unchanged. Geometry and physics data unchanged in all 327 native box-containing cells. CPU thrown equivalence is not shader output; worker occupancy/walk overrides/cuts may still differ.'};
writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');writeFileSync(join(out,'proof.json.gz'),gzipSync(JSON.stringify({faces,faceDraw,actual,details}),{level:9}));
const sourceHashes=Object.fromEntries(used);sourceHashes['src/zone/city/fronts/878defec.fronts']=archiveHash;for(const p of ['src/zone/city/land/878defec.raised.json','pages/city/places.json','src/zone/city/cuts/878defec.json','src/zone/city/stream.ts','pages/city/look.ts','pages/city/facade.ts'])sourceHashes[p]=execFileSync('git',['-C',root,'rev-parse',commit+':'+p],{encoding:'utf8'}).trim();
const tree=execFileSync('git',['-C',root,'ls-tree','-r',commit],{encoding:'utf8',maxBuffer:16*1024*1024}),by=new Map(tree.trim().split('\n').map(l=>[l.split('\t')[1],l.split(' ')[2].split('\t')[0]]));for(const [p,h]of Object.entries(sourceHashes))assert.equal(h,by.get(p),p);
writeFileSync(join(out,'source-hashes.json'),JSON.stringify(sourceHashes,null,2)+'\n');console.log(JSON.stringify(receipt,null,2));
