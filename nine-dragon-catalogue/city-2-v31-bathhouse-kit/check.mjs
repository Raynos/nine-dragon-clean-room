import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync, mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})}),fonts:{load:async()=>[]}};
globalThis.window={location:{search:''}};
const mod=p=>import(pathToFileURL(join(root,p)));
const {Shape}=await mod('src/look/parts/shape.ts');
const {sizeOf,seedOf}=await mod('src/look/things/all.ts');
const {lookOf,thing,solids,faults,draws,finishOf}=await mod('src/zone/rooms/shell.ts');
const {middle,placeIn}=await mod('src/zone/rooms/card.ts');
const {BATH_DESIGNS,bathArtPiece,bathArtEnabled}=await import('./bath-kit.ts');
const {SCANS}=await mod('src/look/scans/scans.ts');
const districts=['cloud-gardens','the-well','dyers-hall','goodnight-bridge-west','station-road','four-towers','stair-to-red-door','foundry','sparrow-town','black-streets'];
const rooms=[];
for(const district of districts){
 const {indoors}=await mod('src/districts/'+district+'/indoors.ts');
 for(const c of indoors)if(c.kit?.kind==='baths')rooms.push({district,c});
}
assert.equal(rooms.length,10);
assert.equal(bathArtEnabled(),false);window.location.search='?bathArt=bogus';assert.equal(bathArtEnabled(),false);
window.location.search='?bathArt=cedar';assert.equal(bathArtEnabled(),true);window.location.search='';
const geometry=(c,i)=>{
 const s=new Shape();thing(c,s,i);return s.build();
};
const localGeometry=(c,i)=>{
 const p=c.pieces[i],l=lookOf(p.it),s=new Shape();
 l.draw(s,(function(seed){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2**32;}})(1),sizeOf(l));
 return s.build();
};
const digest=g=>{
 const h=createHash('sha256');for(const a of [g.index,...Object.values(g.attributes)])h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));return h.digest('hex');
};
function mesh(g){const p=g.attributes.position, n=g.attributes.normal, idx=g.index.array;
 assert.ok([...p.array].every(Number.isFinite));
 assert.ok(idx.every(k=>k<p.count));g.computeBoundingBox();
 return {pos:Array.from(p.array),norm:Array.from({length:n.count*3},(_,i)=>n.getComponent(Math.floor(i/3),i%3)),idx:Array.from(idx),tint:Array.from(g.attributes.aTint.array),surf:Array.from(g.attributes.aSurf.array),uv:Array.from(g.attributes.uv.array),bbox:[g.boundingBox.min.toArray(),g.boundingBox.max.toArray()]};
}
const receipt={pin:'049726043ac62e634b1e81867733ae8253763554',main:'04354e3fa60338ec7eea738f8dc48cedbb977d62',designs:{},rooms:[]};
const catalogue=[];
const designIds={'bath of staves':'city2.bathhouse.cedar-stave-bath','coopered vat':'city2.bathhouse.copper-hot-vat','stone trough':'city2.bathhouse.glazed-stone-trough','stone bench':'city2.bathhouse.stone-waiting-bench','slatted bench':'city2.bathhouse.slatted-waiting-bench','clothes rail':'city2.bathhouse.cotton-trestle-rail'};
const previewRoot=process.env.PREVIEW_DIR;
const roomPreviewIds=['the-well/second-bucket','foundry/soot-off'];
for(const {district,c} of rooms){
 const b={...c,pieces:c.pieces.map(bathArtPiece)};
 assert.deepEqual(solids(b),solids(c),c.id+' collision changed');
 assert.deepEqual(faults(b),faults(c),c.id+' fault change');
 const state={id:district+'/'+c.id,size:c.size,origin:middle(c),turnRad:c.door.out,stock:0,cedar:0,changed:0,faults:faults(c),pieces:[]};
 assert.deepEqual(b.does,c.does);assert.deepEqual(b.lives,c.lives);assert.deepEqual(b.lamps,c.lamps);assert.deepEqual(b.front,c.front);assert.deepEqual(b.door,c.door);
 for(let i=0;i<c.pieces.length;i++){
   const name=lookOf(c.pieces[i].it).name,old=geometry(c,i),fresh=geometry(b,i),a=mesh(old),z=mesh(fresh),same=digest(old)===digest(fresh);
   assert.deepEqual(sizeOf(lookOf(c.pieces[i].it)),sizeOf(lookOf(b.pieces[i].it)));
   assert.deepEqual({...c.pieces[i],it:name},{...b.pieces[i],it:lookOf(b.pieces[i].it).name});
   const isTarget=name in BATH_DESIGNS;
   assert.equal(!same,isTarget,name);state.stock+=a.idx.length/3;state.cedar+=z.idx.length/3;
   if(!isTarget)continue;
   state.changed++;
   const [w,d,h]=sizeOf(lookOf(b.pieces[i].it)),local=mesh(localGeometry(b,i)),limits=[w/2,0,d/2],lo=local.bbox[0],hi=local.bbox[1];
   // Mesh geometry stays inside collision envelope, tolerance 2 mm.
   assert.ok(lo[0]>=-w/2-.002&&hi[0]<=w/2+.002&&lo[1]>=-.002&&hi[1]<=h+.002&&lo[2]>=-d/2-.002&&hi[2]<=d/2+.002,'outside footprint: '+name+' '+JSON.stringify(local.bbox)+' dims '+[w,d,h]);
   const p=c.pieces[i],world=placeIn(c,p.at[0],p.at[1],p.up??0);
   const row={name,index:i,at:p.at,up:p.up??0,turn:p.turn??0,world,dimensions:[w,d,h],stockTris:a.idx.length/3,revisedTris:z.idx.length/3,stockBounds:a.bbox,revisedBounds:z.bbox,localBounds:local.bbox,stockSha:digest(old),revisedSha:digest(fresh)};
   state.pieces.push(row);catalogue.push({district,room:c.id,roomName:c.name,kind:'baths',designId:designIds[name],name,world,at:row.at,up:row.up,turn:row.turn,roomYaw:c.door.out,dimensions:row.dimensions,prototype:'native-opt-in',stockTris:row.stockTris,revisedTris:row.revisedTris});
   receipt.designs[name]??={placements:0,stockTriangles:0,revisedTriangles:0};receipt.designs[name].placements++; receipt.designs[name].stockTriangles+=row.stockTris;receipt.designs[name].revisedTriangles+=row.revisedTris;
 }
 assert.equal(state.changed,5);
 receipt.rooms.push(state);
 if(previewRoot&&roomPreviewIds.includes(state.id)){
  mkdirSync(previewRoot,{recursive:true});
  for(const [card,variant] of [[c,'stock'],[b,'cedar']]){
   const contents={};
   card.pieces.forEach((p,i)=>{contents['piece-'+i+'-'+lookOf(p.it).name]=mesh(geometry(card,i));});
   // Use native shell finish with its actual dimensions. Front wall intentionally
   // omitted for inspection; ceiling excluded but the actual lamps and floor kept.
   for(const side of ['back','left','right','middle']){
    const sh=new Shape();draws({...card,pieces:[]},sh,side,0);
    const g=sh.build();
    const m=mesh(g);
    if(side==='middle'){
     m.idx=m.idx.filter((_,i,all)=>{const j=i-i%3;return !all.slice(j,j+3).every(k=>m.pos[k*3+1]>=card.size[2]-.001);});
    }
    contents['shell-'+side]=m;
   }
   const out={room:state.id,roomName:c.name,size:c.size,variant,lamps:card.lamps,scans:SCANS.map(q=>({id:q.id,kind:q.kind,mean:q.mean,rough:q.rough})),contents};
   writeFileSync(join(previewRoot,variant+'-'+district+'.json'),JSON.stringify(out));
  }
 }
}
assert.equal(Object.keys(receipt.designs).length,6);
assert.equal(catalogue.length,50);
writeFileSync(join(process.argv[3],'receipt.json'),JSON.stringify(receipt,null,2)+'\n');
writeFileSync(join(process.argv[3],'catalogue.json'),JSON.stringify(catalogue,null,2)+'\n');
writeFileSync(join(process.argv[3],'designs.json'),JSON.stringify(Object.entries(receipt.designs).map(([name,d])=>({id:designIds[name],name,source:'src/zone/rooms/nine.ts#baths',runtime:'native opt-in bathArt=cedar',dimensions:catalogue.find(x=>x.name===name).dimensions,placements:d.placements,meshCount:1,standaloneGLBCount:0})),null,2)+'\n');
console.log(JSON.stringify({designs:receipt.designs,rooms:receipt.rooms.map(({id,stock,cedar,changed,faults})=>({id,stock,cedar,changed,faults}))},null,2));
