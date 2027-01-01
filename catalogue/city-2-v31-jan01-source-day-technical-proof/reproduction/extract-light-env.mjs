import {city,mod,nativeInfo,currentHashes,gitRead} from './native-current.mjs';
import {writeFileSync,readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const {waterOf}=await mod('src/page/city-file.ts'),{stairLamps,lightAt}=await mod('src/zone/city/stair-lamps.ts'),{CARDS,settle}=await mod('src/zone/city/district.ts');
settle(()=>true);
const waters=waterOf(city),lamps=stairLamps(city.city.pieces,CARDS.flatMap(c=>c.covers??[])).map(lightAt);
const data={nativeInfo,waters,lamps,sourceHashes:currentHashes()};const tree=JSON.parse(readFileSync(process.env.ND2_SOURCE_TREE??'/tmp/nd2-resume-audit/current-tree.json')),blobs=new Map(tree.tree.filter(x=>x.type==='blob').map(x=>[x.path,x.sha]));assert(!tree.truncated);for(const [p,h] of Object.entries(data.sourceHashes))assert(blobs.get(p)===h,'source mismatch '+p);
writeFileSync('data/source-light-environment.json.gz',gzipSync(Buffer.from(JSON.stringify(data)),{level:5}));console.log('source waters',waters.length,'stairs lamps',lamps.length,'source paths',Object.keys(data.sourceHashes).length);
