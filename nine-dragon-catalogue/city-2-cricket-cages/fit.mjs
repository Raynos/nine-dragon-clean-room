import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
globalThis.window={location:{search:''}};
const {fits}=await mod('src/zone/rooms/hands.ts'),{crickets,}=await mod('src/zone/rooms/things-to-do.ts'),{Shape}=await mod('src/look/parts/shape.ts'),{dice}=await mod('src/look/stand/street.ts');
const {PerspectiveCamera,Vector3,Raycaster,Mesh,MeshBasicMaterial,DoubleSide}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const material=new MeshBasicMaterial({side:DoubleSide});
const rows=[];
const geometries=q=>{window.location.search=q;return Object.fromEntries(Object.entries(crickets.parts).map(([k,draw])=>{const s=new Shape();draw(s);return [k,s.build()];}));};
const stock=geometries(''),newG=geometries('?cricketCages=bamboo');
for(const [w,h] of [[1440,900],[874,402],[402,874]]) {
 const aspect=w/h,{back,fov}=fits(crickets,aspect),target=new Vector3(...crickets.to),base=new Vector3(...crickets.from).sub(target);
 let rays=0,changed=0,blockedNew=0,oldClear=0,worst=Infinity,ticks=0,eye;
 for (const seed of [98119,33,813]) {
 const r=crickets.begins(dice(seed)), parts=new Map(Object.entries(stock).map(([k,g])=>[k,new Mesh(g,material)]));
 for(let frame=0;!r.done&&frame<10000;frame++){
   const t=(frame+1)/60; ticks++;r.tick(1/60,r.wise());r.shows(k=>parts.get(k),t);
   for(const o of parts.values())o.updateMatrixWorld();
   const q=(1-Math.min(1,t/.7))**3;eye=target.clone().addScaledVector(base,back).add(new Vector3(0,q*.25,q*.50));
   const camera=new PerspectiveCamera(fov,aspect,.05,100);camera.position.copy(eye);camera.lookAt(target);camera.updateMatrixWorld();
   for(const [k,o] of parts){
     for(const xyz of [[-.014,.02,.01],[.004,.023,.006],[.012,.02,.004],[0,.027,.009],[.027,.034,.009]]){
       const p=new Vector3(...xyz).applyMatrix4(o.matrixWorld),d=p.clone().sub(eye),ndc=p.clone().project(camera);
       worst=Math.min(worst,(1-Math.abs(ndc.x))*w/2,(1-Math.abs(ndc.y))*h/2);const rc=new Raycaster(eye,d.clone().normalize(),0,d.length()-0.00015);
       const hit=g=>{for(const [k,m] of parts)m.geometry=g[k];return rc.intersectObjects([...parts.values()]).length>0;};
       const s=hit(stock),n=hit(newG);rays++;if(!s)oldClear++;if(s!==n)changed++;if(!s&&n)blockedNew++;
     }
   }
 }
 assert.ok(r.done);
 }
 rows.push({w,h,eye:eye.toArray(),target:target.toArray(),fov,ticks,rays,oldClear,changed,blockedNew,minimumCreatureMarginPx:worst});
}
writeFileSync(process.argv[3],JSON.stringify({scope:'CPU rays to five creature points per cage, native visible states and fitted pinhole camera, not live shader or HUD.',rows},null,2)+'\n');console.log(rows);
