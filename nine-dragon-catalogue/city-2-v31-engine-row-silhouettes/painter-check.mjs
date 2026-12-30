// Does another stock painter already draw these measured parts from afar?
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {root} from './hooks.mjs';
const {kindOfPiece,OWNERS}=await import(pathToFileURL(join(root,'src/page/kinds.ts')));
const s=JSON.parse(gunzipSync(readFileSync(process.argv[3]))),rows=s.context.filter(b=>['2556','2557','2558','2559','2560'].includes(String(b.of))),counts={};
for(const b of rows){const k=kindOfPiece(b);counts[k]=(counts[k]??0)+1;}
assert.deepEqual(Object.keys(counts).sort(),['girder','wall']);assert.equal(counts.girder,20);assert.equal(counts.wall,25);
const list=execFileSync('git',['-C',root,'ls-tree','-r','--name-only','HEAD','src/zone/city/painters'],{encoding:'utf8'}).trim().split('\n').filter(x=>x.endsWith('.ts'));
const regs=list.map(p=>({file:p,text:execFileSync('git',['-C',root,'show','HEAD:'+p],{encoding:'utf8'}).split('export default paints(').at(-1)}));
const anyFar=regs.filter(r=>/^\{[\s\S]*?\bfar:\s*true\b/.test(r.text)&&r.text.includes('kinds:'));
writeFileSync(process.argv[4],JSON.stringify({ownerRows:rows.length,kinds:counts,kindOwners:{girder:OWNERS.girder,wall:OWNERS.wall},surfacePainter:regs.find(r=>r.file.endsWith('/surfaces.ts'))?.text.slice(0,300),explicitFarPainterDeclarations:anyFar.map(x=>x.file),qualification:'Source classification + declaration audit only; no GPU/painter runtime opened.'},null,2))
