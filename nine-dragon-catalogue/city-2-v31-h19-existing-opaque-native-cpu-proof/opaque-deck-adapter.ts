// Optional, desktop-only, H19 exact-source worker-free FAR renderer adapter. Does not alter Cells.solid,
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
// Exact owner allowlist generated from verified H19 source fits only.
// Never extend paint-code support to a generic material or owner.
const ALLOWED:Record<string,readonly (string|number|boolean)[]> = {"216":["5","fa0479dca5ad437d787bb8ceeba9ed598f9444d3f10b87cdffc71009829736ea",16,"concrete-saturated-standing","06-tall-square-pier-outer-compression-collars",true,"box",""],"217":["5","36c41f5fab541df3cc8cb470d8c2682c4f4c3328e0ffa915f06ea7ccfd6b97f6",16,"concrete-saturated-standing","06-tall-square-pier-outer-compression-collars",true,"box",""],"229":["5","15c29d36c0445b4eb970b002fdc73c64d20fa0a916bbaf52e624cc4905c86b3c",16,"concrete-saturated-standing","06-tall-square-pier-outer-compression-collars",true,"box",""],"228":["5","cfac62be9961cdfa1ee3e776ee0f4a8d97d74b7127979923cbd14e5943894567",16,"concrete-saturated-standing","06-tall-square-pier-outer-compression-collars",true,"box",""],"227":["5","3274b8b69459b6d09b2f3a5d613d04c59bb30cfdf0e357ae2979cc39cc3866fa",16,"concrete-saturated-standing","06-tall-square-pier-outer-compression-collars",true,"box",""],"214":["5","69615c40e0726c6b063950407a422e78ba46a390b2b2817c38fd2901749c8287",16,"concrete-saturated-standing","07-medium-square-pier-interlocking-flanges",true,"box",""],"213":["5","225efe858f81fdf1d97bb92fcfeb21c1a28fb903e3b937f140289c3bae34aedf",16,"concrete-saturated-standing","07-medium-square-pier-interlocking-flanges",true,"box",""],"211":["5","52cb5d0ff82b3833012157f8b9e28752eff49cdd1a2dee10ac7d5b559a7e87ff",16,"concrete-saturated-standing","07-medium-square-pier-interlocking-flanges",true,"box",""],"208":["5","7c865df133c7a9337a496d5aa30c0e5f083ac3e81d2a5ff8501598918d019992",16,"concrete-saturated-standing","08-broad-square-pier-capital-plinth",true,"box",""],"210":["5","dd671f96307c9d5737ff1a2b3b36e4a57dc70fafe149cb4444480297b39b478f",16,"concrete-saturated-standing","08-broad-square-pier-capital-plinth",true,"box",""],"232":["5","f61f14e2995f12e4e8c3217e4aaf91c30f0676602d3aa9fec73638eda9832ce9",19,"opaque-worldspace-far","09-tin-transfer-crossed-underframe",false,"box",""],"21560":["2619","7b41bb5abaf751f81ee00316ae00647306a73e883aa843d06d559c3d821ae89d",16,"concrete-saturated-standing","10-tall-rectangular-core-stacked-compression-bays",true,"box",""],"21559":["2619","90809a1ec8cb471f34610b97f901269ea433dddc3e528f4f1f081c7e35efbef4",16,"concrete-saturated-standing","11-square-podium-buttress-bearing",true,"box",""],"3879":["632","3ff3d870b39c3a2c274fb03ad448527f15517e3d5472bddb1ca6de6f36b1b079",16,"concrete-saturated-standing","12-long-transfer-closed-fascia-cassette",false,"box",""],"23811":["2777","e06cf2aee93203d92ec234d5170acb9d79b721a61f560145a0a44cd4eebde13a",19,"opaque-worldspace-far","13-tin-service-base-folded-rim",true,"box",""],"23740":["2754","20f87062f2bcce07aa24d9817a54416b4dd5a3b8628527a41b6eb2d56ede3c7b",16,"concrete-saturated-standing","15-service-base-transfer-rib-coffers",false,"box",""],"22287":["2668","01478c8bfe75e3402b6e80a328505f196a31aada36b0678b64b33242b8bf0f78",16,"concrete-saturated-standing","16-opaque-housing-level-rectilinear-bay",true,"box",""],"22323":["2668","7208838a8fe323b9f196858e40c2adf31825120ab27c671bd0bc31b94a30549d",16,"concrete-saturated-standing","16-opaque-housing-level-rectilinear-bay",true,"box",""],"22305":["2668","f22ffc3c7a82b7e79ad55bd3e18dc77ceda889139e1940611e39cfb9607db48f",16,"concrete-saturated-standing","16-opaque-housing-level-rectilinear-bay",true,"box",""],"22296":["2668","96938414b60c43ca95c99e33aa2022510dfadd02286e9d3a01265324e529b074",16,"concrete-saturated-standing","16-opaque-housing-level-rectilinear-bay",true,"box",""],"22314":["2668","e308c749e5ca8583bcf4fd65a6da5efa4bb0fd86c2af52fb0d6a067c7a0c45b1",16,"concrete-saturated-standing","16-opaque-housing-level-rectilinear-bay",true,"box",""],"20709":["2151","7a5926a844103def8599b4e60b7397e722136709c47f1bfa0cae7841e617fdfe",16,"concrete-saturated-standing","17-shallow-service-podium-closed-crossframe",false,"box",""],"23813":["2778","d324bc34a41a12c57ae1c9f258b4f172d6953dff80ec1cde3d028aa042c026bc",16,"concrete-saturated-standing","17-shallow-service-podium-closed-crossframe",false,"box",""],"21347":["2594","c8bbe800b8a30e39a68f6419a4e3fce5d4e0572e61d416b524046385f324dec7",16,"concrete-saturated-standing","17-shallow-service-podium-closed-crossframe",false,"box",""],"21459":["2614","8f71d52b514a2e591e2be35d7499df8c244249ace4eb07a6886f2cb139a3f32e",16,"concrete-saturated-standing","18-six-bay-slender-column-pier",true,"box",""],"21460":["2614","1e3653b58c832ee9f7579f3e1c22dd101c1c3a96c29652bf12736357b0afec1c",16,"concrete-saturated-standing","18-six-bay-slender-column-pier",true,"box",""],"21461":["2614","85a52a16081b1c4711b11dadce1dac9270aa19a310e8c1b6c21e7378c7dee5af",16,"concrete-saturated-standing","18-six-bay-slender-column-pier",true,"box",""],"21462":["2614","1175b329039882f5e3dae1f32a5c41e46cbad081fbe52b0873f1f50468d64da8",16,"concrete-saturated-standing","18-six-bay-slender-column-pier",true,"box",""],"21463":["2614","2af831cf2b5ed98d84177b36848e97d970d04055421c5e603586f2157b3890c0",16,"concrete-saturated-standing","18-six-bay-slender-column-pier",true,"box",""],"20673":["2544","4a4e8d249dd683aa8278ae78aefbcfa2ed20fa1d42af77d0aa9597bf854f40b0",16,"concrete-saturated-standing","19-large-rectangular-tower-core-chamfered-web",true,"box",""]};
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

export class H19OpaquePilot {
  private readonly byCell = new Map<CellId,Entry[]>();
  readonly held:{piece:string;cell:CellId;reason:string}[]=[];
  /** Data is only loaded when the caller explicitly opts in, on desktop.
   * Stale source or mismatched whole-cell local bytes fail closed. */
  constructor(private readonly cells:Cells,data:PilotData){
    if(data.format!=='nd2-v31-h19-opaque-banks-proof-v1'||data.sourcePin!=='76438c94347052e73e1384f053cf29a1f3a42646'||data.cells.length>56||new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)throw Error('Unsupported art format');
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
