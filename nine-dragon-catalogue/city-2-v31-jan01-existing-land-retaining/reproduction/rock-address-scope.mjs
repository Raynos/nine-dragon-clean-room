import {cells,mod,nativeInfo,gitRead} from './native-current.mjs';
import {readFileSync,writeFileSync} from 'node:fs'; 
import {join} from 'node:path';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
const [out,...names]=process.argv.slice(4);const {unpackRock}=await mod('src/fronts/rock.ts'),{cellOf}=await mod('src/core/space.ts');
const raw=gitRead('src/zone/city/fronts/878defec.rock'),rock=unpackRock(raw[0]===31&&raw[1]===139?gunzipSync(raw):raw),proof=JSON.parse(readFileSync(join(out,'current-native-land-proof.json')));
const associations=[],union=new Set();
for(const p of proof.receipts){if(!names.includes(p.lens)&&names.length)continue;const ss=new Set(p.detail.filter(x=>x.taggedTriangles>0).map(x=>x.id));const rows=rock.flatMap((x,i)=>{const cell=cellOf(x.at[0],x.at[1],x.at[2]);if(!ss.has(cell))return [];union.add(i);return[{sourceRecordIndex:i,cell,at:x.at,turn:x.turn,own:x.own,is:x.is,wide:x.wide,way:x.way,air:x.air,tight:x.tight}];});associations.push({lens:p.lens,taggedSourceCells:ss.size,packedRockSameCellAssociations:rows.length,rows});}
writeFileSync(join(out,'rock-address-scope.json'),JSON.stringify({source:nativeInfo.source,packedRockSHA256:createHash('sha256').update(raw).digest('hex'),packedOriginalNearRockRecords:rock.length,uniqueSameCellAssociation:union.size,scope:'Exact original near-rock address catalogue records in source cells containing candidate far steep land; only source association, not actual far shader aperture raster equivalence and not unique window remaster. Original near geometry unchanged, far original shader hole cells protected with actual guard raster.',associations},null,2)+'\n');
console.log(rock.length,union.size,associations.map(x=>[x.lens,x.packedRockSameCellAssociations]));
