import {root} from './hooks.mjs'; import {designs} from './housing-relief.ts'; import {readFileSync,writeFileSync} from 'node:fs'; import {pathToFileURL} from 'node:url'; import {join} from 'node:path'; import assert from 'node:assert/strict'; import {gunzipSync} from 'node:zlib';
const {Shape}=await import(pathToFileURL(join(root,'src/look/parts/shape.ts')));const {SCANS}=await import(pathToFileURL(join(root,'src/look/scans/scans.ts')));
const dir=process.argv[3],d=JSON.parse(gunzipSync(readFileSync(join(dir,'placements.json.gz')))),native=[],representatives=[];
for(const [id,title] of Object.entries(designs)){
 const candidates=d.fit.filter(p=>p.design===id);
 const p=candidates.filter(p=>p.front.endsWith('x+')||p.front.endsWith('z+')).sort((a,b)=>Math.abs(a.at[1]+a.bay.y-228.6)-Math.abs(b.at[1]+b.bay.y-228.6))[0]??candidates[0];assert.ok(p,id);
 const b=p.bay, h=b.hole, joint=[b.x+h.x+h.wide/2,b.y+h.y,0], dims={bay:[b.wide,b.high],hole:[h.wide,h.high],holeOffset:[h.x,h.y]};
 representatives.push({design:id,sourceBay:p.id,front:p.front,joint,dimensions:dims,nearStockReason:'exact template for this one existing native aperture; re-parameterize with fitBay for other bays'});
 for(const [tier,boxes] of [['near',p.boxes],['coarse',p.coarse]]){
  const s=new Shape();for(const q of boxes)s.box(q.lo.map((v,i)=>v-joint[i]),q.hi.map((v,i)=>v-joint[i]),{scan:'plain',tint:q.colour,wet:.1,grime:.65},{skip:'z'});
  const g=s.build(), index=Array.from(g.index.array), attrs=Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,{stride:a.itemSize,array:Array.from(a.array)}])); assert.ok(index.length);
  assert.ok(attrs.position.array.every(Number.isFinite));assert.ok(index.every(i=>i>=0&&i<g.attributes.position.count));
  for(let i=0;i<index.length;i+=3){const [p,q,r]=index.slice(i,i+3).map(v=>attrs.position.array.slice(v*3,v*3+3)),u=q.map((v,k)=>v-p[k]),w=r.map((v,k)=>v-p[k]);assert(Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])>1e-10);}
  native.push({id,tier,title,index,attrs});
 }
}
writeFileSync(join(dir,'native-models.json'),JSON.stringify({scans:SCANS.map(({id,mean})=>({id,mean})),native})+'\n');
writeFileSync(join(dir,'representatives.json'),JSON.stringify(representatives,null,2)+'\n');
console.log('Six representative native source aperture fixtures, two tiers each');
