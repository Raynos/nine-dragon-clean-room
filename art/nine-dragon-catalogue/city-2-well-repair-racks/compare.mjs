import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const get=d=>JSON.parse(readFileSync(d+'/report.json','utf8'));
const [stock,refit,replay,combined]=process.argv.slice(2).map(get);
assert.deepEqual(stock.rooms,refit.rooms);
assert.deepEqual(refit,replay);
assert.deepEqual(refit.rooms,combined.rooms);
assert.equal(refit.fixtures.length,stock.fixtures.length);
const changes=[];
for(let i=0;i<stock.fixtures.length;i++) {
  const a=stock.fixtures[i],b=refit.fixtures[i],c=combined.fixtures[i];
  const {hashes:ha,...ra}=a,{hashes:hb,...rb}=b,{hashes:hc,...rc}=c;
  assert.deepEqual(ra,rb); assert.deepEqual(rb,rc);
  if(ha!==hb){
    assert.equal(rb.look,'shelves of televisions');
    assert.equal(rb.district,'the-well');
    assert.equal(hc,hb);
    const volume=(r)=>r.geometry.find(x=>x.room===rb.room&&x.slot===rb.slot);
    changes.push({room:rb.room,slot:rb.slot,width:rb.size[0],height:rb.size[2],before:volume(stock).triangles,after:volume(refit).triangles});
  }
}
assert.equal(changes.length,5);
assert.equal(new Set(changes.map(c=>c.room)).size,4);
let stackedFish=0;
for(let i=0;i<refit.fixtures.length;i++){
 const a=refit.fixtures[i], b=combined.fixtures[i];
 if(a.hashes!==b.hashes){assert.equal(a.look,'fish on ice');stackedFish++;}
}
assert.equal(stackedFish,5);
assert.equal(refit.nativeRoomGeometry.fixed,stock.nativeRoomGeometry.fixed);
assert.equal(refit.nativeRoomGeometry.phoneFixed,stock.nativeRoomGeometry.phoneFixed);
assert.deepEqual(refit.nativeRoomGeometry,combined.nativeRoomGeometry);
console.log(JSON.stringify({main:stock.commit,changed:changes,untouchedFixtureDraws:stock.fixtures.length-changes.length,untouchedRoomRecords:stock.rooms.length,
  stackedFish, representativeRoom:{stock:stock.nativeRoomGeometry,refit:refit.nativeRoomGeometry}},null,2));
