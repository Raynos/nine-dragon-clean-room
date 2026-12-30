import {root,commit,loaded} from './hooks.mjs';
import {pathToFileURL} from 'node:url';import {join} from 'node:path';import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';
const mod=p=>import(pathToFileURL(join(root,p))),{unpackCity,isPacked}=await mod('src/page/city-pack.ts'),{CARDS,inside}=await mod('src/zone/city/district.ts'),{carve,raise}=await mod('src/zone/city/undress.ts');
const [_,__,___,file,reg,ledger,out]=process.argv;
const bytes=gunzipSync(readFileSync(file)),data=isPacked(bytes)?unpackCity(new Uint8Array(bytes)):JSON.parse(bytes.toString());const raw=new Map(data.city.pieces.map(p=>[String(p.id),p]));
const stock=JSON.parse(gunzipSync(readFileSync(reg))),active=JSON.parse(gunzipSync(readFileSync(ledger))),activeMap=new Map(active.pieces.map(p=>[String(p.piece),p]));
const byParent=new Map();for(const p of active.pieces){const id=String(p.piece),parent=id.split('.')[0];if(id===parent)continue;const a=byParent.get(parent)??[];a.push(id);byParent.set(parent,a)}
const records=[],counts={},missingDescendants=[];
for(const h of stock){const id=String(h[0]);if(activeMap.has(id)){counts['active-original-id']=(counts['active-original-id']??0)+1;continue;}
 const p=raw.get(id);assert(p,'missing raw original '+id);const a=p.yaw*Math.PI/180,u=Math.abs(Math.cos(a)),v=Math.abs(Math.sin(a));const box={x:p.c[0],y:p.c[1],z:p.c[2],hx:(p.size[0]*u+p.size[2]*v)/2,hy:p.size[1]/2,hz:(p.size[0]*v+p.size[2]*u)/2};
 const gone=CARDS.filter(c=>c.gone?.some(b=>inside(box,b))).map(c=>c.id);
 let carvedBy=[],raisedBy=[],parts=[];
 if(!gone.length){const cuts=CARDS.flatMap(c=>(c.carved??[]).map(b=>({card:c.id,b}))),raised=CARDS.flatMap(c=>(c.raised??[]).map(r=>({card:c.id,...r})));
 const add=(piece,start)=>{if((piece.shape==='box'||piece.shape==='homes')&&!piece.steps&&!piece.ends){const x=piece.c[0],z=piece.c[2],reach=Math.max(piece.size[0],piece.size[2])+1;if(!start)for(const q of raised){if(Math.abs(q.at.x-x)<=reach&&Math.abs(q.at.z-z)<=reach){const after=raise(piece,q.at,q.to);if(after!==piece)raisedBy.push(q.card);piece=after}}
 for(let i=start;i<cuts.length;i++){const {card,b}=cuts[i];if(b.min.x<x-reach||b.max.x>x+reach||b.min.z<z-reach||b.max.z>z+reach)continue;const children=carve(piece,b);if(!children)continue;carvedBy.push(card);for(const c of children)add(c,i+1);return}}
 parts.push(piece)};add(p,0)}
 const descendants=parts.map(x=>String(x.id)).filter(x=>x!==id),targetedDescendants=descendants.filter(x=>activeMap.has(x)),newDescendants=descendants.filter(x=>!activeMap.has(x));missingDescendants.push(...newDescendants);
 const status=gone.length?'district-gone-original':carvedBy.length?(descendants.length?'carved-parent-replaced-by-fragments':'fully-carved-original'):'unexplained-original-not-in-ledger';
 counts[status]=(counts[status]??0)+1;records.push({id,group:h[1],location:h[6],status,gone,carvedBy:[...new Set(carvedBy)],raisedBy:[...new Set(raisedBy)],descendants,targetedDescendants,newDescendants,sourceCenter:p.c,sourceSize:p.size,sourceYaw:p.yaw});
}
const report={sourcePin:commit,rawHousingIDs:stock.length,counts,rows:records,activeCarvedDescendantsNotInCurrentLedger:[...new Set(missingDescendants)],scope:'Exact native gone/raise/carve card rules replay for stock housing parent IDs absent from current native source target ledger. Does not count removed originals as pending remaster. Derived children require current native source rejoin before treatment.'};
writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,rows:undefined},null,2));
