// Optional, tightly scoped, render-only New Tower art pilot. No collision data is
// inserted, removed or altered. The data module is imported only with explicit
// ?towerStrictFar=1 before Drawing.whole() constructs fixed GPU slots.
import type { BoxCol } from '../../core/physics';
import type { Solid } from '../../core/place';
import type { CellId } from '../../core/space';
import type { Room } from '../../draw/whole';
import type { Cells, Mesh } from '../../page/cells';
import { showsFar, THIN_PHONE } from '../../far/far';
import { strictData } from './strict-data';

type Row = typeof strictData[number];
interface Part {
  original: BoxCol;
  at: readonly number[];
  pos: Float32Array;
  nrm: Int8Array;
  idx: Uint32Array;
  paint: Uint8Array;
}
const same = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((x,i) => Math.abs(x - b[i]!) < 1e-6);
function sourceMatch(b: BoxCol, r: Row): boolean {
  const s = b as Solid;
  return s.nth === r.row && s.near === true && !s.inside && !s.was && !s.hull && !s.of && !s.room && !s.since && s.piece === undefined && !showsFar(s) && !showsFar(s, THIN_PHONE) &&
    s.paint?.as === r.kind && s.paint.tint === r.tint &&
    same([s.x,s.y,s.z],r.center) && same([s.hx,s.hy,s.hz],r.half) &&
    same([s.rot?.x ?? 0,s.rot?.y ?? 0,s.rot?.z ?? 0,s.rot?.w ?? 1],r.rot);
}
function decode(s: string): ArrayBuffer { return Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer; }

export class TowerFarRestore {
  private readonly parts = new Map<CellId, Part[]>();
  constructor(cells: Cells, phone: boolean) {
    const plans = new Map<CellId, Row[]>();
    for (const r of strictData) { const id = r.cell as CellId, l = plans.get(id) ?? []; l.push(r); plans.set(id, l); }
    for (const [id, rows] of plans) {
      if (!cells.has(id)) continue;
      const native = cells.solid(id).boxes, parts: Part[] = [];
      // Any wrong, missing, or ambiguous exact source address disables this
      // entire cell's candidate. It cannot introduce an unreserved mount later.
      for (const r of rows) {
        const match = native.filter(b=>sourceMatch(b,r));
        if (match.length !== 1) break;
        const q = phone ? r.phone : r.far, pos = new Float32Array(decode(q.pos)), nrm = new Int8Array(decode(q.nrm)), idx = new Uint32Array(decode(q.idx)), paint = new Uint8Array(decode(q.paint));
        if (pos.length !== 3*q.vertices || nrm.length !== 4*q.vertices || paint.length !== pos.length || idx.length !== q.indices || idx.some(i=>i>=q.vertices)) break;
        parts.push({original:match[0]!,at:r.at,pos,nrm,idx,paint});
      }
      if (parts.length === rows.length) this.parts.set(id,parts);
    }
  }
  count(id:CellId):number { return this.parts.get(id)?.length ?? 0; }
  /** Exact upper bound over this immutable candidate plan (late cover masks
   * can only remove parts). New slots are declared with all original slots. */
  reserve(id:CellId, stock:Room):Room {
    const parts=this.parts.get(id); if(!parts?.length)return stock;
    return {vertices:stock.vertices+parts.reduce((n,p)=>n+p.pos.length/3,0),indices:stock.indices+parts.reduce((n,p)=>n+p.idx.length,0)};
  }
  /** Append only to the original far cell mesh. Stock positions, normals,
   * paint and indices remain an exact prefix. Never pass through near drawing.
   * Original source row visibility remains authoritative; its near:true is
   * deliberately not an additional exclusion in this render-only lane. */
  append(id:CellId, stock:Mesh, visible:(b:BoxCol)=>boolean):Mesh {
    const parts=this.parts.get(id)?.filter(p=>same(p.at,stock.at)&&visible(p.original)); if (!parts?.length)return stock;
    const positions=stock.pos.length+parts.reduce((n,p)=>n+p.pos.length,0);
    const pos=new Float32Array(positions),nrm=new Int8Array(positions/3*4),idx=new Uint32Array(stock.idx.length+parts.reduce((n,p)=>n+p.idx.length,0)),paint=new Uint8Array(positions);
    pos.set(stock.pos);nrm.set(stock.nrm);idx.set(stock.idx);if(stock.paint)paint.set(stock.paint);
    let v=stock.pos.length/3,i=stock.idx.length;
    for(const p of parts){pos.set(p.pos,3*v);nrm.set(p.nrm,4*v);paint.set(p.paint,3*v);for(let j=0;j<p.idx.length;j++)idx[i+j]=p.idx[j]!+v;i+=p.idx.length;v+=p.pos.length/3;}
    return {pos,nrm,idx,paint,at:stock.at};
  }
}
