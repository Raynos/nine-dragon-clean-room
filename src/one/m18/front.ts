// Mission 18, the street before the New Tower: at dusk a crowd waves up at the windows, and two hired men in new coats stand at the door. And the same street at
// the end: a black tower with one lit floor in it, that goes up by one. A small place of its own; the real street comes from the New Tower's builder.
//
//   z 0 is the tower's front, he comes from z 17. The front is round: it falls back from the door to both sides
import * as THREE from 'three/webgpu';
import type { Beat, BuildPlace, Extra, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { GangRole } from '../../hero/gang';
import { Hush, Watch, type HushEvent } from '../../kit/hush';
import type { Paint, V3 } from '../../look/parts/shape';
import { Shape } from '../../look/parts/shape';
import { M } from '../../metrics';
import type { Place } from '../../core/place';
import { once } from '../m2/talks';
import { PUBLIC } from '../m4/folk';
import { seat } from '../m6/where';
import { Set4 } from '../../look/hall/build';
import type { Goes } from '../plain';
import { shot, Standing } from '../standing';
import { abs, atan, exp, float, floor, fract, hash, mix, positionWorld, smoothstep, step } from '../../look/tsl';
import { Lit } from '../roof/lit';
import { edges, furnished, YARD } from './yard';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), RAD = Math.PI / 180;
export const FRONT = {
  /** the tower's radius, its middle; so many floors are drawn, each so high */ r: 36, z: -36, floors: 47, storey: 3.805, /** the door */ door: { x: 0, wide: 1.9, high: 2.7 },
  /** the two men: from here to there, and how long they stand (s) */ men: [[V(-2, 0, 1.7), V(-8.4, 0, 2.5)], [V(2.4, 0, 1.7), V(8.8, 0, 2.5)]] as const, stands: [1.6, 2.6] as const,
  /** nobody hears a man go down while forty people call up at the windows: so far, and no farther (m) */ covered: 2,
  /** the lock: so long he holds the drone against it (s) */ lock: 1.6,
  /** the tower counts its forty from the landing: floor 40 lies so many storeys lower than its number says (src/districts/new-tower/foot.ts, storeyOf) */ under: 11,
  /** at the end: the floor that is lit as he comes out, and so long until it is the next (s) */ from: 41, every: 7, /** so far from the door he looks back, and the last picture stands so long (s) */ sees: 13, last: 9,
} as const;
const STONE: Paint = { scan: 'paving-granite', tint: [0.7, 0.68, 0.64], wet: 0.55, grime: 0.25 }, PALE: Paint = { scan: 'concrete-plain', tint: [0.62, 0.59, 0.53], wet: 0.2, grime: 0.12 }, BRONZE: Paint = { scan: 'plain', tint: [0.27, 0.19, 0.11], metal: 0.85, wet: 0.45, grime: 0.3 }, DARK: Paint = { scan: 'plain', tint: [0.05, 0.055, 0.06], wet: 0.8 }, HOT: Paint = { scan: 'plain', tint: [1, 0.66, 0.34], glow: 1 };
/** what of the front can change: every window in it, and the one floor by itself */
export interface Front { lit: Lit; one: THREE.Mesh | null; /** in the city the tower's own windows: black but for that floor; null: lit as on every evening */ shows?(floor: number | null): void }
/** Who walks and stands where before a door, and from where one looks back at the tower: another in the city, where he comes over a bridge 8 m wide */
export interface Stands { readonly men: readonly (readonly [Vec, Vec])[]; readonly crowd: readonly { readonly x: number; readonly z: number }[]; /** behind the people he waits here until a man has turned */ readonly waits: number; readonly eye: Vec; readonly look: Vec; readonly fov: number }
const YARDS: Stands = { men: FRONT.men, crowd: Array.from({ length: 14 }, (_, i) => ({ x: -9 + (i % 7) * 3 + 0.9 * Math.sin(i * 7.3), z: 8.6 + Math.floor(i / 7) * 2.6 + 0.7 * Math.sin(i * 3.1) })), waits: 8.2, eye: V(...YARD.lens), look: V(0, 78, -20), fov: 68 }, layouts = new Map<string, Stands>();
export const standsAt = (game: Pick<Game, 'id'>): Stands => layouts.get(game.id) ?? YARDS;
/** a door that is not built here: the New Tower's own gate */
export const gateIs = (id: string, stands: Stands, front: Front): void => { layouts.set(id, stands); made.set(id, front); };
/** What one sees of a room behind frosted glass: its lamp high up, darker towards the floor, a curtain at one side, and nobody home here and there. By the pane's own number, floor by floor */
function rooms(): THREE.Node {
  const { z, storey } = FRONT, STEP = 2.5 * RAD, turn = atan(positionWorld.x, positionWorld.z.sub(z)).div(STEP), column = floor(turn), across = fract(turn), level = positionWorld.y.sub(1.5).div(storey), up = fract(level).mul(storey / 1.6), die = hash(column.add(90).mul(37).add(floor(level).mul(911))), two = fract(die.mul(97.3)), three = fract(die.mul(391.7));
  const lamp = exp(up.sub(0.8).pow(2).mul(-3.2).sub(across.sub(two.mul(0.5).add(0.25)).pow(2).mul(5))).mul(0.95).add(0.3), cloth = mix(float(1), float(0.55), smoothstep(-0.02, 0.02, three.mul(0.45).sub(mix(across, across.oneMinus(), step(0.5, two))).add(0.1))), bar = mix(float(0.35), float(1), smoothstep(0.012, 0.03, abs(up.sub(0.72))));
  return lamp.mul(cloth).mul(bar).mul(mix(float(0.09), die.mul(0.7).add(0.5), step(0.16, three))) as unknown as THREE.Node;
}
/** by the place's name: the street at dusk, and the same after midnight */
const made = new Map<string, Front>();
const frontAt = (id: string, night: boolean): BuildPlace => () => {
  const s = new Set4(), { shape } = s, panes = new Shape(), floor = new Shape(), { r, z, floors, storey, door } = FRONT, STEP = 5, lit = new Lit(), at = (deg: number, q: number, y: number): V3 => [Math.sin(deg * RAD) * q, y, z + Math.cos(deg * RAD) * q];
  s.floor(-26, 26, 0, -14, 24, STONE); edges(s, night);
  for (let i = -9; i <= 9; i++) {
    const deg = i * STEP, half = Math.tan((STEP / 2) * RAD) * r + 0.02, open = i === 0;
    shape.at(at(deg, r, 0), deg, () => {
      shape.box([-half, open ? door.high + 0.35 : 0, -0.5], [half, 5.2, 0], PALE, { skip: 'xXz' }); if (open) for (const e of [-1, 1]) shape.box([Math.min(e * door.wide / 2, e * half), 0, -0.5], [Math.max(e * door.wide / 2, e * half), door.high + 0.35, 0], PALE);
      for (let f = 1; f < floors; f++) { const y = 1.4 + f * storey; shape.quad([-half, y - 0.9, 0], [half, y - 0.9, 0], [half, y + storey - 0.9, 0], [-half, y + storey - 0.9, 0], PALE); shape.box([-half, y - 0.95, 0], [half, y - 0.75, 0.22], PALE, { skip: 'xXz' }); }
      shape.box([-0.09, 0, -0.02], [0.09, floors * storey, 0.2], BRONZE, { skip: 'zy' });
    });
    for (let f = 1; f < floors; f++) for (const x of [-0.95, 0.95]) { const y = 1.5 + f * storey, pane = (to: Shape, by: Paint, y0: number, out: number): void => to.at(at(deg, r, 0), deg, () => to.quad([x - 0.62, y0, out], [x + 0.62, y0, out], [x + 0.62, y0 + 1.6, out], [x - 0.62, y0 + 1.6, out], by)); pane(shape, DARK, y, 0.012); pane(panes, HOT, y, 0.02); if (f === 1) pane(floor, HOT, 0, 0.03); }
    // the ground floor's wall: solid, but for the door
    const p = at(deg, r - 0.25, 2.6); s.light.push({ x: p[0], y: 2.6, z: p[2], hx: half, hy: 2.6, hz: 0.25, yaw: deg * RAD }); if (!open) s.solids.push({ x: p[0], y: 2.6, z: p[2], hx: half, hy: 2.6, hz: 0.25, rot: { x: 0, y: Math.sin(deg * RAD / 2), z: 0, w: Math.cos(deg * RAD / 2) }, tone: 'wall' });
  }
  s.solids.push({ x: 0, y: 2.6, z: -0.3, hx: 1.7, hy: 2.6, hz: 0.2, tone: 'wall' }); shape.box([-door.wide / 2, 0.02, -0.16], [door.wide / 2, door.high, -0.08], BRONZE); for (const x of [-0.02]) shape.box([x, 0.02, -0.08], [x + 0.04, door.high, -0.06], DARK); for (const x of [-0.16, 0.16]) shape.tube([[x, 0.9, -0.04], [x, 1.35, -0.04]], 0.014, BRONZE, 8, true);
  shape.box([-2.3, door.high + 0.3, -0.05], [2.3, door.high + 0.45, 1.6], BRONZE, { bevel: 0.03 }); for (const x of [-1.5, 1.5]) s.lamp([x, door.high + 0.12, 1], [1, 0.72, 0.42], 15, 8); for (const [x, q] of [[-11, 8], [11, 8], [-7, 17], [8, 17]] as const) { shape.tube([[x, 0, q], [x, 4.2, q]], 0.05, BRONZE, 10); s.lamp([x, 4.25, q], [1, 0.78, 0.5], 24, 11); s.solids.push({ x, y: 2, z: q, hx: 0.09, hy: 2, hz: 0.09, tone: 'wall' }); }
  // (carts and hedges: they also hide a man who comes up along the side)
  const clock = night ? 0.7 : 18.9, beyond = furnished(s, night, clock);
  const one = typeof document === 'undefined' ? null : new Lit().mesh(floor, [1.5, 0.95, 0.44], 'the one floor'); if (one) one.visible = false; made.set(id, { lit, one });
  return {
    look: { shapes: { all: shape } }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, things: one ? [lit.mesh(panes, [1.25, 0.8, 0.4], 'lit windows', false, rooms()), one, ...beyond] : [], lights: { clock, faces: 0.6 }, /* (whoever waits here has the lamps behind him) */ draw(_dt, _between, game) { game.light.film = true; },
    marks: { start: { at: V(0, 0.02, 16), facing: Math.PI }, out: { at: V(0, 0.02, 1.8), facing: 0 }, door: { at: V(0, 0.02, 1), facing: Math.PI } }, box: { min: V(-24, -1, -8), max: V(24, 2, 23) },
  };
};
export const front = frontAt('gate', false), after = frontAt('gate-night', true);
/** who stands there: people who wave, and the two men */
const HIRED = [0.09, 0.09, 0.115] as const, hired = (i: number): GangRole => { const r = PUBLIC[i * 3 % PUBLIC.length]!; return { ...r, seed: 1840 + i, params: { ...r.params, sex: 0, age: 34 + i * 5, height: 1.84, build: 0.4, muscle: 0.8 }, outfit: { ...r.outfit, coat: { ...r.outfit.coat, col: [...HIRED], trim: [...HIRED] }, trousers: [0.05, 0.05, 0.06] } } as GangRole; };
export const folk = once((game: Game) => {
  const put = (role: GangRole, x: number, z: number, facing: number, idle = true): Standing => { const s = new Standing(game.scene, role, { x, z, facing }); if (idle) s.idle = game.camera; game.extras.add(s); return s; };
  const { crowd: at, men } = standsAt(game), crowd = at.map(({ x, z }, i) => put({ ...PUBLIC[(i * 5 + 1) % PUBLIC.length]!, seed: 1820 + i } as GangRole, x, z, Math.PI + 0.25 * Math.sin(i * 2.7)));
  return { crowd, men: [0, 1].map((i) => put(hired(i), men[i]![0].x, men[i]![0].z, 0, false)) };
});
/** They wave: an arm up, not all at once, and down again; and look up at a window each. `on` false: they only stand and look */
export class Waves implements Extra {
  private t = 0; constructor(private readonly game: Game, private readonly on: boolean) { game.extras.add(this); const { crowd } = folk(game); crowd.forEach((c, i) => { c.hide(false); const up = V(c.pos.x * 0.8 + 3 * Math.sin(i * 1.7), 14 + 5 * (i % 4), 0); c.looks = () => up; }); }
  draw(dt: number): void { this.t += dt; const { crowd } = folk(this.game); crowd.forEach((c, i) => { const k = this.on ? Math.max(0, Math.sin(this.t * 0.55 + i * 2.1)) ** 0.5 : 0, w = Math.sin(this.t * 7 + i) * 0.13, s = Math.sin(c.facing), q = Math.cos(c.facing), h = c.eyes; c.st.contact = k > 0.02 ? { weight: k, right: { x: c.pos.x - q * (0.28 + w) + s * 0.16, y: c.pos.y + h + 0.36, z: c.pos.z + s * (0.28 + w) + q * 0.16, curl: 0.1 }, lean: 0 } : undefined; }); }
  stop(): void { this.game.extras.delete(this); for (const c of folk(this.game).crowd) { c.st.contact = undefined; c.looks = null; } }
}
/** the street calls up at the windows: a man who goes down is not heard past his own shadow */
class Loud extends Hush { override noise(at: Vec, far: number, what: Extract<HushEvent, { type: 'noise' }>['what']): void { super.noise(at, what === 'taken' || what === 'down' ? Math.min(far, FRONT.covered) : far, what); } }

/** what stands between a man's eyes and him: asked in this place's metres, felt where it lies */
function sight(game: Game): Place {
  const { city, door } = seat(game), { place } = city.fight; if (city === game) return place;
  return { phys: { cast: (x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number) => { const p = door.to(x, y, z), d = door.dir(dx, dz); return place.phys.cast(p.x, p.y, p.z, d.x, dy, d.z, far); } } } as unknown as Place;
}
/** The front door: both men go down without a sound, and then the lock */
export const door: Beat = ({ game }) => {
  game.put('start'); game.light.reset(); const { hero } = game, { men } = folk(game), now = made.get(game.id), waves = new Waves(game, true), goal = game.marks.door!.at; if (now) { now.lit.power.value = 1; now.lit.down.value = 1e4; if (now.one) now.one.visible = false; }
  now?.shows?.(null); const watches = standsAt(game).men.map((way, i) => new Watch(`hired ${i}`, { way, stands: FRONT.stands[i] }, 0)), hush = new Loud(hero, sight(game), watches, false); let found = 0, locks = 0, open = 0; men.forEach((m) => { m.hide(false); m.st.mode = 'move'; m.st.contact = undefined; });
  const ready = (): boolean => watches.every((w) => !w.up) && !hush.held && Math.hypot(hero.pos.x - goal.x, hero.pos.z - goal.z) < 1.5, next = (): Vec => watches.filter((w) => w.up).sort((a, b) => Math.hypot(a.pos.x - hero.pos.x, a.pos.z - hero.pos.z) - Math.hypot(b.pos.x - hero.pos.x, b.pos.z - hero.pos.z))[0]?.pos ?? goal;
  hush.onEvent((e) => { if (e.type === 'taken') game.sound('hit_armor', e.watch.pos); if (e.type === 'laid') game.sound('rustle', e.watch.pos); if (e.type === 'found') game.sound('enemy_alert', e.watch.pos); });
  const playing: Goes & { hush: Hush } = {
    hush, hands: 'walk', get to() { return next(); }, get count() { const n = watches.filter((w) => !w.up).length; return n < 2 ? `The door ${n} of 2` : null; }, get prompt() { return hush.offer ?? (ready() ? { press: 'interact', text: 'Open the lock', hold: FRONT.lock, far: locks / FRONT.lock } : null); },
    skip() { open = 9; },
    tick(dt) {
      if (open) return (open += dt) > 0.8 ? 'done' : 'on'; if (found) return (found += dt) > 1.1 ? 'lost' : 'on';
      hush.tick(game.hand); if (hush.found) { found = 0.01; return 'on'; }
      watches.forEach((w, i) => { const m = men[i]!; Object.assign(m.pos, w.pos); m.facing = w.facing; m.put(w.pos.x, w.pos.z, w.facing); m.st.vel = { x: Math.sin(w.facing) * w.speed, y: 0, z: Math.cos(w.facing) * w.speed }; if (w.st === 'down') m.st.mode = 'down'; });
      if (ready()) { locks = game.hand.isHeld('interact') ? locks + dt : 0; if (locks > 0 && locks - dt <= 0) game.sound('drone_hum', goal); if (locks >= FRONT.lock) { open = 0.01; game.sound('door', goal); } } else locks = 0; return 'on';
    },
    body() { const { held } = hush; if (!held) return null; const p = hero.pos, s = Math.sin(hero.facing), k = Math.cos(hero.facing), hand = (side: number, on: number, y: number) => ({ x: held.pos.x + side * k + on * s, y: held.pos.y + y, z: held.pos.z - side * s + on * k, curl: 0.7 }); return { pos: { x: p.x, y: p.y - M.bodySkin, z: p.z }, facing: hero.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false, contact: { weight: 1, left: hand(0.16, -0.12, 1.12), right: hand(-0.04, 0.12, 1.5), lean: 0.4 } }; },
    stop() { hero.soft = null; hero.rooted = false; waves.stop(); },
  };
  return playing;
};
/** He comes out into the dark. Behind him the tower is black, with one lit floor in it, and that goes up by one */
export const street: Beat = ({ game }) => {
  game.put('out'); game.light.reset(); const now = made.get(game.id), waves = new Waves(game, false), { men } = folk(game), goal = V(0, 0, 20.5), { eye, look, fov } = standsAt(game); let t = 0, floor: number = FRONT.from, seen = -1; for (const m of men) m.hide(true);
  const show = (): void => { if (now?.shows) now.shows(floor); else if (now) { now.lit.power.value = 0; if (now.one) { now.one.visible = true; now.one.position.y = 1.5 + (floor - FRONT.under) * FRONT.storey; } } }; show();
  const playing: Goes & { readonly floor: number } = { get hands() { return seen < 0 ? 'walk' as const : 'none' as const; }, to: goal, get floor() { return floor; }, skip() { seen = 99; },
    // (the last picture: from down the street, the whole black tower with him small before it, and the one floor goes up by one)
    lens(): Lens | null { return seen < 0 ? null : shot(eye, look, fov, game.camera.aspect); },
    tick(dt) { t += dt; if (seen >= 0) seen += dt; const n = FRONT.from + Math.floor(t / FRONT.every); if (n !== floor) { floor = n; show(); game.sound('blackout_up', V(0, 20, 0)); } const { x, z } = game.hero.pos; if (seen < 0 && z > FRONT.sees && Math.hypot(x - goal.x, z - goal.z) < 2.2) seen = 0; return seen > FRONT.last ? 'done' : 'on'; }, stop() { waves.stop(); } };
  return playing;
};
