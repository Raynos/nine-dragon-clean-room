// What mission 20 brings into the city: the screen and the lit panes of the last street, the stair and the roof with what moves on it, and the dark. The beats read a hill, four towers and a
// small sun (stairs.ts `hillOf`, up.ts `topOf`): here those are the city's own districts, which go out from below.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { BoxCol } from '../../core/physics';
import { Physics, turn } from '../../core/physics';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import { GridNav, type Nav, type Way } from '../../foes/nav';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { Set4 } from '../../look/hall/build';
import { CARDS } from '../../zone/city/district';
import type { Lends } from '../../zone/city/lent';
import { cityNow, power } from '../../zone/city/now';
import type { Tools } from '../../zone/stories/story';
import { Doorway } from '../m3/where';
import { Lit } from '../roof/lit';
import { deck, moves } from '../roof/roof';
import { noon, noonSolids } from '../m8/bury';
import { DOOR, parts as shows8, STAGE } from '../m8/show';
import { drawn, PLACES } from './answers';
import { boards, boardSolids, DOOR_MARKS, EVE, FLOOR, OVER_HER, porch, porchSolids, SET, STAIR_LAMPS, TABLE, waterStair } from './evening';
import type { Hill } from './hill';
import { flights, setsHill, STAIR, STAIR_MARKS, WIDE } from './stairs';
import { setsStreet, STREET } from './street';
import { paper, setsTop, sunColour, TOP_MARKS, UP, type Answers, type Top } from './up';
import { CLEARED, LANE, LAST, STAIRS, SUN, TOP, TOWERS } from './where';

const IRON: Paint = { scan: 'plain', tint: [0.14, 0.13, 0.12], metal: 0.6, wet: 0.5, grime: 0.3 }, HOT: Paint = { scan: 'plain', tint: [1, 0.7, 0.4], glow: 1 };
const hill = (): Hill => ({ lit: new Lit(), towers: [0, 1, 2, 3].map(() => new Lit()), things: [], houses: [] });

/** The districts' own switches, the lowest first, at `k` of the way. The four towers go last, when their beat says so. (Only what is near enough to stand there has a switch: the windows far
 *  off stay lit until the city can do that itself, zone/city/now.ts) */
export class Dark {
  private readonly off = new Set<string>(); private readonly order = CARDS.filter((c) => c.id !== 'four-towers').sort((a, b) => a.box.min.y - b.box.min.y).map((c) => c.id); private since = 0;
  /** a district that is dark whatever the rest does: the street that began it */ always: string | null = null;
  /** `k`: 0 all lit, 1 all dark; `towers`: theirs, window after window for so long (s). Asked before every picture, and once a second it asks again those that have come near since */
  shows(k: number, towers: boolean, dt: number, /** how much of it has light again, from below */ dawn = 0): void { if ((this.since += dt) < 0.4) return; this.since = 0; const n = Math.floor(k * this.order.length + 1e-6), m = Math.ceil(dawn * this.order.length); this.order.forEach((id, i) => { this.sets(id, i >= m && (i < n || id === this.always)); }); this.sets('four-towers', towers, 15); }
  private sets(id: string, dark: boolean, secs = 1.5): void { if (dark === this.off.has(id)) return; if (!dark) { power(id, true, 0.5); this.off.delete(id); } else if (power(id, false, secs)) this.off.add(id); }
  /** all of it as it was */ back(): void { this.always = null; for (const id of this.off) power(id, true, 0.5); this.off.clear(); }
}

/** the ways on a floor that only a story has put there: felt once in a little world where there is nothing else */
export class OwnWays implements Nav {
  private constructor(private readonly at: Doorway, private readonly grid: GridNav) {}
  static async of(at: Doorway, solids: readonly Solid[], box: { min: Vec; max: Vec }): Promise<OwnWays> { const own = await Physics.create(); own.addStatic(solids.map(({ x, y, z, hx, hy, hz }) => ({ x, y, z, hx, hy, hz }))); own.step(); return new OwnWays(at, new GridNav(own, box)); }
  private out(p: Way): Way { return { ...p, ...this.at.to(p.x, p.y, p.z) }; }
  nearest(p: Vec, r?: number): Vec | null { const q = this.grid.nearest(this.at.from(p), r); return q && this.out(q); }
  path(from: Vec, to: Vec): Way[] | null { return this.grid.path(this.at.from(from), this.at.from(to))?.map((w) => this.out(w)) ?? null; }
  lineClear(from: Vec, to: Vec): boolean { return this.grid.lineClear(this.at.from(from), this.at.from(to)); }
}
/** what burns by the red door that evening: over the door, over Kang's table, on the stage, and over the street; and on the stair by the river */
const burn = (p: Vec, power: number): Lends => { const q = EVE.to(p.x, p.y, p.z); return { at: [q.x, q.y, q.z], colour: [1, 0.72, 0.42], power }; }, EVENING: Lends[] = [burn({ x: 0.5, y: 2.9, z: DOOR.z + 1 }, 26), burn({ x: TABLE.x, y: 2.5, z: TABLE.z }, 18), burn({ x: 0, y: STAGE.y + 1.5, z: STAGE.table + 0.6 }, 16), burn({ x: 2.2, y: 2.8, z: 7.4 }, 20)], RIVER: Lends[] = STAIR_LAMPS.flatMap((p) => [burn({ ...p, z: p.z + 0.5 }, 30), burn({ x: p.x + 0.6, y: p.y + 0.6, z: p.z + 3.2 }, 14)]), FROM_ABOVE: Lends[] = [...STAIR_LAMPS.map((p) => burn({ ...p, z: p.z + 0.5 }, 24)), burn(OVER_HER, 90)];
/** m: so far under the floor he was last on he has fallen off it */ const FELL = 5;
const solidsAt = (d: Doorway, all: readonly Solid[]): BoxCol[] => all.map(({ x, y, z, hx, hy, hz }) => ({ ...d.to(x, y, z), hx, hy, hz, rot: turn('y', d.out) }));
export type Where20 = 'street' | 'stairs' | 'top' | 'door' | 'ridge';
export class Places {
  readonly street = { doors: new Lit(), screen: new Lit(), hill: hill() }; readonly slope = hill(); readonly up: Top = { hill: hill(), sun: { power: 1, warm: 0 }, paper: null, dawn: 0 }; readonly dark = new Dark();
  private readonly shown: Record<Where20, THREE.Object3D[]> = { street: [], stairs: [], top: [], door: [], ridge: [] }; private readonly boxes: Record<Where20, BoxCol[]> = { street: [], stairs: [], top: [], door: [], ridge: [] }; private river: THREE.Object3D | null = null; /** the stair by the river is there to be seen */ private flows = false; private readonly three = {} as Record<Answers, THREE.Object3D>; private body: ReturnType<Game['fight']['phys']['addStatic']> | null = null; at: Where20 | null = null; /** where feet find their way on the stair and on the roof */ readonly ways: Partial<Record<Where20, Nav>> = {}; private readonly lamps: Partial<Record<Where20, Lends[]>> = {}; /** the last lamp over the switch house still burns */ lamp = true; private last: Vec | null = null; private readonly glow = new THREE.Color(); private readonly hot = new THREE.MeshBasicNodeMaterial({ color: 0xffffff, fog: false }); private readonly glare = new THREE.MeshBasicNodeMaterial({ color: 0xffffff, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  /* (the street's doors are known before anybody is made to stand at them: the twelve once stood where the old level's were, in the air) */
  constructor(private readonly t: Tools) { setsHill(this.slope); setsStreet(LANE, this.street); }
  /** drawn once, before he is there. `id`: what the game of the roof is called */
  async makes(id: string, roof: THREE.Object3D, last: THREE.Object3D, door: THREE.Object3D): Promise<void> {
    const { t, shown, boxes, up } = this, own = (d: Doorway, draw: (s: Set4) => void): [THREE.Object3D, readonly Solid[], Lends[]] => { let set!: Set4; const o = t.props.add((s: Shape) => { set = new Set4(s); draw(set); }, d.at, d.out); return [o, set.solids, set.shape.lamps.map(({ at: [x, y, z], colour, power: p }) => { const q = d.to(x, y, z); return { at: [q.x, q.y, q.z], colour, power: p }; })]; };
    const [stairs, a, burnsA] = own(STAIRS, flights), [top, b, burnsB] = own(TOP, (s) => { deck(s, { water: UP.water }, false); }), { arm, face } = moves({ water: UP.water }, id); if (face) face.mesh.visible = false; setsTop(id, up); boxes.stairs = solidsAt(STAIRS, a); boxes.top = solidsAt(TOP, b); this.lamps.stairs = burnsA; this.lamps.top = burnsB; const { landing } = STAIR, w = WIDE.landing; this.ways.stairs = await OwnWays.of(STAIRS, a, { min: { x: -w, y: landing.y - 1, z: landing.z1 }, max: { x: w, y: landing.y + 3, z: landing.z0 } }); this.ways.top = await OwnWays.of(TOP, b, { min: { x: -12, y: -1, z: -9 }, max: { x: 12, y: 2.5, z: 9 } });
    const from = (p: Vec): Vec => TOP.from(p); up.views = { sun: { eye: { x: -7, y: 3, z: -4.6 }, goes: 0.3, look: from(SUN), fov: 34 }, towers: { eye: { x: 1.5, y: 2.9, z: -5.4 }, goes: -0.02, look: from(TOWERS), fov: 34 } }; shown.stairs.push(stairs); shown.top.push(top, arm); roof.add(arm);
    // Kang's red door on the terrace as mission 8 left it, and what stands there weeks later; and the stair by the river, over the gorge
    const leaf = shows8(STAGE.y); door.add(...leaf); shown.door.push(t.props.add(noon, EVE.at, EVE.out), t.props.add(porch, EVE.at, EVE.out), t.props.add(boards, EVE.at, EVE.out), ...leaf); boxes.door = solidsAt(EVE, [...noonSolids(), ...porchSolids(), ...boardSolids()]); this.river = t.props.add(waterStair, EVE.to(SET.x, SET.y, SET.z), EVE.out); this.river.visible = false;
    for (const k of Object.keys(PLACES) as Answers[]) { const p = PLACES[k]; this.three[k] = t.props.add((s: Shape) => { drawn[k](s); }, TOP.to(p.x, p.y, p.z), TOP.out); } up.answers = (which) => { for (const [k, o] of Object.entries(this.three)) o.visible = k === which; };
    shown.street.push(t.props.add((s) => { this.frame(s); }, LAST.at, LAST.out)); if (typeof document !== 'undefined') { const [panes, face2] = this.panes(); last.add(panes, face2); shown.street.push(panes, face2); const sheet = (up.paper = paper()); roof.add(sheet); shown.top.push(sheet, this.sun()); } for (const all of Object.values(shown)) for (const o of all) o.visible = false; await t.props.readies();
  }
  /** the stair as well, for a picture that is taken there from the roof */
  alsoStairs(yes: boolean): void { for (const o of this.shown.stairs) o.visible = yes || this.at === 'stairs'; }
  /** the stair by the river, for its own lens only */
  runs(yes: boolean): void { this.flows = yes; if (this.river) this.river.visible = yes; }
  /** the screen's iron, on two posts over the north end */
  private frame(s: Shape): void { const { x, z } = LANE.end; for (const e of [-1, 1]) s.box([x + e * 2.75 - 0.08, 0, z - 0.16], [x + e * 2.75 + 0.08, 7.3, z], IRON); s.box([x - 2.9, 3.4, z - 0.1], [x + 2.9, 7, z + 0.06], IRON, { bevel: 0.02 }); }
  /** over every door a pane, and one beside it: the pairs go out one after the other */
  private panes(): [THREE.Mesh, THREE.Mesh] {
    const { doors, screen } = this.street, all = new Shape(), face = new Shape(), { x, z } = LANE.end, n = (k: number): readonly (readonly [number, number])[] => [[k, k], [k, k], [k, k], [k, k]];
    LANE.doors.forEach((pair, i) => { pair.forEach((p, k) => { const e = k ? 1 : -1, X = p.x - e * 0.06, quad = (at: number, y: number, w: number, h: number): void => { const c: [V3, V3, V3, V3] = e < 0 ? [[X, y, at + w], [X, y, at - w], [X, y + h, at - w], [X, y + h, at + w]] : [[X, y, at - w], [X, y, at + w], [X, y + h, at + w], [X, y + h, at - w]]; all.quad(...c, HOT, { uv: n((i + 0.5) / STREET.pairs) }); }; quad(p.z, 2.34, 0.34, 0.28); quad(p.z - 1.25, 1.1, 0.3, 0.9); }); });
    face.quad([x - 2.7, 3.55, z + 0.09], [x + 2.7, 3.55, z + 0.09], [x + 2.7, 6.85, z + 0.09], [x - 2.7, 6.85, z + 0.09], HOT); return [doors.mesh(all, [1.5, 0.95, 0.46], 'the lit panes', true), screen.mesh(face, [0.75, 1.05, 1.3], 'the screen')];
  }
  /** white light out of the hole in the cliff, towards the tower */
  private sun(): THREE.Object3D { const g = new THREE.Group(), far = new THREE.Vector3(TOP.at.x - SUN.x, TOP.at.y - SUN.y, TOP.at.z - SUN.z).length(), beam = new THREE.Mesh(new THREE.ConeGeometry(46, far * 0.6, 40, 1, true).translate(0, -far * 0.3, 0).rotateX(-Math.PI / 2), this.glare); g.add(new THREE.Mesh(new THREE.CircleGeometry(7, 40), this.hot), beam); g.position.set(SUN.x, SUN.y, SUN.z); g.lookAt(TOP.at.x, TOP.at.y, TOP.at.z); beam.frustumCulled = false; this.t.o.game.scene.add(g); return g; }
  /** that place is there, drawn and solid, and no other */
  goes(at: Where20 | null): void { if (at === this.at) return; if (at === 'top' || this.at === 'top') cityNow()?.clears('Both Hands', at === 'top' ? [CLEARED] : null); this.at = at; /* (and their finer shapes, zone/city/roof-near.ts, which are drawn over the plain ones and know nothing of `clears`: from up here only this roof's own are near enough) */ const near = this.t.o.game.scene.getObjectByName('roofs, near'); if (near) near.visible = at !== 'top'; const { phys } = this.t.o.fight; if (this.body) phys.removeBody(this.body); this.body = null; for (const [k, all] of Object.entries(this.shown)) for (const o of all) o.visible = k === at; if (at && this.boxes[at].length) this.body = phys.addStatic(this.boxes[at]); if (at === 'street') setsStreet(LANE, this.street); }
  /** What burns there of its own: the four nearest. On the roof only the glow of the next valley, once the last lamp is out */
  get burns(): Lends[] | null { const { at } = this; if (!at || at === 'street') return null; if (at === 'door' || at === 'ridge') return this.flows ? (at === 'ridge' ? FROM_ABOVE : RIVER) : at === 'door' ? EVENING : null; if (at === 'top' && this.up.lends) return this.up.lends.map(({ at: p, colour, power: w }) => { const q = TOP.to(p.x, p.y, p.z); return { at: [q.x, q.y, q.z], colour, power: w }; }); const glow = [-7, 0, 7].map((z): Lends => { const q = TOP.to(-10.5, 4.5, z); return { at: [q.x, q.y, q.z], colour: [1, 0.66, 0.36], power: this.lamp ? 26 : 46 }; }); return at === 'stairs' ? this.lamps.stairs! : [...(this.lamp ? this.lamps.top! : []), ...glow]; }
  /** Asked every tick: he has leapt over the low wall of the stair or of the roof, or off the boards of the evening. Then he is back where he last stood well inside it */
  fallen(p: Vec, grounded: boolean): Vec | null {
    const { at } = this; if (at !== 'stairs' && at !== 'top' && at !== 'door') { this.last = null; return null; } const d = at === 'stairs' ? STAIRS : at === 'top' ? TOP : EVE, q = d.from(p), inside = at === 'door' ? Math.abs(q.x) < FLOOR.side - 0.3 && q.z < FLOOR.till - 0.3 && q.z > FLOOR.back + 0.3 : at === 'stairs' ? Math.abs(q.x) < 1.6 && q.z < 5.6 && q.z > -51.6 : Math.abs(q.x) < 10.6 && Math.abs(q.z) < 7.6;
    if (grounded && inside && q.y > -0.5 && q.y < 11.2) this.last = { ...p }; const floor = this.last ?? this.starts(at); return p.y < floor.y - FELL && !(at === 'stairs' && inside && q.y > -1) ? floor : null;
  }
  private starts(at: 'stairs' | 'top' | 'door'): Vec { const m = at === 'stairs' ? STAIR_MARKS.start! : at === 'top' ? TOP_MARKS.lamp! : DOOR_MARKS.start; return (at === 'stairs' ? STAIRS : at === 'top' ? TOP : EVE).to(m.at.x, m.at.y, m.at.z); }
  draw(dt: number): void {
    const { at, up, dark, hot, glare, glow } = this; if (!at) return; if (at === 'door' || at === 'ridge') { dark.back(); return; } const { power: p, warm } = up.sun; if (at === 'top') { sunColour(warm, glow); hot.color.copy(glow).multiplyScalar(4 * p); glare.color.copy(glow).multiplyScalar(0.05 * p); }
    const lit = at === 'street' ? this.street.hill.lit.gone.value : at === 'stairs' ? this.slope.lit.gone.value : 1, first = up.hill.towers[0]!; dark.shows(lit, at === 'top' && first.gone.value > 0 && up.dawn < 1, dt, at === 'top' ? up.dawn : 0);
  }
  stop(): void { this.up.answers?.(null); this.runs(false); this.goes(null); this.dark.back(); for (const all of Object.values(this.shown)) for (const o of all) o.removeFromParent(); }
}
