/** Source art handoff only, NOT production renderer integration.
 * Caller must provide the actual current active piece (after undress) and live rendition state.
 * Strict exact matching prevents stale native-row/array-index mounts and near duplicate art.
 */
export const pin='f6f01b61ee46d57aac18016778f1f1360eb7de68';
const eq=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-6);
export function canMount(candidate,row,state) {
 const r=candidate.source;
 if(!state||state.sourceCommit!==pin||state.stockRowPresent!==true||state.rowCovered!==false||state.liveFar!==true||state.nearResident!==false||state.demolitionPending!==false||!row)return false;
 if(row.row!==r.row||row.cell!==r.cell||String(row.piece)!==String(r.piece)||row.pieceIndex!==r.pieceIndex||String(row.group)!=='2634'||!eq(row.center,r.center)||!eq(row.half,r.half)||!eq(['x','y','z','w'].map(k=>row.rot[k]),['x','y','z','w'].map(k=>r.rot[k]))||JSON.stringify(row.paint)!==JSON.stringify(r.paint)||row.inside||row.hull||row.was||row.tilt||!row.far)return false;
 if(candidate.front&&!(state.front===candidate.front&&state.stockSeed===candidate.stockSeed&&state.frontSeed===candidate.frontSeed&&state.clearSourceApertures===true&&state.clearNominalPaint===true&&state.clearApproach===true&&eq(state.faceAt,candidate.faceAt)&&Math.abs(state.turn-candidate.turn)<1e-6))return false;
 return true;
}
export function worldGeometry(record,row,state) {
 if(!canMount(record,row,state))return undefined;
 const q=row.rot, x=q.x,y=q.y,z=q.z,w=q.w;
 const R=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]];
 const pos=record.vertices.map(p=>{
  if(!record.front)return row.center.map((v,i)=>v+R[i].reduce((t,e,j)=>t+e*p[j],0));
  const a=record.turn*Math.PI/180,c=Math.cos(a),s=Math.sin(a),X=p[0]+record.rect[0],Y=p[1]+record.rect[1],Z=p[2],F=record.faceAt;
  return [F[0]+X*c+Z*s,F[1]+Y,F[2]-X*s+Z*c];
 });
 return {pos,index:record.indices.flat(),materials:record.materials,sourceRow:row.row,cell:row.cell,mode:record.mode};
}
