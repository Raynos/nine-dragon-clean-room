import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const {fits}=await mod('src/zone/rooms/hands.ts');
const {stitches}=await mod('src/zone/rooms/more-to-do.ts');
const {PerspectiveCamera,Vector3}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const features={
 previous:{spool:[[.1035,.173,-.0555],[.1285,.196,-.0305]],wheel:[[.184,.116,-.082],[.199,.190,-.008]]},
 revised:{spool:[[.064,.131,-.022],[.086,.153,.007]],wheel:[[.1136,.0766,-.018],[.1724,.1354,.020]]},
};
const rows=[];
for(const [w,h] of [[1440,900],[874,402],[402,874]]) {
 const aspect=w/h,{back,fov}=fits(stitches,aspect);
 const to=new Vector3(...stitches.to),base=new Vector3(...stitches.from).sub(to);
 for(const t of [0,.2,.4,.7]) {
  const q=(1-Math.min(1,t/.7))**3, eye=to.clone().addScaledVector(base,back).add(new Vector3(0,q*.25,q*.50));
  const camera=new PerspectiveCamera(fov,aspect,.05,100);
  camera.position.copy(eye);camera.lookAt(to);camera.updateMatrixWorld();
  for(const [variant,groups] of Object.entries(features)) for(const [detail,[a,b]] of Object.entries(groups)){
   const all=[];
   for(const x of [a[0],b[0]])for(const y of [a[1],b[1]])for(const z of [a[2],b[2]]){
    const p=new Vector3(x,y,z).project(camera);all.push([(p.x+1)*w/2,(1-p.y)*h/2,p.z]);
   }
   const x=all.map(p=>p[0]),y=all.map(p=>p[1]);
   const bounds=[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)].map(n=>+n.toFixed(2));
   const margin=+Math.min(bounds[0],bounds[1],w-bounds[2],h-bounds[3]).toFixed(2);
   if(variant==='revised')assert.ok(margin>=8&&all.every(p=>p[2]>=-1&&p[2]<=1),JSON.stringify({w,h,t,detail,bounds,margin}));
   rows.push({variant,detail,w,h,t,eye:eye.toArray(),target:to.toArray(),fov,back,bounds,margin});
  }
 }
}
assert.ok(rows.some(p=>p.variant==='previous'&&p.margin<0));
writeFileSync(process.argv[3],JSON.stringify({scope:'Pinhole projection of conservative feature boxes; not visibility behind other objects, HUD, or GPU',features,rows},null,2)+'\n');
console.log(rows.filter(p=>p.t===.7).map(({variant,detail,w,margin})=>({variant,detail,w,margin})));
