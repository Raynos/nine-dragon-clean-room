import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const r=v=>JSON.parse(readFileSync('batch-'+v+'.json'));
const stock=r('stock'), off=r('off'), on=r('on');
assert.deepEqual(stock,off);
assert.equal(stock.rows.length,701);assert.equal(on.rows.length,701);
const cats=on.rows.filter(x=>x.trial);
assert.deepEqual(cats.map(x=>[x.id,...x.m.slice(12,15),...x.counts]),[
 ['bed-home-b',-86.809107,159.42,-105.59316,462,10],
 ['bed-curtain-half',-85.729272,160.23,-105.574311,520,28]
]);
for(let i=0;i<701;i++){
 const a=stock.rows[i],b=on.rows[i];
 if(!b.trial)assert.deepEqual(a,b);
 else{
   assert.deepEqual(a.m,b.m);assert.equal(a.id,b.id);
   assert.equal(a.counts[1],b.counts[1]);assert.equal(a.light,b.light);
   assert.notEqual(a.full,b.full);
 }
}
assert.equal(stock.batch.length,6);assert.equal(on.batch.length,6);
const batches=stock.batch.map((a,i)=>{
 const b=on.batch[i];
 assert.deepEqual({...a,full:b.full},b);
 assert.equal(b.full-a.full,a.name==='coffin row high 0'?604:0);
 return {name:a.name,nearBefore:a.full,nearTrial:b.full,farTriangles:a.light,farUnchanged:true};
});
const allCurtains=stock.rows.filter(x=>/^bed-curtain(-half|-indigo)?$/.test(x.id));
assert.equal(allCurtains.length,62);
assert.equal(allCurtains.filter(x=>x.counts[1]===28).length,49);
assert.equal(allCurtains.filter(x=>x.counts[1]===34).length,13);
const verification={source:'049726043ac62e634b1e81867733ae8253763554',stockEqualsUnflagged:true,packedRackDraws:701,unchangedPackedRackDraws:699,changedCloseDraws:cats.map(x=>({name:x.id,origin:x.m.slice(12,15),closeTrial:x.counts[0],farStockAndTrial:x.counts[1]})),batches,packedCurtains:62,withAutomaticFarForm:49,fixedCloseRequests:13,scope:'source runtime mesh build in Node; unrelated market stubbed; no live rendering, lighting or performance test'};
writeFileSync('verification.json',JSON.stringify(verification,null,2)+'\n');
console.log('701 real rack draws, exactly 2 close changes, 6 same batch names and far streams; stock off exact.');
