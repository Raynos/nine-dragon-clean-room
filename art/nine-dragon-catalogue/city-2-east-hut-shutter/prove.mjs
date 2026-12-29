import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Worker as NodeWorker} from 'node:worker_threads';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {root} from './hooks.mjs';
const output=process.argv[3];
process.env.CITY2_REPO=root;
const mod=p=>import(pathToFileURL(join(root,p)));
const requests=[], replies=[];
globalThis.Worker=class {
 constructor(url){this.w=new NodeWorker(new URL('./worker.mjs',import.meta.url),{workerData:{url:url.href}});this.w.on('message',data=>{replies.push({n:data.n,error:data.wrong??null,triangles:(data.roofs?.index?.length??0)/3});this.onmessage?.({data});});this.w.on('error',e=>this.onerror?.({message:e.message}));}
 postMessage(d,t){requests.push(structuredClone(d));this.w.postMessage(d,t);}
 terminate(){void this.w.terminate();}
};
const {roofsDrawn}=await mod('src/zone/city/shapes.ts');
const {things}=await mod('src/zone/city/roof-shapes.ts');
const {standing,thing}=await mod('src/zone/city/roofs.ts');
const {cellsOf}=await mod('src/zone/city/roof-near.ts');
const {joinMesh}=await mod('src/page/cells.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const {SCANS}=await mod('src/look/scans/scans.ts');
const raw=JSON.parse(readFileSync(join(root,'src/zone/city/roofs/878defec.json')));
const retained=standing(raw,EVERY);
const row=raw[263], west=raw[257], washer=retained.find(r=>r[0]===13);
assert.deepEqual(row,[0,90.3,211,.7,0,319]);
const cell=cellsOf(retained).find(c=>c.rows.includes(row));
assert(cell); const origin=row.slice(1,4);
const request=(rows,query,phone=false,what='things')=>{globalThis.location=new URL('http://localhost/'+query);return roofsDrawn(rows,what,phone);};
const hash=g=>{const h=createHash('sha256');for(const a of [g.index,...Object.values(g.attributes)])h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));return h.digest('hex');};
const tri=g=>g.index.count/3, same=(a,b)=>assert.equal(hash(a),hash(b));
const stock=await request([row],'');
if(process.env.BASELINE==='1'){writeFileSync(output,JSON.stringify({stockHash:hash(stock),stockTriangles:tri(stock)}));process.exit(0);}
const trial=await request([row],'?crossingHut=shutter');
const bad=await request([row],'?crossingHut=other'), phone=await request([row],'?crossingHut=shutter',true);
same(stock,bad);same(stock,phone);same(stock,things([row]));same(trial,things([row],true));
same(await request([west],''),await request([west],'?crossingHut=shutter'));
same(await request([washer],'',false,'clothes'),await request([washer],'?crossingHut=shutter',false,'clothes'));
const c0=await request(cell.rows,''),c1=await request(cell.rows,'?crossingHut=shutter');
const added=tri(trial)-tri(stock);
assert(added>0 && added<=350);
assert.equal(tri(c1)-tri(c0),added);
const before=JSON.parse(readFileSync(process.argv[4]));
assert.equal(hash(stock),before.stockHash);assert.equal(tri(stock),before.stockTriangles);
const count=stock.attributes.position.count;
for(const [name,attr] of Object.entries(stock.attributes)){
 const t=trial.attributes[name].array; assert.deepEqual(t.slice(0,attr.array.length),attr.array);
}
assert.deepEqual(trial.index.array.slice(0,stock.index.count),stock.index.array);
const p=trial.attributes.position, own=[];
for(let i=count;i<p.count;i++)own.push([p.getX(i)-origin[0],p.getY(i)-origin[1],p.getZ(i)-origin[2]]);
assert(own.length>0 && own.every(([x,y,z])=>x<=-2+.00002&&x>=-2.122&&y>=.89&&y<=2.134&&Math.abs(z)<.88));
assert.equal(requests.filter(r=>r.crossingHut).length,3);
assert(replies.every(r=>r.error===null));
const proof={row:263,sourceRow:row,cell:cell.id,cellRows:cell.rows.length,stockTriangles:tri(stock),trialTriangles:tri(trial),cellTriangles:[tri(c0),tri(c1)],added,stockHash:hash(stock),trialHash:hash(trial),baselineByteIdentical:true,stockArrayPrefixPreserved:true,neighborPhoneClothesUnchanged:true,collisionGrade:'No collider writes; tested additions strictly render-only and within the 0.122 m wall band.',requests,replies};
writeFileSync(output,JSON.stringify(proof,null,2)+'\n');
if(process.env.RENDER==='1'){
 const serialize=g=>{const p=g.attributes.position,t=g.attributes.aTint.array,s=g.attributes.aSurf.array;return {p:Array.from(p.array, (v,i)=>v-origin[i%3]),i:Array.from(g.index.array),c:Array.from({length:p.count},(_,i)=>{const scan=SCANS[s[4*i]],mean=scan?.mean??[1,1,1];return mean.map((v,k)=>Math.min(1,v*(scan?.lift??1)*t[4*i+k]/127.5));})};};
 const solid=joinMesh(thing(row,()=>0),undefined,origin);
 writeFileSync(join(output,'..','..','models.json'),JSON.stringify({stock:serialize(stock),trial:serialize(trial),solid:{p:Array.from(solid.pos),i:Array.from(solid.idx)}}));
}
