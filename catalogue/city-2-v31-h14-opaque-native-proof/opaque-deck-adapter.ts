// Optional, desktop-only, H14 exact-source worker-free FAR renderer adapter. Does not alter Cells.solid,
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
// Exact owner allowlist generated from verified H14 source fits only.
// Never extend paint-code support to a generic material or owner.
const ALLOWED:Record<string,readonly (string|number|boolean)[]> = {"1410":["212","f25dd7452af94ddf495fbbd747c26ccfc38ad1a8aa055ab5ed202ed1771dcadf",16,"concrete-saturated-standing","01-low-bridge-pier-flared-capital",true,"box",""],"1416":["212","21d26609d54d3b9dca245456093b2c156cef068d65252423f2cee587c2ee043d",16,"concrete-saturated-standing","01-low-bridge-pier-flared-capital",true,"box",""],"1104":["212","590ac766776f105506734002877849a1ed884b9d8d933255a4cef1b061d8376b",16,"concrete-saturated-standing","01-low-bridge-pier-flared-capital",true,"box",""],"15518":["1668","5c86e89c9007bafd45c420ed8011eb8b366f9da8a01d5cdced91ada2148ca190",16,"concrete-saturated-standing","02-lower-bay-deep-concrete-pier",true,"box",""],"15521":["1668","dfd3b283ee223d2c6cddbfadbe8f0f9a82ccd7b600cef23e1b9eb70e872733d5",16,"concrete-saturated-standing","02-lower-bay-deep-concrete-pier",true,"box",""],"239":["6","d09ead402af8ab370ddc0fb0a867c557a8219c60e8489f51a10c40600b2b6d2c",16,"concrete-saturated-standing","03-hanging-village-paired-column",true,"box",""],"236":["6","8e25679cba5dbaa796068ee6d14339ea5db09325c4f0e91f6419f5b170a89e06",16,"concrete-saturated-standing","03-hanging-village-paired-column",true,"box",""],"237":["6","48cbf3d1fe7b325ca72ffb66196cf6fd8191accb66f040529414e08c65b2bd67",16,"concrete-saturated-standing","03-hanging-village-paired-column",true,"box",""],"238":["6","286ae2077e74eaa327b67323f4eb789de4fb83f42a21d7c733060040e9c0864a",16,"concrete-saturated-standing","03-hanging-village-paired-column",true,"box",""],"245":["6","d88b3dcff0f7dad6490b25d9709652696d2cb9bfa9a811b7626e142d5ea0d0cc",16,"concrete-saturated-standing","03-hanging-village-paired-column",true,"box",""],"243":["6","7dc933eda481c22802b3e4dc73ee87c9588ea1fecf162e2cfc988c2c2535e30a",16,"concrete-saturated-standing","03-hanging-village-paired-column",true,"box",""],"235":["6","6005c4bb04fc35a07508a05bfcdc0b4d824a2170cd4f0b6864e49fea25fe48c4",16,"concrete-saturated-standing","03-hanging-village-paired-column",true,"box",""],"241":["6","c61e4a4e531a6e772b2de4cc6dc76fe09a0c837132b7cabd1c64e59edf1bc14d",16,"concrete-saturated-standing","03-hanging-village-paired-column",true,"box",""],"2938":["297","525b737b19bfd067f73d092f6156331a8016f3a2c7676554d9d012132b8431cc",16,"concrete-saturated-standing","04-tea-hill-slender-fluted-column",true,"box",""],"2937":["297","f6873ac95b1b039451d28e0d42bff0e877b3d4ce6a127bf842270343390c1782",16,"concrete-saturated-standing","04-tea-hill-slender-fluted-column",true,"box",""],"2942":["297","0826cdb4f035d08bbd52d80198e670819dc7e7bfeae83e7036762e9c05bfde26",16,"concrete-saturated-standing","04-tea-hill-slender-fluted-column",true,"box",""],"2941":["297","a86c9142a0f2296c743afc2c82489b493c7af11f00ef48414ef972d93cf79faf",16,"concrete-saturated-standing","04-tea-hill-slender-fluted-column",true,"box",""],"2939":["297","9d2dd26f44c98a1b7b953500fef89e487feb174da8e8a8836d83a8ec88f67b9f",16,"concrete-saturated-standing","04-tea-hill-slender-fluted-column",true,"box",""],"2940":["297","1c8ef41c1cda2fd38c9bc109ff51f818db42f745234c2d5ce8cfc43b9295dede",16,"concrete-saturated-standing","04-tea-hill-slender-fluted-column",true,"box",""],"1228":["212","fc4bc4d0a5bb30697362351482dd3cf96d952aac450206941a008dfd3ce118be",18,"opaque-worldspace-far","05-low-bridge-tile-transfer-square",false,"box","slab"],"1381":["212","700095ca23a293a756560a742ad0a25d82b8eb288851b5149caabbc965cd14e5",18,"opaque-worldspace-far","05-low-bridge-tile-transfer-square",false,"box","slab"],"1375":["212","8ad73639acb35ee52fe02f4245ba720db63fe27be2371634e3338af253777c62",18,"opaque-worldspace-far","05-low-bridge-tile-transfer-square",false,"box","slab"],"1534":["212","c040cb9160176494a608205b15b39541f63657ab61446b4b2e5c5c6d84c6c2f1",18,"opaque-worldspace-far","05-low-bridge-tile-transfer-square",false,"box","slab"],"505":["136","edace49a804d5f8fe06f38b857ed1e0fd6b43b709890721aa0204f972066d738",18,"opaque-worldspace-far","06-long-housing-deck-soffit",false,"box","slab"],"15725":["1668","d447ac78880c15719c8a52f7bdb168e2b34c8f352c73a811f5f872cf4f9d5d13",18,"opaque-worldspace-far","06-long-housing-deck-soffit",false,"box","slab"],"15686":["1668","b1990883524f5c0310c9e09ccc194a9f7501bea213aa66e4111a4bf91e660cac",18,"opaque-worldspace-far","06-long-housing-deck-soffit",false,"box","slab"],"15709":["1668","2caa3a381d351a2ddd3cc1e9d93542e85521901017f611adff68b72d160636f6",16,"concrete-saturated-standing","07-short-gallery-molded-edge",false,"box","slab"],"15695":["1668","50a43c0157a23738dbed22973251c745c0504a404fff5efca9edcb427bfd6f42",16,"concrete-saturated-standing","07-short-gallery-molded-edge",false,"box","slab"],"15562":["1668","a1c52ec41c332b721100291364d44944692e12cb20f99d362afe02c20c76836b",19,"opaque-worldspace-far","08-steel-shell-raked-inset-field",true,"homes","shell"],"15560":["1668","183d671278abc5cbfa89e436470f58152fa399bcfd71c08e8978d1dbb2912576",19,"opaque-worldspace-far","08-steel-shell-raked-inset-field",true,"homes","shell"],"15566":["1668","4be8dfe0d1f7c741fdff7e3b8bc1c06812f9c2fdba26870de2c5f911e8222ff9",19,"opaque-worldspace-far","08-steel-shell-raked-inset-field",true,"homes","shell"],"2349":["279","50c8edd4fcfa0d47ed783cdbc2f8f2545fc2586b71f1284fea6764ab0ea3481a",38,"opaque-worldspace-far","09-low-bridge-short-raked-girder",true,"box","truss"],"2949":["300","273392dc536a18832da688a8abe67784b81fa7dcd50252d9344518fd66c8667e",38,"opaque-worldspace-far","10-tea-hill-long-shear-girder",true,"box","truss"],"246":["6","abefc8d03bddc987971f8e5c742fec9229bc90d5f7e31938adb900b45e33a688",19,"opaque-worldspace-far","11-painted-transfer-box-folded-flange",true,"box",""],"247":["6","a8714ea9669f99b4dda9536cfd95b0ac5f0e07ca79a9f4387d37672a2f796a5f",19,"opaque-worldspace-far","11-painted-transfer-box-folded-flange",true,"box",""],"2944":["297","0cb13abf239984de7a11d589736c271fccb1700edd243093111918daad7d5d0b",19,"opaque-worldspace-far","11-painted-transfer-box-folded-flange",true,"box",""],"2943":["297","d4c5f18404c9df251ac6c73aeb610612fa93bb232eadf24137a8a21010b658bf",19,"opaque-worldspace-far","11-painted-transfer-box-folded-flange",true,"box",""]};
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

export class H14OpaquePilot {
  private readonly byCell = new Map<CellId,Entry[]>();
  readonly held:{piece:string;cell:CellId;reason:string}[]=[];
  /** Data is only loaded when the caller explicitly opts in, on desktop.
   * Stale source or mismatched whole-cell local bytes fail closed. */
  constructor(private readonly cells:Cells,data:PilotData){
    if(data.format!=='nd2-v31-h14-source-opaque-proof-v1'||data.sourcePin!=='e6e76aec36c285e6da5d4933d765d9896be32165'||data.cells.length>50||new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)throw Error('Unsupported art format');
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
