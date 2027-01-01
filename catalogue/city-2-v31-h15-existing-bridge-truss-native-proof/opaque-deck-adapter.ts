// Optional, desktop-only, H15 source-revalidated worker-free FAR renderer adapter. Does not alter Cells.solid,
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
// Exact owner allowlist generated from verified H14 structural source fits only.
// Never extend paint-code support to a generic material or owner.
const ALLOWED:Record<string,readonly (string|number|boolean)[]> = {"2778":["286","61bdd5f55713834f20b41bb7b8fdb8e3e19015578715247af924c36a66ba1e48",38,"opaque-worldspace-far","01-shallow-kingpost-transfer-lattice",false,"box","truss"],"2948":["299","93cfe8f82fa543224b8356a0450312b8454bfc9f787dc66f709b3dca9fd75032",38,"opaque-worldspace-far","02-deep-k-braced-transfer-truss",false,"box","truss"],"485":["123","fef723340b5de26dfdc389ddfd0b4da03c4fd76d2d0db5665068101800f2f50f",38,"opaque-worldspace-far","03-x-chevron-rail-lattice",false,"box","truss"],"205":["4","971d63bd7a4ad92ef30fbb8d19a758c50f427053e1b9c75ee982163a5ca57445",19,"opaque-worldspace-far","04-folded-closed-steel-transfer-web",true,"box",""],"252":["7","8fca96178a652a524c1dd2d17f6d39b5bf498b1d3e0d2e8369e2bc7a0cbc4d53",19,"opaque-worldspace-far","04-folded-closed-steel-transfer-web",true,"box",""],"202":["4","3d0b174d4a410de9eeb8719e1be291c2192ce5050355b2fce27ed93164145bf9",16,"concrete-saturated-standing","05-shouldered-masonry-portal-pier",true,"box",""],"204":["4","80fa46f48ade0fbe1e47850eb99a1138767ecb0c3bafb4be864e49efb178ba76",16,"concrete-saturated-standing","05-shouldered-masonry-portal-pier",true,"box",""],"249":["7","29862d50556e7ec14432634cc3c267f51befb88aba50105bd73714ec61a329d7",16,"concrete-saturated-standing","05-shouldered-masonry-portal-pier",true,"box",""],"251":["7","a085845e0adf5e515b1ee6fb900efb3f7b961c8a0f4e1a1e55f72330543077f0",16,"concrete-saturated-standing","05-shouldered-masonry-portal-pier",true,"box",""],"201":["4","2567704052673986e0bcc656f64e2876183038376f098fe5b7b5f2cebeb8e37b",16,"concrete-saturated-standing","06-tiered-square-bearing-footing",true,"box",""],"203":["4","76d71d2b6e804297b546f8bd3dc8a4b10deaa4acffe27057337d832192d2c168",16,"concrete-saturated-standing","06-tiered-square-bearing-footing",true,"box",""],"248":["7","928d866379d2bfb89fef976d5ca11e05fbb69350e02037f3cfc5bec1edb75cc6",16,"concrete-saturated-standing","06-tiered-square-bearing-footing",true,"box",""],"19594":["2125","a05657f0a80305010b00e6b83f13002db992377a73f3d1deba61aab3b5b6c86f",19,"opaque-worldspace-far","07-folded-steel-lap-wall-bank",true,"box",""],"19588":["2125","24c74efc3cdda11e27834d97c5d4b789fbfc090448908855eabe9453a58534ce",19,"opaque-worldspace-far","07-folded-steel-lap-wall-bank",true,"box",""],"19548":["2125","0f6e3b415de42e82ce767caf28671b914252a4e3fb87194064b1d06bbefa869c",19,"opaque-worldspace-far","07-folded-steel-lap-wall-bank",true,"box",""],"19582":["2125","ce1b6d033a45da60157db0147607e2fa5eb43c93558b3ea27db7796140a6e9f5",19,"opaque-worldspace-far","07-folded-steel-lap-wall-bank",true,"box",""],"19524":["2125","beb450881ee3d9178a3bb882ded5bbfed38d049d367cb0d9aeca79bd78f33314",19,"opaque-worldspace-far","07-folded-steel-lap-wall-bank",true,"box",""],"19530":["2125","c7bfedeea1a1bbc11d4d170367c57b386e12f4f2fdbc4d38bfcb58cb2f6bf30f",19,"opaque-worldspace-far","07-folded-steel-lap-wall-bank",true,"box",""],"19553":["2125","4a15b6f76fa379d49c98ab74f75759d92de03a61d79cd961bdfbd1df0bdc30c7",19,"opaque-worldspace-far","07-folded-steel-lap-wall-bank",true,"box",""],"19536":["2125","30a3d19f264e0e6b5db0acead874235fea81c89b84cca36acaf1da6f37a64425",19,"opaque-worldspace-far","07-folded-steel-lap-wall-bank",true,"box",""],"19542":["2125","7d0d3890c39e9daed35952c8c90ab93a3b97a700a97ef3b04ffe468f0082b118",19,"opaque-worldspace-far","07-folded-steel-lap-wall-bank",true,"box",""],"19570":["2125","6db5b9b8433c857ba1bc452ad64221ed00970114152012e12e6e9f293f7f8d86",19,"opaque-worldspace-far","07-folded-steel-lap-wall-bank",true,"box",""],"19576":["2125","ff043532305570569d608a70844b078b535d5cb2490e7bb2f545f01ff0794a8b",19,"opaque-worldspace-far","07-folded-steel-lap-wall-bank",true,"box",""],"19558":["2125","58535462cebd0ac1aaaf1aaa5c8a1de3980eeaf9e4626c4903cab3056760ece2",19,"opaque-worldspace-far","07-folded-steel-lap-wall-bank",true,"box",""],"19564":["2125","1d855f583e88b98284967b66af2c19677f6fa28d486097bbb7d3e33926c1eb0d",19,"opaque-worldspace-far","07-folded-steel-lap-wall-bank",true,"box",""],"17427":["1799","11b3d1aeacb8ce2ae8d63058bb4929cf4d3c4926c25df7e55b6944a70f7243e4",18,"opaque-worldspace-far","08-haunched-transfer-deck-fascia",true,"box","bridge"],"17431":["1799","b6ba9cceb9928165b650b2ff9c5fbe6696df033cb23d0e467063978b4aafbdda",18,"opaque-worldspace-far","08-haunched-transfer-deck-fascia",true,"box","bridge"],"17439":["1799","436651168f21bf1aba231005d2bddd17e7569a76b064889260f13d1031a8db51",18,"opaque-worldspace-far","08-haunched-transfer-deck-fascia",true,"box","bridge"],"17443":["1799","ee112057f364df0ce992b860aaec52013b2f009e86de5ebf9418ac713aad9a7b",18,"opaque-worldspace-far","08-haunched-transfer-deck-fascia",true,"box","bridge"],"21206":["2576","1d7701d58d8f705d76a6c7bee72c3b7f2d8bbb58da63a94871a44cb669ce819d",16,"concrete-saturated-standing","09-tall-collared-compression-pier",true,"box",""],"21203":["2576","95e4fff300ada80434f02575b476bcb7f2e8301295187317830f9a30510b049b",16,"concrete-saturated-standing","09-tall-collared-compression-pier",true,"box",""],"21209":["2576","15e23ff417c5c7b7fa2fd66a0685fda634c48170ce0d70e5df26582dbf866b79",16,"concrete-saturated-standing","09-tall-collared-compression-pier",true,"box",""],"21202":["2576","7b0706c5c13b2cc505afb72f3c686874313c3d43a61ff9c226ba00a5f9303df5",16,"concrete-saturated-standing","09-tall-collared-compression-pier",true,"box",""],"21210":["2576","1b7724be33bc92c9ff38661e0a4d3317ca0572f269229294f0e82894d02a5432",16,"concrete-saturated-standing","10-short-crossfold-pier",true,"box",""],"21207":["2576","5c35da2d1fc32c1a8c68795fa024858c4243923b030a16b63526b26eb2121dd2",16,"concrete-saturated-standing","10-short-crossfold-pier",true,"box",""],"21204":["2576","6e63881aa52483d12a173228d736804515d3969d01b1fd717e242f51141dbe2e",16,"concrete-saturated-standing","10-short-crossfold-pier",true,"box",""],"21240":["2576","ae2afac2b31b3966cb5833bf7e221254c7acbd5f236941c2e080e6239e3f1d2a",18,"opaque-worldspace-far","11-deep-platform-drip-fascia",true,"box","slab"],"21211":["2576","855853e336120ac8dfcdec53500ef97029dc9524a32fd181aa9de6200d0203af",16,"concrete-saturated-standing","12-broad-tiered-bearing-base",true,"box",""]};
function known(s:Source):boolean {
 const expected=ALLOWED[s.piece];
 return !!expected&&JSON.stringify(expected)===JSON.stringify([s.sourceGroup,s.nativeHash,s.paint.as,s.phase,s.design,s.preserveBottom,s.sourceShape,s.sourceKind])
    &&([18,19,38].includes(s.paint.as)?s.phase==='opaque-worldspace-far':s.paint.as===16&&s.phase==='concrete-saturated-standing'&&s.half[1]!*2>=0.8-1e-6);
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
 // Candidate component triangles have their independently tested geometry; validation already decoded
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

export class H15TrussPilot {
  private readonly byCell = new Map<CellId,Entry[]>();
  readonly held:{piece:string;cell:CellId;reason:string}[]=[];
  /** Data is only loaded when the caller explicitly opts in, on desktop.
   * Stale source or mismatched whole-cell local bytes fail closed. */
  constructor(private readonly cells:Cells,data:PilotData){
    if(data.format!=='nd2-v31-h15-source-structural-proof-v1'||data.sourcePin!=='43c4aa16b63fff490a1ce5b805fa2e0a1005720e'||data.cells.length>50||new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)throw Error('Unsupported art format');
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
