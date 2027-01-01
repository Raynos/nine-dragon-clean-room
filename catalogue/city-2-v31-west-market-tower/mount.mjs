/** Existing source-native architecture overlay. Caller must resolve current native piece/row/front/bay
 * (same source commit, exact piece/cell/centre seed) and gate far visibility. No game edits.
 * Does not mutate source boxes, worker cache or collision data. Caller supplies existing draw Shape. */
export function mountRelief(shape,record,match) {
 const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-5);
 if(!record.strictNominalPaintClear||!match||match.sourcePieceIndex!==record.sourcePieceIndex||!same(match.sourceCenter,record.sourceCenter)||!same(match.sourceHalf,record.sourceHalf)||!['x','y','z','w'].every(k=>Math.abs(match.sourceRot[k]-record.sourceRot[k])<1e-5)||match.sourcePaint.as!==record.sourcePaint.as||match.sourcePaint.tint!==record.sourcePaint.tint||match.sourcePaint.pitch!==record.sourcePaint.pitch||String(match.piece)!==String(record.piece)||match.row!==record.row||match.cell!==record.cell||
    match.front!==record.front||match.sourceSeed!==record.sourceSeed||match.sourceBaySeed!==record.sourceBaySeed ||
    Math.abs(match.turn-record.turn)>1e-5||!Array.isArray(match.at)||match.at.length!==3||!match.at.every((v,i)=>Math.abs(v-record.at[i])<1e-5)||
    !Array.isArray(match.bounds)||match.bounds.length!==4||!match.bounds.every((v,i)=>Math.abs(v-record.bounds[i])<1e-5))return false;
 shape.at(record.at,record.turn,()=>{
   for(const q of record.parts)shape.box(q.lo,q.hi,{scan:'plain',tint:q.rgb,wet:.33,grime:.59},{skip:'z'});
 });
 return true;
}
