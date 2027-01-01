import {mod,gitRead,nativeInfo,currentHashes} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const root=process.argv[4],proof=JSON.parse(readFileSync(root+'/models/model-validation.json')).assets;
const {EVERY}=await mod('src/zone/city/district.ts');
const {standing}=await mod('src/zone/city/roofs.ts');
const raw=JSON.parse(gitRead('src/zone/city/roofs/878defec.json')), rows=standing(raw,EVERY);
const verified=proof.map(a=>{assert.deepEqual(rows[a.sourceRowIndex],a.sourceRow);return {kind:a.kind,rowIndex:a.sourceRowIndex,tuple:a.sourceRow,file:a.file,binarySHA256:a.binarySHA256,sourceEnvelope:a.sourceEnvelope,exactSourceEnvelopePass:a.exactSourceEnvelopePass}});
assert.equal(new Set(verified.map(a=>a.rowIndex)).size,10);
writeFileSync(process.argv[5],JSON.stringify({nativeInfo,rawRoofRows:raw.length,sourceRows:rows.length,exactSourceRows:verified,sourceHashes:currentHashes()},null,2));
console.log('verified',verified.map(a=>a.rowIndex),rows.length)
