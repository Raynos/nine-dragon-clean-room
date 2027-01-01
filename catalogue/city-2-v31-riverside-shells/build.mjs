import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
import {designs,createShell} from './riverside-shells.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {rows,land,palette}=JSON.parse(readFileSync(process.argv[4],'utf8'));
const releaseSHA256=createHash('sha256').update(readFileSync(process.argv[3])).digest('hex');
const {Shape}=await mod('src/look/parts/shape.ts');
const {SCANS}=await mod('src/look/scans/scans.ts');
const out=join(process.argv[4],'..');
const targets=rows.filter(r=>r.row!==null&&!r.hull&&r.far&&!r.inside&&designs.some(d=>d.select(r)));
assert.equal(new Set(targets.map(r=>r.row)).size,targets.length,'duplicate row');
const {houseOf,frontsOf}=await mod('src/fronts/plain.ts');
// Use the native unfragmented original box when it is available. The source's procedural window plan is deterministic;
// this is a no-world-occlusion plan, not a live room/entrance assignment. Stock shader is not replaced on housing rows.
function nativeFronts(r){const [x,y,z]=r.center,[hx,hy,hz]=r.half,b={x,y,z,hx,hy,hz,rot:r.rot,paint:r.paint,...(r.was??{})};return frontsOf(houseOf(b));}
const windows=[];
for(const r of rows){if(!r.far||r.inside||r.hull||!r.paint?.pitch||r.paint.as<64)continue;
 const q=new THREE.Quaternion(r.rot.x,r.rot.y,r.rot.z,r.rot.w),inv=q.clone().invert(),fronts=nativeFronts(r), d=designs.find(d=>d.select(r)),overlay=d?.mode==='overlay'&&targets.includes(r);
 if(overlay){r.faceTrim=[];r.holes=[];r.trimSkipped=0;r.trimBlockedByNeighbor=0;r.mode='overlay';}
 for(const f of fronts){const yaw=f.turn*Math.PI/180,cs=Math.cos(yaw),sn=Math.sin(yaw); // source directions exact, project to row frame below
  const at=(u,v,w=0)=>[f.at[0]+u*cs+w*sn,f.at[1]+v,f.at[2]-u*sn+w*cs];
  const local=(p)=>new THREE.Vector3(...p).sub(new THREE.Vector3(...r.center)).applyQuaternion(inv).toArray();
  const sign=local(at(0,0,1))[2]>local(at(0,0,0))[2]?1:-1;const zside=f.id.endsWith('z+')||f.id.endsWith('z-');
  const holes=[];
  for(const b of f.bays){if(!b.hole)continue;const h=b.hole,u=b.x+h.x,v=b.y+h.y;const low=Math.max(r.center[1]-r.half[1],f.at[1]+v),high=Math.min(r.center[1]+r.half[1],f.at[1]+v+h.high);if(high-low<.03)continue;
   const x0=local(at(u,low-f.at[1])),x1=local(at(u+h.wide,high-f.at[1]));
   if(zside){holes.push([Math.min(x0[0],x1[0]),low-r.center[1],Math.max(x0[0],x1[0]),high-r.center[1]]);}
   // Source-dice-derived static window context, projected just outside original box face; same in both comparison frames.
   // Not counted as newly authored models or live renderer truth.
   windows.push({row:r.row,center:at(u+h.wide/2,(low+high)/2-f.at[1],.004),yaw:f.turn,width:h.wide,height:high-low,kind:b.fill.kind??b.fill.is,lit:b.fill.behind?.lit??0});
  }
  if(!overlay||!zside)continue;
  r.holes.push(...holes.map(rect=>({rect,sign})));
  const [hx,hy]=r.half, big=d.id==='riv-05-terrace-abutment';
  const add=(rect,paint)=>{const [a,b,c,e]=rect;if(c-a<.035||e-b<.035)return;
   assert(a>=-hx-.0001&&c<=hx+.0001&&b>=-hy-.0001&&e<=hy+.0001,'rect frame');
   if(holes.some(([x0,y0,x1,y1])=>Math.min(c,x1+.035)-Math.max(a,x0-.035)>0&&Math.min(e,y1+.035)-Math.max(b,y0-.035)>0)){r.trimSkipped++;return;}
   // Conservative OBB clearance against current packed neighbouring far solids. No added collision volumes.
   const cx=(a+c)/2,cy=(b+e)/2,z=sign*(r.half[2]+.0435), center=new THREE.Vector3(cx,cy,z).applyQuaternion(q).add(new THREE.Vector3(...r.center));
   const qa=[new THREE.Vector3(1,0,0).applyQuaternion(q),new THREE.Vector3(0,0,1).applyQuaternion(q)], ah=[(c-a)/2,.0315], ay=(e-b)/2;
   const collision=rows.some(o=>{if(!o.far||o===r||!o.half||o.row===r.row&&o.cell===r.cell&&o.center.every((v,k)=>Math.abs(v-r.center[k])<1e-6))return false;
     if(ay+o.half[1]-Math.abs(center.y-o.center[1])<.003)return false;
     const oq=new THREE.Quaternion(o.rot.x,o.rot.y,o.rot.z,o.rot.w),oa=[new THREE.Vector3(1,0,0).applyQuaternion(oq),new THREE.Vector3(0,0,1).applyQuaternion(oq)], delta=new THREE.Vector3(...o.center).sub(center);
     for(const axis of [...qa,...oa]){const m=ah[0]*Math.abs(qa[0].dot(axis))+ah[1]*Math.abs(qa[1].dot(axis))+o.half[0]*Math.abs(oa[0].dot(axis))+o.half[2]*Math.abs(oa[1].dot(axis));if(m-Math.abs(delta.dot(axis))<.003)return false;}return true;
   });
   if(collision){r.trimBlockedByNeighbor++;return;}
   r.faceTrim.push({rect,sign,paint});
  };
  const marg=big?.25:.13;
  // Existing source face edges: a shallow structural strengthening detail, never a window blocker.
  for(const x of [-hx,hx-marg])add([x,-hy+.10,x+marg,hy-.1],'stone');
  // At existing source bay level boundaries, clipped to exact original fragment extent.
  const levels=[...new Set(f.bays.map(b=>Math.round((f.at[1]+b.y-r.center[1])*1000)/1000))];
  for(const y of levels){const y0=Math.max(-hy,y+.008), y1=Math.min(hy,y+(big?.18:.10));add([-hx+marg,y0,hx-marg,y1],big?'cream':'green');}
  const x0=-hx+marg,x1=hx-marg,cap=big?.18:.12;add([x0,hy-cap,x1,hy],'cream');add([x0,-hy,x1,-hy+cap],'dark');
  if(!big){ // exact existing windows only: narrow surrounds never cover the window envelope
   for(const [l,b,r0,t] of holes){const x=(v)=>Math.max(-hx,Math.min(hx,v)), y=(v)=>Math.max(-hy,Math.min(hy,v));
    add([x(l-.12),y(b-.16),x(r0+.12),y(b-.04)],'green');
    add([x(l-.12),y(t+.04),x(r0+.12),y(t+.15)],'cream');
    add([x(l-.15),y(b),x(l-.04),y(t)],'green');add([x(r0+.04),y(b),x(r0+.15),y(t)],'green');
   }
  }
  // Strong vertical bay-edged structural ribs on the very tall abutments only.
  if(big){const edgeLoc=[...new Set(f.bays.map(b=>Math.round(local(at(b.x,0))[0]*1000)/1000))].sort((a,b)=>a-b);for(const [i,x] of edgeLoc.entries()){if(i%2||x<-hx+.5||x>hx-.5)continue;add([x-.10,-hy+.25,x+.10,hy-.25],'sand');}}
 }
 if(overlay&&r.faceTrim.length===0){r.rejected='no clear trim, stock unchanged';}
}
writeFileSync(join(process.argv[4],'..','windows-context.json'),JSON.stringify(windows));

function draw(r,tier){
 const d=designs.find(d=>d.select(r)),s=new Shape();createShell(s,r,tier);const g=s.build();g.computeBoundingBox();const lo=g.boundingBox.min.toArray(),hi=g.boundingBox.max.toArray();
 const idx=Array.from(g.index.array),attrs=Object.fromEntries(Object.entries(g.attributes).sort().map(([k,v])=>[k,{stride:v.itemSize,array:Array.from(v.array)}]));
 assert(g.attributes.position.array.every(Number.isFinite));assert(idx.every(v=>v>=0&&v<g.attributes.position.count));
 let zero=0;for(let i=0;i<idx.length;i+=3){const a=new THREE.Vector3().fromBufferAttribute(g.attributes.position,idx[i]),b=new THREE.Vector3().fromBufferAttribute(g.attributes.position,idx[i+1]),c=new THREE.Vector3().fromBufferAttribute(g.attributes.position,idx[i+2]);if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-14)zero++;}assert.equal(zero,0);
 for(let j=0;j<3;j++){const extra=d.mode==='overlay'&&j===2?.076:.00002;assert(lo[j]>=-r.half[j]-extra&&hi[j]<=r.half[j]+extra,`${r.row} ${tier} outside ${j}`);}
 assert(!s.lamps.length&&!s.panes.length&&!s.boards.length&&!s.bills.length);
 return {id:d.id,title:d.title,row:r.row,tier,index:idx,attrs,receipt:{id:d.id,row:r.row,tier,triangles:idx.length/3,bounds:[lo,hi],maxExtent:r.half,zeroArea:zero,sha:createHash('sha256').update(JSON.stringify({idx,attrs})).digest('hex')}};
}
const usable=targets.filter(r=>!r.rejected);const exact=[];for(const r of usable)for(const tier of ['close','far']){exact.push(draw(r,tier));}
const reps=designs.flatMap(d=>{const r=usable.find(d.select);assert(r,d.id);return exact.filter(m=>m.row===r.row);});
const receipts=exact.map(m=>m.receipt), stock=usable.filter(r=>r.mode!=='overlay').length*12;
const counts=designs.map(d=>({id:d.id,title:d.title,rows:usable.filter(d.select).length,faceAreaM2:usable.filter(d.select).reduce((n,r)=>n+4*r.half[0]*r.half[1],0)}));
console.log('designs',counts,'rows',usable.length,'triangles stock',stock,'far',receipts.filter(r=>r.tier==='far').reduce((s,v)=>s+v.triangles,0));
writeFileSync(join(out,'native-models.json'),JSON.stringify({scans:SCANS.map(({id,mean})=>({id,mean})),native:reps}));
writeFileSync(join(out,'native-exact.json'),JSON.stringify({native:exact}));
writeFileSync(join(out,'placements.json'),JSON.stringify({source:'1ff66fe307719e5b73676a0d892389c37bbbfe28',releaseSHA256,counts,scope:'Existing native coarse rows within Riverside quay zone. 1–3 replace render-only non-pitch stock boxes in far lifecycle; 4–5 overlay source-holes-safe thin trim while existing pitch stock shader stays. No collision/near card mutation.',placements:usable,rejected:targets.filter(r=>r.rejected),receipt:receipts},null,2));
