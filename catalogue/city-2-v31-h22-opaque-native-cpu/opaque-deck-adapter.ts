// Optional, desktop-only, H22 exact-source worker-free FAR renderer adapter. Does not alter Cells.solid,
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
// Exact owner allowlist generated from verified H22 source fits only.
// Never extend paint-code support to a generic material or owner.
const ALLOWED:Record<string,readonly (string|number|boolean)[]> = {"21578":["2631","7cdf00c49188e8ce2a316105d475ecbd11e1fa2234c831ca4fc9430200aee001",16,"concrete-saturated-standing","01-deep-square-service-platforms",false,"box",""],"21572":["2628","cf244940a9e3c9c63251e1c4df02b8a154849090329fdb7acf88713ac5b0e999",16,"concrete-saturated-standing","01-deep-square-service-platforms",false,"box",""],"21570":["2627","a68c319ad3f216922ea0111fe17c347cd4f16134bb1f171f1e31fa645cab7a42",16,"concrete-saturated-standing","02-deep-rectangular-service-platforms",false,"box",""],"21574":["2629","e0ce5582237c26f6ab1f9f59fbd5737cdd1994a4e3e5e83ea9acb86f6fb78698",16,"concrete-saturated-standing","02-deep-rectangular-service-platforms",false,"box",""],"21582":["2633","2ab2982382ea4420246f805deafb8630935023c6756643f14057541a8fb9cb63",16,"concrete-saturated-standing","02-deep-rectangular-service-platforms",false,"box",""],"21568":["2626","bbc82f6dcea08234eb5ea6723f47ca6d3fd1d15b838f55b10bb3e6a6d186ed11",16,"concrete-saturated-standing","02-deep-rectangular-service-platforms",false,"box",""],"21576":["2630","aeb085ca0f577b78daaced92b22e34e9c4d6a686a1954b1f04a09b57f3f438fd",16,"concrete-saturated-standing","02-deep-rectangular-service-platforms",false,"box",""],"59491":["6849","a29810d1e572fddf46b7db48d3e3a79c74c5ea175ba6cfac75b75a69b99e3d75",16,"concrete-saturated-standing","03-tower-34m-square-column",true,"box",""],"21734":["2635","d1d88c7a3283ffc3f8c60102f53bbf74cf485fb682aa0b04efa86263749129c8",16,"concrete-saturated-standing","04-compact-eight-metre-service-core",true,"box",""],"55604":["6176","ff834c790308be9db1ade1d189444039274dc410306aa5ee84c67db24eb5a2ea",16,"concrete-saturated-standing","05-thin-tall-wall-pier",true,"box",""],"55603":["6176","3ebb56e4ec135df3c3b5459a9f0183911734cbe5f2dca8263e95ca3144af1450",16,"concrete-saturated-standing","06-deep-service-core-transfer",false,"box",""],"49917":["5059","eb4706517fb9b78fb6c28f75c610a3628ee0f343da268333def666071cfdc159",16,"concrete-saturated-standing","07-vertical-wide-blade-pier-bank",true,"box",""],"46576":["5051","fd02a1e0637df7c05bc000e100b529b2272d63434d0130d1c2f7b28d3f843ab5",16,"concrete-saturated-standing","07-vertical-wide-blade-pier-bank",true,"box",""],"49916":["5059","39246cac0e8456ff3ed186070f445c38ba299aa8c348f2e09de600d12c5993b5",16,"concrete-saturated-standing","08-vertical-narrow-blade-column-bank",true,"box",""],"49896":["5059","efd11af11dff713fda6a3f19cd437d0b36b7d5eaad24f6b12e1a0512b449e89c",16,"concrete-saturated-standing","08-vertical-narrow-blade-column-bank",true,"box",""],"46575":["5051","0751d3864091c88ea80c7d27eef739779b309aa5bc44be17d921dda67b1787bf",16,"concrete-saturated-standing","08-vertical-narrow-blade-column-bank",true,"box",""],"22426":["2670","3fdf02ccd579bc78da34b9bc9b9052e86b9649676616b513918abb336055da29",16,"concrete-saturated-standing","09-tall-transfer-beam-bank",false,"box",""],"22501":["2685","a49e0f455f05b7a936be8b63fbae29053478c44f490e224573960ba05c4f70a3",16,"concrete-saturated-standing","09-tall-transfer-beam-bank",false,"box",""],"22283":["2666","fa1af133672d5a84ed76452c0e587a9dfcb611bbd7c74a289c9144f0ceea7b1b",16,"concrete-saturated-standing","09-tall-transfer-beam-bank",false,"box",""],"22481":["2675","a219046b3e08dcbb85d38aad88d1d050ffae91ef515c38d03f20b859b0704b07",16,"concrete-saturated-standing","10-compact-transfer-beam-bank",false,"box",""],"22497":["2683","89a56c148a8f7fa738a0d66edfc025b9f34c7f135468cb82b2b65509b319c72e",16,"concrete-saturated-standing","10-compact-transfer-beam-bank",false,"box",""],"22430":["2672","abbae5f5f1810a4d8780d30bd223732a27ad82402ba8f42d07a3ae4bd498b960",16,"concrete-saturated-standing","10-compact-transfer-beam-bank",false,"box",""],"22285":["2667","ccb2fdb40d9542181dbe96630bdd98d1336b1cdfabb8ccb38b80d3d9b2775119",16,"concrete-saturated-standing","10-compact-transfer-beam-bank",false,"box",""],"22525":["2697","c234b9d36c084783027de1cd5e37b6c76bf1bf4b649e710a2d8d82d4b14a6feb",16,"concrete-saturated-standing","10-compact-transfer-beam-bank",false,"box",""],"22483":["2676","8fdf5c63d0004ba28241c50a4b5ec5e44881c9532d8902c8337ffc2bc40b412c",16,"concrete-saturated-standing","10-compact-transfer-beam-bank",false,"box",""],"21478":["2614","b5342e1ba3e6dd8ddd162e970ec287158b363d5d4136f51b1c29ad5c11b6ac95",18,"opaque-worldspace-far","11-giant-thin-platform-underside-bank",false,"box","slab"],"21466":["2614","7571145c85d0c73e5006da7efc6c5122e98dd217a68e022a0fa8d7bcc3fa01df",18,"opaque-worldspace-far","11-giant-thin-platform-underside-bank",false,"box","slab"],"18242":["1957","bc1bd829f0c158813875bb43e7e54ff069b5d6b8d49c9c3cbb1fc73abc8612c7",16,"concrete-saturated-standing","12-wide-deep-transfer-apron",false,"box",""],"59469":["6827","4951bdeb4cbf019d3d7625e29451380ac9ec465f285490d74d84a1b9b0c32be7",16,"concrete-saturated-standing","13-tower-edge-nine-metre-support",true,"box",""],"17410":["1797","aa3106fec9353ddf5d5c5e0238678f59ddc8cb5fc030b07ed9d6d0d4a834feab",16,"concrete-saturated-standing","14-bridge-paired-support-vertical",true,"box",""],"17409":["1797","11ff0f055d1a780c4814f25c0efc1d8bd95dc533c92810d9bf697b5153df5473",16,"concrete-saturated-standing","15-bridge-paired-support-transfer-cap",false,"box",""],"12666":["1426","eb272fe7fa4c455322b65f17c305afcf88290f8b8715f7e9da16431627cd76cd",18,"opaque-worldspace-far","16-long-platform-underframe-bank",false,"box","slab"],"329":["57","3b9e12891ffd6bebab59df559e0ac81a7ac85bd63a3f8f15c3f07639040abf3d",18,"opaque-worldspace-far","16-long-platform-underframe-bank",false,"box","slab"],"2969":["314","79beccb7dd6bd96295d41cf481e55ed5581dbe093a1e4ceb7cff39c892318a5c",18,"opaque-worldspace-far","17-large-terrace-deck-bank",false,"box","slab"],"2970":["315","5dc1f48c8010e05e98472e1849ad3197995cae36cd2849f0c7f14f2111460774",18,"opaque-worldspace-far","17-large-terrace-deck-bank",false,"box","slab"],"5543":["891","dbd6ee1c8977b64fa576ad0adc58220fcdff5268a10b902358c1af86b19bc1c6",18,"opaque-worldspace-far","17-large-terrace-deck-bank",false,"box","slab"],"20678":["2545","9bac359e6fcb3ba2b70636e9d193a33bc4932d386af79874a98278b12da46c43",18,"opaque-worldspace-far","17-large-terrace-deck-bank",false,"box","slab"],"20037":["2328","1c2bc4243264602e066943039565e1ffbe5361bd53b18ac2b0b6fd422277325f",19,"opaque-worldspace-far","18-tin-terrace-grouped-lap-bank",false,"box","slab"],"25669":["3231","a58fdd8aaf332b1a47ab86558aab18929957b0ce6014f07c458da1159d308b09",19,"opaque-worldspace-far","18-tin-terrace-grouped-lap-bank",false,"box","slab"],"25670":["3232","3df3fb8cb61888519fb0f5ca6823f925ec6bfe09003c29905f558952bf9a8a96",19,"opaque-worldspace-far","18-tin-terrace-grouped-lap-bank",false,"box","slab"],"25674":["3236","90e60f15ab794fc8eef3c361e3569e20bc8b62cc85f15ff5c44fe880f545dafc",19,"opaque-worldspace-far","18-tin-terrace-grouped-lap-bank",false,"box","slab"],"25675":["3237","a32015c9211088c153c74564331ee3efaa64534afbda43ed321e3d58d86d34e3",19,"opaque-worldspace-far","18-tin-terrace-grouped-lap-bank",false,"box","slab"],"25676":["3238","3246a4b0bee1a52db29d9df5b5f76161b8c556a96a53f16956c4f6d61fbe291d",19,"opaque-worldspace-far","18-tin-terrace-grouped-lap-bank",false,"box","slab"],"25677":["3239","777644124d2e1c1e11785c37c6561a94a4fd1f5ee0bfdd082c87847a3812e2f8",19,"opaque-worldspace-far","18-tin-terrace-grouped-lap-bank",false,"box","slab"],"25678":["3240","0773e9bfac8065774c90152e48f8f02c55a33738d3339c9bce4416daa8234761",19,"opaque-worldspace-far","18-tin-terrace-grouped-lap-bank",false,"box","slab"],"25683":["3245","c6511f7323f41a3e36215efad03392882b2c4b1f1c764c7c9e54268c64cd1e9b",19,"opaque-worldspace-far","18-tin-terrace-grouped-lap-bank",false,"box","slab"],"25684":["3246","675edc400041dad89eeb18c525c45725045e2a91f36a194e3082193e198d537c",19,"opaque-worldspace-far","18-tin-terrace-grouped-lap-bank",false,"box","slab"],"20093":["2336","88a494ab891a8b2b13bd3a1719edab0fdf8a32a20ff756a1b17ca233a49e0b51",19,"opaque-worldspace-far","18-tin-terrace-grouped-lap-bank",false,"box","slab"]};
function known(s:Source):boolean {
 const expected=ALLOWED[s.piece];
 return !!expected&&JSON.stringify(expected)===JSON.stringify([s.sourceGroup,s.nativeHash,s.paint.as,s.phase,s.design,s.preserveBottom,s.sourceShape,s.sourceKind])
    &&([18,19].includes(s.paint.as)?s.phase==='opaque-worldspace-far':s.paint.as===16&&s.phase==='concrete-saturated-standing'&&s.half[1]!*2>=1.2-1e-6);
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

export class H22OpaquePilot {
  private readonly byCell = new Map<CellId,Entry[]>();
  readonly held:{piece:string;cell:CellId;reason:string}[]=[];
  /** Data is only loaded when the caller explicitly opts in, on desktop.
   * Stale source or mismatched whole-cell local bytes fail closed. */
  constructor(private readonly cells:Cells,data:PilotData){
    if(data.format!=='nd2-v31-h22-opaque-banks-proof-v1'||data.sourcePin!=='854c5ef61bb0f3c9c8b8d782481c63d98c72c081'||data.cells.length>56||new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)throw Error('Unsupported art format');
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
