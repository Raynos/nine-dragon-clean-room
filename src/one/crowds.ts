// The people of the first mission who do not fight and cannot be hurt: the passengers of his cable car, and the night market after he has fallen into it.
//
//   const people = await passengers(game);      // standing about; people.back() once the talk is over: they press back and leave him a way
//   const market = await marketCrowd(game);     // at their stalls and before the shops, talking, until market.falls(at): he comes through the roof (startle.ts);
//                                              // market.still(true): the lamps are out. market.four(at): the hose; market.forty.stands(places)
//   tick(dt) sixty times a second, draw(dt) once a picture, stop() takes them away; nearest(): m from him to the next of them
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { hash2 } from '../core/rng';
import { FloorShade } from '../crowd/floor-shade';
import type { Pose } from '../crowd/poses';
import { SHOPS, SKY } from '../crowd/sky';
import { Things, type Thing } from '../crowd/things';
import { CrowdView, type Live } from '../crowd/view';
import { HER, nightDye, nightRoster } from '../crowd/wardrobe';
import { CABLE_CAR } from '../move/cars';
import type { Dye, RGB } from '../town/clothes';
import { mirrored } from '../town/figures';
import type { StreetVoiceId } from '../town/lines';
import { CANVAS } from './folk';
import { Aisle, type Glances } from './aisle';
import { Canary } from './canary';
import { Bracing } from './coach-pose';
import { Startle, type Place } from './startle';

/** what these need of the page's game (pages/one/types.ts, Game) */
export interface Stage { readonly scene: THREE.Scene; readonly camera: THREE.PerspectiveCamera; readonly hero: { readonly pos: Vec }; /** the last picture was a scene's, not his own lens's */ readonly filmed?: boolean; readonly marks?: Readonly<Record<string, { at: Vec; facing: number }>> }
export interface People { readonly people: readonly Live[]; tick(dt: number): void; draw(dt: number): void; stop(): void; /** from him to the nearest of them (m) */ nearest(): number | null }
export interface Passengers extends People { readonly aisle: Aisle; /** back to the walls, with a clear way from his seat to the hatch. `now`: they stand there already */ back(now?: boolean): void; /** they all look there; null: where they like */ watch(at: Vec | null): void }
export interface Forty { /** down the stair in step until the front rank stands at `at`; `now`: they stand there already. `steep`: how much the stair rises for each metre */ come(at: Vec, facing: number, now?: boolean, steep?: number): void; /** or each at a place of his own, once a tick for as long as they move: how fast they go is what lies between two calls. Whoever has no place is not seen */ stands(places: readonly { x: number; y: number; z: number; facing: number }[]): void; readonly there: boolean; gone(): void }
export interface Market extends People { /** he lands there, now: arms up, a step back, a child pulled away; later they talk again. Call it anew for another try */ falls(at: Vec): void; /** the lamps are out: nobody moves; false: they are on */ still(yes: boolean): void; /** her four in canvas coats, winding up a hose about here; null: not there */ four(at: Vec | null, facing?: number): void; readonly forty: Forty }

const hex = (h: number): RGB => new THREE.Color(h).toArray() as RGB;
interface Spot { who: StreetVoiceId; child?: boolean; from: readonly [x: number, z: number]; to?: readonly [x: number, z: number]; seat?: number; pose?: Pose; then?: Pose; holds?: readonly Thing[]; face?: number; wears?: Dye }
class One implements Live {
  gaze?: Vec | null;
  expression: Live['expression'] = null;
  afterPose?: Live['afterPose'];
  body?: string;
  readonly who: Live['who']; readonly pos: Vec; readonly vel: Vec = { x: 0, y: 0, z: 0 }; facing: number; doing: Live['doing'] = 'stand'; look: Vec | null = null; far = 0; readonly idle = true; act: Live['act'] = null; job: Live['job'] = null; readonly seat?: number;
  pose: Pose | null; holds: readonly Thing[]; own: RGB = hex(0x26231f); wears?: Dye;
  constructor(id: string, seed: number, readonly spot: Spot, y = 0) {
    this.who = { id, role: 'watcher', kind: spot.child ? 'child' : undefined, voice: spot.who, seed, pace: 0, stops: [], walks: [] };
    this.pos = { x: spot.from[0], y, z: spot.from[1] }; this.facing = spot.face ?? 0; this.pose = spot.pose ?? null; this.holds = spot.holds ?? []; this.seat = spot.seat; if (spot.seat) this.job = 'sit'; if (spot.wears) this.wears = spot.wears;
  }
}
/** the shortest way round to that facing */
const turn = (from: number, to: number, by: number): number => { const d = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return from + Math.sign(d) * Math.min(Math.abs(d), by); };
const nearestOf = (all: readonly Live[], him: Vec): number | null => { let d = Infinity; for (const a of all) d = Math.min(d, Math.hypot(a.pos.x - him.x, a.pos.y - him.y, a.pos.z - him.z)); return Number.isFinite(d) ? d : null; };
/** Does he stand before the lens: between it and Tao, or so close to it that he fills the picture? In a cabin 4 m wide the lens is among them as soon as Tao turns round. `is`: he
 *  is out already (a little further, so that nobody flickers at the edge). The same rule as on the stair of mission 3 (m3/folk.ts) */
export function inWay(eye: Vec, him: Vec, p: Vec, is = false): boolean {
  const more = is ? 0.25 : 0, dx = him.x - eye.x, dz = him.z - eye.z, k = Math.min(0.85, Math.max(0, ((p.x - eye.x) * dx + (p.z - eye.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.abs(p.y + 1 - eye.y - (him.y + 1.1 - eye.y) * k) < 1.4 && Math.hypot(p.x - eye.x - dx * k, p.z - eye.z - dz * k) < (k < 0.25 ? 0.85 : 0.5) + more;
}
/** no light of an open street in here: only what the scene's own lamps give */
const ownLight = (sky: number): void => { SHOPS.much.value = 0; SKY.much.value = sky; };

// The two coats seen over Ho's shoulder belong to a porter and a shopper.
// They and the keeper of the bird keep their own faces across the cut.
const FACES = { 'porter 8': 'porter', 'shop 12': 'carrier', 'granny 2': 'tea-seller' };
const jacket = (coat: number, trim: number): Dye => ({ coat: hex(coat), trim: hex(trim), legs: hex(0x27272a) });
/** The old woman first. Seats lie on the benches (kit/car.ts, CABIN).
 * Nobody where the guards, Ho or the sergeant stand. */
const CAR: readonly (Spot & { glances: Glances; body?: keyof typeof FACES })[] = [
  { who: 'granny', body: 'granny 2', from: [-2.16, -3.2], seat: 0.45, wears: jacket(0x5e404b, 0x837162),
    glances: ['young', 'pail', 'sword', 'chief', 'tao'] },
  { who: 'shop', from: [2.16, -2.3], seat: 0.45, holds: ['pack'],
    glances: [null, 2, 'young', 'chief', 'tao'] },
  { who: 'porter', from: [2.16, -3.25], seat: 0.45,
    glances: [1, 'pail', 'tao', 'chief', 'chief'] },
  { who: 'tiles', from: [-2.16, -5.6], seat: 0.45,
    glances: [null, null, 'tao', 'tao', 'tao'] },
  { who: 'bun', from: [-2.16, 4.5], seat: 0.45,
    glances: ['young', 'pail', 'sword', 'chief', 'tao'] },
  { who: 'shop', from: [2.16, 5.2], seat: 0.45,
    glances: ['tao', 'tao', 'sword', 'tao', 'tao'] },
  // Those in the aisle carry their bags back to the walls.
  { who: 'porter', body: 'porter 8', from: [0.5, -1.7], to: [1.52, -1.6], pose: 'strap', holds: ['pack'], wears: jacket(0x5c6860, 0x34443e),
    glances: [7, 'pail', 'tao', 'chief', 'tao'] },
  { who: 'shop', body: 'shop 12', from: [-0.55, -2], to: [-1.5, -1.9], pose: 'bag', holds: ['bag'], wears: jacket(0x74372c, 0x946942),
    glances: ['bag', 'pail', 6, 'chief', 'tao'] },
  { who: 'skewer', from: [0.35, -3], to: [1.55, -4.2], pose: 'pockets',
    glances: ['window', 'window', 'young', 'chief', 'tao'] },
  { who: 'shop', from: [-0.45, -4.1], to: [-1.55, -4.4], pose: 'fold',
    glances: ['young', 0, 'tao', 'tao', 'chief'] },
  { who: 'tiles', from: [0.6, -5.4], to: [1.6, -5.3], pose: 'strap', holds: ['pack'],
    glances: ['window', 'window', 'window', 'chief', 'tao'] },
  { who: 'bun', from: [-0.3, -6.3], to: [-1.3, -6.6], pose: 'talk',
    glances: [12, 12, 12, 'chief', 'tao'] },
  { who: 'porter', from: [1.1, -6.6], to: [1.7, -6.5], pose: 'listen',
    glances: [11, 11, 'young', 11, 'chief'] },
  { who: 'skewer', from: [1.55, 3.4], to: [1.62, 3.5], pose: 'fold', wears: jacket(0x77756b, 0x743829),
    glances: ['young', 'pail', 'sword', 'chief', 'tao'] },
  { who: 'tiles', from: [-1.05, 2.9], to: [-1.6, 3.1], pose: 'pockets', wears: jacket(0x374957, 0x546264),
    glances: ['tao', 'young', 'tao', 'chief', 'tao'] },
  // Behind his seat they sit, where the lens has to go.
  { who: 'shop', from: [-2.16, 6], seat: 0.45,
    glances: [16, 'pail', 'tao', 16, 'tao'] },
  { who: 'shop', child: true, from: [-1.72, 6.6], wears: jacket(0x855c2f, 0x624331),
    glances: [15, 'pail', 'sword', 'chief', 'tao'] },
  { who: 'porter', from: [2.16, 6.4], seat: 0.45,
    glances: [null, 'young', 'tao', 'chief', 'tao'] },
];
const SEAT = { x: 0, y: 1.45, z: 3.4 }, HATCH = { x: 0, y: 2.9, z: -4.6 }, STEP = 1.1;
export async function passengers(game: Stage & { cityOf?(v: Vec): Vec; sound?(id: string, at?: Vec): void }): Promise<Passengers> {
  ownLight(0.25);
  const heads = typeof createImageBitmap === 'function' ? FACES : undefined;
  const view = new CrowdView(game.scene, game.camera, { bodies: 16, roster: nightRoster(24).filter((o) => o.key !== HER), heads, most: 20, dye: nightDye, night: true, shade: new FloorShade(), things: new Things(24), heldOnPhone: true });
  const people = CAR.map((s, i) => new One(`car/${i}`, 610 + i * 13, { ...s, face: s.seat ? (s.from[0] > 0 ? -Math.PI / 2 : Math.PI / 2) : Math.atan2(SEAT.x - s.from[0], SEAT.z - s.from[1]) + (hash2(i, 5) - 0.5) }));
  const bracing = new Bracing((index, id) => {
    const { pos, facing } = people[index]!;
    const hand = { x: pos.x + .15 * Math.sin(facing), y: pos.y + (index === 6 ? 1.31 : 1.23),
      z: pos.z + .15 * Math.cos(facing) };
    game.sound?.(id, game.cityOf?.(hand) ?? hand);
  });
  people.forEach((p, i) => { p.body = CAR[i]!.body; p.afterPose = bracing.pose(i, p); });
  await view.make();
  const byDoors = { x: 0, y: SEAT.y, z: 0 };
  const aisle = new Aisle(people), bird = new Canary(game);
  aisle.canary = bird.at;
  let gone = -1, clock = 0, seen: Vec | null = null;
  // (in the talk the lens has places of its own, where nobody is in its way)
  const out = new Set<One>(), shown = (): One[] => (gone < 0 ? people : people.filter((p) => { const hit = inWay(game.camera.position, game.hero.pos, p.pos, out.has(p)); if (hit) out.add(p); else out.delete(p); return !hit; }));
  const step = (dt: number): void => {
    clock += dt; if (gone >= 0) gone += dt;
    bird.tick(dt, gone < 0 ? aisle.officer : null);
    bracing.tick(dt, bird.group.rotation.x, gone < 0 ? aisle.officer : null, gone < 0 ? aisle.reply : null,
      gone < 0 ? aisle.waiting : null);
    // (once he is out on the roof they are at the windows, and see who goes past)
    const out = game.hero.pos.y > 2.5;
    people.forEach((p, i) => {
      const { from, to, seat } = p.spot, late = 0.45 * hash2(i, 9), k = gone < 0 || !to ? 0 : Math.min(1, Math.max(0, (gone - late) / STEP)), s = k * k * (3 - 2 * k), v = k > 0 && k < 1 ? (6 * k * (1 - k)) / STEP : 0;
      if (to) { p.pos.x = from[0] + (to[0] - from[0]) * s; p.pos.z = from[1] + (to[1] - from[1]) * s; p.vel.x = (to[0] - from[0]) * v; p.vel.z = (to[1] - from[1]) * v; }
      if (k >= 1 && !p.holds.length) p.pose = i % 2 ? 'pressed' : 'fold';
      const wall = Math.sign((to ?? from)[0]) * (Math.PI / 2);
      if (!seat) p.facing = turn(p.facing, out ? wall : k >= 1 ? -wall : p.facing, 2.6 * dt);
      if (!seen && !out && gone < 0 && aisle.direct(p, i, dt, CAR[i]!.glances)) {
        if (aisle.quiet && p.pose === 'talk') p.pose = 'listen';
        return;
      }
      p.gaze = null; p.expression = null;
      p.look = seen ?? (out ? { x: Math.sign((to ?? from)[0]) * 9, y: 2.4, z: p.pos.z } : i === 0 && gone > 1.4 ? HATCH : gone >= 0 || hash2(i, 3) < 0.7 ? { ...game.hero.pos, y: game.hero.pos.y + 1.45 } : null);
    });
  };
  step(0);
  return {
    people, aisle, tick: step, watch(at) { seen = at; }, back(now = false) { if (gone < 0) gone = now ? 9 : 0; if (now) step(1); }, nearest: () => nearestOf(people, game.hero.pos),
    draw(dt) {
      mirrored.value = -1e6; ownLight(0.25);
      // On the final approach, give the close meshes to those by the doors.
      // Otherwise the cut to Ho brings them in a frame behind their bags and soles.
      const { x, y, z } = game.hero.pos;
      const boarding = gone < 0 && z > CABLE_CAR.hz && Math.hypot(x, y, z) < 18;
      bird.draw(gone >= 0);
      view.draw(dt, clock, boarding ? byDoors : game.camera.position, shown(), null);
    },
    stop() { bird.stop(); view.stop(); },
  };
}

const VOICES: readonly StreetVoiceId[] = ['shop', 'porter', 'granny', 'tiles', 'bun', 'shop', 'skewer', 'porter'], S = 0, N = Math.PI;
/** The hall in the numbers of its marks (kit/wreck-hall.ts): he falls at 0, 0; stalls along z -3.5 and 2.3, shops from z 6.9, the stair in the east at 0. Free of them: the
 * aisle, where it is fought, the pillar and the lamp, and the guards' ways in */
export const MARKET: readonly Place[] = [
  // behind their stalls
  { x: -3.45, z: -4.45, face: S, holds: true }, { x: 2.6, z: -4.45, face: S, holds: true }, { x: 6.45, z: -4.45, face: S, holds: true }, { x: 9.3, z: -4.45, face: S, holds: true }, { x: 12.1, z: -4.45, face: S, holds: true },
  // two and two, along the rail in the north, before the shops and in the gap between them
  { x: 0.45, z: -4.7, face: 1.57, with: 6, back: [0.1, -0.7] }, { x: 1.2, z: -4.8, face: -1.57, with: 5, back: [0.1, -0.7] }, { x: 7.6, z: -4.75, face: 1.57, with: 8, back: [0, -0.7] }, { x: 8.3, z: -4.85, face: -1.57, with: 7, back: [0, -0.7] },
  { x: -1.75, z: 5.9, face: 1.57, with: 10, back: [0, 0.65] }, { x: -1, z: 5.85, face: -1.57, with: 9, back: [0, 0.65] }, { x: 11.4, z: 5.85, face: 1.57, with: 12, back: [0, 0.65] }, { x: 12.15, z: 5.9, face: -1.57, with: 11, back: [0, 0.65] },
  { x: 3.35, z: 8.9, face: 1.57, with: 14, back: [0, 0.6] }, { x: 4.15, z: 9.2, face: -1.57, with: 13, back: [0, 0.6] },
  // two mothers, and their children who have gone too far ahead
  { x: 10.35, z: 6.1, face: N, pulls: 16, back: [0, 0.45] }, { x: 9.9, z: 4.4, face: N, child: true }, { x: 1.75, z: 6.05, face: N, pulls: 18, back: [0, 0.5] }, { x: 1.3, z: 4.5, face: N, child: true },
  // in the aisle, before his eyes: they run, two through the gap between the shops, three to the lights in the east, from where they watch
  { x: 6.3, z: -0.7, face: S, leaves: [[6.6, 2.4], [6.5, 7.4], [6, 10.1]] }, { x: 4.9, z: 0.9, face: 1.2, leaves: [[5.7, 2.5], [6.2, 5], [6, 7.6], [4.1, 10.5]] },
  { x: 8.2, z: 1, face: -1.9, leaves: [[7.5, 2.4], [8.4, 3.7], [10.9, 4], [13.15, 5.2]] }, { x: 10.8, z: -0.8, face: -1.6, leaves: [[10.9, 1.2], [10.9, 3.2], [13.1, 3.95]] }, { x: 12, z: 1.1, face: -2.6, child: true, leaves: [[10.95, 1.6], [10.95, 3], [13.1, 4.5]] },
  // and whoever came to buy
  { x: 0.35, z: 5.9, face: N, back: [0, 0.65] }, { x: 10.65, z: -4.8, face: S, back: [0, -0.7] }, { x: 5.55, z: 8.9, face: N, back: [0, 0.5] }, { x: -2, z: -4.8, face: S, back: [0, -0.7] }, { x: 5.1, z: 10.6, face: N },
];
const DARK: RGB = hex(0x23262c), PITCH: RGB = hex(0x17191d), RANK = 8, RANKS = 5, WIDE = 0.6, DEEP = 0.82, MARCH = 1.25;
/** forty who set the same foot down together: these seeds begin their step within a thirtieth of one another */
const inStep = (n: number): number[] => { const out: number[] = []; for (let s = 1; out.length < n; s++) if (Math.abs(hash2(s, 8) - 0.5) < 0.033) out.push(s); return out; };
export async function marketCrowd(game: Stage): Promise<Market> {
  ownLight(0.35);
  const things = new Things(64), view = new CrowdView(game.scene, game.camera, { bodies: 14, roster: nightRoster(24).filter((o) => o.key !== HER), most: 40, dye: nightDye, night: true, shade: new FloorShade(), things, layer: 1 });
  const startle = new Startle(MARKET), crowd = MARKET.map((s, i) => new One(`market/${i}`, 830 + i * 11, { who: s.pulls === undefined ? VOICES[i % VOICES.length] : 'shop', child: s.child, from: [s.x, s.z], face: s.face }));
  const four = CANVAS.map((coat, i) => new One(`hose/${i}`, 990 + i * 7, { who: (['porter', 'shop', 'porter', 'tiles'] as const)[i], from: [0, 0], pose: i < 2 ? 'winds' : i === 2 ? 'crate' : 'points', wears: { coat, trim: hex(0x5c523f), legs: hex(0x34322e) } }));
  const forty = inStep(RANK * RANKS).map((seed, i) => new One(`forty/${i}`, seed, { who: i % 3 ? 'porter' : 'shop', from: [0, 0], holds: ['helmet'], wears: { coat: DARK, trim: PITCH, legs: PITCH } }));
  // (figures only: bodies would each have a step of their own, and nobody comes nearer to them than the grille)
  const ranks = new CrowdView(game.scene, game.camera, { bodies: 0, roster: nightRoster(24).filter((o) => o.key !== HER), most: 40, dye: nightDye, night: true, things: new Things(64), layer: 1 });
  await Promise.all([view.make(), ranks.make(1)]);
  // (in his fight a bystander's bare forearm stood before the lens, half the picture high. A scene has its own places for lens and people)
  const out = new Set<Live>(), seenNow = (all: readonly Live[]): readonly Live[] => { if (game.filmed) { out.clear(); return all; } return all.filter((p) => { const hit = inWay(game.camera.position, game.hero.pos, p.pos, out.has(p)); if (hit) out.add(p); else out.delete(p); return !hit; }); };
  const hose = coil(); game.scene.add(hose); hose.visible = false;
  let clock = 0, hosing = false, own: One[] | null = null, still = 0, told = false, march: { at: Vec; facing: number; left: number; steep: number } | null = null;
  const place = (): void => {
    if (!march) return; const { at, facing, left, steep } = march, s = Math.sin(facing), c = Math.cos(facing);
    forty.forEach((p, i) => { const back = left + Math.floor(i / RANK) * DEEP, side = ((i % RANK) - (RANK - 1) / 2) * WIDE, go = left > 0 ? MARCH : 0; p.pos.x = at.x - s * back + c * side; p.pos.z = at.z - c * back - s * side; p.pos.y = at.y + Math.max(0, back - 0.3) * steep; p.facing = facing; p.vel.x = s * go; p.vel.z = c * go; p.doing = go ? 'walk' : 'stand'; });
  };
  return {
    people: crowd, nearest: () => nearestOf(crowd, game.hero.pos), falls: (at) => startle.falls(at), still: (yes) => startle.still(yes),
    four(at, facing = 0) { hosing = hose.visible = !!at; if (!at) return; hose.position.set(at.x, at.y, at.z); four.forEach((p, i) => { const a = facing + [0.5, -0.9, 2.5, 3.9][i], r = [0.75, 0.8, 1.5, 2][i]; p.pos.x = at.x + Math.sin(a) * r; p.pos.z = at.z + Math.cos(a) * r; p.pos.y = at.y; p.facing = a + Math.PI; }); },
    forty: { come(at, facing, now = false, steep = 0.55) { own = null; march = { at, facing, left: now ? 0 : 7, steep }; place(); }, get there() { return own ? still > 6 : !!march && march.left === 0; }, gone() { march = own = null; },
      stands(places) {
        const first = !own; march = null; own = forty.slice(0, places.length); let most = 0;
        own.forEach((p, i) => { const q = places[i], vx = first ? 0 : (q.x - p.pos.x) * 60, vz = first ? 0 : (q.z - p.pos.z) * 60; most = Math.max(most, Math.hypot(vx, vz)); p.pos.x = q.x; p.pos.y = q.y; p.pos.z = q.z; p.facing = q.facing; p.vel.x = vx; p.vel.z = vz; });
        still = first ? 7 : most < 0.05 ? still + 1 : 0; told = true;
      } },
    tick(dt) {
      clock += dt; const him = { ...game.hero.pos, y: game.hero.pos.y + 1.2 };
      startle.tick(dt, game.hero.pos); crowd.forEach((p, i) => { const s = startle.people[i]; p.pos.x = s.x; p.pos.z = s.z; p.vel.x = s.vx; p.vel.z = s.vz; p.facing = s.facing; p.pose = s.pose; p.look = s.look; });
      for (const p of hosing ? four : []) p.look = hash2(p.who.seed, 2) < 0.5 ? him : { ...hose.position };
      // (nobody has given them places since the last tick: they stand)
      if (own && !told) { still++; for (const p of own) p.vel.x = p.vel.z = 0; } told = false;
      if (march && march.left > 0) march.left = Math.max(0, march.left - MARCH * dt); place();
    },
    draw(dt) { mirrored.value = 0; ownLight(0.35); view.draw(dt, clock, game.camera.position, seenNow(hosing ? [...crowd, ...four] : crowd), null); ranks.draw(dt, clock, game.camera.position, own ?? (march ? forty : []), null); },
    stop() { view.stop(); ranks.stop(); game.scene.remove(hose); hose.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); },
  };
}
/** a canvas hose half wound up, and its loose end over the wet floor */
function coil(): THREE.Group {
  const g = new THREE.Group(), cloth = new THREE.MeshStandardNodeMaterial({ color: 0x8f8468, roughness: 0.85 }), brass = new THREE.MeshStandardNodeMaterial({ color: 0x9a7b3f, roughness: 0.4, metalness: 0.8 }), turns: THREE.Vector3[] = [];
  for (let i = 0; i <= 120; i++) { const a = (i / 120) * Math.PI * 9, r = 0.34 - 0.012 * (i / 24); turns.push(new THREE.Vector3(Math.sin(a) * r, 0.04 + (0.24 * i) / 120, Math.cos(a) * r)); }
  const end = [[0.34, 0.035, 0.1], [0.8, 0.03, 0.5], [1.3, 0.03, 0.3], [1.9, 0.03, 0.9], [2.7, 0.03, 0.7]].map(([x, y, z]) => new THREE.Vector3(x, y, z));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(turns), 220, 0.03, 7), cloth), new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(end), 50, 0.03, 7), cloth));
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.034, 0.2, 12), brass); tip.position.set(2.78, 0.035, 0.68); tip.rotation.set(0, 0.2, Math.PI / 2); g.add(tip);
  for (const m of g.children as THREE.Mesh[]) m.castShadow = m.receiveShadow = true; return g;
}
