/** Exact source feature gate for candidate visual Shape. Must not affect native collision,
 * stock far mesh, worker or shader; call only for the real current source face AND fragment. */
export function mountRelief(shape,record,match) {
 const same=(a,b)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-5);
 if(!match||String(match.piece)!==String(record.piece)||match.row!==record.row||match.cell!==record.cell||
    match.activeIndex!==record.activeIndex||match.front!==record.front||match.sourceSeed!==record.sourceSeed||
    match.stockSeed!==record.stockSeed||match.sourceMeshSHA256!==record.sourceMeshSHA256||
    Math.abs(match.turn-record.turn)>1e-5||!same(match.at,record.at)||!same(match.phase,record.phase)||
    !same(match.sourceCenter,record.sourceCenter)||!same(match.sourceHalf,record.sourceHalf))return false;
 shape.at(record.at,record.turn,()=>{for(const q of record.parts)shape.box(q.lo,q.hi,{scan:'plain',tint:q.rgb,wet:.33,grime:.59},{skip:'z'});});
 return true;
}
