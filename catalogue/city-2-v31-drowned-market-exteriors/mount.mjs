/** Existing source-native architecture overlay. Caller must resolve current native piece/row/front/bay
 * (same source commit, exact piece/cell/centre seed) and gate far visibility. No game edits.
 * Does not mutate source boxes, worker cache or collision data. Caller supplies existing draw Shape. */
export function mountRelief(shape,record,match) {
 if(!match||String(match.piece)!==String(record.piece)||match.row!==record.row||match.cell!==record.cell||
    match.front!==record.front||match.sourceSeed!==record.sourceSeed||match.sourceBaySeed!==record.sourceBaySeed ||
    Math.abs(match.turn-record.turn)>1e-5||!Array.isArray(match.at)||match.at.length!==3||!match.at.every((v,i)=>Math.abs(v-record.at[i])<1e-5)||
    !Array.isArray(match.bounds)||match.bounds.length!==4||!match.bounds.every((v,i)=>Math.abs(v-record.bounds[i])<1e-5))return false;
 shape.at(record.at,record.turn,()=>{
   for(const q of record.parts)shape.box(q.lo,q.hi,{scan:'plain',tint:q.rgb,wet:.33,grime:.59},{skip:'z'});
 });
 return true;
}
