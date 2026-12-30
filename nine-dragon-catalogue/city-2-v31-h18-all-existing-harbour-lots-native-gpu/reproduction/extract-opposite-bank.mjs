import {root,commit,loaded} from './hooks.mjs';
import {pathToFileURL} from 'node:url';import {join} from 'node:path';import {writeFileSync} from 'node:fs';import {gzipSync} from 'node:zlib';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';
const {oppositeBank}=await import(pathToFileURL(join(root,'src/look/light/harbour.ts')));
const {float,vec3,vec4}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.tsl.js')));
const out=process.argv[3];
let tiers=[],lists=[];
for(const phone of [false,true]){
 const m=oppositeBank(vec3(.3,.8,.3),vec3(1,1,1),float(0),phone,false,float(0),vec4(0));
 const g=m.geometry,items={};
 for(const k of ['iHarbour','iPlot','iTurn','iEast','iWest'])items[k]=[...g.getAttribute(k).array];
 const rows=[];for(let i=0;i<g.instanceCount;i++){
  const a=items.iHarbour.slice(4*i,4*i+4),p=items.iPlot.slice(4*i,4*i+4),s=items.iTurn.slice(4*i,4*i+4)
  rows.push({index:i,center:a.slice(0,3),seed:a[3],size:p.slice(0,3),pier:p[3],turn:s.slice(0,2),velocity:s[2],part:s[3],east:items.iEast.slice(4*i,4*i+4),west:items.iWest.slice(4*i,4*i+4)});
 }
 const staticRows=rows.filter(x=>x.velocity===0&&x.part<=0);const lots=staticRows.filter(x=>x.pier>=-1&&x.center[1]-x.size[1]/2<.01&&x.size[1]>=10);const raised=staticRows.filter(x=>x.pier>=-1&&x.center[1]-x.size[1]/2>=.01);const hip=rows.filter(x=>Math.abs(x.part+.75)<.025);
 tiers.push({phone,instanceCount:g.instanceCount,trianglesPerInstance:g.index.count/3,geometryTrianglesPerTier:g.index.count/3*g.instanceCount,lotGroundTallAtLeast10m:lots.length,raisedStaticParts:raised.length,hipParts:hip.length,attributes:Object.fromEntries(Object.entries(items).map(([k,v])=>[k,v.length]))});
 lists.push({phone,rows,basePositions:[...g.getAttribute('position').array],baseNormals:[...g.getAttribute('normal').array],indices:[...g.index.array]});g.dispose();m.material.dispose();
}
const blobs={};for(const path of [...loaded].sort()){try{blobs[path]=execFileSync('git',['-C',root,'rev-parse','HEAD:'+path],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}catch{}}
const b=gzipSync(JSON.stringify(lists),{level:9});writeFileSync(join(out,'existing-opposite-bank-instanced-source.json.gz'),b);
writeFileSync(join(out,'source-receipt.json'),JSON.stringify({source:commit,scope:'Exact stock oppositeBank() CPU instanced geometry at tide 0, actual game render path pages/city/day.ts. These are already-existing non-playable distant lots and component parts, not the 8857 playable city blocks. No new shapes or gameplay. Static lot classification is heuristic from native attributes.',tiers,sourceBlobs:blobs,sha256:createHash('sha256').update(b).digest('hex')},null,2)+'\n');
console.log(tiers)
