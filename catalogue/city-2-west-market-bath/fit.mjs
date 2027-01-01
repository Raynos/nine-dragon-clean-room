import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
globalThis.window={location:{search:process.argv[4]??'?westBath=enamel'}};
const {fits}=await mod('src/zone/rooms/hands.ts');
const {bath}=await mod('src/zone/rooms/things-to-do.ts');
const {Shape}=await mod('src/look/parts/shape.ts');
const {dice}=await mod('src/look/stand/street.ts');
const {PerspectiveCamera,Vector3,Raycaster,Mesh,MeshBasicMaterial,DoubleSide,Object3D}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const material=new MeshBasicMaterial({side:DoubleSide});
const rows=[];
for(const [w,h] of [[1440,900],[874,402],[402,874]]) {
 const aspect=w/h,{back,fov}=fits(bath,aspect), target=new Vector3(...bath.to),base=new Vector3(...bath.from).sub(target);
 const r=bath.begins(dice(98119)), parts=new Map(Object.entries(bath.parts).map(([k,draw])=>{const sh=new Shape();draw(sh);return [k,new Mesh(sh.build(),material)];}));
 const sample={print:[[0,.002,0],[-.08,.002,-.051],[.08,.002,-.051],[-.08,.002,.051],[.08,.002,.051]]};
 const margins=Object.fromEntries(Object.keys(sample).map(k=>[k,Infinity]));
 let ticks=0,rays=0; const occluded=Object.fromEntries(Object.keys(sample).map(k=>[k,0]));
 let eye;
 while(!r.done && ticks<10000){
   const t=++ticks/60;
   r.tick(1/60,r.wise());r.shows(k=>parts.get(k),t); for(const o of parts.values())o.updateMatrixWorld();
   const q=(1-Math.min(1,t/.7))**3;
   eye=target.clone().addScaledVector(base,back).add(new Vector3(0,q*.25,q*.50));
   const camera=new PerspectiveCamera(fov,aspect,.05,100);camera.position.copy(eye);camera.lookAt(target);camera.updateMatrixWorld();
   for(const [k,points] of Object.entries(sample)){
     const o=[...parts].find(([n,v])=>n.startsWith("print ")&&v.visible)[1];
     for(const xyz of points){
       const p=new Vector3(...xyz).applyMatrix4(o.matrixWorld), d=p.clone().sub(eye), ndc=p.clone().project(camera);
       assert.ok(ndc.z>-1&&ndc.z<1);
       margins[k]=Math.min(margins[k],(1-Math.abs(ndc.x))*w/2,(1-Math.abs(ndc.y))*h/2);
       const rc=new Raycaster(eye,d.clone().normalize(),0,d.length()-0.00015);
       rays++; if(rc.intersectObjects([...parts].filter(([n])=>!n.startsWith("print ")).map(([,m])=>m)).length)occluded[k]++;
     }
   }
 }
 assert.ok(r.done);


 rows.push({w,h,eye:eye.toArray(),target:target.toArray(),fov,ticks,rays,occluded,margins:Object.fromEntries(Object.entries(margins).map(([k,v])=>[k,+v.toFixed(1)]))});
}
writeFileSync(process.argv[3],JSON.stringify({scope:'Pinhole projection and rays against other darkroom tray and tongs only, not live pixels/HUD or room obstructions',rows},null,2)+'\n');
console.log(rows);
