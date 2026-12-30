// The planned city under a game: its cells come in round him and go again behind him, the far ones are drawn beyond them, and nobody
// is ever in a cell that is not there. What pages/city does with a page of its own (src/page/engine.ts), for a game that has the
// page, the screen and the hero already.
//
// Cost: a few solids put in a tick; one draw for each cell in view, near or far, and one more for each that throws a shadow.
import type * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { atOnce } from '../../core/breath';
import { Physics, type BoxCol } from '../../core/physics';
import { Place, type Solid } from '../../core/place';
import { cellMid, cellOf, type CellId } from '../../core/space';
import { CellStream } from '../../core/stream';
import { did } from '../../core/works';
import { inOrder } from '../../draw/whole';
import { FarView, showsFar, THIN_PHONE } from '../../far/far';
import type { Seen } from '../../far/seen';
import { Cells, type Mesh, type PageCell } from '../../page/cells';
import { Drawing, type MakeLook } from '../../page/draw';
import type { Built } from '../../page/ground';
import type { Tier } from '../../render/tier';
import { M } from '../../metrics';
import type { Ways } from '../../ways/bundle';
import { TileNav } from '../../ways/nav';
import { Wide } from '../../ways/wide';
import { Cleared } from './cleared';
import { inside, spread, type Box, type Card } from './district';
import type { Land } from './land';
import { roomOf } from './cut';
import { Painted, signed, type Site } from './painted';

// Red Door has 748 covers. Decode each cell once, then test all of its boxes
// against those same bounds. Shared faces alone never change the next cell.
const touches = ({ x, y, z }: Vec, more = 0) => {
  const h = M.cellSize / 2 + more;
  return ({ min, max }: Box): boolean =>
    x - h < max.x && x + h > min.x &&
    y - h < max.y && y + h > min.y &&
    z - h < max.z && z + h > min.z;
};
const meets = (id: CellId) => touches(cellMid(id));

// Most cells have few covers. Several hundred separate flats can stand
// in one, though, and each painter asks again for every piece it draws.
const DIVISIONS = 8;
function nearbyCovers(mid: Vec, boxes: Box[]): (x: number, z: number) => Box[] {
  if (boxes.length < 20) return () => boxes;
  const bins: Box[][] = Array.from({ length: DIVISIONS * DIVISIONS }, () => []);
  const left = mid.x - M.cellSize / 2, front = mid.z - M.cellSize / 2;
  // Use the original house's centre even when a piece was split at the
  // border. A cover crossing that border also occupies the last bin.
  const bin = (v: number) => Math.min(DIVISIONS - 1, Math.max(0, Math.floor(v * DIVISIONS / M.cellSize)));
  for (const box of boxes) {
    const { min, max } = box;
    const endX = bin(max.x - left), endZ = bin(max.z - front), startZ = bin(min.z - front);
    for (let x = bin(min.x - left); x <= endX; x++)
      for (let z = startZ; z <= endZ; z++) bins[x * DIVISIONS + z].push(box);
  }
  return (x, z) => bins[bin(x - left) * DIVISIONS + bin(z - front)];
}
/** ticks */ const AWAITED = 90 * 60;
interface Him { pos: Vec; vel: Vec; grounded: boolean; dead: boolean }

/** Its cells need the city's file and its land only, no graphics chip: laid out while the page waits for the pictures of the walls (early.ts). `open` takes them, once */
const laid = new WeakMap<Built, Cells>();
export async function cellsAhead(built: Built, land: Land | null): Promise<void> { if (!laid.has(built)) laid.set(built, new Cells(built, land)); await Physics.ready(); }

export class CityGround {
  readonly place: Place; readonly nav = new TileNav(); private wide: Wide | null = null; readonly stream: CellStream; readonly far: FarView<Mesh>;
  /** boxes whose plain pieces are not drawn: a district has its own look there (dress.ts) */
  private readonly hidden = new Map<string, readonly Box[]>();
  /** Is a piece of this cell hidden? The boxes that touch the cell are picked out once: most cells touch none, and one has up to 5,000 pieces */
  private bareIn(id: CellId, hidden: ReadonlyMap<string, readonly Box[]> = this.hidden): (b: BoxCol) => boolean {
    const mid = cellMid(id), here = touches(mid, .01), boxes: Box[] = [];
    for (const all of hidden.values()) for (const box of all) if (here(box)) boxes.push(box);
    if (!boxes.length) return () => false;
    const near = nearbyCovers(mid, boxes);
    return (is) => {
      const b = is.was ?? is;
      let s: ReturnType<typeof spread> | null = null;
      for (const box of near(b.x, b.z)) {
        const { min, max } = box;
        if (b.x >= min.x && b.x <= max.x && b.y >= min.y && b.y <= max.y && b.z >= min.z && b.z <= max.z && inside(s ??= spread(b), box)) return true;
      }
      return false;
    };
  }
  /** How often that has changed, and what it was when a cell was made. A cell waits some ticks between being made and being put in: if a
   *  district came meanwhile, it would be drawn with the plain pieces under the district's own */
  private turns = 0; private readonly madeAt = new Map<CellId, number>();
  private fresh(id: CellId): PageCell { did('streets'); this.madeAt.set(id, this.turns); return this.made(id, this.bareIn(id)); }
  private made(id: CellId, bare: (b: BoxCol) => boolean, /** as it will be once these rooms are open, or shut */ then?: { room: string; open: boolean }): PageCell { return this.cells.make(id, (b) => (then && b.room === then.room ? then.open === !b.since : this.phys.absent(b)) || bare(b) || !!this.painted?.takes(b as Solid)); }
  /** who draws some kinds of the city's parts in place of its plain boxes (painted.ts). What one bumps into is the same with it and without */
  painted: Painted | null = null;
  /** Asked once, before the first cells are in. A painter that is ready later has them made anew */
  async paints(city: ConstructorParameters<typeof Painted>[0], solids: readonly Solid[], site: Site): Promise<void> {
    const all = await signed(); if (!all.length) return;
    this.painted = new Painted(city, solids, {
      there: (id) => { const bare = this.bareIn(id); return (b) => (b.was || b.room?.startsWith('cut ') ? !b.since : !this.phys.absent(b)) && !bare(b); /* (a house with an open shop in it still stands) */ },
      again: (cells, far) => { this.turns++; for (const id of cells) { if (!this.cells.has(id)) continue; this.changed.set(id, this.turns); if (far) this.far.again(id, true); if (this.drawing.has(id)) this.drawing.again(id, this.fresh(id)); } },
    }, all); await this.painted.opens(site);
  }
  hides(card: Card, yes: boolean): void { atOnce(this.hiding(card, yes))(); }
  /** The same in two steps: cell by cell (core/breath.ts) all is made and put in unseen, and what this gives back then shows it in one picture, so that the city's houses never stand inside the
   *  district's. In one go, a dozen cells of a large district took a picture 24 to 52 ms */
  *hiding(card: Card, yes: boolean): Generator<undefined, () => void> {
    return yield* this.changing(card.id, card.covers ?? [], yes);
  }
  /** The rooms of a cell of the plain city are open from now on, or shut (cut.ts): whoever draws them says so when they stand. In the same two steps; a district's own change with its walls. Never while he is near one: he would stand in the house */
  *opening(group: string, yes: boolean): Generator<undefined, () => void> { return yield* this.changing(group, [], yes); }
  private *changing(by: string, covers: readonly Box[], yes: boolean): Generator<undefined, () => void> {
    // A door cut can precede its street's first rendered houses. Promoting
    // that cut to the full cover leaves the open room and its physics alone.
    const settled = () => yes === this.hidden.has(by) && !(yes && covers.length && !this.hidden.get(by)?.length);
    const room = roomOf(by), cut = new Set(this.cells.holding('room', room)); if ((!covers.length && !cut.size) || settled()) return () => { /* it is so already */ };
    const at = this.turns, then = new Map(this.hidden), its = this.cells.ids.filter((id) => cut.has(id) || (covers.length > 0 && covers.some(meets(id)))); if (yes) then.set(by, covers); else then.delete(by); yield;
    for (const id of its) if (this.drawing.has(id)) { did('streets'); this.drawing.readies(id, by, this.made(id, this.bareIn(id, then), { room, open: yes })); yield; }
    return () => {
      if (settled()) { this.drawing.unreadies(by); return; } this.turns++; if (cut.size && this.hidden.has(by) !== yes) this.phys.openRoom(room, yes); if (yes) this.hidden.set(by, covers); else this.hidden.delete(by);
      // (a cell that came in meanwhile, or in which something else has changed, is made now)
      for (const id of its) { this.far.again(id, true); if (this.drawing.has(id) && ((this.changed.get(id) ?? 0) > at || !this.drawing.shows(id, by))) this.drawing.again(id, this.fresh(id)); this.changed.set(id, this.turns); this.painted?.again(id); } this.drawing.unreadies(by);
    };
  }
  /** what was made for that and is not shown goes again */ unready(card: Card): void { this.drawing.unreadies(card.id); }
  /** when something in a cell changed last (`turns`) */ private readonly changed = new Map<CellId, number>();
  /** the solids of what is out of the city while he plays, and whose boxes those are */
  private readonly cleared: Cleared; private readonly clear = new Map<string, readonly Box[]>();
  /** Whatever lies wholly in these boxes is taken out of the city, without a load: neither drawn nor solid, and no floor for anybody. A house that falls while he plays; a roof on which a story
   *  has its own stair. null: it is there again. (What a finished mission changes for good is taken out before the city is made: undress.ts) */
  clears(id: string, boxes: readonly Box[] | null): void {
    const was = this.clear.get(id), by = `cleared ${id}`; if (!was && !boxes) return; const all = [...was ?? [], ...boxes ?? []]; this.turns++; if (was) this.nav.open(by);
    if (boxes) { this.clear.set(id, boxes); this.hidden.set(by, boxes); for (const { min, max } of boxes) this.nav.close(min, max, by); } else { this.clear.delete(id); this.hidden.delete(by); }
    for (const c of this.cells.ids) if (all.some(meets(c))) { this.changed.set(c, this.turns); this.far.again(c); if (this.drawing.has(c)) this.drawing.again(c, this.fresh(c)); this.painted?.again(c); }
    this.cleared.set(id, boxes); this.phys.refreshQueries();
  }
  /** is what stood there out of the city just now (`clears`)? For a district that has drawn something of its own on it */
  isOut(p: Vec): boolean { for (const all of this.clear.values()) for (const { min, max } of all) if (p.x >= min.x && p.x <= max.x && p.y >= min.y && p.y <= max.y && p.z >= min.z && p.z <= max.z) return true; return false; }
  /** s the game has stood still for ground that was late */ get late(): number { return this.stream.heldFor; }
  private constructor(readonly phys: Physics, readonly cells: Cells, readonly drawing: Drawing, seen: Seen | null, phone: boolean) {
    this.cleared = new Cleared(phys, (boxes) => cells.ids.filter((id) => boxes.some(meets(id))));
    this.place = new Place(phys);
    this.stream = new CellStream(this.place, { has: (id) => cells.has(id), load: async (id) => this.fresh(id) }, {
      add: (id, data) => { drawing.add(id, this.madeAt.get(id) === this.turns ? data as PageCell : this.fresh(id)); this.far.isNear(id, true); this.painted?.near(id, true); const t = this.ways?.tile(id); if (t) this.nav.put(id, t); },
      remove: (id) => { this.far.isNear(id, false); drawing.remove(id); this.painted?.near(id, false); this.nav.drop(id); },
    });
    const thin = phone ? THIN_PHONE : undefined, ids = inOrder(cells.ids), rooms = new Map(ids.map((id) => [id, cells.most(id, (b) => !showsFar(b, thin))]));
    this.far = new FarView({ ids, all: true, make: (id) => { did('streets'); const bare = this.bareIn(id); return cells.make(id, (b) => phys.isGone(b.of ?? '') || !showsFar(b, thin) || bare(b) || !!this.painted?.takes(b as Solid, true)).mesh; } }, drawing.whole(rooms), seen);
  }
  private ways: Ways | null = null;
  /** The floors of whoever walks: they come after the ground, and must be in before anybody is put on it. The ground that is in gets its own at once, the rest with its cell. What was shut meanwhile is shut in them too (ways/nav.ts) */
  async guides(ways: Ways, at: Vec): Promise<void> {
    const { nav } = this, rests = async (): Promise<void> => { if (performance.now() - t < 8) return; await new Promise((r) => setTimeout(r)); t = performance.now(); }; let t = performance.now(); this.ways = ways; this.wide = new Wide(nav.widens(), ways);
    for (const id of ways.ids) { nav.gates(id, ways.gates(id)); const tile = this.drawing.has(id) ? ways.tile(id) : null; if (tile) nav.put(id, tile); await rests(); }
    /* (those further off too, before the arrow asks) */ while (!this.wide.tick(at)) await rests();
  }
  static async open(built: Built, look: MakeLook, o: { renderer: THREE.WebGPURenderer; camera: THREE.PerspectiveCamera; tier: Tier; seen: Seen | null; /** cut beforehand */ land?: Land | null }): Promise<CityGround> {
    const drawing = new Drawing(o.renderer, o.tier, o.camera); await drawing.use(look, o.tier);
    const cells = laid.get(built) ?? new Cells(built, o.land); laid.delete(built); return new CityGround(await Physics.create(), cells, drawing, o.seen, o.tier.name === 'phone');
  }

  /** once a tick, before anybody moves. False: ground he could touch is missing, and time stands still */
  tick(h: Him): boolean {
    Object.assign(this.him ??= { ...h.pos }, h.pos); const { also } = this.stream;
    for (const [p, n] of this.spots) if (n > AWAITED || Math.hypot(p.x - h.pos.x, p.y - h.pos.y, p.z - h.pos.z) < 1) { this.spots.delete(p); also.delete(p); } else this.spots.set(p, n + 1);
    return this.turn(h);
  }
  /** where he is, and the spots he is about to be put to, with the ticks since they were asked for */
  private him: Vec | null = null; private readonly spots = new Map<Vec, number>();
  private turn(h: Him): boolean { this.stream.tick(h.pos, h.vel, h); this.cleared.tick(); this.nav.work(); this.wide?.tick(h.pos); this.drawing.tick(); return !this.stream.holds(h.pos, h.vel); }
  /** he has left the city: its ground and all that is drawn of it go. It can't be opened again after that */
  end(): void { this.painted?.end(); this.drawing.dispose(); this.phys.world.free(); }
  /** is the ground there in? */
  ready(p: Vec): boolean { return this.stream.ready(cellOf(p.x, p.y, p.z)); }
  /** Everything worth having round a spot, before he is put there. `s`: longer than that nobody waits. The game goes on meanwhile and asks for the ground he still stands on: each keeps
   *  the other's, or they took it from one another until the time was up (24 s in the dark). What was asked for ahead stays until he is there, or a minute and a half */
  async round(at: Vec, s = 12): Promise<void> {
    const him: Him = { pos: at, vel: { x: 0, y: 0, z: 0 }, grounded: true, dead: false }, from = performance.now(), spot = { ...at }; this.spots.set(spot, 0); this.stream.also.add(spot); if (this.him) this.stream.also.add(this.him);
    for (;;) {
      // (nobody sees a picture meanwhile: so not two far cells a turn, but as many as fit into 30 ms)
      this.turn(him); this.phys.step(); const t = performance.now(); do this.far.look(at); while (this.far.counts.missing && performance.now() - t < 30); const [here, all] = this.stream.around(at);
      if (here >= all && !this.far.counts.missing || performance.now() - from > s * 1000) return; await new Promise((r) => setTimeout(r));
    }
  }
}
