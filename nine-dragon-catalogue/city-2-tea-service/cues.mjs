import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
globalThis.window={location:{search:process.argv[4]??'?teaService=porcelain'}};
const {pours}=await mod('src/zone/rooms/things-to-do.ts');
const {fits}=await mod('src/zone/rooms/hands.ts');
const {Shape}=await mod('src/look/parts/shape.ts');
const {dice}=await mod('src/look/stand/street.ts');
const {PerspectiveCamera,Vector3,Raycaster,Mesh,MeshBasicMaterial,FrontSide}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const material=new MeshBasicMaterial({side:FrontSide});
const r=pours.begins(dice(98119));
const parts=new Map(Object.entries(pours.parts).map(([k,draw])=>{const s=new Shape();draw(s);return [k,new Mesh(s.build(),material)];}));
r.tick(1/60,r.wise());r.shows(k=>parts.get(k),1/60);
for(const p of parts.values())p.updateMatrixWorld();
const tray=parts.get('tray'),g=tray.geometry,idx=g.index.array,tints=g.attributes.aTint.array, pos=g.attributes.position;
const red=i=>tints[4*i]===70&&tints[4*i+1]===4&&tints[4*i+2]===3;
const centres=[];
for(let j=0;j<idx.length;j+=3)if([idx[j],idx[j+1],idx[j+2]].every(red)){
 const v=[idx[j],idx[j+1],idx[j+2]].map(i=>new Vector3().fromBufferAttribute(pos,i));
 const centre=v.reduce((a,b)=>a.add(b),new Vector3()).multiplyScalar(1/3);
 // Same three world cup centres and band y positions for original and newly visible inner surface.
 const cup=[-.14,0,.14].reduce((a,b)=>Math.abs(centre.x-a)<Math.abs(centre.x-b)?a:b);
 const radius=Math.hypot(centre.x-cup,centre.z);
 assert.ok(centre.y>=.0554&&centre.y<=.0576&&radius>.032&&radius<.037);
 centres.push({at:centre,inner:radius<.0345});
}
const checks=[];
for(const [w,h] of [[1440,900],[874,402],[402,874]]){
 const {back,fov}=fits(pours,w/h),target=new Vector3(...pours.to),base=new Vector3(...pours.from).sub(target),eye=target.clone().addScaledVector(base,back);
 const cam=new PerspectiveCamera(fov,w/h,.05,100);cam.position.copy(eye);cam.lookAt(target);cam.updateMatrixWorld();
 const rows={outer:{points:0,visible:0},inner:{points:0,visible:0}};
 for(const c of centres){
  const p=c.at.clone().applyMatrix4(tray.matrixWorld), ray=new Raycaster(eye,p.clone().sub(eye).normalize(),0,p.distanceTo(eye)+.001);
  const hit=ray.intersectObjects([...parts.values()].filter(m=>m.visible))[0];
  const v=rows[c.inner?'inner':'outer'];v.points++;
  if(hit&&hit.object===tray&&[hit.face.a,hit.face.b,hit.face.c].every(red))v.visible++;
 }
 checks.push({w,h,...rows});
}
writeFileSync(process.argv[3],JSON.stringify({scope:'First visible red-tint triangle on isolated starting-pose mesh; settled fitted lens, front-face culling, no room, GPU or HUD. Counts candidate triangle centroids, not pixels.',checks},null,2)+'\n');
console.log(checks);
