// Opt-in experimental housing phase FAR renderer adapter. Does not alter Cells.solid,
// near meshes, collision, navigation, clear logic, or painters. Copy into src/zone/city
// only only after integration branch review and full shader/renderer tests.
import type { BoxCol } from '../../core/physics';
import type { Solid } from '../../core/place';
import type { CellId } from '../../core/space';
import type { Cells, Mesh } from '../../page/cells';

export type Counts = { vertices: number; indices: number };
export type Source = {
  cell: CellId; piece: string; nth: number; pieceIndex: number; center: number[]; half: number[];
  rot: {x:number;y:number;z:number;w:number}|null; paint: {as:number;tint:number;pitch?:number}; at: number[];
  stock: { pos: number[]; nrm: number[]; paint: number[]; idx: number[] }; nativeHash: string;
  replacement: { vertices:number;indices:number;pos:string;nrm:string;paint:string;idx:string;phase:string;parentNormal:string;reliefDepth:string };
};
export type PhaseData = {format:string;sourcePin:string;cells:Source[]};
type Arrays = {pos:Float32Array;nrm:Int8Array;paint:Uint8Array;idx:Uint32Array;phase:Float32Array;relief:Float32Array;parentNormal:Int8Array;reliefDepth:Float32Array};
export type PhaseMesh = Mesh & { phase: Float32Array; relief:Float32Array; parentNormal:Int8Array };
type Entry = {source:Source;box:BoxCol;data:Arrays};
const same = (a: ArrayLike<number>, b: ArrayLike<number>): boolean => a.length===b.length&&Array.from(a).every((x,i)=>Object.is(x,b[i])||x===b[i]);
const read = (s:string):ArrayBuffer => Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
const q = (b: Source['rot']|undefined) => b??{x:0,y:0,z:0,w:1};
const exactBox = (box:BoxCol,s:Source):boolean => {
  const b=box as Solid, a=q(b.rot), c=q(s.rot);
  return b.nth===s.nth&&b.piece===s.pieceIndex&&same([b.x,b.y,b.z],s.center)&&same([b.hx,b.hy,b.hz],s.half)
    &&same([a.x,a.y,a.z,a.w],[c.x,c.y,c.z,c.w])&&b.paint?.as===s.paint.as&&b.paint?.tint===s.paint.tint
    &&s.paint.as>=64&&s.paint.as<=80&&b.paint.pitch===(s.paint as {pitch?:number}).pitch&&!b.paint.board&&!b.was&&!b.inside&&!b.hull&&!b.near&&!b.since&&!b.room;
};
function stockMatches(mesh:Mesh, s:Source, atVertex:number, atIndex:number):boolean {
  return !!mesh.paint&&same(mesh.at,s.at)&&same(mesh.pos.subarray(atVertex*3,(atVertex+24)*3),s.stock.pos)
    &&same(mesh.nrm.subarray(atVertex*4,(atVertex+24)*4),s.stock.nrm)
    &&same(mesh.paint.subarray(atVertex*3,(atVertex+24)*3),s.stock.paint)
    &&same(mesh.idx.subarray(atIndex,atIndex+36).map(x=>x-atVertex),s.stock.idx);
}
function decode(s:Source):Arrays {
  const d=s.replacement; if(!Number.isInteger(d.vertices)||!Number.isInteger(d.indices)||d.vertices<24||d.vertices>20000||d.indices<36||d.indices>60000||d.indices%3||s.stock.pos.length!==72||s.stock.nrm.length!==96||s.stock.paint.length!==72||s.stock.idx.length!==36)throw Error('Invalid packed room size');
  const a={pos:new Float32Array(read(d.pos)),nrm:new Int8Array(read(d.nrm)),paint:new Uint8Array(read(d.paint)),idx:new Uint32Array(read(d.idx)),phase:new Float32Array(read(d.phase)),relief:new Float32Array(d.vertices),parentNormal:new Int8Array(read(d.parentNormal)),reliefDepth:new Float32Array(read(d.reliefDepth))};
  if(a.pos.length!==d.vertices*3||a.nrm.length!==d.vertices*4||a.paint.length!==d.vertices*3||a.idx.length!==d.indices||a.phase.length!==d.vertices||a.parentNormal.length!==d.vertices*4||a.reliefDepth.length!==d.vertices||a.reliefDepth.some(x=>!Number.isFinite(x)||x<0||x>2)||a.phase.some(x=>!Number.isFinite(x)||x<0||x>255)||a.idx.some(x=>x>=d.vertices)||a.pos.some(x=>!Number.isFinite(x))) throw Error('Invalid packed art data');
  // Tag replacement-only generated kind16 vertices with their exact original housing kind.
  // Stock and every other surface stays zero. Triangles may not mix tags.
  for(let v=0;v<d.vertices;v++){
    const kind=(a.nrm[v*4+3]!+256)%128;
    if(kind===16) a.relief[v]=s.paint.as;
    else if(kind!==s.paint.as) throw Error('Unknown replacement kind');
    const parent=a.parentNormal.subarray(v*4,v*4+4);
    if(kind===16){if(parent[3]!==127||![0,1,2,3,4,5].some(f=>same(parent.subarray(0,3),s.stock.nrm.slice(f*16,f*16+3))))throw Error('Parent normal must match source face')}else if(parent.some(x=>x!==0)||a.reliefDepth[v]!==0)throw Error('Untagged parent normal and depth must be zero');
  }
  for(let i=0;i<a.idx.length;i+=3){
    const r=a.relief[a.idx[i]!]!;
    if(a.relief[a.idx[i+1]!]!==r||a.relief[a.idx[i+2]!]!==r)throw Error('Mixed relief triangle');
    if(r!==0&&[1,2].some(j=>!same(a.parentNormal.subarray(a.idx[i]!*4,a.idx[i]!*4+4),a.parentNormal.subarray(a.idx[i+j]!*4,a.idx[i+j]!*4+4))))throw Error('Mixed parent source normal triangle');
  }
  return a;
}

export class HousingPhasePilot {
  private readonly byCell = new Map<CellId,Entry[]>();
  readonly held:{piece:string;cell:CellId;reason:string}[]=[];
  /** Data is only loaded when the caller explicitly opts in, on desktop.
   * Stale source or mismatched whole-cell local bytes fail closed. */
  constructor(private readonly cells:Cells,data:PhaseData){
    if(data.format!=='nd2-v31-housing-phase-v1'||data.sourcePin!=='76438c94347052e73e1384f053cf29a1f3a42646'||data.cells.length>128||new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)throw Error('Unsupported art format');
    // A source piece split across cells needs coordinated near/card invalidation.
    // Until that is implemented, hold the whole owner, not a partial bridge.
    const wanted=new Set(data.cells.map(s=>s.pieceIndex)),counts=new Map<number,number>();
    for(const id of cells.ids)for(const b of cells.solid(id).boxes){const k=(b as Solid).piece;if(k!==undefined&&wanted.has(k))counts.set(k,(counts.get(k)??0)+1);}
    for(const s of data.cells){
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
  make(id:CellId,absent:(b:BoxCol)=>boolean):PhaseMesh {
    const stockPhase=(m:Mesh):PhaseMesh=>({...m,phase:Float32Array.from({length:m.pos.length/3},(_,i)=>m.paint?.[3*i+1]??0),relief:new Float32Array(m.pos.length/3),parentNormal:new Int8Array(m.pos.length/3*4),reliefDepth:new Float32Array(m.pos.length/3)});
    const entries=this.byCell.get(id);
    if(!entries)return stockPhase(this.cells.make(id,absent).mesh);
    const kept:BoxCol[]=[];
    const stock=this.cells.make(id,b=>{const skip=absent(b);if(!skip)kept.push(b);return skip;}).mesh;
    if(!stock.paint)return stockPhase(stock);
    const replacements=new Map<number,Arrays>();
    for(let i=0;i<kept.length;i++){
      const e=entries.find(x=>x.box===kept[i]);
      if(e&&exactBox(kept[i]!,e.source)&&stockMatches(stock,e.source,i*24,i*36))replacements.set(i,e.data);
    }
    if(!replacements.size)return stockPhase(stock);
    const deltaV=[...replacements.values()].reduce((n,a)=>n+a.pos.length/3-24,0),deltaI=[...replacements.values()].reduce((n,a)=>n+a.idx.length-36,0);
    const count=stock.pos.length/3+deltaV,pos=new Float32Array(count*3),nrm=new Int8Array(count*4),paint=new Uint8Array(count*3),idx=new Uint32Array(stock.idx.length+deltaI),phase=new Float32Array(count),relief=new Float32Array(count),parentNormal=new Int8Array(count*4),reliefDepth=new Float32Array(count);
    let v=0,i=0;
    const copy=(sv:number,nv:number,si:number,ni:number) => {
      pos.set(stock.pos.subarray(sv*3,(sv+nv)*3),v*3);nrm.set(stock.nrm.subarray(sv*4,(sv+nv)*4),v*4);paint.set(stock.paint!.subarray(sv*3,(sv+nv)*3),v*3);
      for(let j=0;j<nv;j++)phase[v+j]=stock.paint![(sv+j)*3+1]!;
      for(let j=0;j<ni;j++)idx[i+j]=stock.idx[si+j]!-sv+v;
      v+=nv;i+=ni;
    };
    for(let b=0;b<kept.length;b++){
      const a=replacements.get(b);
      if(!a){copy(b*24,24,b*36,36);continue;}
      pos.set(a.pos,v*3);nrm.set(a.nrm,v*4);paint.set(a.paint,v*3);phase.set(a.phase,v);relief.set(a.relief,v);parentNormal.set(a.parentNormal,v*4);reliefDepth.set(a.reliefDepth,v);
      for(let j=0;j<a.idx.length;j++)idx[i+j]=a.idx[j]!+v;
      v+=a.pos.length/3;i+=a.idx.length;
    }
    // Land is the unmodified suffix of Cells.make; offsets are the only change.
    const bv=kept.length*24,bi=kept.length*36;
    copy(bv,stock.pos.length/3-bv,bi,stock.idx.length-bi);
    if(v!==count||i!==idx.length) return stockPhase(stock);
    return {pos,nrm,paint,idx,phase,relief,parentNormal,reliefDepth,at:stock.at};
  }
}
