import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
globalThis.window={location:{search:process.argv[4]??'?birdRadio=walnut'}};
const {fits}=await mod('src/zone/rooms/hands.ts');
const {tunes}=await mod('src/zone/rooms/more-to-do.ts');
const {Shape}=await mod('src/look/parts/shape.ts');
const {dice}=await mod('src/look/stand/street.ts');
const {PerspectiveCamera,Vector3,Raycaster,Mesh,MeshBasicMaterial,DoubleSide,Object3D}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const s=new Shape();tunes.parts.set(s);
const mesh=new Mesh(s.build(),new MeshBasicMaterial({side:DoubleSide}));
mesh.updateMatrixWorld();
const rows=[];
for(const [w,h] of [[1440,900],[874,402],[402,874]]) {
 const aspect=w/h,{back,fov}=fits(tunes,aspect), target=new Vector3(...tunes.to),base=new Vector3(...tunes.from).sub(target);
 const r=tunes.begins(dice(98119)), parts=new Map(Object.keys(tunes.parts).map(k=>[k,new Object3D()]));
 const sample={
   needle:[[0,.004,.003],[0,.033,.003],[0,.062,.003]],
   knob:[[0,.021,.0275]], eye:[[-.011,.0055,0],[.011,-.0055,0]]
 };
 const margins=Object.fromEntries(Object.keys(sample).map(k=>[k,Infinity]));
 let ticks=0,rays=0,occluded=0;
 let eye;
 while(!r.done && ticks<3600){
   const t=++ticks/60;
   r.tick(1/60,r.wise());r.shows(k=>parts.get(k),t);
   const q=(1-Math.min(1,t/.7))**3;
   eye=target.clone().addScaledVector(base,back).add(new Vector3(0,q*.25,q*.50));
   const camera=new PerspectiveCamera(fov,aspect,.05,100);camera.position.copy(eye);camera.lookAt(target);camera.updateMatrixWorld();
   for(const [k,points] of Object.entries(sample)){
     const o=parts.get(k);o.updateMatrixWorld();
     for(const xyz of points){
       const p=new Vector3(...xyz).applyMatrix4(o.matrixWorld), d=p.clone().sub(eye), ndc=p.clone().project(camera);
       assert.ok(ndc.z>-1&&ndc.z<1);
       margins[k]=Math.min(margins[k],(1-Math.abs(ndc.x))*w/2,(1-Math.abs(ndc.y))*h/2);
       const rc=new Raycaster(eye,d.clone().normalize(),0,d.length()-0.00015);
       rays++; if(rc.intersectObject(mesh).length)occluded++;
     }
   }
 }
 assert.ok(r.done);
 if(window.location.search.endsWith('walnut')){assert.equal(occluded,0);assert.ok(Math.min(...Object.values(margins))>16);}
 rows.push({w,h,eye:eye.toArray(),target:target.toArray(),fov,ticks,rays,occluded,margins:Object.fromEntries(Object.entries(margins).map(([k,v])=>[k,+v.toFixed(1)]))});
}
writeFileSync(process.argv[3],JSON.stringify({scope:'Pinhole projection and rays against radio case only, not live pixels/HUD or room obstructions',rows},null,2)+'\n');
console.log(rows);
