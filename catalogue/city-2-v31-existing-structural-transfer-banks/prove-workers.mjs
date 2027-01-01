import {city,mod,nativeInfo,gitRead} from './native.mjs';
import {gunzipSync} from 'node:zlib';import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const {CityFronts,nameOf,keyOf}=await mod('src/fronts/plain.ts');
const source=JSON.parse(gunzipSync(readFileSync(process.argv[4])));const selected=new Map(source.group.map(p=>[nameOf({x:p.c[0],y:p.c[1],z:p.c[2]}),p.id]));assert.equal(selected.size,source.group.length);
const front=new CityFronts(gunzipSync(gitRead('src/zone/city/fronts/878defec.fronts')));
let count=0,hits=[];for(const c of front.cells)for(const f of front.in(c)){count++;if(selected.has(keyOf(f)))hits.push({sourcePiece:selected.get(keyOf(f)),front:f.id})}
assert.equal(hits.length,0,hits);
writeFileSync(process.argv[5],JSON.stringify({source:nativeInfo,workerFrontsScanned:count,selectedStablePieces:source.group.map(p=>p.id),matchingWorkerFronts:0,scope:'Native packed front owner centers; no worker front or aperture added or altered.'},null,2)+'\n');
