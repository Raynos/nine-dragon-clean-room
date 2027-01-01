import {root,commit,loaded} from './hooks.mjs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const controls='docs/night/galleries/controls.csv';
const raw=execFileSync('git',['-C',root,'show',commit+':'+controls]);const lines=raw.toString().trim().split('\n');const cols=lines.shift().split(',');
const rows=lines.map((line,i)=>Object.fromEntries(cols.map((n,k)=>[n,line.split(',')[k]]).concat([['sourceLine',i+2]])));
const out=[];
for(const [view,dt] of [['wide',4],['wide',7],['touch',14]]){
 const candidates=rows.filter(r=>r.view===view),start=Number(candidates[0].simulation_s);
 const row=candidates.reduce((a,b)=>Math.abs(Number(a.simulation_s)-start-dt)<=Math.abs(Number(b.simulation_s)-start-dt)?a:b);
 const eye=[row.eye_x,row.eye_y,row.eye_z].map(Number),q=[row.qx,row.qy,row.qz,row.qw].map(Number);
 const Q=new THREE.Quaternion(...q).normalize(),up=new THREE.Vector3(0,1,0).applyQuaternion(Q),direction=new THREE.Vector3(0,0,-1).applyQuaternion(Q);
 const target=new THREE.Vector3(...eye).addScaledVector(direction,20).toArray(),feet={x:+row.x,y:+row.y,z:+row.z};
 out.push({id:`trace/${view}-plus${dt}s`,kind:'actual recorded game camera trace pose, rounded in published controls.csv; stock source reprojected, not exact archive still or live recreation',eyes:eye,target,up:up.toArray(),quaternion:Q.toArray(),feet,fov:+row.fov,phone:view==='touch',sourcePath:controls,sourceGitBlob:execFileSync('git',['-C',root,'rev-parse',commit+':'+controls],{encoding:'utf8'}).trim(),sourceSHA256:createHash('sha256').update(raw).digest('hex'),sourceLine:row.sourceLine,simulationSeconds:+row.simulation_s,secondsFromFirstTraceSample:+row.simulation_s-start,row});
}
writeFileSync(process.argv[3],JSON.stringify(out,null,2)+'\n');console.log(out.map(x=>({id:x.id,eyes:x.eyes,target:x.target,up:x.up,seconds:x.simulationSeconds,sourceLine:x.sourceLine})));
