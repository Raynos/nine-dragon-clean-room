// Optional, desktop-only, H17 exact-source worker-free FAR renderer adapter. Does not alter Cells.solid,
// near meshes, collision, navigation, clear logic, or painters. Copy into src/zone/city
// only along with the current-pinned data and the reviewed stream adapter. No material generic phase transport.
import type { BoxCol } from '../../core/physics';
import type { Solid } from '../../core/place';
import type { CellId } from '../../core/space';
import type { Cells, Mesh } from '../../page/cells';

export type Counts = { vertices: number; indices: number };
type Source = {
  cell: CellId; piece: string; nth: number; pieceIndex: number; center: number[]; half: number[];
  sourceGroup: string; sourceShape: string; sourceKind: string; design: string; phase: string; preserveBottom: boolean;
  rot: {x:number;y:number;z:number;w:number}|null; paint: {as:number;tint:number}; at: number[];
  stock: { pos: number[]; nrm: number[]; paint: number[]; idx: number[] }; nativeHash: string;
  replacement: { vertices:number;indices:number;pos:string;nrm:string;paint:string;idx:string };
};
export type PilotData = {format:string;sourcePin:string;cells:Source[]};
type Arrays = {pos:Float32Array;nrm:Int8Array;paint:Uint8Array;idx:Uint32Array};
type Entry = {source:Source;box:BoxCol;data:Arrays};
// Exact owner allowlist generated from verified H17 source fits only.
// Never extend paint-code support to a generic material or owner.
const ALLOWED:Record<string,readonly (string|number|boolean)[]> = {"8516":["1060","f43186b19d74cacee72e9ab87c409ade4b609cf4e024904b545e20ed61c31baf",18,"opaque-worldspace-far","01-1060-crown-deck-transverse-closed-box",false,"box","slab"],"8430":["1060","96310022d5b6537ea3208caf56f1113e2cbabf0e4a3a61d3257f02eee91faba2",18,"opaque-worldspace-far","01-1060-crown-deck-transverse-closed-box",false,"box","slab"],"8365":["1060","be037fad20bf0386fd0f71b73b7206f083e175b39dab6fc6cfaab47da20326cc",18,"opaque-worldspace-far","01-1060-crown-deck-transverse-closed-box",false,"box","slab"],"8504":["1060","9f2af0c146f4577605b4e739fad5ce86c8a6f972e6c794d3327752948f09d49e",18,"opaque-worldspace-far","02-1060-stacked-terrace-rim-coffers",false,"box","slab"],"8465":["1060","da16b64f0b7538426905354824dc5c21d6d0ac3eddbf7b28e1fd95a269fdf186",18,"opaque-worldspace-far","02-1060-stacked-terrace-rim-coffers",false,"box","slab"],"8478":["1060","3fedf369fb77ef5a0d3cd413d9217cbf2e2ada8fd74eb2e33a3edd055058da89",18,"opaque-worldspace-far","02-1060-stacked-terrace-rim-coffers",false,"box","slab"],"8492":["1060","4ae4c24833a8e4057311885c350fc5b881356461eba1d23bac486fec9d50a7fb",18,"opaque-worldspace-far","02-1060-stacked-terrace-rim-coffers",false,"box","slab"],"8451":["1060","463381e4a2b39008cd37d08c73c909b574c66ed1fcec92f2d9c5dda5e91454fa",18,"opaque-worldspace-far","02-1060-stacked-terrace-rim-coffers",false,"box","slab"],"8358":["1060","86750735e7663ff2c8718ce66a24bb5f4c139e2ecd64f32ca4e92997312ac16b",18,"opaque-worldspace-far","03-1060-short-return-deck-ribbed",false,"box","slab"],"8479":["1060","8e8c016d2316ebf8ad80f85f8eb6dfe1f7acded09d252f9548e1159f0a90549d",18,"opaque-worldspace-far","03-1060-short-return-deck-ribbed",false,"box","slab"],"8452":["1060","24c5d731a8a27241837a9c2e82ef1ec7b75f9d4027e2c87445a522ac855a518e",18,"opaque-worldspace-far","03-1060-short-return-deck-ribbed",false,"box","slab"],"8339":["1060","5600e0c2ca7efea29c6e04f8e15534ad84f71d63330aa6b1a771553c30a626b3",19,"opaque-worldspace-far","04-tin-girder-closed-lap-channel",false,"box","slab"],"23994":["2829","370067c66964163527fd59a6b3b55f892a805b6e785b8f345a9c0a505baff6ae",19,"opaque-worldspace-far","04-tin-girder-closed-lap-channel",false,"box","slab"],"8512":["1060","38100640ac87a3220e5972305930b9f91ddd8a9cc2207ef2015e8c3c5d809d45",16,"concrete-saturated-standing","05-1060-thin-blade-pier-staged-spine",true,"box",""],"8427":["1060","d98ae6540f3de87aab31834592a9db93cd2a2115e85afb003f022d3c26e864f0",16,"concrete-saturated-standing","05-1060-thin-blade-pier-staged-spine",true,"box",""],"8362":["1060","3b53bf1618b04ec63a4e5116a9b7b1bc89d2d764a36e4ca2c6bcb786b9801645",16,"concrete-saturated-standing","05-1060-thin-blade-pier-staged-spine",true,"box",""],"21304":["2586","cecbc0d28a6c8816526a57b6c0ecb5026e557ac6903bc188d6094497fede8cc3",16,"concrete-saturated-standing","06-2586-tower-tall-shaft-crown-bands",true,"box",""],"21307":["2586","b19f30ddeb93e090d8292501f2f09dc631bfad01ab0130897534ef68f4435b6b",16,"concrete-saturated-standing","06-2586-tower-tall-shaft-crown-bands",true,"box",""],"21301":["2586","575f695bf5119fe4e6ca6735710f04899b03259e1c4079411ec56f01ab408e02",16,"concrete-saturated-standing","06-2586-tower-tall-shaft-crown-bands",true,"box",""],"21303":["2586","a72a5ed9d1f667c9dfddb193591c07ed2151046627750fa42612e5173262fcc4",16,"concrete-saturated-standing","06-2586-tower-tall-shaft-crown-bands",true,"box",""],"21306":["2586","1ab785cef906d6193eeef536db5c81a9d940f690439bc2b5dd5f5dd09d36b135",16,"concrete-saturated-standing","06-2586-tower-tall-shaft-crown-bands",true,"box",""],"21300":["2586","649ed6cd368ef7cadfa02cfd75964a7f5001b305c199deae5a1484a2e31d4b04",16,"concrete-saturated-standing","06-2586-tower-tall-shaft-crown-bands",true,"box",""],"21305":["2586","bc5a774111c6e000bd4c136e2e09354dd0f03fa3d904b4ae634b3ee3f50ec998",16,"concrete-saturated-standing","07-2586-tower-middle-shaft-stepped-plinth",true,"box",""],"21302":["2586","de66c743cef8be03cfc7c67e745f2f0b37efca5798cdc6936edcb74ff92c8085",16,"concrete-saturated-standing","07-2586-tower-middle-shaft-stepped-plinth",true,"box",""],"21308":["2586","2e3ba7370faa09becbc06d02e59fc8a068f9cec2f98b91f9c1e24db95a5c5db1",16,"concrete-saturated-standing","07-2586-tower-middle-shaft-stepped-plinth",true,"box",""],"21309":["2586","ff821da511d77b79e7ce41b146893bd5b3c2c3e7581b511849e519e2cc5c8699",16,"concrete-saturated-standing","08-2586-tower-transfer-crossed-coffers",false,"box",""],"21330":["2586","502f68c36d36f22fa563e66e57c41f68fd81aa93b2f5b34a607f6f7e0af9e5e1",18,"opaque-worldspace-far","09-2586-tower-cap-radial-bearings",false,"box","slab"],"23995":["2829","1d29b03f4c51a77f920820d468823ca283219542e1a2b06d0d348facbb12ed80",19,"opaque-worldspace-far","10-2829-tin-closed-service-core",true,"homes","shell"],"59473":["6831","ee581d2b138a5d9226a6f0e189fc94887c77191f1788dbc1d4ad21f563be723a",16,"concrete-saturated-standing","11-6831-square-pier-inset-box",true,"box",""]};
function known(s:Source):boolean {
 const expected=ALLOWED[s.piece];
 return !!expected&&JSON.stringify(expected)===JSON.stringify([s.sourceGroup,s.nativeHash,s.paint.as,s.phase,s.design,s.preserveBottom,s.sourceShape,s.sourceKind])
    &&([18,19,38].includes(s.paint.as)?s.phase==='opaque-worldspace-far':s.paint.as===16&&s.phase==='concrete-saturated-standing'&&s.half[1]!*2>=1.2-1e-6);
}

const same = (a: ArrayLike<number>, b: ArrayLike<number>): boolean => a.length===b.length&&Array.from(a).every((x,i)=>Object.is(x,b[i])||x===b[i]);
const read = (s:string):ArrayBuffer => Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
const q = (b: Source['rot']|undefined) => b??{x:0,y:0,z:0,w:1};
const exactBox = (box:BoxCol,s:Source):boolean => {
  const b=box as Solid, a=q(b.rot), c=q(s.rot);
  return b.nth===s.nth&&b.piece===s.pieceIndex&&same([b.x,b.y,b.z],s.center)&&same([b.hx,b.hy,b.hz],s.half)
    &&same([a.x,a.y,a.z,a.w],[c.x,c.y,c.z,c.w])&&b.paint?.as===s.paint.as&&b.paint?.tint===s.paint.tint
    &&known(s)&&!b.paint.pitch&&!b.paint.board&&!b.was&&!b.inside&&!b.hull&&!b.near&&!b.since&&!b.room;
};
function stockMatches(mesh:Mesh, s:Source, atVertex:number, atIndex:number):boolean {
  return !!mesh.paint&&same(mesh.at,s.at)&&same(mesh.pos.subarray(atVertex*3,(atVertex+24)*3),s.stock.pos)
    &&same(mesh.nrm.subarray(atVertex*4,(atVertex+24)*4),s.stock.nrm)
    &&same(mesh.paint.subarray(atVertex*3,(atVertex+24)*3),s.stock.paint)
    &&same(mesh.idx.subarray(atIndex,atIndex+36).map(x=>x-atVertex),s.stock.idx);
}
function decode(s:Source):Arrays {
 const d=s.replacement; if(!known(s)||!Number.isInteger(d.vertices)||!Number.isInteger(d.indices)||d.vertices<24||d.vertices>20000||d.indices<36||d.indices>60000||d.indices%3||s.stock.pos.length!==72||s.stock.nrm.length!==96||s.stock.paint.length!==72||s.stock.idx.length!==36)throw Error('Invalid packed room size/phase');
 const a={pos:new Float32Array(read(d.pos)),nrm:new Int8Array(read(d.nrm)),paint:new Uint8Array(read(d.paint)),idx:new Uint32Array(read(d.idx))};
 if(a.pos.length!==d.vertices*3||a.nrm.length!==d.vertices*4||a.paint.length!==d.vertices*3||a.idx.length!==d.indices||a.idx.some(x=>x>=d.vertices)||a.pos.some(x=>!Number.isFinite(x)))throw Error('Invalid packed art data');
 // Exact native roof (+Y) and full flat-bottom (-Y only where original
 // underside was not sculpted). Check before accepting any replacement.
 const cap=(stockV:number,stockI:number,v:number,i:number)=>{
   if(!same(a.pos.subarray(v*3,(v+4)*3),s.stock.pos.slice(stockV*3,(stockV+4)*3))
     ||!same(a.nrm.subarray(v*4,(v+4)*4),s.stock.nrm.slice(stockV*4,(stockV+4)*4))
     ||!same(a.paint.subarray(v*3,(v+4)*3),s.stock.paint.slice(stockV*3,(stockV+4)*3))
     ||!same(a.idx.subarray(i,i+6).map(x=>x-v),s.stock.idx.slice(stockI,stockI+6).map(x=>x-stockV)))throw Error('Native cap changed');
 };
 cap(8,12,d.vertices-4,d.indices-6);
 if(s.preserveBottom)cap(12,18,d.vertices-8,d.indices-12);
 const own=s.stock.paint[2]!,tint=s.paint.tint;
 const nonCap=d.vertices-(s.preserveBottom?8:4);
 const rot=q(s.rot),{x,y,z,w}=rot,ql=x*x+y*y+z*z+w*w;
 if(!Number.isFinite(ql)||Math.abs(ql-1)>1e-5||s.center.length!==3||s.at.length!==3||s.half.length!==3||s.half.some(x=>!Number.isFinite(x)||x<=0))throw Error('Invalid source frame');
 // Inverse quaternion transform: source-local bounding envelope. Reject
 // any position outside exact emitted source OBB, including bad caps.
 for(let k=0;k<d.vertices;k++){
   const p=k*3,n=k*4,code=a.nrm[n+3]!&255,normal=Math.hypot(a.nrm[n]!,a.nrm[n+1]!,a.nrm[n+2]!);
   if((code&127)!==s.paint.as||a.paint[p]!==tint||a.paint[p+2]!==own||a.paint[p+1]!>1||normal<124||normal>130)throw Error('Source material/normal changed');
   if(k<nonCap&&s.phase==='concrete-saturated-standing'&&(code&128)!==0)throw Error('Unknown concrete standing phase');
   const vx=a.pos[p]!+s.at[0]!-s.center[0]!,vy=a.pos[p+1]!+s.at[1]!-s.center[1]!,vz=a.pos[p+2]!+s.at[2]!-s.center[2]!;
   const tx=-2*(y*vz-z*vy),ty=-2*(z*vx-x*vz),tz=-2*(x*vy-y*vx);
   const u=vx+w*tx-y*tz+z*ty,vv=vy+w*ty-z*tx+x*tz,ww=vz+w*tz-x*ty+y*tx;
   if(Math.abs(u)>s.half[0]!+0.00008||Math.abs(vv)>s.half[1]!+0.00008||Math.abs(ww)>s.half[2]!+0.00008)throw Error('Candidate left native OBB');
 }
 // All exact source triangles remain closed; validation already decoded
 // the frozen GLB topology. Recheck finite nondegenerate candidate indices.
 for(let i=0;i<a.idx.length;i+=3){
   const x=a.idx[i]!*3,y=a.idx[i+1]!*3,z=a.idx[i+2]!*3;
   if(x===y||y===z||z===x)throw Error('Degenerate packed index');
   const ux=a.pos[y]!-a.pos[x]!,uy=a.pos[y+1]!-a.pos[x+1]!,uz=a.pos[y+2]!-a.pos[x+2]!;
   const vx=a.pos[z]!-a.pos[x]!,vy=a.pos[z+1]!-a.pos[x+1]!,vz=a.pos[z+2]!-a.pos[x+2]!;
   if(Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)<1e-9)throw Error('Degenerate packed triangle');
 }
 return a;
}

export class H17OpaquePilot {
  private readonly byCell = new Map<CellId,Entry[]>();
  readonly held:{piece:string;cell:CellId;reason:string}[]=[];
  /** Data is only loaded when the caller explicitly opts in, on desktop.
   * Stale source or mismatched whole-cell local bytes fail closed. */
  constructor(private readonly cells:Cells,data:PilotData){
    if(data.format!=='nd2-v31-h17-1060-opaque-proof-v1'||data.sourcePin!=='deeb975c680333613f30cfe6c0f2aa09d0b401b5'||data.cells.length>56||new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)throw Error('Unsupported art format');
    // A source piece split across cells needs coordinated near/card invalidation.
    // Until that is implemented, hold the whole owner, not a partial bridge.
    const wanted=new Set(data.cells.map(s=>s.pieceIndex)),counts=new Map<number,number>(),dataCounts=new Map<number,number>();
    for(const s of data.cells)dataCounts.set(s.pieceIndex,(dataCounts.get(s.pieceIndex)??0)+1);
    for(const id of cells.ids)for(const b of cells.solid(id).boxes){const k=(b as Solid).piece;if(k!==undefined&&wanted.has(k))counts.set(k,(counts.get(k)??0)+1);}
    for(const s of data.cells){
      if(dataCounts.get(s.pieceIndex)!==1){this.held.push({piece:s.piece,cell:s.cell,reason:'duplicate-owner-data'});continue;}
      if(!known(s)){this.held.push({piece:s.piece,cell:s.cell,reason:'unapproved-owner-or-phase'});continue;}
      if(counts.get(s.pieceIndex)!==1){this.held.push({piece:s.piece,cell:s.cell,reason:'split-or-missing-owner'});continue;}
      if(!cells.has(s.cell)){this.held.push({piece:s.piece,cell:s.cell,reason:'missing-cell'});continue;}
      const found=cells.solid(s.cell).boxes.filter(b=>exactBox(b,s));
      if(found.length!==1){this.held.push({piece:s.piece,cell:s.cell,reason:'source-box-signature'});continue;}
      const box=found[0]!,test=cells.make(s.cell,b=>b!==box).mesh;
      if(!stockMatches(test,s,0,0)){this.held.push({piece:s.piece,cell:s.cell,reason:'native-cell-local-bytes'});continue;}
      try{
        const a=decode(s);const existing=this.byCell.get(s.cell)??[];
        if(existing.some(x=>x.box===box))throw Error('duplicate source row');
        existing.push({source:s,box,data:a});this.byCell.set(s.cell,existing);
      }catch{this.held.push({piece:s.piece,cell:s.cell,reason:'packed-art-invalid'});}
    }
  }
  get accepted():number{return [...this.byCell.values()].reduce((a,b)=>a+b.length,0);}
  /** Must be called for Whole.rooms BEFORE the first FarView fill. Stock capacity
   * alone is too small; hidden, gone, painter-taken boxes are excluded at draw time. */
  most(id:CellId,absent:(b:BoxCol)=>boolean):Counts {
    const stock=this.cells.most(id,absent),entries=this.byCell.get(id);
    if(!entries)return stock;
    for(const e of entries)if(!absent(e.box)){
      stock.vertices+=Math.max(0,e.data.pos.length/3-24);
      stock.indices+=Math.max(0,e.data.idx.length-36);
    }
    return stock;
  }
  /** Caller preserves the entire STOCK absent predicate: phys.isGone, showsFar,
   * district bareIn, and Painted.takes. Never adds a removed/covered source. */
  make(id:CellId,absent:(b:BoxCol)=>boolean):Mesh {
    const entries=this.byCell.get(id);
    if(!entries)return this.cells.make(id,absent).mesh;
    const kept:BoxCol[]=[];
    const stock=this.cells.make(id,b=>{const skip=absent(b);if(!skip)kept.push(b);return skip;}).mesh;
    if(!stock.paint)return stock;
    const replacements=new Map<number,Arrays>();
    for(let i=0;i<kept.length;i++){
      const e=entries.find(x=>x.box===kept[i]);
      if(e&&exactBox(kept[i]!,e.source)&&stockMatches(stock,e.source,i*24,i*36))replacements.set(i,e.data);
    }
    if(!replacements.size)return stock;
    const deltaV=[...replacements.values()].reduce((n,a)=>n+a.pos.length/3-24,0),deltaI=[...replacements.values()].reduce((n,a)=>n+a.idx.length-36,0);
    const count=stock.pos.length/3+deltaV,pos=new Float32Array(count*3),nrm=new Int8Array(count*4),paint=new Uint8Array(count*3),idx=new Uint32Array(stock.idx.length+deltaI);
    let v=0,i=0;
    const copy=(sv:number,nv:number,si:number,ni:number) => {
      pos.set(stock.pos.subarray(sv*3,(sv+nv)*3),v*3);nrm.set(stock.nrm.subarray(sv*4,(sv+nv)*4),v*4);paint.set(stock.paint!.subarray(sv*3,(sv+nv)*3),v*3);
      for(let j=0;j<ni;j++)idx[i+j]=stock.idx[si+j]!-sv+v;
      v+=nv;i+=ni;
    };
    for(let b=0;b<kept.length;b++){
      const a=replacements.get(b);
      if(!a){copy(b*24,24,b*36,36);continue;}
      pos.set(a.pos,v*3);nrm.set(a.nrm,v*4);paint.set(a.paint,v*3);
      for(let j=0;j<a.idx.length;j++)idx[i+j]=a.idx[j]!+v;
      v+=a.pos.length/3;i+=a.idx.length;
    }
    // Land is the unmodified suffix of Cells.make; offsets are the only change.
    const bv=kept.length*24,bi=kept.length*36;
    copy(bv,stock.pos.length/3-bv,bi,stock.idx.length-bi);
    if(v!==count||i!==idx.length) return stock;
    return {pos,nrm,paint,idx,at:stock.at};
  }
}
