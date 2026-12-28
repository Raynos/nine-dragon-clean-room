import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const read=p=>JSON.parse(readFileSync(join(p,'report.json'),'utf8'));
const [a,b,c]=process.argv.slice(2).map(read);
assert.equal(a.mode,'original');assert.equal(b.mode,'refit');
assert.equal(a.commit,b.commit);
assert.equal(a.phoneRing,b.phoneRing);
assert.deepEqual(a.rooms,b.rooms);
assert.deepEqual(b,c);
assert.equal(a.fixtures.length,b.fixtures.length);
const active=new Set(b.geometry.map(g=>g.room));
let changed=0;
for(const [i,p] of a.fixtures.entries()){
 const {hashes:prev,...old}=p,{hashes:now,...next}=b.fixtures[i];
 assert.deepEqual(old,next);
 if(p.district==='dragon-gate' && p.slot===1 && active.has(p.room)){assert.notEqual(prev,now);changed++;}
 else assert.equal(prev,now,p.district+' / '+p.room+' / '+p.slot);
}
assert.equal(changed,1);
assert.equal(a.nativeRoomGeometry.fixed,b.nativeRoomGeometry.fixed);
assert.equal(b.nativeRoomGeometry.near-a.nativeRoomGeometry.near,b.geometry.at(-1).triangles-a.geometry.at(-1).triangles);
console.log(JSON.stringify({source:b.commit,changed,unchanged:a.fixtures.length-changed,unchangedRoomRecords:a.rooms.length,phoneRing:b.phoneRing, fishBuy:b.rooms.find(r=>r.line.id==='black-eyes beside 1').uses,
  baseline:a.geometry,refit:b.geometry,representativeNativeRoomGeometry:{before:a.nativeRoomGeometry,after:b.nativeRoomGeometry}},null,2));
