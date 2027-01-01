// Optional, desktop-only, H16 exact-source worker-free FAR renderer adapter. Does not alter Cells.solid,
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
// Exact owner allowlist generated from verified H16 source fits only.
// Never extend paint-code support to a generic material or owner.
const ALLOWED:Record<string,readonly (string|number|boolean)[]> = {"50248":["5060","89783631857b57662bed2ab49e121d60dd5bd7cb919c19747b27f8e1967ec23c",16,"concrete-saturated-standing","01-bell-round-blade-ribbed-spine",true,"box",""],"50249":["5060","2c0db4684c22428621cad2f24bb952e38b74ce3355b817404b26d80905d2c8bf",16,"concrete-saturated-standing","02-bell-round-blade-recessed-chevron",true,"box",""],"50247":["5060","848f3e22e67d2fe3cdbea58a20de27cfd97edd3325a653c639696cc78e9b60d5",16,"concrete-saturated-standing","03-bell-round-narrow-stepped-pier",true,"box",""],"50237":["5060","23421ee2153f0b60e86081f1f6ddeeed85526e40ec1989de655d57263f0bfad8",16,"concrete-saturated-standing","03-bell-round-narrow-stepped-pier",true,"box",""],"42240":["627","a8d6edc91f620ee6edc8574ae81b5972d41eb1e754771b1a1c6cf7746bdc3a22",16,"concrete-saturated-standing","04-mask-yard-cassette-wall",true,"box",""],"41612":["627","808975f6f9cc262a4e182dfc902524279d385b74a0d042d4a518bda888f61596",16,"concrete-saturated-standing","04-mask-yard-cassette-wall",true,"box",""],"41642":["627","a98ca48cfa8b4c3a0efc4f565b2b7792f4206eb2afd10336f095d69f9fd53e61",16,"concrete-saturated-standing","04-mask-yard-cassette-wall",true,"box",""],"41500":["627","dab2bcd8128d917b2f99b04f301706ed120be5c040a1514297fac3a4dd1a8584",16,"concrete-saturated-standing","04-mask-yard-cassette-wall",true,"box",""],"41401":["627","8e1bd87eddb2c6c1a05c8dccc7aa26be045d54f6a7d3062e976642d13f63a773",16,"concrete-saturated-standing","04-mask-yard-cassette-wall",true,"box",""],"41584":["627","44495bdcd363f1db79b0cd4d838024a67476d0129c765bdc7d758985a648a757",16,"concrete-saturated-standing","04-mask-yard-cassette-wall",true,"box",""],"41472":["627","429a836fde73e1143cd47e138be569006519184f2a990d46d18140076688a96b",16,"concrete-saturated-standing","04-mask-yard-cassette-wall",true,"box",""],"41373":["627","5dfa9dca2c714e3cc5bcaa8f5194752e80da62285238b9d724ea71b5275a6545",16,"concrete-saturated-standing","04-mask-yard-cassette-wall",true,"box",""],"42289":["627","d8c037354085b73cdb940b2dc02d18004782df5e15766010e7f57f4803042bda",16,"concrete-saturated-standing","04-mask-yard-cassette-wall",true,"box",""],"21259":["2581","0f2ed7bbe67ef82fe638118bc78fc07c8f287a6f7bb32f980a09f63ce0da3a43",16,"concrete-saturated-standing","05-mask-yard-pier-tiered-collar",true,"box",""],"21253":["2581","12c475c3497e4c6404f48065584c68b75a0302c9438be1741dad87c1751f7ccf",16,"concrete-saturated-standing","05-mask-yard-pier-tiered-collar",true,"box",""],"21256":["2581","9cb12b00baae8b390479d567dd5498ebc60e6d8f233bdff542c9bf47e44f5219",16,"concrete-saturated-standing","05-mask-yard-pier-tiered-collar",true,"box",""],"2929":["296","90cace30f11f0f153a5114df25d192d1d05d65367e1b81f0a69ff410808e1c52",16,"concrete-saturated-standing","05-mask-yard-pier-tiered-collar",true,"box",""],"2932":["296","b4a3cf7220f831bcddd37f966490a11d4f0553ba5de87353b59b842ed779bbfb",16,"concrete-saturated-standing","05-mask-yard-pier-tiered-collar",true,"box",""],"2931":["296","9fddac23bbcf17256c4e383bbaba6b494543e6828349fb289b850e775309071a",16,"concrete-saturated-standing","05-mask-yard-pier-tiered-collar",true,"box",""],"2928":["296","c48f7599f60ab22a8d7b6935d8b4e9d0bbda9a085bd69b068d86bc4948c6e26c",16,"concrete-saturated-standing","05-mask-yard-pier-tiered-collar",true,"box",""],"50253":["5060","192b700b8b5dc3ad2c21a39c63c220b2ecf8537cbaac14a05be0068fe90bda08",18,"opaque-worldspace-far","06-bell-round-cantilever-diaphragm",false,"box","slab"],"41570":["627","b94d52af36042706f518b4ce4c46818e0180b63b2ebf1449c8268022c9c5b177",18,"opaque-worldspace-far","07-mask-yard-double-rib-deck",false,"box","slab"],"41672":["627","378fc0aedc2f782b8d67f60732bd88b3544abcd33de6bd499045ce46613f00f3",18,"opaque-worldspace-far","07-mask-yard-double-rib-deck",false,"box","slab"],"20661":["2539","7b8a37f7620ba8311899d4a7919ce65e87562f6950f7c5e1fd26939602115e68",18,"opaque-worldspace-far","08-still-pool-gallery-diaphragm",false,"box","slab"],"20658":["2538","4ec4c2cc90c76d32b28852607d386af5c5b010df1a0952b7e2632d7250a34ca0",18,"opaque-worldspace-far","08-still-pool-gallery-diaphragm",false,"box","slab"],"20655":["2537","f6b0c119f1071bca32b0721173d7539b6452401f12b616a43ff4a5c15ad3e1b7",18,"opaque-worldspace-far","08-still-pool-gallery-diaphragm",false,"box","slab"],"15474":["1665","4133319eb95d4456f63784ced669c9d8b796e639136a47b42878e2ceff79f0f3",18,"opaque-worldspace-far","09-terrace-longitudinal-joist-deck",false,"box","slab"],"15498":["1665","8937f9263057e9abf92f2330080517db604fb7cf168fa1a2a2b335771c08e23d",18,"opaque-worldspace-far","09-terrace-longitudinal-joist-deck",false,"box","slab"],"15456":["1665","38671b76fef7f103bd3c5475782678a3afb366dd2069e045c404550e51ad30bb",18,"opaque-worldspace-far","09-terrace-longitudinal-joist-deck",false,"box","slab"],"2926":["295","499bcf469331405832476fe05423a56cbca212a5c468da518c508a309e6d5c1d",18,"opaque-worldspace-far","10-long-transfer-alternating-coffers",false,"box","slab"],"21884":["2645","d48ef793e2223014f8cd84bd91d5cfab226e7cc7db0bb83ab6df0e6f6950309b",16,"concrete-saturated-standing","11-broad-transfer-thick-closed-rib",false,"box",""],"22499":["2684","59923ae24dd3a154ff8886f3dcb08e2979fbcc923ef3dc7beb8cf2d3de2607c0",16,"concrete-saturated-standing","11-broad-transfer-thick-closed-rib",false,"box",""],"21888":["2647","ebd0735467049b06537ce64f30c4ccbb393b8cba5c65adaa5546ce7f41e498fe",16,"concrete-saturated-standing","11-broad-transfer-thick-closed-rib",false,"box",""],"21260":["2581","f401af71409fdfd2ff632d9653d53b955a3d32519132902c055d714aa293e5a0",16,"concrete-saturated-standing","11-broad-transfer-thick-closed-rib",false,"box",""],"21349":["2595","a4d73c0861cfd9e411ccaa2b1a2ebd1e8c496964762389302ef6b380e5133af4",16,"concrete-saturated-standing","12-high-rise-repeating-collar-pier",true,"box",""],"21258":["2581","296fbf35707d9999447b1af5cd3c78d412b88ffb92f30fb1a93c17fa0b659cb9",16,"concrete-saturated-standing","12-high-rise-repeating-collar-pier",true,"box",""],"21252":["2581","07db603c9e98a737829b1e3433e5ffcb4c9f5e4a3079a47803018d80d14eefe7",16,"concrete-saturated-standing","12-high-rise-repeating-collar-pier",true,"box",""],"21255":["2581","1dfff1309a2116a9b87dab8289c5a5fdcdc8029704a51d0ba722e64c900d4791",16,"concrete-saturated-standing","12-high-rise-repeating-collar-pier",true,"box",""],"21257":["2581","7cdbec6b611e99287793eaa9be55b722dae340516854566baee7d25ec409f6ff",16,"concrete-saturated-standing","12-high-rise-repeating-collar-pier",true,"box",""],"21254":["2581","57d6ad3e9c17cecfa6d5324a11d894a08a4c682b03b3f5348021b561bf31f55e",16,"concrete-saturated-standing","12-high-rise-repeating-collar-pier",true,"box",""],"21359":["2595","06f0c8bffde5c453139554f07ca91fb32832efa84ef77fae9660f658e676c5a2",16,"concrete-saturated-standing","13-stepped-service-rib-platform",false,"box","slab"],"21370":["2595","3502c3c7d6ad23c5d59f85d446ba6ed202e1e11ef8b0c28609dd11900a8e680a",16,"concrete-saturated-standing","13-stepped-service-rib-platform",false,"box","slab"],"2933":["296","ff5f19dfcc412db5aca693ebf183d433d18979f7205595b604d66e630c51e7c3",19,"opaque-worldspace-far","13-stepped-service-rib-platform",false,"box",""],"2934":["296","a88fac701605616d879ec01c3c276c652acefe6c52a0166fbbf83ccad2547b2a",19,"opaque-worldspace-far","13-stepped-service-rib-platform",false,"box",""],"21288":["2581","6711d1e0eb1e2532e5e1bc7eddc09e947c75d215f74ef2c6cc8dbbee08e3b6df",18,"opaque-worldspace-far","14-long-viaduct-broad-bearing-coffers",false,"box","slab"],"21289":["2581","c37e75ba20479ca96db257b217812c778c55f0ade0e363f4cadc9461e237867e",18,"opaque-worldspace-far","14-long-viaduct-broad-bearing-coffers",false,"box","slab"]};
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

export class H16OpaquePilot {
  private readonly byCell = new Map<CellId,Entry[]>();
  readonly held:{piece:string;cell:CellId;reason:string}[]=[];
  /** Data is only loaded when the caller explicitly opts in, on desktop.
   * Stale source or mismatched whole-cell local bytes fail closed. */
  constructor(private readonly cells:Cells,data:PilotData){
    if(data.format!=='nd2-v31-h16-source-opaque-proof-v1'||data.sourcePin!=='7b8b3eaf09dc262ff3538e605e7c3244a37980ab'||data.cells.length>56||new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)throw Error('Unsupported art format');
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
