// K8 in a grey room: a house he fights his way down through while it comes apart (M6, steps 9 to 13). Fifty metres, in four
// sections that each lean their own way: the open room, the long corridor in the dust, the one stair, the old floors. Between
// the first two is the well. src/kit/apart.ts is the house; what a mission places is in here only as an example.
import RAPIER from '@dimforge/rapier3d-compat';
import type * as THREE from 'three/webgpu';
import type { Tell } from '../../combat/events';
import type { Anchor, Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import { angDiff, clamp } from '../../core/rng';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { OwnKind } from '../../foes/mind';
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
import { ram } from '../ram';
import { foeRides, heroRides } from '../riders';
import type { Game, Offer } from '../room';
import { Ways } from '../ways';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
const ZERO: Vec = V(0, 0, 0);
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): BoxCol => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });

/** The end of it (M6, step 13): the block above shears off, then so long of quiet (s), and in the last of it floors go high up, one after another */
export const QUIET = { secs: 15, thuds: [0.9, 2.1, 2.8, 4.6, 6.3, 9.2], floors: [{ at: 11.5, y: 34 }, { at: 12.8, y: 27 }, { at: 14, y: 20 }], beam: 3 } as const;
/** one storey, and the height of the floor he begins on */
const H = 3.2, TOP = 50, THICK = 0.28;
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
const FLOORS = [0, 1, 2, 3, 4], WAYS = [5, 0, 5, 0, 5], AT_HALL = V(-6.2, 35.2, 0), AT_STAIR = V(-0.4, 19.4, -3.1), AT_OLD = V(0, 13, 25.4);
/** the seam at floor 7: a gallery along the old wall, open to the street, and a gap before the old stair */
const SEAM = { x0: 7.6, x1: 12.6, z0: 1.5, z1: 21.5, y: 13, n: 8 } as const, GALLERY = Array.from({ length: SEAM.n }, (_, i) => `g-${i}`);
const LEDGES = [{ y: 44, z: -1 }, { y: 41.2, z: 1 }, { y: 38.4, z: -1 }];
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

/** `o`: where its zero lies, when it does not stand at the world's (it is never turned) */
export function house(o: Vec = ZERO): SectionSpec[] {
  const all: SectionSpec[] = [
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
      frame: [box(-3.2, -2.9, 35.5, TOP + 2.6, -2.2, 2.2), box(2.6, 2.9, 38.2, TOP - 3, -2.2, 2.2), box(-2.9, 2.6, 38.2, TOP + 2.6, -2.2, -1.9), box(-2.9, 2.6, 38.2, TOP + 2.6, 1.9, 2.2)] },
    { id: 'hall', at: AT_HALL, axis: 'x', tilt: 0,
      pieces: FLOORS.flatMap((f) => tiles(`c${f}`, -7, 7, 6, -1.9, 1.9, 1, -f * H, (i) => ((f > 0 && i === WAYS[f - 1]) || (f === 4 && i === WAYS[4]) ? null : { keeps: true, ...(i === WAYS[f] ? { sinks: H } : {}) }))),
      frame: [box(-7, 7, -5 * H + 1, 3.1, -2.2, -1.9), box(-7, 7, -5 * H + 1, 3.1, 1.9, 2.2), box(-7.3, -7, -5 * H + 1, 0.3, -2.2, 2.2), box(7, 7.3, -5 * H + 3.4, 3.1, -2.2, 2.2), box(-1.2, 7, 3.1, 3.3, -2.2, 2.2)] },
    { id: 'stair', at: AT_STAIR, axis: 'x', tilt: 0,
      pieces: [
        { id: 'd-top', box: box(-2.4, 2, -THICK, 0, -1.5, 1.5), keeps: true }, { id: 'd-low', box: box(8, 10, -H - THICK, -H, -1.5, 1.5), keeps: true },
        ...Array.from({ length: STEPS }, (_, i): PieceSpec => ({ id: `d-i-${i}`, box: box(2 + i * 0.5, 2.5 + i * 0.5, -RISE * (i + 2), -RISE * (i + 1), -1.5, 0.4), keeps: true })),
        ...OUTER.map((id, i): PieceSpec => ({ id, box: box(2 + i, 3 + i, -RISE * (2 * i + 3), -RISE * (2 * i + 1.5), 0.4, 1.5) }))],
      frame: [box(-2.4, 10, -2 * H, 3, -1.8, -1.5), box(-2.7, -2.4, -THICK, 3, -1.8, 1.5)] },
    { id: 'seam', at: V(0, SEAM.y, 0), axis: 'x', tilt: 0,
      pieces: [{ id: 'g-top', box: box(9.6, SEAM.x1, -THICK, 0, -4.6, SEAM.z0), keeps: true }, { id: 'g-turn', box: box(SEAM.x0, 9.6, -THICK, 0, -1.6, SEAM.z0), keeps: true },
        ...GALLERY.map((id, i): PieceSpec => { const d = (SEAM.z1 - SEAM.z0) / SEAM.n; return { id, box: box(SEAM.x0, SEAM.x1, -THICK, 0, SEAM.z0 + i * d, SEAM.z0 + (i + 1) * d), keeps: true }; })],
      frame: [box(SEAM.x0 - 0.3, SEAM.x0, -THICK, 2.4, SEAM.z0, SEAM.z1)] },
    // the twelve new floors, as far as he can see them: a ceiling on joists, what stands on it, and a wall that hangs before the old stair
    { id: 'upper', at: V(0, SEAM.y, 0), axis: 'x', tilt: 0, over: true, pieces: [],
      frame: [box(-9, 16, 2.85, 3.1, 1.2, 24), ...Array.from({ length: 21 }, (_, i) => box(-8.8 + i * 1.2, -8.6 + i * 1.2, 2.55, 2.85, 1.2, 24)), ...[0, 1, 2, 3].flatMap((f) => [box(-9, 16, 6 + 3 * f, 6.2 + 3 * f, 1.2, 24), box(-9, 16, 3.1 + 3 * f, 6 + 3 * f, 23.8, 24), box(-9, -8.8, 3.1 + 3 * f, 6 + 3 * f, 1.2, 24), box(15.8, 16, 3.1 + 3 * f, 6 + 3 * f, 1.2, 24)]), box(9.2, 13, 0.05, 2.55, SEAM.z1 + 0.3, SEAM.z1 + 0.5)] },
    { id: 'old', at: AT_OLD, axis: 'x', tilt: 0, pieces: OLD.pieces, frame: [box(-4.9, 12.8, -4 * H + 3, 2.75, 4.7, 5), box(-4.9, -4.6, -4 * H + 3, 2.75, -1.8, 4.7),
      // (the concrete lid over it, open to the side he comes from: what still falls outside lands on this)
      box(-4.9, 12.8, 2.75, 3.05, -1.2, 5),
      // (and the old house's own face goes on above that opening, a metre of brick: whoever jumps too high comes down inside, and not on the lid)
      box(-4.9, 12.8, 3.05, 9, -1.2, -0.2)] },
  ];
  return all.map((q) => ({ ...q, at: V(q.at.x + o.x, q.at.y + o.y, q.at.z + o.z) }));
}

/** the least time between two touches of the live cable (s) */
const SHOCK = 1.6;
/** how much lower the lens hangs on the stair (m), and how much less it looks down (rad) */
const STOOPS = { rise: -0.3, tilt: 0.15 };
export type Part = 'fight' | 'table' | 'down' | 'well' | 'doors' | 'dust' | 'peng' | 'cable' | 'stair' | 'seam' | 'quiet' | 'old' | 'out';
/** a door that has jammed: one heavy blow, or three light ones */
export interface Jam { section: 'flat' | 'hall'; at: Vec; left: number; people: number; open: boolean; says: string }
interface Walker extends One { t: number; way: number; /** where he is out of it */ until: number; /** what the floor falls on his way, and how far at most */ slope: number; low: number; /** across to this z as he goes */ to?: number }
/** Who comes, part by part: eight in the open room, six in the dust, and on the stair two shields, two more when it has lurched, and when it has again the sergeant behind his ram (ram.ts).
 *  Each lot comes when no more than `left` of those before it still stand */
export const COMES = {
  fight: [{ left: 0, who: [['baton', -3.8], ['baton', 0], ['baton', 3.8]] }, { left: 0, who: [['baton', -2], ['shield', 2]] }, { left: 0, who: [['baton', -3], ['shield', 0], ['baton', 3]] }],
  dust: [{ floor: 1, left: 0, who: [['baton', -3]] }, { floor: 1, left: 0, who: [['baton', -4]] }, { floor: 2, left: 0, who: [['baton', 2], ['baton', 3.6]] }, { floor: 2, left: 0, who: [['baton', 2]] }, { floor: 2, left: 0, who: [['baton', 3]] }],
  stair: [{ left: 0, who: [['shield', 8.4], ['shield', 9.6]] }, { left: 0, who: [['shield', 8.6], ['shield', 9.6]] }, { left: 0, who: [['sergeant', 9.2]] }],
} as const satisfies Partial<Record<Part, readonly { left: number; floor?: number; who: readonly (readonly [string, number])[] }[]>>;
/** The shove on this 3 m landing has to leave a foothold after a hit from the middle.
 * The same cue and push for the sergeant, but his full run keeps its own timing and force. */
const onStair = (kind: OwnKind): OwnKind => ({
  ...kind,
  attacks: kind.attacks.map(a => a.id === 'shove' ? { ...a, wind: 1, knock: 8 } : a.id === 'poke' ? { ...a, wind: 1 } : a),
});
const SERGEANT = onStair(ram(1.8));

/** Two shields still lock edges and press him. There's only room to swing one on this stair.
 * Leave the whole recovery to answer even when he stops the blow early. Hard keeps overlapping attacks. */
function stairShields(): OwnKind {
  let next = 0;
  return {
    ...onStair(OWN.shield),
    mind(f, body) {
      const { fight } = f;
      fight.on(e => {
        if (e.type === 'tell' && e.tell.foe === f) next = e.tell.strikeAt + e.tell.attack.recover;
        if (e.type === 'strike' && e.tell.foe === f) next = fight.time + e.tell.attack.recover;
        if (e.type === 'parry' && e.near && e.tell.foe === f) next = fight.time + 1.25;
      }, f);
      const guard = OWN.shield.mind(f, {
        ...body,
        ask: (id, options) => (fight.ease.id === 'hard' || fight.time >= next) && body.ask(id, options),
      });
      // A wrapped mind still needs the ordinary shield's way out of a corner.
      return Object.assign(guard, { restless: true });
    },
  };
}
const COME = COMES as Partial<Record<Part, readonly { left: number; floor?: number; who: readonly (readonly [string, number])[] }[]>>;
/** next door, and the plank across to it from the open side of the top floor */
const NEXT = { x: 11.5, y: TOP - 0.85 } as const;

export class House implements Game, Shows {
  readonly goal = 'Down'; readonly said: string[] = []; ended: Game['ended'] = null;
  readonly apart: Apart; readonly ears: Ears; readonly moves: Moves; readonly cable: Row; readonly ways: Ways;
  private shocked = -1;
  /** For the lens on the stair, on top of whatever else it does. Until the second lurch the leaning corridor hangs three metres over him, and the hole he fell through is right above his hat: a lens
   *  that goes up goes through it, or is pressed on to him. So it stays low there and looks out over the drop (measured on 22 December, first 25 s: arm 3.7 m instead of 2.4, pressed on to him 15% of the time instead of 45%) */
  readonly stoops = { rise: 0, tilt: 0 };
  private lid = false;
  private readonly shields = stairShields();
  readonly lamps = LAMPS;
  part: Part = 'fight'; t = 0; private partT = 0;
  /** who has been got out */ saved = 0; /** and how long each rescue took, from his first touch (s) */ readonly rescues: number[] = [];
  readonly jams: Jam[]; readonly rings: { a: Anchor; ledge: string }[] = [];
  offer: Offer | null = null; people: One[] = [];
  /** 0 to 1: how far he has the table; and it holds, with all four off it */ held = 0; tabled = false; /** Mrs Peng is on his back, or was */ peng = false;
  /** how often a floor went with him on it, or he fell out of the house */ falls = 0;
  /** 0 to 1: how thick the dust stands. In the corridor he sees three metres */ dusty = 0;
  /** the old ladies' table, in the flat's own frame: it slides out towards the edge until he stands below it */ tableX = 3.6;
  /** somebody behind a door: where from can be heard, and seen as a ring */ readonly taps: { at: Vec; t: number }[] = [];
  private sent = 0; /** which lots have come, part by part */ private readonly lots: Partial<Record<Part, number>> = {}; private crumbleT = 5; private felt = 1e9; private swung: object | null = null; private walkers: Walker[] = [];
  private riders: Rider[] = []; private stop: Vec; private lurches = 0; private taken = 0; private knockT = 1; private trailed = false; private family = false; private rumbled = 0; private thudded = 0; private ahead: number[] = [];
  /** the beam that has come down across the two children, on the last turn but one; and they are on his arms */ beam: { at: Vec; hx: number; hy: number; hz: number; lean: number } | null = null; children = false;
  private readonly bar: ReturnType<Scene['fight']['phys']['platform']>; private beamT = 0; private sheared = false; private runs = false; private readonly folds = new Set<number>();

  constructor(readonly s: Scene, seed = 1, /** where the house's zero lies: every number in this file is said from there */ readonly o: Vec = ZERO) {
    const { fight, place } = s;
    this.apart = new Apart(fight.phys, house(o), seed); /* (a place that has ways of another kind knows nothing of these floors) */ this.ways = fight.nav instanceof Ways ? fight.nav : new Ways(fight.phys); this.stop = { ...s.hero.pos };
    fight.moves = this.moves = new Moves(fight, { does: (id) => id === 'stop' || id === 'listen' || id === 'slide' });
    this.ears = new Ears(fight); Object.assign(this.ears.field, { dark: () => this.dusty > 0.5 });
    s.moves = () => { this.riders = [heroRides(fight), ...fight.foes.filter((f) => f.alive && !f.gone).map(foeRides)]; this.apart.moves(this.riders); };
    s.aboard = () => this.apart.moving;
    this.jams = [
      // (a dresser has slid across this one; it is by the way on, where the floor stays)
      { section: 'flat', at: V(1.75, 0, -5), left: 1, people: 4, open: false, says: 'Over the plank, all of you.' },
      { section: 'hall', at: V(-2.4, 0, 1.9), left: 1, people: 2, open: false, says: 'Go. Down, by the stair.' }, { section: 'hall', at: V(2.6, 0, 1.9), left: 1, people: 2, open: false, says: 'Her, and the baby.' }];
    LEDGES.forEach((l, i) => {
      const a: Anchor = { id: `rail-${i}`, ...this.here(-10.3, l.y + 1.5, l.z * 1.8), land: this.here(-10.3, l.y, l.z * 1.35), of: `rail-${i}` };
      place.anchors.add([a]); this.rings.push({ a, ledge: `w-${i}` });
    });
    // (its switch is past it, just within reach of his arm)
    this.cable = new Row({ at: this.inHall(1.2, 4, 0), hx: 1.25, hz: 1.9 });
    this.apart.trail([EXIT, 'b-1-1', 'b-0-1'], 1); this.apart.trail(GALLERY, 3, 0.45, true);
    this.bar = fight.phys.platform([{ x: 0, y: 0, z: 0, hx: BEAM.hx, hy: 1.2, hz: BEAM.hz }]); fight.phys.movePlatform(this.bar, 0, -900, 0);
    this.apart.onHappened((e) => {
      if (e.type === 'dust' && e.piece.of.id === 'flat' && this.part === 'fight') this.say('Dust. Off it.');
      if (e.type === 'groans') this.say('It groans.');
      if (e.type === 'goes' && !e.piece.spec.sinks && e.piece.rode.has(heroRides(fight))) this.falls++;
    });
    this.apart.lean('flat', { tilt: LEANS.flat, secs: 4 }); this.say('Hold on to something.');
  }
  /** a place of the house, in the world; and where he is, from the house's zero */
  here(x: number, y: number, z: number): Vec { return V(x + this.o.x, y + this.o.y, z + this.o.z); }
  private get him(): Vec { const { pos: p } = this.s.hero, { o } = this; return V(p.x - o.x, p.y - o.y, p.z - o.z); }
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
    const { apart, part, him } = this, h = this.s.hero.pos;
    if (part === 'fight' || part === 'table') return apart.piece(EXIT).top;
    if (part === 'down') return him.y > TOP - 2 ? apart.piece(EXIT).top : apart.section('flat').world(V(-7, -H, 0));
    if (part === 'well') return this.rings.find((q) => q.a.y < h.y + 0.6)?.a ?? this.here(-9, AT_HALL.y, 0);
    if (this.floor >= 0 && !ENDS.has(part)) return this.inHall(-7 + (WAYS[this.floor] + 0.5) * (14 / 6), this.floor, 0);
    if (part === 'cable') return apart.piece('d-top').top;
    // Line up the light with the middle of the treads that stay (-1.5 to 0.4),
    // well clear of the outside panels that break off as he comes down.
    if (part === 'stair') return apart.section('stair').world(V(9, -H, -0.55));
    if (part === 'seam') { const on = apart.on(h), i = on ? GALLERY.indexOf(on.id) : -1; return i >= SEAM.n - 1 || him.z > SEAM.z1 - 1 ? apart.piece('e-top').top : apart.piece(GALLERY[i + 1]).top; }
    if (part === 'out' || him.y < 1.5) return this.here(14, 0, AT_OLD.z);
    const on = apart.on(h), i = on ? OLD.run.indexOf(on.id) : -1;
    return i < 0 ? this.here(14, 0, AT_OLD.z) : apart.piece(OLD.run[Math.min(OLD.run.length - 1, i + 1)]).top;
  }

  private to(p: Part): void { if (this.part === p) return; this.part = p; this.partT = 0; this.stop = { ...this.s.hero.pos }; }
  /** which ways there are over the floors as they are now */
  private looks(): void { const h = this.s.hero.pos; this.apart.changed = false; this.felt = Math.round(h.y / H); this.ways.look({ min: V(h.x - 14, h.y - 5, h.z - 7), max: V(h.x + 14, h.y + 3, h.z + 7) }); }
  private send(kind: string, at: Vec, dark = false): void {
    // (before he comes: whoever is put where no way is known is lost at once, src/foes/foe.ts)
    this.looks();
    const own = dark ? this.ears.wants(OWN[kind]) : kind === 'sergeant' ? SERGEANT : kind === 'shield' && this.part === 'stair' ? this.shields : OWN[kind];
    this.s.fight.spawn('cleaver_boy', 8, { ...at, y: at.y + 0.06 }, { facing: Math.PI / 2, committed: true, nav: this.ways, own }).wake(); this.sent++;
  }
  /** the next lot, when it is time for it; true: all of them have come, and none is left */
  private comes(floor = -1, at: (x: number) => Vec, dark = false): boolean {
    const all = COME[this.part] ?? [], n = this.lots[this.part] ?? 0, next = all[n];
    if (!next || (next.floor !== undefined && next.floor !== floor)) return !this.up.length && (floor < 0 || all.some((q, i) => q.floor === floor && i < n));
    if (this.up.length <= next.left && this.s.hero.grounded) { this.lots[this.part] = n + 1; for (const [kind, x] of next.who) this.send(kind, at(x), dark); }
    return false;
  }
  /** a jammed door before him: one heavy blow, or three light ones */
  private blows(): void {
    const { fight, hero } = this.s, h = hero.pos, a = fight.fighter.act;
    for (const j of this.jams) {
      const sec = this.apart.section(j.section), at = sec.world(j.at);
      if (j.open || !a || a === this.swung || a.t <= a.move.wind || flat(h, at) > 2.3 || Math.abs(h.y - at.y) > 1.2 || Math.abs(angDiff(hero.facing, Math.atan2(at.x - h.x, at.z - h.z))) > 1.1) continue;
      this.swung = a; if (j.left === 1) this.taken = this.t;
      if ((j.left -= a.move.heavy ? 1 : 0.34) > 0.001) continue;
      j.open = true; this.rescues.push(this.t - this.taken); this.say(j.says);
      if (j.section === 'flat') this.leave(j.people, sec.world({ ...j.at, z: -4 }), 1, this.o.x + NEXT.x + 2, Math.tan(LEANS.flat), this.o.y + NEXT.y, this.o.z - 1.4);
      else this.leave(j.people, sec.world({ ...j.at, z: 1.2 }), -1, sec.world(V(-7.6, 0, 0)).x);
    }
  }
  /** out past him, one after another: over the plank to next door, or through the open end of the corridor */
  private leave(n: number, at: Vec, way: number, until: number, slope = 0, low = -Infinity, cross?: number): void { for (let i = 0; i < n; i++) this.walkers.push({ ...at, facing: way > 0 ? Math.PI / 2 : -Math.PI / 2, t: -0.5 * i, way, until, slope, low, ...(cross === undefined ? {} : { to: cross }) }); this.saved += n; }

  tick(c: Buttons): void {
    const DT = M.tick, { apart, s } = this, { fight, hero } = s, h = hero.pos;
    if (!this.riders.length) return;
    this.t += DT; this.partT += DT; this.offer = null;
    // As his feet leave the last floor, stop looking through corridor walls.
    // Waiting for touchdown let the camera cross the underside of that floor.
    const dropping = this.part === 'cable' && this.cable.state === 'off' && apart.section('hall').local(h).y < -4 * H - THICK;
    const low = dropping || (this.part === 'stair' && (this.lurches < 2 || apart.section('stair').moving)) ? 1 : 0, w = this.stoops;
    w.rise += (STOOPS.rise * low - w.rise) * 0.05; w.tilt += (STOOPS.tilt * low - w.tilt) * 0.05;
    apart.tick(this.riders); this.ears.tick();
    this.dusty = clamp(this.dusty + (this.floor >= 0 && apart.section('hall').tilt > 0.1 ? DT : -DT) / 1.2, 0, 1);
    // nobody strikes while the house moves: everybody holds on to it
    const lurch = apart.sections.some((q) => q.moving && q.holds(h)); hero.soft = lurch || this.part === 'quiet' ? 'soft' : null;
    if (lurch) for (const f of this.up) f.hold(0.15);
    // (a tick after it has changed, or the ways are felt on ground that has gone)
    if (this.up.length && !apart.moving && (apart.changed || this.felt !== Math.round(h.y / H))) {
      this.looks();
    }
    // whoever lies two floors below him is out of it: nobody waits for a man he can't see any more
    for (const f of this.up) if (f.grounded && f.pos.y < h.y - 6 && !apart.moving) f.overboard();
    this.plays(c); this.walks();
    // who falls out of the house altogether is back where this part began. It costs him something, and nobody else
    // (a stop he has missed is built up again first, or it would have no floor for him)
    const past = this.part === 'old' && this.him.y < 1 && !this.children;
    if (past || (h.y < this.stop.y - 5 && this.part !== 'out' && this.part !== 'old' && !apart.sections.some((q) => q.holds(h)))) {
      if (this.part === 'seam') { apart.mends(GALLERY, ['upper']); this.sheared = false; } else if (this.part === 'old' || this.part === 'quiet') apart.mends(OLD.run);
      hero.teleport(this.stop); fight.fighter.scathe('fell', 0.12, V(0, 0, 0), 0, 'stagger'); this.say('Again.'); this.falls++;
    }
    if (fight.fighter.down) this.ended = 'failed';
  }

  private plays(c: Buttons): void {
    const DT = M.tick, { apart, s, him } = this, { fight, hero } = s, h = hero.pos, a = fight.fighter.act;
    switch (this.part) {
      case 'fight': {
        const fl = apart.section('flat'); if (fl.moving) return;
        const through = this.comes(-1, (z) => fl.world(V(-5.4, 0, z)));
        // whoever went down with a floor is out of it: he can't come up again, and nobody has to look for him
        for (const f of this.up) if (f.grounded && fl.local(f.pos).y < -1.6) f.overboard();
        // the room comes apart while he fights in it
        if ((this.crumbleT -= DT) <= 0) {
          this.crumbleT = 6; const free = fl.pieces.filter((p) => p.id.startsWith('a-') && p.state === 'stands' && !p.spec.keeps && !p.spec.sinks);
          if (free.length > 2) apart.warn(apart.rng.pick(free).id);
        }
        if (through) { this.to('table'); this.say('Stand below it. Hold!'); }
        return;
      }
      case 'table': {
        this.blows();
        const at = this.below, near = flat(h, at) < 1.3 && Math.abs(h.y - at.y) < 1;
        if (!this.tabled) {
          if (!this.held) this.tableX += 0.09 * DT;
          if (this.tableX > 6.6) { this.say('No.'); this.ended = 'failed'; return; }
          if (near) this.offer = { press: 'interact', text: 'Hold it', hold: 1.2, far: this.held };
          this.held = near && c.isHeld('interact') ? Math.min(1, this.held + DT / 1.2) : Math.max(0, this.held - DT);
          if (this.held >= 1) { this.tabled = true; this.rescues.push(1.2); this.leave(4, apart.section('flat').world(V(this.tableX, 0, -1.4)), 1, this.o.x + NEXT.x + 2, Math.tan(LEANS.flat), this.o.y + NEXT.y); this.say('Four by the plank.'); }
        }
        if (this.tabled && this.jams[0].open) { apart.warn(EXIT); this.to('down'); }
        return;
      }
      case 'down': if (him.x < -7.6) this.to('well'); else if (him.y < TOP - 2) this.say('The well.'); return;
      case 'well': {
        for (const r of this.rings) {
          const p = apart.piece(r.ledge);
          if (p.state === 'stands' && hero.grounded && apart.on(h) === p) { apart.warn(r.ledge); this.say('It won\'t hold.'); }
          if (!p.solid) s.place.anchors.removeBuilding(r.a.id);
        }
        if (him.y < AT_HALL.y + 1 && hero.grounded) { apart.lean('hall', { tilt: LEANS.hall, secs: 4 }); this.say('It is leaning on next door.'); this.to('doors'); }
        return;
      }
      case 'doors': {
        const hall = apart.section('hall'); if (hall.moving) return;
        if ((this.knockT -= DT) <= 0) { this.knockT = 1.7; const j = this.jams.find((q) => !q.open); if (j) for (let i = 0; i < 3; i++) this.taps.push({ at: hall.world({ ...j.at, y: 1.1 }), t: -0.28 * i }); }
        this.blows();
        if (this.jams.every((j) => j.open)) { this.opens(0); if (this.floor === 1) { this.to('dust'); this.say('Listen.'); } }
        return;
      }
      case 'dust': {
        const f = this.floor;
        // (they come when he has gone in a little: with the end wall at his back the lens would have to stand above him)
        const inside = Math.abs(apart.section('hall').local(h).x) < 3.4 || this.up.length > 0 || f > 2;
        if ((f === 1 || f === 2) && inside && this.comes(f, (x) => this.inHall(x, f, 0.2), true)) this.opens(f);
        if (f === 3) this.to('peng');
        return;
      }
      case 'peng': {
        // the wardrobe holds the ceiling up. They crawl out past its feet, into the dust, and she is the last
        if (!this.family) { this.family = true; this.leave(3, this.inHall(0.4, 3, 0.2), -1, this.inHall(-5.2, 3, 0).x); this.say('Let them get past first.'); }
        const has = hero.people.length > 0;
        if (!has && !this.peng && !this.walkers.length && flat(h, this.inHall(1.2, 3, 1.1)) < 1.5 && hero.grounded) {
          this.offer = { press: 'interact', text: 'Pick her up' };
          if (c.consume('interact') && hero.take({ id: 'peng', kilos: 58, how: 'back' })) { this.taken = this.t; this.say('My wardrobe!'); }
        }
        if (has && !hero.busy && !this.peng) { this.peng = true; this.rescues.push(this.t - this.taken); this.saved++; }
        if (this.peng) this.opens(3);
        if (this.floor === 4 && hero.grounded) { hero.empty(); this.walkers.push({ ...h, facing: Math.PI, t: 0, way: 0, until: 0, slope: 0, low: -Infinity }); this.cable.wake(); this.to('cable'); this.say('The cable. The switch is past it.'); }
        return;
      }
      case 'cable': {
        Object.assign(this.cable.at, this.inHall(1.2, 4, 0)); this.cable.tick(DT, [], () => {});
        // (a touch costs him a sixth, throws him clear on the side he is nearer to, and then lets go of him for `SHOCK`: he can
        // step on it by mistake, twice even, and is never held there till he dies)
        const me = heroOf(fight), hit = this.t > this.shocked ? this.cable.touches(me) : null;
        if (hit && me.struck({ ...hit, share: 0.15, dx: h.x < this.cable.at.x ? -1 : 1, dz: 0, knock: clamp((this.cable.hx - Math.abs(h.x - this.cable.at.x) + 0.55) / 0.16, 5, 13), how: 'stagger' })) this.shocked = this.t + SHOCK;
        if (this.cable.state !== 'off' && a && a.t > a.move.wind && flat(this.inHall(3, 4, 0), h) < 3.35 && Math.sin(hero.facing) > 0.7) { this.cable.kill(); this.cable.tick(DT, [], () => {}); this.say('Off.'); }
        if (this.cable.state === 'off') this.opens(4);
        if (him.y < 20.4 && hero.grounded) { this.say('They are on the only stair.'); this.to('stair'); }
        return;
      }
      case 'stair': {
        const st = apart.section('stair');
        // (nobody goes up through that hole again, and no lens either. It hangs on the corridor's own frame, so it leans and goes with it)
        if (!this.lid) { this.lid = true; const f = apart.section('hall').frame; if (f) this.s.place.phys.world.createCollider(RAPIER.ColliderDesc.cuboid(1.4, 0.1, 1.9).setTranslation(-7 + (WAYS[4] + 0.5) * (14 / 6), -4 * H - THICK / 2, 0), f); }
        if (!st.moving && this.partT > 0.6 && (this.lots.stair ?? 0) <= this.lurches) this.comes(-1, (x) => st.world(V(x, -H, 0)));
        const lot = this.lots.stair ?? 0;
        // twice the whole stair drops half a floor, and its open side goes
        if (!st.moving && (this.lurches === 0 ? lot === 1 && this.up.length <= 1 : this.lurches === 1 && lot === 2 && !this.up.length)) {
          this.lurches++; apart.lean('stair', { drop: 1.6 * this.lurches, tilt: (LEANS.stair * this.lurches) / 2, secs: 3 }); this.say('The wall!');
          for (const id of OUTER.filter((_, i) => i % 2 === this.lurches - 1)) apart.warn(id);
        }
        if (this.lurches < 2 || st.moving || lot < COMES.stair.length || this.up.length) return;
        if (!this.trailed) { this.trailed = true; apart.trail(['d-top', ...Array.from({ length: STEPS }, (_, i) => `d-i-${i}`)], 3); }
        if (apart.on(h)?.id === 'd-low') this.to('seam');
        return;
      }
      case 'seam': {
        const on = apart.on(h)?.id;
        if (!this.sheared && on?.startsWith('g-')) { this.sheared = true; apart.shears('upper', 1, 0); this.say('Run!'); }
        if (on === 'e-top' && hero.grounded) { this.to('quiet'); this.say('Level floor.'); this.ahead = Array.from({ length: 9 }, (_, i) => 13 + 1.15 * i); }
        return;
      }
      case 'quiet':
        // (what sheared off is still landing outside)
        while (this.thudded < QUIET.thuds.length && this.partT > QUIET.thuds[this.thudded]) apart.thuds(this.here(22 + 3 * this.thudded++, 2, 14));
        // lamps on, nobody after him, nine people on the stair before him. Then a floor goes, high up. Then the next one down
        while (this.rumbled < QUIET.floors.length && this.partT > QUIET.floors[this.rumbled].at) apart.rumbles(this.here(4, QUIET.floors[this.rumbled++].y, 10));
        if (this.partT > QUIET.secs) { this.to('old'); this.say('Three short!'); if (!this.runs) { this.runs = true; apart.trail(OLD.run, 4, OLD.secs); } apart.lean('old', { tilt: LEANS.old, secs: 3 }); for (let i = 0; i < 3; i++) this.taps.push({ at: this.here(11, 1, AT_OLD.z), t: -0.3 * i }); }
        return;
      case 'old': this.saves(c); if (this.children && him.y < 0.6 && hero.grounded) { this.to('out'); this.say('Out!'); } return;
      case 'out': if (him.x > 12.4) this.ended = 'done';
    }
  }
  /** Lok turned back for his birds, and his sister for Lok. A beam comes down over them, across the way: Stop, and then one on each arm */
  private saves(c: Buttons): void {
    const { hero, fight } = this.s, h = hero.pos, old = this.apart.section('old'), at = old.world(BEAM.at);
    if (this.children) return;
    if (!this.beam) { if (this.partT > QUIET.beam) { this.beam = { at, hx: BEAM.hx, hy: 0.22, hz: BEAM.hz, lean: 0.16 }; fight.phys.movePlatform(this.bar, at.x, at.y, at.z, old.rot); this.apart.rumbles(at); this.say('Lok!'); } return; }
    if (this.beamT < 1) {
      Object.assign(this.beam.at, at); fight.phys.movePlatform(this.bar, at.x, at.y, at.z, old.rot);
      const near = Math.abs(h.x - at.x) < 1.8 && Math.abs(h.z - at.z) < 1.7 && Math.abs(h.y + 1.3 - at.y) < 1.2;
      if (near) this.offer = { press: 'parry', text: 'Stop it', hold: 0.7, far: this.beamT };
      if (near && c.isHeld('parry') && this.beamT === 0) this.taken = this.t;
      this.beamT = near && c.isHeld('parry') ? this.beamT + M.tick / 0.7 : Math.max(0, this.beamT - M.tick);
      if (this.beamT >= 1) fight.phys.movePlatform(this.bar, 0, -900, 0);
      return;
    }
    // (it goes over the side, off the flat of his sword)
    this.beamT += M.tick; this.beam.at.x -= 5 * M.tick; this.beam.at.y -= 9 * (this.beamT - 1) * M.tick; this.beam.lean += 2 * M.tick;
    if (hero.busy) return;
    if (hero.people.length < 2) { hero.take(hero.people.length ? { id: 'sister', kilos: 18, how: 'arm' } : { id: 'lok', kilos: 27, how: 'arm' }); return; }
    this.children = true; this.beam = null; this.saved += 2; this.rescues.push(this.t - this.taken); this.say('Go. Go!');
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
    for (const w of this.walkers) { w.t += M.tick; const dx = w.t > 0 ? w.way * 2.6 * M.tick : 0; w.x += dx; w.y = Math.max(w.low, w.y + dx * w.slope); if (w.t > 0 && w.to !== undefined) w.z += Math.sign(w.to - w.z) * Math.min(Math.abs(w.to - w.z), 1.7 * M.tick); w.hidden = w.t < 0; }
    this.walkers = this.walkers.filter((w) => (w.way ? (w.x - w.until) * w.way < 0 : w.t < 60));
    const out: One[] = [...this.walkers], fl = this.apart.section('flat');
    if (this.part === 'fight' || (this.part === 'table' && !this.tabled)) for (const [x, z] of [[-0.8, -0.5], [-0.8, 0.5], [0.3, -0.85], [0.3, 0.85]]) out.push({ ...fl.world(V(this.tableX + x, 0, z)), facing: -Math.PI / 2, reel: 0.5 });
    if (this.part === 'doors' || this.part === 'dust' || (this.part === 'peng' && !this.peng && !this.s.hero.people.length)) out.push({ ...this.inHall(1.2, 3, 1.1), facing: 0 });
    this.ahead = this.ahead.map((d) => d + (this.part === 'quiet' ? 1.7 : 6) * M.tick).filter((d) => d < DOWN.long + 4);
    for (const d of this.ahead) { const p = DOWN.at(d); out.push({ ...p, ...this.here(p.x, p.y, p.z) }); }
    if (this.beam && !this.children) for (const [i, id] of ['lok', 'sister'].entries()) if (!this.s.hero.people.some((q) => q.id === id)) { const a = this.apart.section('old').world({ x: BEAM.at.x - 0.5 + i, y: -3 * H, z: BEAM.at.z - 0.7 }); out.push({ ...a, facing: 0, reel: 0.7 }); }
    this.people = out;
  }
}
/** the beam lies across the turn before the last flight, in the old stair's own frame */
const BEAM = { at: V(-2.9, -3 * H + 1.3, 1.5), hx: 1.55, hz: 0.2 } as const, ENDS = new Set<Part>(['stair', 'seam', 'quiet', 'old', 'out']);
/** the way down the old stair, by how far along it somebody is (m) */
const DOWN = ((): { long: number; at: (d: number) => One } => {
  const p = OLD.pieces.map((q) => V(q.box.x + AT_OLD.x, q.box.y + q.box.hy + AT_OLD.y, q.box.z + AT_OLD.z)); p.push(V(14, 0, AT_OLD.z));
  const far = [0]; for (let i = 1; i < p.length; i++) far.push(far[i - 1] + flat(p[i], p[i - 1]));
  return { long: far[far.length - 1], at: (d) => {
    const i = Math.max(1, far.findIndex((f) => f >= d) < 0 ? far.length - 1 : far.findIndex((f) => f >= d)), a = p[i - 1], b = p[i], u = Math.min(1, (d - far[i - 1]) / Math.max(0.01, far[i] - far[i - 1]));
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, facing: Math.atan2(b.x - a.x, b.z - a.z) };
  } };
})();
const LAMPS: readonly { section: string; at: Vec }[] = [
  { section: 'flat', at: V(-3.5, 3, -2) }, { section: 'flat', at: V(3.5, 3, 2) }, { section: 'flat', at: V(-3.5, -0.4, 0) },
  ...FLOORS.flatMap((f) => [-3.2, 3.2].map((x) => ({ section: 'hall', at: V(x, -f * H + 2.8, 0) }))), { section: 'stair', at: V(0, 2.9, -1.2) }, { section: 'stair', at: V(6, 0.6, -1.2) }, ...[4, 9, 14, 19].map((z) => ({ section: 'upper', at: V(10, 2.5, z) })),
  ...FLOORS.slice(0, 4).map((f) => ({ section: 'old', at: V(4, -f * H + 2.2, 1.55) }))];

function yard(): Yard {
  return { solids: [block(-60, 60, -1, 0, -60, 60, 'floor'), block(NEXT.x, 16, 27, NEXT.y, -5, 1), block(6.9, NEXT.x, NEXT.y - 0.12, NEXT.y, -2.1, -0.7, 'floor'), block(12.4, 16, 0, 0.02, 22, 31, 'pass')], spawn: V(1, TOP, 0), facing: -Math.PI / 2, nav: (phys) => new Ways(phys) };
}

/** Goes where the orange light is, looks at what pours dust, and fights what stands in between. 'blind' sees no dust and no slope; 'idle' stands there */
export class Faller implements Player {
  readonly hand = new KitPad(); look = { yaw: Math.PI / 2, pitch: -0.12 };
  private cutT = 0; private hookT = 0; private readonly seen = new WeakMap<object, number>();
  private answers = 0;
  constructor(readonly g: House, readonly s: Scene, readonly how: string) { g.moves.on((e) => { if (e.type === 'did' && (e.id === 'listen' || e.id === 'stop')) this.answers = 1.5; }); }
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
    if (g.part === 'table' && !g.tabled) { this.faces(g.below); if (this.go(g.below) < 0.8) { this.rests(); hand.press('interact'); } return; }
    if (g.part === 'well' || (g.part === 'down' && h.x < g.o.x - 5.6 && h.y < g.o.y + TOP - 2)) { this.drops(); return; }
    const jam = apart.moving ? undefined : g.part === 'table' ? g.jams.find((j) => !j.open) : g.part === 'doors' ? g.jams.find((j) => !j.open && j.section === 'hall') : undefined;
    if (jam) {
      const at = apart.section(jam.section).world(jam.at); this.faces(at);
      if (this.go(at, 0.8) < 1.5) { hand.move.x *= 0.1; hand.move.y *= 0.1; if (this.cutT <= 0 && !hand.isHeld('attack')) { hand.press('attack'); this.cutT = 1.4; } }
      return;
    }
    if (g.offer) { if (g.offer.press === 'parry') hand.press('parry'); else hand.tap('interact'); return; }
    if (hero.busy) return;
    if (g.part === 'peng' && !hero.people.length && !g.peng) { this.go(g.inHall(1.2, 3, 0.6), 0.7); return; }
    if (g.part === 'cable' && g.cable.state !== 'off') {
      const at = g.inHall(-0.25, 4, 0); this.look.yaw = -Math.PI / 2;
      if (this.go(at, 0.6) < 0.25) { hand.world(0.2, 0, this.look); if (this.cutT <= 0) { hand.tap('attack'); this.cutT = 1; } }
      return;
    }
    if (g.part === 'seam') {
      // ('stumbles' stands still on the gallery the first time, until it goes)
      if (how === 'stumbles' && !g.falls && apart.on(h)?.id === 'g-4') return;
      if (h.z > g.o.z + SEAM.z1 - 0.9 && h.z < g.o.z + SEAM.z1 && hero.grounded) { if (apart.section('upper').lost || apart.section('upper').off.x > 4) hand.tap('jump'); else return; }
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
    if (!r) { if (hero.grounded && on?.startsWith('w-')) this.go(V(h.x, 0, g.o.z)); return; }
    this.faces(r.a); look.pitch = Math.atan2(r.a.y - hero.eye.y, flat(r.a, h));
    if (hero.st === 'zip') return;
    if (hero.hook && Math.hypot(hero.hook.x - r.a.x, hero.hook.y - r.a.y, hero.hook.z - r.a.z) < 0.4) { if (this.hookT <= 0) { hand.tap('grapple'); this.hookT = 0.5; } }
    else if (hero.grounded) this.go(on?.startsWith('w-') ? V(h.x, 0, g.o.z) : g.here(-9.6, 0, 0));
  }
  /** What this player notices, in seconds since a blow first came within sight. */
  protected notices(_tell: Tell, age: number): boolean { return age > 0.2; }
  private fights(): void {
    const { hand, how, g } = this, { fight, hero } = this.s, h = hero.pos;
    // in the dust nobody sees a blow come: he holds the block for a second, hears it, and answers. One hold for one blow
    if (how !== 'blind' && g.ears.dark && (this.answers -= M.tick) <= 0) {
      if (hand.isHeld('parry') && hand.heldFor('parry') > 0.2 && g.moves.arts.some((a) => a.id === 'stop' && (a as unknown as { held: number }).held <= 0)) hand.release('parry'); else hand.press('parry');
      return;
    }
    const near = fight.director.tells.filter((t) => !t.struck && !t.cancelled && !t.attack.feint && t.attack.mul > 0 && t.foe.open && flat(t.foe.pos, h) < 5.4)
      .filter((t) => { const at = this.seen.get(t) ?? fight.time; this.seen.set(t, at); return this.notices(t, fight.time - at); });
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
