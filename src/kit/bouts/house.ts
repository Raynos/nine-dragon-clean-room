// K8 in a grey room: a house he fights his way down through while it comes apart (M6, steps 9 to 13). Fifty-four metres, in four
// sections that each lean their own way: the open room, the long corridor in the dust, the one stair, the old floors. Between
// the first two is the well. src/kit/apart.ts is the house; what a mission places is in here only as an example.
import type * as THREE from 'three/webgpu';
import type { Anchor, Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import { angDiff, clamp } from '../../core/rng';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { M } from '../../metrics';
import { Moves } from '../../moves/moves';
import { Apart, type PieceSpec, type Rider, type SectionSpec } from '../apart';
import { ApartView, type Shows } from '../apart-view';
import type { Bout, Player, Scene, Yard } from '../bout';
import type { One } from '../crowd';
import { Ears } from '../ears';
import { block } from '../grey';
import { heroOf, Row } from '../hazards';
import { KitPad, type Buttons } from '../pad';
import { foeRides, heroRides } from '../riders';
import type { Game, Offer } from '../room';
import { Ways } from '../ways';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): BoxCol => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });

/** one storey, and the height of the floor he begins on */
const H = 3.2, TOP = 54.4, THICK = 0.28;
export const LEANS = { flat: -0.105, hall: 0.244, stair: -0.06, old: 0.05 } as const;
/** a floor in tiles, nx by nz of them: `a-0-0` is the one at x0, z0. `y`: its top */
function tiles(id: string, x0: number, x1: number, nx: number, z0: number, z1: number, nz: number, y: number, more: (i: number, k: number) => Partial<PieceSpec> | null = () => ({})): PieceSpec[] {
  const out: PieceSpec[] = [], dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const m = more(i, k); if (!m) continue;
    out.push({ id: nz > 1 ? `${id}-${i}-${k}` : `${id}-${i}`, box: box(x0 + i * dx, x0 + (i + 1) * dx, y - THICK, y, z0 + k * dz, z0 + (k + 1) * dz), ...m });
  }
  return out;
}

// ---- the four, from the top. Each in its own frame, level
const EXIT = 'a-2-1';
/** the corridor: five floors of six tiles; the way down is at the far end of each */
const FLOORS = [0, 1, 2, 3, 4], WAYS = [5, 0, 5, 0, 5], AT_HALL = V(-6.2, TOP - 6 * H, 0), AT_STAIR = V(-0.4, 19.4, -3.1), AT_OLD = V(0, 13, -3.1);
const LEDGES = [{ y: 47, z: -1 }, { y: 42.8, z: 1 }, { y: 38.8, z: -1 }];
const STEPS = 12, RISE = H / STEPS;
/** the last four storeys: down eight steps and along the flat, then the other way beside it */
function flights(): { pieces: PieceSpec[]; run: string[]; secs: number[] } {
  const pieces: PieceSpec[] = [], run: string[] = [], secs: number[] = [];
  const put = (id: string, b: BoxCol, s: number): void => { pieces.push({ id, box: b, keeps: true }); run.push(id); secs.push(s); };
  put('e-top', box(9.6, 12.6, -THICK, 0, -1.5, 4.6), 0.8);
  for (let f = 0; f < 4; f++) {
    const s = f % 2 ? 1 : -1, x = f % 2 ? -1.4 : 9.6, [z0, z1] = f % 2 ? [-1.5, 1.5] : [1.6, 4.6], y = -f * H;
    const along = (a: number, b: number): [number, number] => [Math.min(x + s * a, x + s * b), Math.max(x + s * a, x + s * b)];
    for (let i = 0; i < 8; i++) { const [a, b] = along(i * 0.5, i * 0.5 + 0.5), top = y - 0.4 * (i + 1); put(`e${f}-s${i}`, box(a, b, top - 0.4, top, z0, z1), 0.09); }
    for (let i = 0; i < 3; i++) { const [a, b] = along(4 + i * (7 / 3), 4 + (i + 1) * (7 / 3)); put(`e${f}-f${i}`, box(a, b, y - H - THICK, y - H, z0, z1), 0.4); }
    if (f < 3) { const [a, b] = along(11, 14); put(`e${f}-turn`, box(a, b, y - H - THICK, y - H, -1.5, 4.6), 0.55); }
  }
  return { pieces, run, secs };
}
const OLD = flights();
/** the outer half of the stair falls off as they fight on it */
const OUTER = Array.from({ length: STEPS / 2 }, (_, i) => `d-o-${i}`);

export function house(): SectionSpec[] {
  return [
    { id: 'flat', at: V(0, TOP, 0), axis: 'z', tilt: -0.02, open: ['x1'], room: { x0: -7, x1: 7, z0: -5, z1: 5 },
      pieces: [
        ...tiles('a', -7, 7, 4, -5, 5, 3, 0, (i, k) => (`a-${i}-${k}` === EXIT ? { sinks: H } : { keeps: k === 1 || i === 2 })),
        ...tiles('b', -7, 7, 4, -5, 5, 3, -H, (i, k) => (i === 2 && k === 1 ? null : { keeps: k === 1 }))],
      frame: [box(-7.3, 7, -H, 3, -5.3, -5), box(-7.3, 7, -H, 3, 5, 5.3), box(-7.3, -7, -THICK, 3, -5, 5), box(-7.3, -7, -H, -THICK, -5, -1), box(-7.3, -7, -H, -THICK, 1, 5)],
      loads: [
        { id: 'bed', at: V(-5.6, 0, -3.2), hx: 0.95, hy: 0.35, hz: 0.7 }, { id: 'wardrobe', at: V(-6.3, 0, 3.4), hx: 0.35, hy: 1, hz: 0.75, grip: 1.2 },
        { id: 'dresser', at: V(-6.4, 0, 0.4), hx: 0.3, hy: 0.5, hz: 0.6, grip: 1.4 }, { id: 'chest', at: V(-5.4, -H, 0.5), hx: 0.4, hy: 0.4, hz: 0.55, grip: 1.05 }] },
    { id: 'well', at: V(-10.3, 0, 0), axis: 'x', tilt: 0,
      pieces: LEDGES.map((l, i) => ({ id: `w-${i}`, box: box(-1.3, 1.3, l.y - THICK, l.y, l.z < 0 ? -1.9 : 0.8, l.z < 0 ? -0.8 : 1.9) })),
      frame: [box(-3.2, -2.9, 35.5, 57, -2.2, 2.2), box(2.6, 2.9, 38.6, 51.4, -2.2, 2.2), box(-2.9, 2.6, 38.6, 57, -2.2, -1.9), box(-2.9, 2.6, 38.6, 57, 1.9, 2.2)] },
    { id: 'hall', at: AT_HALL, axis: 'x', tilt: 0,
      pieces: FLOORS.flatMap((f) => tiles(`c${f}`, -7, 7, 6, -1.9, 1.9, 1, -f * H, (i) => ((f > 0 && i === WAYS[f - 1]) || (f === 4 && i === WAYS[4]) ? null : { keeps: true, ...(i === WAYS[f] ? { sinks: H } : {}) }))),
      frame: [box(-7, 7, -5 * H + 1, 3.1, -2.2, -1.9), box(-7, 7, -5 * H + 1, 3.1, 1.9, 2.2), box(-7.3, -7, -5 * H + 1, 0.3, -2.2, 2.2), box(7, 7.3, -5 * H + 3.4, 3.1, -2.2, 2.2), box(-1.2, 7, 3.1, 3.3, -2.2, 2.2)] },
    { id: 'stair', at: AT_STAIR, axis: 'x', tilt: 0,
      pieces: [
        { id: 'd-top', box: box(-2.4, 2, -THICK, 0, -1.5, 1.5), keeps: true }, { id: 'd-low', box: box(8, 10, -H - THICK, -H, -1.5, 1.5), keeps: true },
        ...Array.from({ length: STEPS }, (_, i): PieceSpec => ({ id: `d-i-${i}`, box: box(2 + i * 0.5, 2.5 + i * 0.5, -RISE * (i + 2), -RISE * (i + 1), -1.5, 0.4), keeps: true })),
        ...OUTER.map((id, i): PieceSpec => ({ id, box: box(2 + i, 3 + i, -RISE * (2 * i + 3), -RISE * (2 * i + 1.5), 0.4, 1.5) }))],
      frame: [box(-2.4, 10, -2 * H, 3, -1.8, -1.5), box(-2.7, -2.4, -THICK, 3, -1.8, 1.5)] },
    { id: 'old', at: AT_OLD, axis: 'x', tilt: 0, pieces: OLD.pieces, frame: [box(-4.6, 12.8, -4 * H + 3, 2.6, 4.7, 5), box(-4.9, -4.6, -4 * H + 3, 2.6, -1.8, 5)] },
  ];
}

export type Part = 'fight' | 'table' | 'down' | 'well' | 'doors' | 'dust' | 'peng' | 'cable' | 'stair' | 'old' | 'out';
/** a door that has jammed: one heavy blow, or three light ones */
export interface Jam { at: Vec; left: number; people: number; open: boolean }
interface Walker extends One { t: number; way: number; /** where he is out of it */ until: number; /** what the floor falls on his way, and how far at most */ slope: number; low: number }
/** next door, and the plank across to it from the open side of the top floor */
const NEXT = { x: 11.5, y: TOP - 0.85 } as const;

export class House implements Game, Shows {
  readonly goal = 'Down'; readonly said: string[] = []; ended: Game['ended'] = null;
  readonly apart: Apart; readonly ears: Ears; readonly moves: Moves; readonly cable: Row; readonly ways: Ways;
  readonly lamps = LAMPS;
  part: Part = 'fight'; t = 0; private partT = 0;
  /** who has been got out */ saved = 0; /** and how long each rescue took, from his first touch (s) */ readonly rescues: number[] = [];
  readonly jams: Jam[]; readonly rings: { a: Anchor; ledge: string }[] = [];
  offer: Offer | null = null; people: One[] = [];
  /** 0 to 1: how far he has the table */ held = 0;
  /** how often a floor went with him on it, or he fell out of the house */ falls = 0;
  /** 0 to 1: how thick the dust stands. In the corridor he sees three metres */ dusty = 0;
  /** the old ladies' table, in the flat's own frame: it slides out towards the edge until he stands below it */ tableX = 3.6;
  /** somebody behind a door: where from can be heard, and seen as a ring */ readonly taps: { at: Vec; t: number }[] = [];
  private sent = 0; private crumbleT = 5; private felt = 1e9; private swung: object | null = null; private walkers: Walker[] = [];
  private riders: Rider[] = []; private stop: Vec; private lurches = 0; private taken = 0; private knockT = 1; private trailed = false; private readonly folds = new Set<number>();

  constructor(readonly s: Scene, seed = 1) {
    const { fight, place } = s;
    this.apart = new Apart(fight.phys, house(), seed); this.ways = fight.nav as Ways; this.stop = { ...s.hero.pos };
    fight.moves = this.moves = new Moves(fight, { does: (id) => id === 'stop' || id === 'listen' });
    this.ears = new Ears(fight); Object.assign(this.ears.field, { dark: () => this.dusty > 0.5 });
    s.moves = () => { this.riders = [heroRides(fight), ...fight.foes.filter((f) => f.alive && !f.gone).map(foeRides)]; this.apart.moves(this.riders); };
    s.aboard = () => this.apart.moving;
    this.jams = [-2.4, 2.6].map((x, i) => ({ at: V(x, 0, 1.9), left: 1, people: i + 1, open: false }));
    LEDGES.forEach((l, i) => {
      const a: Anchor = { id: `rail-${i}`, x: -10.3, y: l.y + 1.5, z: l.z * 1.8, land: V(-10.3, l.y, l.z * 1.35), of: `rail-${i}` };
      place.anchors.add([a]); this.rings.push({ a, ledge: `w-${i}` });
    });
    // (its switch is past it, just within reach of his arm)
    this.cable = new Row({ at: this.inHall(1.2, 4, 0), hx: 1.25, hz: 1.9 });
    this.apart.trail([EXIT, 'b-1-1', 'b-0-1'], 1);
    this.apart.trail(OLD.run, 4, OLD.secs);
    this.apart.onHappened((e) => {
      if (e.type === 'dust' && e.piece.of.id === 'flat' && this.part === 'fight') this.say('Dust. Off it.');
      if (e.type === 'groans') this.say('It groans.');
      if (e.type === 'goes' && !e.piece.spec.sinks && e.piece.rode.has(heroRides(fight))) this.falls++;
    });
    this.apart.lean('flat', { tilt: LEANS.flat, secs: 4 }); this.say('Hold on to something.');
  }
  /** a place in the corridor: so far along, on that floor of it, so far across */
  inHall(x: number, floor: number, z: number): Vec { return this.apart.section('hall').world(V(x, -floor * H, z)); }
  /** where he has to stand to hold the table: below it */
  get below(): Vec { return this.apart.section('flat').world(V(this.tableX + 1.1, 0, 0)); }
  say(t: string): void { if (this.said.at(-1) !== t) this.said.push(t); }
  get count(): string | undefined { return this.saved ? `${this.saved} out` : undefined; }
  get up(): Foe[] { return this.s.fight.foes.filter((f) => f.open && f.alive); }
  /** which floor of the corridor he is on, or -1 */
  get floor(): number { const s = this.apart.section('hall'), p = this.s.hero.pos; return s.holds(p) ? clamp(Math.round(-s.local(p).y / H), 0, 4) : -1; }
  /** where the orange light hangs: the way on */
  get light(): Vec {
    const { apart, part } = this, h = this.s.hero.pos;
    if (part === 'fight' || part === 'table') return apart.piece(EXIT).top;
    if (part === 'down') return h.y > TOP - 2 ? apart.piece(EXIT).top : apart.section('flat').world(V(-7, -H, 0));
    if (part === 'well') return this.rings.find((q) => q.a.y < h.y + 0.6)?.a ?? V(-9, AT_HALL.y, 0);
    if (this.floor >= 0 && part !== 'stair' && part !== 'old' && part !== 'out') return this.inHall(-7 + (WAYS[this.floor] + 0.5) * (14 / 6), this.floor, 0);
    if (part === 'cable') return apart.piece('d-top').top;
    if (part === 'stair') return apart.piece('d-low').top;
    if (part === 'out' || h.y < 1.5) return V(14, 0, -3);
    const on = apart.on(h), i = on ? OLD.run.indexOf(on.id) : -1;
    return i < 0 ? V(14, 0, -3) : apart.piece(OLD.run[Math.min(OLD.run.length - 1, i + 1)]).top;
  }

  private to(p: Part): void { if (this.part === p) return; this.part = p; this.partT = 0; this.stop = { ...this.s.hero.pos }; }
  /** which ways there are over the floors as they are now */
  private looks(): void { const h = this.s.hero.pos; this.apart.changed = false; this.felt = Math.round(h.y / H); this.ways.look({ min: V(h.x - 14, h.y - 5, h.z - 7), max: V(h.x + 14, h.y + 3, h.z + 7) }); }
  private send(kind: string, at: Vec, dark = false): void {
    // (before he comes: whoever is put where no way is known is lost at once, src/foes/foe.ts)
    this.looks();
    this.s.fight.spawn('cleaver_boy', 8, { ...at, y: at.y + 0.06 }, { facing: Math.PI / 2, committed: true, own: dark ? this.ears.wants(OWN[kind]) : OWN[kind] }).wake(); this.sent++;
  }
  /** out past him, one after another: over the plank to next door, or through the open end of the corridor */
  private leave(n: number, at: Vec, way: number, until: number, slope = 0, low = -Infinity): void { for (let i = 0; i < n; i++) this.walkers.push({ ...at, facing: way > 0 ? Math.PI / 2 : -Math.PI / 2, t: -0.5 * i, way, until, slope, low }); this.saved += n; }

  tick(c: Buttons): void {
    const DT = M.tick, { apart, s } = this, { fight, hero } = s, h = hero.pos;
    if (!this.riders.length) return;
    this.t += DT; this.partT += DT; this.offer = null;
    apart.tick(this.riders); this.ears.tick();
    this.dusty = clamp(this.dusty + (this.floor >= 0 && apart.section('hall').tilt > 0.1 ? DT : -DT) / 1.2, 0, 1);
    // nobody strikes while the house moves: everybody holds on to it
    const lurch = apart.sections.some((q) => q.moving && q.holds(h)); hero.soft = lurch ? 'soft' : null;
    if (lurch) for (const f of this.up) f.hold(0.15);
    // (a tick after it has changed, or the ways are felt on ground that has gone)
    if (this.up.length && !apart.moving && (apart.changed || this.felt !== Math.round(h.y / H))) {
      this.looks();
    }
    this.plays(c); this.walks();
    // who falls out of the house altogether is back where this part began. It costs him something, and nobody else
    if (h.y < this.stop.y - 5 && this.part !== 'out' && !(this.part === 'old' && h.y < 3) && !apart.sections.some((q) => q.holds(h))) {
      hero.teleport(this.stop); fight.fighter.scathe('fell', 0.12, V(0, 0, 0), 0, 'stagger'); this.say('Again.'); this.falls++;
    }
    if (fight.fighter.down) this.ended = 'failed';
  }

  private plays(c: Buttons): void {
    const DT = M.tick, { apart, s } = this, { fight, hero } = s, h = hero.pos, a = fight.fighter.act;
    switch (this.part) {
      case 'fight': {
        const fl = apart.section('flat'); if (fl.moving) return;
        if (this.sent === 0) for (const z of [-3.8, 0, 3.8]) this.send('baton', fl.world(V(-5.4, 0, z)));
        else if (this.sent === 3 && this.up.length < 2) { this.send('baton', fl.world(V(-5.4, 0, -2))); this.send('shield', fl.world(V(-5.4, 0, 2))); }
        // whoever went down with a floor is out of it: he can't come up again, and nobody has to look for him
        for (const f of this.up) if (f.grounded && fl.local(f.pos).y < -1.6) f.overboard();
        // the room comes apart while he fights in it
        if ((this.crumbleT -= DT) <= 0) {
          this.crumbleT = 6; const free = fl.pieces.filter((p) => p.id.startsWith('a-') && p.state === 'stands' && !p.spec.keeps && !p.spec.sinks);
          if (free.length > 2) apart.warn(apart.rng.pick(free).id);
        }
        if (this.sent === 5 && !this.up.length) { this.to('table'); this.say('Stand below it. Hold!'); }
        return;
      }
      case 'table': {
        const at = this.below, near = flat(h, at) < 1.3 && Math.abs(h.y - at.y) < 1;
        if (!this.held) this.tableX += 0.09 * DT;
        if (this.tableX > 6.6) { this.say('No.'); this.ended = 'failed'; return; }
        if (near) this.offer = { press: 'interact', text: 'Hold it', hold: 1.2, far: this.held };
        this.held = near && c.isHeld('interact') ? Math.min(1, this.held + DT / 1.2) : Math.max(0, this.held - DT);
        if (this.held >= 1) { this.rescues.push(1.2); this.leave(4, apart.section('flat').world(V(this.tableX, 0, -1.4)), 1, NEXT.x + 2, Math.tan(LEANS.flat), NEXT.y); this.say('Four of them. Over the plank.'); apart.warn(EXIT); this.to('down'); }
        return;
      }
      case 'down': if (h.x < -7.6) this.to('well'); else if (h.y < TOP - 2) this.say('The well.'); return;
      case 'well': {
        for (const r of this.rings) {
          const p = apart.piece(r.ledge);
          if (p.state === 'stands' && hero.grounded && apart.on(h) === p) { apart.warn(r.ledge); this.say('It won\'t hold.'); }
          if (!p.solid) s.place.anchors.removeBuilding(r.a.id);
        }
        if (h.y < AT_HALL.y + 1 && hero.grounded) { apart.lean('hall', { tilt: LEANS.hall, secs: 4 }); this.say('It is leaning on next door.'); this.to('doors'); }
        return;
      }
      case 'doors': {
        const hall = apart.section('hall'); if (hall.moving) return;
        if ((this.knockT -= DT) <= 0) { this.knockT = 1.7; const j = this.jams.find((q) => !q.open); if (j) for (let i = 0; i < 3; i++) this.taps.push({ at: hall.world({ ...j.at, y: 1.1 }), t: -0.28 * i }); }
        for (const j of this.jams) {
          const at = hall.world(j.at);
          if (j.open || !a || a === this.swung || a.t <= a.move.wind || flat(h, at) > 2.3 || Math.abs(h.y - at.y) > 1.2 || Math.abs(angDiff(hero.facing, Math.atan2(at.x - h.x, at.z - h.z))) > 1.1) continue;
          this.swung = a; if (j.left === 1) this.taken = this.t;
          if ((j.left -= a.move.heavy ? 1 : 0.34) > 0.001) continue;
          j.open = true; this.rescues.push(this.t - this.taken); this.leave(j.people, hall.world({ ...j.at, z: 1.2 }), -1, hall.world(V(-7.6, 0, 0)).x); this.say(j.people > 1 ? 'Her, and the baby.' : 'Go. Down, by the stair.');
        }
        if (this.jams.every((j) => j.open)) { this.opens(0); if (this.floor === 1) { this.to('dust'); this.say('Listen.'); } }
        return;
      }
      case 'dust': {
        const f = this.floor;
        if (f === 1 && this.sent === 5 && hero.grounded) this.send('baton', this.inHall(-3, 1, 0.4), true);
        if (f === 2 && this.sent === 6 && hero.grounded) for (const x of [1, 3]) this.send('baton', this.inHall(x, 2, 0), true);
        if ((f === 1 || f === 2) && this.sent > 4 + f && !this.up.length) this.opens(f);
        if (f === 3) this.to('peng');
        return;
      }
      case 'peng': {
        const has = hero.people.length > 0;
        if (!has && this.rescues.length === 3 && flat(h, this.inHall(1.2, 3, 1.1)) < 1.5 && hero.grounded) {
          this.offer = { press: 'interact', text: 'Pick her up' };
          if (c.consume('interact') && hero.take({ id: 'peng', kilos: 58, how: 'back' })) { this.taken = this.t; this.say('My wardrobe!'); }
        }
        if (has && !hero.busy && this.rescues.length === 3) { this.rescues.push(this.t - this.taken); this.saved++; }
        if (this.rescues.length > 3) this.opens(3);
        if (this.floor === 4 && hero.grounded) { hero.empty(); this.walkers.push({ ...h, facing: Math.PI, t: 0, way: 0, until: 0, slope: 0, low: -Infinity }); this.cable.wake(); this.to('cable'); this.say('The cable. The switch is past it.'); }
        return;
      }
      case 'cable': {
        Object.assign(this.cable.at, this.inHall(1.2, 4, 0)); this.cable.tick(DT, [], () => {});
        const me = heroOf(fight), hit = this.cable.touches(me); if (hit) me.struck({ ...hit, share: 0.15, dx: -1, dz: 0, how: 'stagger' });
        if (this.cable.state !== 'off' && a && a.t > a.move.wind && flat(this.inHall(3, 4, 0), h) < 3.35 && Math.sin(hero.facing) > 0.7) { this.cable.kill(); this.cable.tick(DT, [], () => {}); this.say('Off.'); }
        if (this.cable.state === 'off') this.opens(4);
        if (h.y < 20.4 && hero.grounded) { this.say('They are on the only stair.'); this.to('stair'); }
        return;
      }
      case 'stair': {
        const st = apart.section('stair');
        if (this.sent === 8 && this.partT > 0.6) for (const [x, k] of [[8.4, 'shield'], [9.3, 'baton'], [9.6, 'shield']] as const) this.send(k, st.world(V(x, -H, 0)));
        // twice the whole stair drops half a floor, and its open side goes
        if (this.sent === 11 && !st.moving && (this.lurches === 0 ? this.up.length <= 2 : this.lurches === 1 && !this.up.length)) {
          this.lurches++; apart.lean('stair', { drop: 1.6 * this.lurches, tilt: (LEANS.stair * this.lurches) / 2, secs: 3 }); this.say('The wall!');
          for (const id of OUTER.filter((_, i) => i % 2 === this.lurches - 1)) apart.warn(id);
        }
        if (this.lurches < 2 || st.moving) return;
        if (!this.trailed) { this.trailed = true; apart.trail(['d-top', ...Array.from({ length: STEPS }, (_, i) => `d-i-${i}`)], 3); }
        if (apart.on(h)?.id === 'd-low') { this.to('old'); this.say('Run.'); apart.lean('old', { tilt: LEANS.old, secs: 3 }); }
        return;
      }
      case 'old': hero.soft = null; if (h.y < 0.6 && hero.grounded) { this.to('out'); this.say('Level floor.'); } return;
      case 'out': if (h.x > 12.4) this.ended = 'done';
    }
  }
  /** the way down from this floor of the corridor gives, once he has done what there is to do on it and is near */
  private opens(f: number): void {
    if (!this.folds.has(f)) { this.folds.add(f); const ids = [0, 1, 2, 3, 4, 5].filter((i) => !(f > 0 && i === WAYS[f - 1]) && i !== WAYS[f]).map((i) => `c${f}-${i}`); this.apart.trail(WAYS[f] ? ids : ids.reverse(), 2); }
    if (f === 4) return; // (the last one has a hole there already)
    const p = this.apart.piece(`c${f}-${WAYS[f]}`); if (p.state === 'stands' && !p.sunk && flat(p.top, this.s.hero.pos) < 6) this.apart.warn(p.id);
  }
  private walks(): void {
    for (const k of this.taps) k.t += M.tick;
    while (this.taps[0] && this.taps[0].t > 1) this.taps.shift();
    for (const w of this.walkers) { w.t += M.tick; const dx = w.t > 0 ? w.way * 2.6 * M.tick : 0; w.x += dx; w.y = Math.max(w.low, w.y + dx * w.slope); w.hidden = w.t < 0; }
    this.walkers = this.walkers.filter((w) => (w.way ? (w.x - w.until) * w.way < 0 : w.t < 60));
    const out: One[] = [...this.walkers], fl = this.apart.section('flat');
    if (this.part === 'fight' || this.part === 'table') for (const [x, z] of [[-0.8, -0.5], [-0.8, 0.5], [0.3, -0.85], [0.3, 0.85]]) out.push({ ...fl.world(V(this.tableX + x, 0, z)), facing: -Math.PI / 2, reel: 0.5 });
    if (this.part === 'doors' || this.part === 'dust' || (this.part === 'peng' && this.rescues.length === 3 && !this.s.hero.people.length)) out.push({ ...this.inHall(1.2, 3, 1.1), facing: 0 });
    this.people = out;
  }
}
const LAMPS: readonly { section: string; at: Vec }[] = [
  { section: 'flat', at: V(-3.5, 3, -2) }, { section: 'flat', at: V(3.5, 3, 2) }, { section: 'flat', at: V(-3.5, -0.4, 0) },
  ...FLOORS.flatMap((f) => [-3.2, 3.2].map((x) => ({ section: 'hall', at: V(x, -f * H + 2.8, 0) }))), { section: 'stair', at: V(0, 2.9, -1.2) }, { section: 'stair', at: V(6, 0.6, -1.2) },
  ...FLOORS.slice(0, 4).map((f) => ({ section: 'old', at: V(4, -f * H + 2.2, 1.55) }))];

function yard(): Yard {
  return { solids: [block(-60, 60, -1, 0, -60, 60, 'floor'), block(NEXT.x, 16, 17, NEXT.y, -5, 5), block(6.9, NEXT.x, NEXT.y - 0.12, NEXT.y, -2.1, -0.7, 'floor'), block(12.4, 16, 0, 0.02, -6, 3, 'pass')], spawn: V(1, TOP, 0), facing: -Math.PI / 2, nav: (phys) => new Ways(phys) };
}

/** Goes where the orange light is, looks at what pours dust, and fights what stands in between. 'blind' sees no dust and no slope; 'idle' stands there */
export class Faller implements Player {
  readonly hand = new KitPad(); look = { yaw: Math.PI / 2, pitch: -0.12 };
  private cutT = 0; private hookT = 0; private readonly seen = new WeakMap<object, number>();
  constructor(readonly g: House, readonly s: Scene, readonly how: string) {}
  private go(p: Vec, hard = 1): number { return this.hand.to(this.s.hero.pos, p.x, p.z, this.look, hard); }
  private faces(p: Vec): void { const h = this.s.hero.pos; this.look.yaw = Math.atan2(p.x - h.x, p.z - h.z) + Math.PI; }
  private rests(): void { this.hand.move.x = this.hand.move.y = 0; }
  think(): void {
    const { hand, how, g } = this, { fight, hero } = this.s, h = hero.pos, { apart } = g;
    hand.now += M.tick; this.cutT -= M.tick; this.hookT -= M.tick; this.rests(); hand.release('interact'); this.look.pitch = -0.12;
    if (how === 'idle' || fight.fighter.down) return;
    if (hand.isHeld('attack') && hand.heldFor('attack') > 0.45) hand.release('attack');
    if (how !== 'blind' && this.dodges()) { hand.release('parry'); return; }
    if (g.up.length && !apart.moving) { this.fights(); return; }
    hand.release('parry');
    if (g.part === 'table') { this.faces(g.below); if (this.go(g.below) < 0.8) { this.rests(); hand.press('interact'); } return; }
    if (g.part === 'well' || (g.part === 'down' && h.x < -5.6 && h.y < TOP - 2)) { this.drops(); return; }
    const jam = g.part === 'doors' && !apart.moving ? g.jams.find((j) => !j.open) : undefined;
    if (jam) {
      const at = apart.section('hall').world(jam.at); this.faces(at);
      if (this.go(at, 0.8) < 1.5) { hand.move.x *= 0.1; hand.move.y *= 0.1; if (this.cutT <= 0 && !hand.isHeld('attack')) { hand.press('attack'); this.cutT = 1.4; } }
      return;
    }
    if (g.offer) { hand.tap('interact'); return; }
    if (hero.busy) return;
    if (g.part === 'peng' && !hero.people.length && g.rescues.length === 3) { this.go(g.inHall(1.2, 3, 0.6), 0.7); return; }
    if (g.part === 'cable' && g.cable.state !== 'off') {
      const at = g.inHall(-0.25, 4, 0); this.look.yaw = -Math.PI / 2;
      if (this.go(at, 0.6) < 0.25) { hand.world(0.2, 0, this.look); if (this.cutT <= 0) { hand.tap('attack'); this.cutT = 1; } }
      return;
    }
    // the panel goes down with him: he waits on it
    const on = apart.on(h); if (on?.spec.sinks && !on.sunk && on.state !== 'stands') return;
    const to = g.light; this.faces(to);
    if (this.go(to) < 0.4 && g.part !== 'old') this.rests();
  }
  /** out of the way of what pours dust under him, and of what comes down the slope */
  private dodges(): boolean {
    const { g } = this, h = this.s.hero.pos, { apart } = g, on = apart.on(h);
    if (on?.state === 'dust' && !on.spec.sinks && (g.part === 'fight' || g.part === 'table' || g.part === 'stair')) {
      const to = on.of.pieces.filter((p) => p !== on && p.state === 'stands' && Math.abs(p.top.y - on.top.y) < 1.2).sort((a, b) => flat(a.top, h) - flat(b.top, h))[0];
      if (to) { this.go(to.top); return true; }
    }
    for (const s of apart.sections) for (const l of s.loads) if (l.state === 'slides') {
      const q = s.local(h), d = s.downhill, x = q.x - l.at.x, z = q.z - l.at.z, ahead = x * d.x + z * d.z, off = Math.abs(x * d.z - z * d.x);
      if (Math.abs(q.y - l.at.y) > 1 || ahead < -0.5 || ahead > 5 || off > l.spec.hz + 0.7) continue;
      this.go(s.world(V(q.x, q.y, q.z + ((z >= 0 && q.z < 4) || q.z < -4 ? 2 : -2)))); return true;
    }
    return false;
  }
  /** from rail to rail: he looks for the next one below and hooks it, and lets himself fall from the last */
  private drops(): void {
    const { hand, look, g } = this, { hero } = this.s, h = hero.pos, on = g.apart.on(h)?.id, r = g.rings.find((q) => q.a.y < h.y + 0.6 && g.apart.piece(q.ledge).solid && on !== q.ledge);
    if (!r) { if (hero.grounded && on?.startsWith('w-')) this.go(V(h.x, 0, 0)); return; }
    this.faces(r.a); look.pitch = Math.atan2(r.a.y - hero.eye.y, flat(r.a, h));
    if (hero.st === 'zip') return;
    if (hero.hook && Math.hypot(hero.hook.x - r.a.x, hero.hook.y - r.a.y, hero.hook.z - r.a.z) < 0.4) { if (this.hookT <= 0) { hand.tap('grapple'); this.hookT = 0.5; } }
    else if (hero.grounded) this.go(on?.startsWith('w-') ? V(h.x, 0, 0) : V(-9.6, 0, 0));
  }
  private fights(): void {
    const { hand, how, g } = this, { fight, hero } = this.s, h = hero.pos;
    const near = fight.director.tells.filter((t) => !t.struck && !t.cancelled && !t.attack.feint && t.attack.mul > 0 && t.foe.open && flat(t.foe.pos, h) < 5.4)
      .filter((t) => { const at = this.seen.get(t) ?? fight.time; this.seen.set(t, at); return fight.time - at > 0.2; });
    const left = Math.min(9, ...near.map((t) => t.strikeAt - fight.time));
    if (how !== 'blind' && left < 0.32 && fight.fighter.act === null) { hand.press('parry'); return; }
    if (hand.isHeld('parry')) { hand.release('parry'); return; }
    const foe = g.up.sort((a, b) => flat(a.pos, h) - flat(b.pos, h))[0], d = flat(foe.pos, h); this.faces(foe.pos);
    // in the dust he stands and lets them come; elsewhere he keeps to the middle
    const mid = g.part === 'fight' ? g.apart.section('flat').world(V(0.4, 0, 0)) : g.part === 'stair' ? g.apart.piece('d-top').top : h;
    if (d > 4.5 && left > 8 && g.part === 'fight') this.go(foe.pos, 0.7); else if (flat(mid, h) > 1.6 && left > 0.6) this.go(mid, 0.7); else if (d < 3.6 && d > 1.9 && g.dusty < 0.5) this.go(foe.pos, 0.6);
    if (d < 2.3 && this.cutT <= 0 && left > 0.75) { hand.tap('attack'); this.cutT = 0.3; }
  }
}

export const bouts: Bout<House>[] = [{
  id: 'house', name: 'A house that comes apart', row: 'K8', level: 8, yard,
  keys: 'Dust means it goes, in two seconds. Hold {parry} for the Stop, {grapple} takes the rails, and a jammed door wants a heavy blow: hold {attack}.',
  begin: (s) => new House(s), bot: (g, s, how) => new Faller(g, s, how), view: (g, _s, scene: THREE.Scene) => new ApartView(g, scene),
}];
