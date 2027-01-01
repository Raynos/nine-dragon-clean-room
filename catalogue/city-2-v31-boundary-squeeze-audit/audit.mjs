import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync,gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {cells,city,mod,showsFar,THIN_PHONE,nativeInfo,currentHashes,gitRead} from './native.mjs'
const {joinMesh}=await mod('src/page/cells.ts'),{CUBE_HALF:H,CUBE_TOP:T}=await mod('src/core/space.ts'),{past}=await mod('src/draw/in-cube.ts')
const P=process.argv[4];const refs=JSON.parse(gunzipSync(readFileSync(join(P,'audit-refs.json.gz')))),snap=JSON.parse(readFileSync(join(P,'source-input-snapshot.json')))
const byCell=new Map();for(const r of refs){const a=byCell.get(r.source.cell)??[];a.push(r);byCell.set(r.source.cell,a)}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);const rot=r=>r??{x:0,y:0,z:0,w:1};const sortObj=x=>x&&typeof x==='object'?Object.fromEntries(Object.entries(x).sort()):x
const equal=(a,b)=>same(sortObj(a),sortObj(b))
const toFace=(xs,face)=>Array.from(xs).slice(face*12,face*12+12)
const trip=xs=>Array.from({length:xs.length/3},(_,i)=>xs.slice(i*3,i*3+3))
const hash=m=>{const h=createHash('sha256');for(const t of [m.pos,m.nrm,m.idx,m.paint])if(t)h.update(Buffer.from(t.buffer,t.byteOffset,t.byteLength));return h.digest('hex')}
const delta=(a,b)=>Math.max(0,...a.map((v,i)=>Math.abs(v-b[i])))
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const matchSet=(a,b)=>Math.max(0,...a.map(x=>Math.min(...b.map(y=>dist(x,y)))),...b.map(x=>Math.min(...a.map(y=>dist(x,y)))))
const maxPast=(a,at)=>Math.max(0,...trip(a).map(x=>past(x[0]+at[0],x[1]+at[1],x[2]+at[2])))
const diffIndices=(a,b)=>a.flatMap((x,i)=>x===b[i]?[]:[i])
const counts={};const rows=[];const holds=[];const squeezeIncidents=[];const sourceCellSummaries=[];
const inc=(o,k,n=1)=>o[k]=(o[k]??0)+n
function base(r){const s=r.source;return {package:r.package,id:r.id,recordType:r.recordType,geometryHeld:r.geometryHeld??null,holdReason:r.holdReason??null,design:r.design??null,cell:s.cell,row:s.row,piece:String(s.piece),group:String(s.group),face:s.face??null,activePieceIndex:s.activePieceIndex??s.pieceIndex??null,center:s.center,half:s.half,rot:s.rot}}
function report(r,info){
 const o=counts[r.package]??(counts[r.package]={});inc(o,r.recordType);inc(o,'allReferences');inc(o,info.status);if(info.priorSqueezeHoldVerified)inc(o,'priorSqueezeHoldVerified');if(info.outerCell)inc(o,'outerReferences');if(info.squeezeGeometryChanged)inc(o,'squeezedFaceOrWholeReferences');if(info.rowSqueezed)inc(o,'sourceRowHasSqueeze');if(info.candidateOutsideCubeM>1e-4)inc(o,'candidateOverCubeReferences');if(info.rawHashVerified)inc(o,'rawHashMatches');if(info.sourcePosVerified)inc(o,'nativeWorldCornerMatches');if(info.sourceLocalVerified)inc(o,'nativeLocalCornerMatches');if(info.candidateLocalCornerVerified)inc(o,'candidateLocalCornerMatches')
 if(info.candidateLocalCornerExact)inc(o,'candidateLocalCornerBitExact');if(info.sourceGeometryPriorHeld)inc(o,'alreadyGeometryHeld');if(info.requiresHold)inc(o,'requiresHold');if(info.requiresHold&&r.recordType==='placement'&&!r.geometryHeld)inc(o,'newPlacementHolds');
 const b=base(r);rows.push({...b,...info,detail:undefined});if(info.requiresHold||info.status==='unmatched'||info.status==='ambiguous')holds.push({...b,...info});if(info.squeezeGeometryChanged||info.rowSqueezed)squeezeIncidents.push({...b,...info})
}
for(const [cell,rr] of byCell){
 const [i,j,k]=cell.split(',').map(Number),outer=i<=0||i>=7||k<=0||k>=7;
 if(!cells.has(cell)){for(const r of rr)report(r,{status:'unmatched',outerCell:outer,requiresHold:true,reason:'current source cell missing'});continue}
 const bs=cells.solid(cell).boxes,db=bs.filter(b=>showsFar(b)),pb=bs.filter(b=>showsFar(b,THIN_PHONE)),full=cells.make(cell,b=>!showsFar(b)).mesh,phone=cells.make(cell,b=>!showsFar(b,THIN_PHONE)).mesh;
 const ixD=new Map(db.map((b,i)=>[b,i])),ixP=new Map(pb.map((b,i)=>[b,i]));
 let struck=0;const cache=new Map();
 for(const r of rr){
  const s=r.source,wantedIndex=s.activePieceIndex??s.pieceIndex;
  const matches=bs.filter(b=>{
   const p=city.city.pieces[b.piece];
   return String(p?.id)===String(s.piece)&&String(p?.g)===String(s.group)&&b.nth===s.row&&(wantedIndex===undefined||b.piece===wantedIndex)&&same([b.x,b.y,b.z],s.center)&&same([b.hx,b.hy,b.hz],s.half)&&equal(rot(b.rot),rot(s.rot))&&equal(b.paint,s.paint)
  });
  if(matches.length!==1){report(r,{status:matches.length?'ambiguous':'unmatched',outerCell:outer,requiresHold:true,reason:'source active identity / OBB / rotation / paint no exact unique match',matches:matches.length});continue}
  const b=matches[0],d=ixD.get(b),ph=ixP.get(b);
  if(d===undefined||ph===undefined){report(r,{status:'nonFarOrPhone',outerCell:outer,requiresHold:true,reason:'current stock row not admitted both FAR tiers'});continue}
  let q=cache.get(b)
  if(!q){
   const raw=joinMesh([b],undefined,full.at),global=joinMesh([b],undefined,[0,0,0]),a=Array.from(raw.pos),stock=Array.from(full.pos.slice(d*72,d*72+72)),pp=Array.from(phone.pos.slice(ph*72,ph*72+72));
   const normals=same(Array.from(raw.nrm),Array.from(full.nrm.slice(d*96,d*96+96)))&&same(Array.from(raw.nrm),Array.from(phone.nrm.slice(ph*96,ph*96+96)))
   const paint=raw.paint?Boolean(full.paint&&phone.paint&&same(Array.from(raw.paint),Array.from(full.paint.slice(d*72,d*72+72)))&&same(Array.from(raw.paint),Array.from(phone.paint.slice(ph*72,ph*72+72)))):true
   q={a,stock,pp,rawHash:hash(global),localHash:hash(raw),delta:delta(a,stock),phoneDelta:delta(stock,pp),normals,paint,rawPastM:maxPast(a,full.at),stockPastM:maxPast(stock,full.at)}
   if(q.delta>0)struck++;cache.set(b,q)
  }
  const face=s.face,hasFace=Number.isInteger(face),a=hasFace?toFace(q.a,face):q.a,stock=hasFace?toFace(q.stock,face):q.stock,pp=hasFace?toFace(q.pp,face):q.pp;
  const dd=delta(a,stock),pd=delta(stock,pp),dix=diffIndices(a,stock)
  const fworld=trip(stock).map(v=>v.map((x,i)=>Math.fround(x+full.at[i])));
  const info={status:'exactIdentity',outerCell:outer,desktopFar:true,phoneFar:true,rowSqueezed:q.delta>0,squeezeGeometryChanged:dd>0,maxRowSqueezeM:q.delta,maxFaceOrWholeSqueezeM:dd,changedCoordinateCount:dix.length,phoneDesktopMaxDeltaM:pd,stockNormalsExact:q.normals,stockPaintExact:q.paint,stockRawPastM:q.rawPastM,stockDrawPastM:q.stockPastM,candidateOutsideCubeM:r.vertexExtent?.maxPastM??0,sourceGeometryPriorHeld:!!r.geometryHeld}
  const rawHash=s.meshHash??s.nativeHash??r.native?.meshHash;
  if(rawHash)info.rawHashVerified=rawHash===q.rawHash
  const n=r.native??{};
  if(n.faceLocalPos){info.sourceLocalCornerDeltaM=delta(n.faceLocalPos.flat(),stock);info.sourceLocalVerified=info.sourceLocalCornerDeltaM===0}
  if(n.facePos){info.sourceWorldCornerDeltaM=matchSet(n.facePos,fworld);info.sourcePosVerified=info.sourceWorldCornerDeltaM<1e-4}
  if(r.corners){info.placementCornerDeltaM=matchSet(r.corners,fworld);info.placementCornerVerified=info.placementCornerDeltaM<1e-4}
  if(r.candidateCornerLocal&&r.cellOrigin){
   const can=r.candidateCornerLocal.map(v=>v.map((x,i)=>x+r.cellOrigin[i]-full.at[i]));
   info.candidateLocalCornerDeltaM=matchSet(can,trip(stock));info.candidateLocalCornerVerified=info.candidateLocalCornerDeltaM<1e-4;info.candidateLocalCornerExact=info.candidateLocalCornerDeltaM===0;
  }
  const materialOnly=r.recordType==='material-only-carrier',targetOnly=r.recordType==='native-target-not-placed';
  const reasons=[];if(!q.normals||!q.paint||pd!==0)reasons.push('actual stock FAR tier corner attributes or positions diverge');
  if(info.rawHashVerified===false)reasons.push('prior raw world joinMesh hash drift');
  if(!materialOnly){
   if(dd>0)reasons.push('actual Cells.make squeeze changes this face or whole structural box');
   if(info.sourceLocalVerified===false||info.sourcePosVerified===false||info.placementCornerVerified===false||info.candidateLocalCornerVerified===false)reasons.push('carried source or candidate corner no longer matches actual rendered cell');
   if(info.candidateOutsideCubeM>1e-4)reasons.push('candidate vertices extend outside world cube');
  }
  info.priorSqueezeHoldVerified=Boolean(r.expectedExistingHold&&dd>0&&pd===0&&q.normals&&q.paint);info.requiresHold=reasons.length>0&&!info.priorSqueezeHoldVerified;info.reason=reasons.join('; ')||null;
  if(info.requiresHold||info.rowSqueezed)info.detail={cellOrigin:full.at,rawLocal:trip(a),actualDesktopLocal:trip(stock),actualPhoneLocal:trip(pp),changedCoordinateIndices:dix,candidateCornerLocal:r.candidateCornerLocal??null,candidateExtent:r.vertexExtent??null,priorSourceFaceLocal:n.faceLocalPos??null};
  report(r,info)
 }
 sourceCellSummaries.push({cell,outerCell:outer,targetRefCount:rr.length,uniqueMatchedRows:cache.size,squeezedRows:struck,stockDesktopRows:db.length,stockPhoneRows:pb.length,origin:full.at})
}
const currentSourceHashes=currentHashes()
const summary={nativeInfo,cubeHalf:H,cubeTop:T,sourceSnapshot: snap.packages,references:refs.length,matched:rows.filter(r=>r.status==='exactIdentity').length,uniqueNativeCells:byCell.size,counts,holds:holds.length,newPlacementHolds:holds.filter(r=>r.recordType==='placement'&&!r.geometryHeld).length,squeezedFaceOrWholeReferences:squeezeIncidents.filter(r=>r.squeezeGeometryChanged).length,sourceRowsWithSqueezeReferences:squeezeIncidents.length,uniqueMatchedSourceRows:[...sourceCellSummaries].reduce((x,a)=>x+(a.uniqueMatchedRows??0),0),sourceCellSummaries,currentSourceHashes,scope:'Rebuild stock native current Cells.make for desktop and phone per exact original cell; compare unsqueezed per-box joinMesh rendered local corners, original face/placement corners and candidate geometry. Hold list includes candidate extents beyond city cube and exact identity drift. No live render/integration claim.'}
writeFileSync(join(P,'boundary-audit-summary.json'),JSON.stringify(summary,null,2)+'\n')
writeFileSync(join(P,'boundary-audit-ledger.json.gz'),gzipSync(JSON.stringify(rows),{level:6}))
writeFileSync(join(P,'boundary-holds.json.gz'),gzipSync(JSON.stringify(holds),{level:9}))
writeFileSync(join(P,'squeeze-incident-ledger.json.gz'),gzipSync(JSON.stringify(squeezeIncidents),{level:9}))
console.log(JSON.stringify({references:summary.references,matched:summary.matched,holds:summary.holds,newPlacementHolds:summary.newPlacementHolds,squeezedFaceOrWholeReferences:summary.squeezedFaceOrWholeReferences,counts},null,2))
