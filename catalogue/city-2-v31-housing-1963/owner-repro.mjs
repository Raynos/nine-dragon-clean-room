/** Reproduce ownership drift using actual packed house geometry and current source.
 * No changes to collision or live game. The old physical far trace is an independent reference.
 */
import {root} from './hooks.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {pathToFileURL} from 'node:url';import {join} from 'node:path';import assert from 'node:assert/strict';
const mod=p=>import(pathToFileURL(join(root,p)));
const {boxesByCell}=await mod('src/core/space.ts');
const {joinMesh}=await mod('src/page/cells.ts');
const {ownOf,thrown}=await mod('src/fronts/plain.ts');
const d=JSON.parse(gunzipSync(readFileSync(process.argv[3]))),{stats,all}=d;
const [x,y,z]=stats.sourceCenter,[hx,hy,hz]=stats.sourceHalf;
const box={x,y,z,hx,hy,hz,paint:{as:68,tint:224,pitch:2.9},nth:256491};
const canonical=ownOf(box);assert.equal(canonical,123);
const fragments=[...boxesByCell([box])].flatMap(([cell,bs])=>bs.map(b=>{
 const original=joinMesh([b],undefined,[0,0,0]), direct=joinMesh([{...b,was:box}],undefined,[0,0,0]);
 return {cell,at:[b.x,b.y,b.z],size:[2*b.hx,2*b.hy,2*b.hz],owner:original.paint[2],trialRenderOnlyOwner:direct.paint[2],expected:canonical,actualPreservation:b.was!==undefined,trialNote:'test supplies original full box to render function only; never change physical BoxCol.was semantics globally'};
}));
const high=fragments.find(f=>f.cell==='1,3,4'); assert.equal(high.owner,82,'matches prior native physical far fragment trace');assert.equal(high.trialRenderOnlyOwner,123);
let apertureKindDiff=0,openingDiff=0,eligible=0;
for(const {front,bay:b} of all){if(!front.endsWith(' x+')&&!front.endsWith(' z+'))continue;if(!b.dice)continue;
 const low=stats.sourceCenter[1]-stats.sourceHalf[1]+b.y;
 if(low<192)continue; const s=Math.floor(low/3-(68-64)/12+1e-4), y=(s+(68-64)/12)*3;
 const a=thrown(b.dice.no,s,canonical,y),v=thrown(b.dice.no,s,high.owner,y); eligible++;
 if(a.kind!==v.kind)apertureKindDiff++;
 if(a.x0!==v.x0||a.x1!==v.x1||a.y0!==v.y0||a.y1!==v.y1||a.kind!==v.kind)openingDiff++;
}
const result={sourceCommit:stats.sourceCommit,row:256491,historicalRow:256499,packedHouseOwner:canonical,fragments,visibleFaces:['x+','z+'],diceComparison:{eligibleNativeBayStoreys:eligible,differentKind:apertureKindDiff,differentKindOrDimensions:openingDiff,method:'Current thrown(no,storey,owner,y), same actual source bay dice.no and storey; not WGSL or gameplay, does not count visibility/cut corrections.'},recommendation:'Preserve original housing render identity separately before boxesByCell clipping. Keep BoxCol.was for collision, room and cover semantics; do not overwrite it globally. Far-only owner from full original center and correct fractional per-wall bay phase must come from the same authored house as CityFronts. Current Uint8 tone may need an extra float bay phase for horizontal clipping through a bay. Only after owner, phase and native wall/room masks match should far relief overlay inherit exact cell masks. At near/far handoff use one geometry representation; no duplicate, no extra collision or district content. No candidate distant placement mounted yet.'};console.log(result);writeFileSync(process.argv[4],JSON.stringify(result,null,2)+'\n');
