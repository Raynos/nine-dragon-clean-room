// Source-neutral pure selection. No game data, source mutations, geometry generation, or performance claims.
const spec={solid:['slab','parapet'],rail:['slab','rail','post-left','post-right']};
export const DEVICE=Object.freeze({phone:Object.freeze({rows:3100,reach:145}),desktop:Object.freeze({rows:8750,reach:201})});
export function selectExistingAssemblies({tier,stockRows,stockTriangles,stockBytes,epoch,assemblies,previous=[]}){
  const d=DEVICE[tier];
  if(!d||![stockRows,stockTriangles,stockBytes].every(n=>Number.isInteger(n)&&n>=0)||stockRows>d.rows||stockTriangles>d.rows*10||stockBytes>d.rows*48)throw Error('Invalid stock budget; fail closed');
  const seen=new Set(),prior=new Set(previous),candidates=[],rejected={};
  const reject=why=>rejected[why]=(rejected[why]||0)+1;
  for(const a of assemblies){
    if(typeof a.key!=='string'||!a.key||seen.has(a.key))throw Error('Ambiguous canonical occurrence key; fail closed');seen.add(a.key);
    if(a.tier!==tier||a.epoch!==epoch||a.committedEpoch!==epoch||a.committedHost!==true||['near','covered','gone','held','dirty','pending','stockRepresented'].some(k=>a[k]!==false)){reject('owner-veto');continue;}
    const roles=spec[a.kind];
    if(!roles||a.kind==='rail'&&a.enableRail!==true||!Array.isArray(a.roles)||a.roles.length!==roles.length||roles.some((r,i)=>a.roles[i]!==r)||a.exactRoleBytes!==true||a.exactBacking!==true||a.sourceOwned!==true){reject('incomplete-pair');continue;}
    if(![a.distance,a.projectedHeight,a.projectedArea,a.projectedContrast].every(Number.isFinite)||a.distance<=d.reach||a.frontFacing!==true||a.visibleOwnedDepth!==true||a.projectedHeight<0||a.projectedArea<=0||a.projectedContrast<0||a.projectedHeight<1&&a.projectedArea<2){reject('visibility-veto');continue;}
    const score=Math.round((a.projectedHeight+Math.sqrt(a.projectedArea))*(1+Math.min(a.projectedContrast,1)*.25)*16)+(prior.has(a.key)?1:0);
    candidates.push({key:a.key,score,rows:roles.length});
  }
  candidates.sort((a,b)=>b.score-a.score||(a.key<b.key?-1:a.key>b.key?1:0));
  let rows=d.rows-stockRows,tris=d.rows*10-stockTriangles,bytes=d.rows*48-stockBytes;
  const accepted=[];let addedRows=0,addedTriangles=0,addedBytes=0;
  for(const a of candidates){const tri=a.rows*10,by=a.rows*48;if(a.rows>rows||tri>tris||by>bytes){reject('remaining-stock-budget');continue;}rows-=a.rows;tris-=tri;bytes-=by;addedRows+=a.rows;addedTriangles+=tri;addedBytes+=by;accepted.push(a.key);}
  return {accepted,addedRows,addedTriangles,addedBytes,rejected,remaining:{rows,tris,bytes}};
}
