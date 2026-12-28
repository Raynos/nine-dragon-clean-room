import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const read=(p)=>JSON.parse(readFileSync(join(p,'fixture.json'),'utf8'));
const compare=({variant,lines,...rest})=>rest;
const a=read(process.argv[2]??'baseline'), b=read(process.argv[3]??'after'), c=read(process.argv[4]??'replay');
assert.equal(a.variant,'original');
assert.equal(b.variant,'refit');
assert.deepEqual(compare(a),compare(b));
assert.deepEqual(b,c);
assert.deepEqual(b.faults,[]);
for(const [j,l] of b.lines.entries()){
 assert.equal(l.slot,a.lines[j].slot);
 assert.deepEqual(l.world,a.lines[j].world);
 assert.notEqual(l.sha256,a.lines[j].sha256);
}
assert.ok(b.lines.reduce((sum,l)=>sum+l.triangles,0)<15000,'two-line triangle ceiling');
console.log('PASS: stable replay, unchanged room card and fixture transforms, only target meshes changed.');
