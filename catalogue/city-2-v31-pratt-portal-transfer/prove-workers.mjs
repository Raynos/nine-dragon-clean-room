import {city,mod,nativeInfo,gitRead} from './native.mjs';
import {gunzipSync} from 'node:zlib';import {writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const {CityFronts,nameOf,keyOf}=await mod('src/fronts/plain.ts');
const p=city.city.pieces.find(p=>p.id==='708');assert.equal(p.g,'189');const key=nameOf({x:p.c[0],y:p.c[1],z:p.c[2]});
const front=new CityFronts(gunzipSync(gitRead('src/zone/city/fronts/878defec.fronts')));
let count=0,hits=[];for(const c of front.cells)for(const f of front.in(c)){count++;if(keyOf(f)===key)hits.push(f.id)}
assert.equal(hits.length,0);
writeFileSync(process.argv[4],JSON.stringify({source:nativeInfo,workerFrontsScanned:count,selectedStablePiece:'708',matchingWorkerFronts:0,scope:'Native packed front owner centers; no worker front or aperture added or altered.'},null,2)+'\n');
