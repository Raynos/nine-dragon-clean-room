// A building that comes apart with people in it (row K8): M6's fall, the inside of the heap in M7, and the houses on their legs
// in M15. Plain numbers and no renderer: src/kit/apart-view.ts draws it and makes it heard.
//
//   const house = new Apart(fight.phys, [{ id: 'flat', at, axis: 'z', tilt: -0.1, pieces: [...], frame: [...], loads: [...] }]);
//   scene.moves = () => house.moves(riders);  scene.aboard = () => house.moving;      sections move with whoever is on them
//   house.tick(riders);                                                               once a tick, after the fight's own
//
// A section is a frame that tilts and sinks as one, and takes along whoever stands in it. A piece is a part of its floor that
// can go. The rules a mission can lean on (M6, the rules of the fall):
//   - a piece pours dust for two full seconds before it drops, always. What pours no dust is safe to stand on;
//   - what is marked `keeps` is the way on. It can't be told to go before he has been on it and past it (`passed`);
//   - whoever is on a piece that goes lands a floor lower. It costs him something, and it is never the end of him;
//   - if he stands about for forty seconds it groans, and a corner nobody is on drops away.
// Cost: a sum for each piece that is on its way, one ray when it lets go, and one body placed a tick for each piece of a
// section that moves. A house that stands still costs nothing.
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Vec } from '../core/hook';
import { type BoxCol, type Physics, type Quat, turn } from '../core/physics';
import { clamp, Rng } from '../core/rng';
import { M } from '../metrics';

const DT = M.tick;
export const APART = {
  /** the dust before anything drops (s) */
  dust: 2,
  /** how fast a loose piece gathers way (m/s2), and how long it is looked at (s) */
  falls: 18, seen: 2.4,
  /** what it takes from whoever it lands on, and from who went down with it (shares of full health) */
  lands: 0.14, rode: 0.08, /** a panel that goes down with him takes so long for a storey (s) */ sinks: 0.85,
  /** a section moves for so long at the least and at the most (s) */
  least: 3, most: 5,
  /** a block that shears off: how it gathers way (m/s2), its speed at the most (m/s), and how far out it tips (m) */
  shears: { gathers: 3, most: 14, tips: 16 },
  /** he stands about for so long (s): then it groans, and again after so long */
  idles: 40, again: 12, /** he has moved when he is this far from where he was (m) */ about: 4,
  /** furniture: the slope it starts to slide on, what holds it back, the speed at which it knocks somebody over (m/s), what that takes */
  slips: 0.07, drag: 0.045, knocks: 1.6, share: 0.09, best: 6,
} as const;

/** a box in the section's own frame, about its pivot */
export interface PieceSpec { id: string; box: BoxCol; /** the way on: it stays until he is past it */ keeps?: boolean;
  /** it does not break: it goes down so far (m) with whoever stands on it, and stays there. That is a way on, and costs nobody anything */ sinks?: number }
export interface LoadSpec { id: string; /** the middle of its foot */ at: Vec; hx: number; hy: number; hz: number; /** 1: as a wardrobe. More: harder to start */ grip?: number }
export interface SectionSpec {
  id: string; /** what it turns about, in the world */ at: Vec; axis: 'x' | 'z'; tilt: number;
  pieces: PieceSpec[]; /** walls, ceilings, beams: they go where the section goes, and nowhere else */ frame?: BoxCol[]; loads?: LoadSpec[];
  /** how far loads can slide (own frame), and the side with no wall */ room?: { x0: number; x1: number; z0: number; z1: number }; open?: readonly ('x0' | 'x1' | 'z0' | 'z1')[];
  /** it hangs over him and never has him in it: what is about to shear off */ over?: boolean;
}
/** whoever is in it */
export interface Rider {
  readonly pos: Vec; readonly grounded: boolean;
  /** it moves under him */ carry(move: (p: Vec) => Vec, yaw: number): void;
  /** something of it hits him: this share of his health, thrown this way */ struck(share: number, dx: number, dz: number, knock: number): void;
  /** his line or his hands hold him elsewhere */ readonly loose?: boolean;
}
export type State = 'stands' | 'dust' | 'sinks' | 'falls' | 'gone';
export type Happened =
  | { type: 'dust' | 'goes'; piece: Piece; at: Vec } | { type: 'lands'; piece: Piece; at: Vec; on: number }
  | { type: 'leans' | 'settles'; section: Section; at: Vec } | { type: 'slides' | 'stops' | 'over'; load: Load; at: Vec } | { type: 'groans' | 'rumbles' | 'thuds' | 'mended'; at: Vec } | { type: 'shears'; section: Section; at: Vec };

const rotate = (q: Quat, v: Vec): Vec => {
  const tx = 2 * (q.y * v.z - q.z * v.y), ty = 2 * (q.z * v.x - q.x * v.z), tz = 2 * (q.x * v.y - q.y * v.x);
  return { x: v.x + q.w * tx + q.y * tz - q.z * ty, y: v.y + q.w * ty + q.z * tx - q.x * tz, z: v.z + q.w * tz + q.x * ty - q.y * tx };
};
const back = (q: Quat): Quat => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
const AWAY = -900;

export class Piece {
  state: State = 'stands';
  /** seconds in this state */ t = 0;
  /** he has been on it and gone on */ passed = false;
  /** where it is, and how it turns, once it has let go */ readonly pos: Vec = { x: 0, y: 0, z: 0 };
  speed = 0;
  /** how far down it lands (m); none: out of sight */ far: number | null = null;
  readonly turns: Vec;
  readonly body: RAPIER.RigidBody;
  readonly rode = new Set<Rider>();
  /** its middle, in the section's own frame: only one that sinks ever leaves its place */ readonly at: Vec; sunk = false;
  constructor(readonly spec: PieceSpec, readonly of: Section, phys: Physics, rng: Rng) {
    this.at = { x: spec.box.x, y: spec.box.y, z: spec.box.z };
    this.body = phys.platform([{ ...spec.box, x: 0, y: 0, z: 0, rot: undefined }]);
    this.turns = { x: rng.range(-1, 1), y: rng.range(-0.4, 0.4), z: rng.range(-1, 1) };
  }
  get id(): string { return this.spec.id; }
  mend(): void { this.state = 'stands'; this.t = 0; this.passed = this.sunk = false; this.speed = 0; this.far = null; this.rode.clear(); this.at.y = this.spec.box.y; this.of.place(this); }
  get solid(): boolean { return this.state !== 'falls' && this.state !== 'gone'; }
  /** the middle of its top, in the world */
  get top(): Vec { const b = this.at; return this.of.world({ x: b.x, y: b.y + this.spec.box.hy, z: b.z }); }
  /** is this place over it, at its height? */
  under(p: Vec, more = 0): boolean {
    const b = this.spec.box, q = this.of.local(p), y = q.y - this.at.y - b.hy;
    return Math.abs(q.x - b.x) <= b.hx + more && Math.abs(q.z - b.z) <= b.hz + more && y > -0.35 && y < 0.45;
  }
}

export class Load {
  readonly at: Vec; speed = 0; state: 'stands' | 'slides' | 'over' = 'stands'; t = 0;
  readonly fell: Vec = { x: 0, y: 0, z: 0 };
  readonly body: RAPIER.RigidBody;
  readonly met = new Set<Rider>();
  constructor(readonly spec: LoadSpec, readonly of: Section, phys: Physics) { this.at = { ...spec.at }; this.body = phys.platform([{ x: 0, y: 0, z: 0, hx: spec.hx, hy: spec.hy, hz: spec.hz }]); }
  get mid(): Vec { return { x: this.at.x, y: this.at.y + this.spec.hy, z: this.at.z }; }
}

export class Section {
  tilt: number;
  /** how far it has sunk (m) */ drop = 0;
  rot: Quat;
  readonly pieces: Piece[]; readonly loads: Load[];
  readonly frame: RAPIER.RigidBody | null;
  private go: { t: number; secs: number; from: [number, number]; to: [number, number] } | null = null;
  /** how far it has slid off sideways (m), and whether it is out of sight */ readonly off = { x: 0, z: 0 }; lost = false;
  private away: { x: number; z: number; v: number } | null = null;
  private haul: { to: number; v: number; a: number } | null = null;
  readonly bounds: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };
  constructor(readonly spec: SectionSpec, private readonly phys: Physics, rng: Rng) {
    this.tilt = spec.tilt; this.rot = turn(spec.axis, this.tilt);
    const all = [...spec.pieces.map((p) => p.box), ...(spec.frame ?? [])], lo = (a: 'x' | 'y' | 'z', h: 'hx' | 'hy' | 'hz') => Math.min(...all.map((b) => b[a] - b[h])), hi = (a: 'x' | 'y' | 'z', h: 'hx' | 'hy' | 'hz') => Math.max(...all.map((b) => b[a] + b[h]));
    this.bounds = { x0: lo('x', 'hx'), x1: hi('x', 'hx'), y0: lo('y', 'hy'), y1: Math.max(hi('y', 'hy'), lo('y', 'hy') + 3), z0: lo('z', 'hz'), z1: hi('z', 'hz') };
    this.pieces = spec.pieces.map((p) => new Piece(p, this, phys, rng)); this.loads = (spec.loads ?? []).map((l) => new Load(l, this, phys));
    this.frame = spec.frame?.length ? phys.platform(spec.frame) : null;
    this.put();
  }
  get id(): string { return this.spec.id; }
  get moving(): boolean { return this.go !== null || this.haul !== null || this.away !== null; }
  /** 0 to 1 of the move it is in */
  get gone(): number { return this.go ? this.go.t / this.go.secs : 1; }
  world(p: Vec): Vec { const q = rotate(this.rot, p), a = this.spec.at; return { x: a.x + this.off.x + q.x, y: a.y - this.drop + q.y, z: a.z + this.off.z + q.z }; }
  local(p: Vec): Vec { const a = this.spec.at; return rotate(back(this.rot), { x: p.x - a.x - this.off.x, y: p.y - a.y + this.drop, z: p.z - a.z - this.off.z }); }
  /** which way is down in here, along its own floor; `steep`: the sine of the slope */
  get downhill(): { x: number; z: number; steep: number } { const g = rotate(back(this.rot), { x: 0, y: -1, z: 0 }), l = Math.hypot(g.x, g.z); return l < 1e-6 ? { x: 0, z: 0, steep: 0 } : { x: g.x / l, z: g.z / l, steep: l }; }
  holds(p: Vec): boolean { if (this.spec.over) return false; const q = this.local(p), b = this.bounds; return q.x > b.x0 - 0.3 && q.x < b.x1 + 0.3 && q.z > b.z0 - 0.3 && q.z < b.z1 + 0.3 && q.y > b.y0 - 0.2 && q.y < b.y1 + 0.5; }
  lean(to: { tilt?: number; drop?: number; secs?: number }): void { this.go = { t: 0, secs: clamp(to.secs ?? 4, APART.least, APART.most), from: [this.tilt, this.drop], to: [to.tilt ?? this.tilt, to.drop ?? this.drop] }; }
  /** its ropes give: it falls to `drop` (m under where it was built), and is caught there with a jerk */
  gives(drop: number): void { this.haul = { to: drop, v: 0, a: APART.falls }; }
  /** it is wound to `drop`, at `v` m/s: a drum and a crank */
  wound(drop: number, v: number): void { if (Math.abs(drop - this.drop) > 1e-6) this.haul = { to: drop, v, a: 0 }; }
  shears(x: number, z: number): void { const l = Math.hypot(x, z) || 1; this.away = { x: x / l, z: z / l, v: 0 }; }
  mend(): void { this.away = this.go = this.haul = null; this.off.x = this.off.z = this.drop = 0; this.lost = false; this.tilt = this.spec.tilt; this.rot = turn(this.spec.axis, this.tilt); this.put(); }
  /** One tick of its move. It gives at once, catches, and gives again: never one smooth glide */
  step(riders: readonly Rider[]): boolean {
    if (this.away) {
      const w = this.away; w.v = Math.min(APART.shears.most, w.v + APART.shears.gathers * DT); this.off.x += w.x * w.v * DT; this.off.z += w.z * w.v * DT;
      const far = Math.hypot(this.off.x, this.off.z) - APART.shears.tips; if (far > 0) this.drop = (far * far) / APART.shears.tips;
      if (this.drop > 60) { this.lost = true; this.away = null; }
      this.put(); return false;
    }
    const { go, haul } = this; if (!go && !haul) return false;
    const on = riders.filter((r) => !r.loose && this.holds(r.pos)), old = this.rot, oldDrop = this.drop;
    if (!go) {
      const h = haul!, dy = (h.v += h.a * DT) * DT, left = h.to - this.drop; this.drop = Math.abs(left) <= dy ? h.to : this.drop + Math.sign(left) * dy;
      this.put(); const down = this.drop - oldDrop;
      for (const r of on) r.carry((p) => ({ x: p.x, y: p.y - down, z: p.z }), 0);
      if (this.drop === h.to) this.haul = null;
      // (only a fall is caught with a jerk; a drum just stops)
      return this.haul === null && h.a > 0;
    }
    go.t = Math.min(go.secs, go.t + DT);
    const u = go.t / go.secs, k = u < 0.35 ? 0.45 * ease(u / 0.35) : u < 0.5 ? 0.45 : 0.45 + 0.55 * ease((u - 0.5) / 0.5);
    this.tilt = go.from[0] + (go.to[0] - go.from[0]) * k; this.drop = go.from[1] + (go.to[1] - go.from[1]) * k; this.rot = turn(this.spec.axis, this.tilt);
    this.put();
    const move = (p: Vec): Vec => { const a = this.spec.at, q = rotate(back(old), { x: p.x - a.x, y: p.y - a.y + oldDrop, z: p.z - a.z }); return this.world(q); };
    for (const r of on) r.carry(move, 0);
    if (go.t >= go.secs) this.go = null;
    return this.go === null;
  }
  place(p: Piece): void { const at = this.world(p.at); if (p.solid && !this.lost) this.phys.movePlatform(p.body, at.x, at.y, at.z, this.rot); else this.phys.movePlatform(p.body, 0, AWAY, 0); }
  placeLoad(l: Load): void { if (l.state === 'stands' && !this.lost) { const at = this.world(l.mid); this.phys.movePlatform(l.body, at.x, at.y, at.z, this.rot); } else this.phys.movePlatform(l.body, 0, AWAY, 0); }
  private put(): void {
    for (const p of this.pieces) this.place(p);
    for (const l of this.loads) this.placeLoad(l);
    if (this.frame) { const a = this.spec.at; this.phys.movePlatform(this.frame, a.x + this.off.x, this.lost ? AWAY : a.y - this.drop, a.z + this.off.z, this.rot); }
  }
}
const ease = (u: number): number => u * u * (3 - 2 * u);

export class Apart {
  readonly sections: Section[]; readonly rng: Rng;
  private readonly ears: ((e: Happened) => void)[] = [];
  private readonly trails: { ids: string[]; lead: number; pace: number | readonly number[]; at: number; next: number; t: number; under: boolean }[] = [];
  /** seconds he has stood about */ stood = 0;
  private spot: Vec | null = null;
  /** The floor is not what it was: whoever finds ways over it looks again */ changed = false;
  constructor(readonly phys: Physics, specs: readonly SectionSpec[], seed: number | string = 1) { this.rng = new Rng(`apart-${seed}`); this.sections = specs.map((s) => new Section(s, phys, this.rng)); }
  onHappened(f: (e: Happened) => void): void { this.ears.push(f); }
  private say(e: Happened): void { for (const f of this.ears) f(e); }
  get moving(): boolean { return this.sections.some((s) => s.moving || s.pieces.some((p) => p.state === 'sinks')); }
  section(id: string): Section { const s = this.sections.find((q) => q.id === id); if (!s) throw new Error(`no section is called ${id}`); return s; }
  piece(id: string): Piece { for (const s of this.sections) { const p = s.pieces.find((q) => q.id === id); if (p) return p; } throw new Error(`no piece is called ${id}`); }
  /** the piece this place is on */
  on(p: Vec): Piece | null { for (const s of this.sections) if (s.holds(p)) for (const q of s.pieces) if (q.solid && q.under(p, 0.1)) return q; return null; }

  /** It pours dust from now on, and drops after two seconds. No, and nothing happens, when it is the way on and he hasn't been past it */
  warn(id: string): boolean {
    const p = this.piece(id);
    if (p.state !== 'stands' || p.sunk || (p.spec.keeps && !p.passed && !p.spec.sinks)) return false;
    p.state = 'dust'; p.t = 0; this.say({ type: 'dust', piece: p, at: p.top }); return true;
  }
  /** the whole section moves, for three to five seconds. Between fights only: whoever calls it sees to that */
  lean(id: string, to: { tilt?: number; drop?: number; secs?: number }): void { const s = this.section(id); s.lean(to); this.say({ type: 'leans', section: s, at: s.spec.at }); }
  /** Its ropes give, and it falls so far (m under where it was built) in well under a second. `wound` on the section brings it up again */
  gives(id: string, drop: number): void { const s = this.section(id); s.gives(drop); this.say({ type: 'leans', section: s, at: s.spec.at }); }
  /** something large goes, there: heard and felt, and nothing of his moves yet */
  rumbles(at: Vec): void { this.say({ type: 'rumbles', at }); }
  /** something lands far off, outside: heard, dull, and nothing shakes */
  thuds(at: Vec): void { this.say({ type: 'thuds', at }); }
  /** the whole section slides off that way, faster and faster, tips over the edge and is gone */
  shears(id: string, x: number, z: number): void { const s = this.section(id); s.shears(x, z); this.say({ type: 'shears', section: s, at: s.spec.at }); }
  /**
   * He has missed, and starts again at that stop: these stand as they were built, and go behind him as they did the first
   * time. Without it a stop he has fallen from has no floor any more, and there is no way on
   */
  mends(ids: readonly string[], sections: readonly string[] = []): void {
    for (const id of sections) this.section(id).mend();
    for (const id of ids) this.piece(id).mend();
    for (const t of this.trails) if (ids.includes(t.ids[0])) { t.next = 0; t.at = -1; t.t = 0; }
    this.changed = true; this.say({ type: 'mended', at: ids.length ? this.piece(ids[0]).top : this.section(sections[0]).spec.at });
  }
  /** These go behind him, in this order: each once he is `lead` further on. With a `pace` (s, or one for each) they come on by themselves from the first one, however slow he is, up to the one he stands on; `under`: that one too, so he had better run (and then the room has to `mend` them) */
  trail(ids: string[], lead = 2, pace: number | readonly number[] = Infinity, under = false): void { this.trails.push({ ids, lead, pace, at: -1, next: 0, t: 0, under }); }

  /** in the fight's own `moved`, before the world's step */
  moves(riders: readonly Rider[]): void { for (const s of this.sections) if (s.moving && s.step(riders)) { this.changed = true; this.say({ type: 'settles', section: s, at: s.spec.at }); }
    for (const s of this.sections) for (const p of s.pieces) if (p.state === 'sinks') this.sinks(p, riders);
  }
  /** down with whoever is on it: slowly, then fast, and it is caught at the end */
  private sinks(p: Piece, riders: readonly Rider[]): void {
    const by = p.spec.sinks!, secs = APART.sinks * Math.sqrt(by / 3.2), u = Math.min(1, (p.t + DT) / secs), y = p.spec.box.y - by * u * u, dy = y - p.at.y, on = riders.filter((r) => !r.loose && p.under(r.pos, 0.25));
    p.t += DT; p.at.y = y; p.of.place(p);
    for (const r of on) r.carry((q) => ({ x: q.x, y: q.y + dy, z: q.z }), 0);
    if (u >= 1) { p.state = 'stands'; p.sunk = true; p.t = 0; this.changed = true; this.say({ type: 'lands', piece: p, at: p.top, on: on.length }); }
  }

  tick(riders: readonly Rider[]): void {
    const he = riders[0];
    this.followed(he); this.loiters(he);
    for (const s of this.sections) { for (const p of s.pieces) this.falls(p, riders); for (const l of s.loads) this.slides(l, s, riders); }
  }
  private followed(he: Rider): void {
    const on = he.grounded ? this.on(he.pos) : null;
    for (const s of this.sections) for (const p of s.pieces) if (p.rode.has(he) && on && on !== p && p.solid) p.passed = true;
    if (on) on.rode.add(he);
    for (const r of this.trails) {
      const i = on ? r.ids.indexOf(on.id) : -1; if (i > r.at) r.at = i;
      if (r.next >= r.ids.length) continue;
      r.t += DT;
      // (one that keeps going by itself still waits for him to have set foot on it: he is never left without a way)
      const due = r.at >= r.next + r.lead || (r.next > 0 && r.t >= (typeof r.pace === 'number' ? r.pace : r.pace[r.next]) && (r.under ? r.at >= r.next : r.at > r.next));
      if (due && (this.piece(r.ids[r.next]).passed = true, this.warn(r.ids[r.next]) || !this.piece(r.ids[r.next]).solid)) { r.next++; r.t = 0; }
    }
  }
  private loiters(he: Rider): void {
    if (!this.spot || Math.hypot(he.pos.x - this.spot.x, he.pos.z - this.spot.z) > APART.about || Math.abs(he.pos.y - this.spot.y) > 2) { this.spot = { ...he.pos }; this.stood = 0; return; }
    if ((this.stood += DT) < APART.idles) return;
    this.stood = APART.idles - APART.again;
    const s = this.sections.find((q) => q.holds(he.pos)); if (!s) return;
    this.say({ type: 'groans', at: he.pos });
    const far = s.pieces.filter((p) => p.state === 'stands' && !p.spec.keeps).map((p) => ({ p, d: Math.hypot(p.top.x - he.pos.x, p.top.z - he.pos.z) })).filter(({ d }) => d > 3).sort((a, b) => b.d - a.d)[0];
    if (far) this.warn(far.p.id);
  }
  private falls(p: Piece, riders: readonly Rider[]): void {
    if (p.state === 'sinks') return; // (in `moves`)
    p.t += DT;
    if (p.state === 'dust' && p.t >= APART.dust - 1e-9 && p.spec.sinks) { p.state = 'sinks'; p.t = 0; this.say({ type: 'goes', piece: p, at: p.top }); }
    else if (p.state === 'dust' && p.t >= APART.dust - 1e-9) {
      p.state = 'falls'; p.t = 0; p.speed = 0; Object.assign(p.pos, p.of.world(p.at));
      p.rode.clear(); for (const r of riders) if (p.under(r.pos, 0.2)) p.rode.add(r);
      p.of.place(p); this.changed = true;
      const hit = this.phys.below(p.pos.x, p.pos.y - p.spec.box.hy - 0.05, p.pos.z, 40); p.far = hit ? hit.t : null;
      this.say({ type: 'goes', piece: p, at: { ...p.pos } });
    } else if (p.state === 'falls') {
      const was = p.pos.y; p.speed = Math.min(24, p.speed + APART.falls * DT); p.pos.y -= p.speed * DT;
      if (p.far !== null && (p.far -= was - p.pos.y) <= 0) {
        const b = p.spec.box; let on = 0;
        for (const r of riders) {
          const x = r.pos.x - p.pos.x, z = r.pos.z - p.pos.z, l = Math.hypot(x, z) || 1;
          if (p.rode.has(r) || Math.abs(x) > b.hx + 0.1 || Math.abs(z) > b.hz + 0.1 || r.pos.y > p.pos.y + 0.5 || r.pos.y < p.pos.y - 2) continue;
          on++; r.struck(APART.lands, x / l, z / l, 5);
        }
        for (const r of p.rode) r.struck(APART.rode, 0, 0, 0);
        p.state = 'gone'; p.t = 0; this.say({ type: 'lands', piece: p, at: { ...p.pos }, on });
      } else if (p.t > APART.seen) { p.state = 'gone'; p.t = 0; }
    }
  }
  private slides(l: Load, s: Section, riders: readonly Rider[]): void {
    const b = s.spec.room ?? s.bounds, { hx, hz } = l.spec; l.t += DT;
    if (l.state === 'over') { l.speed = Math.min(24, l.speed + APART.falls * DT); l.fell.y -= l.speed * DT; return; }
    const here = s.world({ x: l.at.x, y: l.at.y + 0.02, z: l.at.z });
    // its floor has gone from under it
    if (!s.pieces.some((p) => p.solid && p.under(here, 0.2)) && s.pieces.some((p) => !p.solid && p.under(here, 0.2))) { this.over(l, s); return; }
    const d = s.downhill, moving = l.state === 'slides';
    if (!moving && (d.steep < APART.slips * (l.spec.grip ?? 1) || this.leansOn(l, s, b, d))) return;
    if (!moving) { l.state = 'slides'; l.speed = 0; l.met.clear(); s.placeLoad(l); this.say({ type: 'slides', load: l, at: here }); }
    l.speed = clamp(l.speed + 9.8 * (d.steep - APART.drag) * DT, 0, APART.best);
    l.at.x += d.x * l.speed * DT; l.at.z += d.z * l.speed * DT;
    const w = rotate(s.rot, { x: d.x, y: 0, z: d.z });
    for (const r of riders) {
      const q = s.local(r.pos), x = q.x - l.at.x, z = q.z - l.at.z;
      if (l.met.has(r) || l.speed < APART.knocks || Math.abs(q.y - l.at.y) > 0.6 || Math.abs(x) > hx + 0.34 || Math.abs(z) > hz + 0.34) continue;
      l.met.add(r); r.struck(APART.share, w.x, w.z, 4 + l.speed * 0.5);
    }
    if (l.speed <= 0) { this.stops(l, s); return; }
    for (const side of ['x0', 'x1', 'z0', 'z1'] as const) {
      const a = side[0] as 'x' | 'z', h = a === 'x' ? hx : hz, low = side[1] === '0', past = low ? b[side] + h - l.at[a] : l.at[a] + h - b[side];
      if (past <= 0) continue;
      if (s.spec.open?.includes(side)) { if (past > h * 1.2) { this.over(l, s); return; } continue; }
      l.at[a] -= low ? -past : past; this.stops(l, s); return;
    }
    if (this.leansOn(l, s, b, d)) this.stops(l, s);
  }
  /** against a wall, or against another one that stands */
  private leansOn(l: Load, s: Section, b: { x0: number; x1: number; z0: number; z1: number }, d: { x: number; z: number }): boolean {
    const x = l.at.x + d.x * 0.03, z = l.at.z + d.z * 0.03, { hx, hz } = l.spec, shut = (side: 'x0' | 'x1' | 'z0' | 'z1'): boolean => !s.spec.open?.includes(side);
    if ((x - hx < b.x0 && d.x < -0.5 && shut('x0')) || (x + hx > b.x1 && d.x > 0.5 && shut('x1')) || (z - hz < b.z0 && d.z < -0.5 && shut('z0')) || (z + hz > b.z1 && d.z > 0.5 && shut('z1'))) return true;
    return s.loads.some((o) => o !== l && o.state === 'stands' && Math.abs(o.at.y - l.at.y) < 0.5 && (o.at.x - l.at.x) * d.x + (o.at.z - l.at.z) * d.z > 0 && Math.abs(o.at.x - x) < o.spec.hx + hx && Math.abs(o.at.z - z) < o.spec.hz + hz);
  }
  private stops(l: Load, s: Section): void { const hard = l.speed; l.state = 'stands'; l.speed = 0; s.placeLoad(l); if (hard > 0.5) this.changed = true; this.say({ type: 'stops', load: l, at: s.world(l.at) }); }
  private over(l: Load, s: Section): void { l.state = 'over'; l.t = 0; l.speed = Math.max(0.5, l.speed * 0.3); Object.assign(l.fell, s.world(l.mid)); s.placeLoad(l); this.say({ type: 'over', load: l, at: { ...l.fell } }); }
}
