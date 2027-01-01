import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
const plan=JSON.parse(readFileSync(process.argv[2],'utf8'));
assert.equal(plan.jobs.length,9);
const receipts=new Map();
for(const j of plan.jobs){
 const r=JSON.parse(readFileSync(join(j.out,'receipt.json'),'utf8'));
 assert.ok(r.webgpu&&r.camera?.projection?.length===16,j.out+' is not a positive renderer control');
 assert.equal(r.phone,j.family==='phone-street',j.out+' wrong tier');
 assert.ok(r.fronts&&!r.fronts.busy&&r.pending.length===0,j.out+' city or fronts unsettled');
 assert.ok(r.notes.every(n=>!String(n).includes('not all of it stood')),j.out+' staging timed out');
 assert.ok(statSync(join(j.out,j.id+'.jpg')).size>10000,j.out+' missing capture');
 for(const k of ['made','fronts','marketHousing'])assert.equal(r.query[k],new URLSearchParams(j.query).get(k)??undefined,j.out+' wrong query');
 receipts.set(j.family+'/'+j.v+'/'+j.arm,r);
}
for(const tag of ['phone-street/p','phone-street/l','night-market/d']){
 const [a,b,c]=['A1','A2','B'].map(k=>receipts.get(tag+'/'+k));
 for(const r of [b,c])for(const k of ['camera','residents','held','device'])assert.deepEqual(r[k],a[k],tag+' mismatch '+k);
 if(tag.startsWith('phone-street')){
   assert.ok(a.fronts.near>0&&b.fronts.near>0,tag+' stock view has no detailed fronts: choose a closer reference camera');
   assert.equal(c.fronts.near,0,tag+' flat baseline still shows detailed fronts');
 } else assert.deepEqual(c.fronts,a.fronts,tag+' front tiers changed in the material-only test');
}
console.log('Matched renderer, camera, resident sets and expected façade tiers for all nine captures. Inspect actual pixels and verify common build/save before adoption.');
