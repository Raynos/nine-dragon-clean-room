import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const get=d=>JSON.parse(readFileSync(d+'/report.json','utf8'));
const [a,b,replay,stack]=process.argv.slice(2).map(get);
assert.deepEqual(a.rooms,b.rooms);
assert.deepEqual(b,replay);
assert.deepEqual(b.rooms,stack.rooms);
assert.equal(a.fixtures.length,b.fixtures.length);
assert.equal(b.fixtures.length,stack.fixtures.length);
const clinic=new Set(['rope-burn','black-eyes']), changed=[], other={};
for(let i=0;i<a.fixtures.length;i++){
  const {hashes:ha,...qa}=a.fixtures[i],{hashes:hb,...qb}=b.fixtures[i],{hashes:hc,...qc}=stack.fixtures[i];
  assert.deepEqual(qa,qb);assert.deepEqual(qb,qc);
  if(ha!==hb){
    assert.ok(clinic.has(qb.room)&&[13,15].includes(qb.slot));
    assert.equal(hb,hc);
    const key=q=>q.room===qb.room&&q.slot===qb.slot;
    changed.push({room:qb.room,slot:qb.slot,from:a.geometry.find(key).triangles,to:b.geometry.find(key).triangles,footprint:qb.size});
  }else if(hb!==hc){
    assert.ok(['fish on ice','serving counter','shelves of televisions'].includes(qb.look));
    other[qb.look]=(other[qb.look]??0)+1;
  }
}
assert.equal(changed.length,4);
assert.deepEqual(other,{'fish on ice':5,'serving counter':1,'shelves of televisions':5});
assert.equal(a.nativeRoomGeometry.fixed,b.nativeRoomGeometry.fixed);
assert.equal(a.nativeRoomGeometry.phoneFixed,b.nativeRoomGeometry.phoneFixed);
assert.deepEqual(b.nativeRoomGeometry,stack.nativeRoomGeometry);
console.log(JSON.stringify({main:a.commit,changed,previousRefitsInStack:other,otherFixtureDrawsUnchanged:a.fixtures.length-changed.length,unchangedRoomRecords:a.rooms.length,ropeBurn:{stock:a.nativeRoomGeometry,refit:b.nativeRoomGeometry}},null,2));
