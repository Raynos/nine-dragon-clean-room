import assert from 'node:assert/strict';
import {compare} from './compare-captures.mjs';
const id='zone/hanging-village', settings={mode:'coarse-only',shots:[id]}, empty={in:0,broken:0};
const original={id,view:'d',position:{x:7,y:9,z:5},projection:[1,2,3],query:{fronts:null,clock:null,gl:null},
 readiness:[],held:[],resident:['north'],farCells:{missing:0},fronts:{busy:false,probe:
 {mode:'stock',phone:false,pending:0,queued:0,next:false,flatFallback:0,fine:{in:2,broken:0},coarse:empty,rock:empty}}};
const variant=structuredClone(original);
variant.query.fronts=variant.fronts.probe.mode='coarse-only';variant.fronts.probe.fine.in=0;
assert.equal(compare([original],[variant],settings).results.length,1);
for(const mutate of [
 q=>{q.readiness=['fronts worker'];},q=>{q.fronts.probe.flatFallback=1;},q=>{q.position.x+=.1;},
 q=>{q.held=['north'];},q=>{q.query.gl='1';},q=>{q.fronts.probe.fine.in=1;},
 q=>{q.farCells.missing=1;},q=>{q.fronts.probe=null;},q=>{q.query.fronts='far';}
]){ const b=structuredClone(variant);mutate(b);assert.throws(()=>compare([original],[b],settings)); }
assert.throws(()=>compare([original],[variant,variant],settings));
console.log('PASS: accepts complete matched control; rejects 10 mismatches.');
