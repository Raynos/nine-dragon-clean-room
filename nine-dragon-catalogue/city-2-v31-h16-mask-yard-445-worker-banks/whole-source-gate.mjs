import {cells,city,nativeInfo,showsFar,THIN_PHONE} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';import {join} from 'node:path';
const [p]=process.argv.slice(4),q=JSON.parse(gunzipSync(readFileSync(join(p,'source-owner-queue.json.gz'))));
const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;const same=(a,b)=>JSON.stringify(canon(a??null))===JSON.stringify(canon(b??null));
const by=new Map(q.map(r=>[String(r.piece),r]));assert.equal(by.size,q.length);
const got=new Map(),other=[],held=new Set();
for(const c of cells.ids)for(const b of cells.solid(c).boxes){
 const owner=city.city.pieces[b.piece];if(!owner||!by.has(String(owner.id)))continue;
 const r=by.get(String(owner.id)),exact=r.cell===c&&r.row===b.nth&&r.pieceIndex===b.piece&&same(r.center,[b.x,b.y,b.z])&&same(r.half,[b.hx,b.hy,b.hz])&&same(r.rot,b.rot)&&same(r.paint,b.paint)&&same(r.was,b.was);
 const active=!b.was&&!b.near&&!b.inside&&!b.hull&&!b.since;const far=showsFar(b),phone=showsFar(b,THIN_PHONE);
 if(exact){if(!(active&&far&&phone))console.log('selected variant flags',String(owner.id),{active,far,phone,was:b.was,near:b.near,hull:b.hull,inside:b.inside,since:b.since});assert(active&&far&&phone);got.set(owner.id,1);continue;}
 if(active&&far){other.push({piece:owner.id,cell:c,row:b.nth,pieceIndex:b.piece,far,phone});held.add(String(owner.id));}
}
assert.equal(got.size,q.length);
writeFileSync(join(p,'whole-source-gate.json'),JSON.stringify({source:nativeInfo,selectedOwners:q.length,wholeOwnersExact:q.length-held.size,otherActiveFarSourceFragments:other,holdStablePieces:[...held],scope:'Independently check every selected stable source ID has no unselected active FAR physical fragment; hold whole owner if it cannot be consistently treated.'},null,2)+'\n');
console.log({selected:q.length,held:held.size,other:other.length})
