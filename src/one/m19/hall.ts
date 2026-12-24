// Mission 19, the valve hall as it is seen and heard (rules: valves.ts). The same hall as in mission 13 (src/one/m13/studio.ts), now all of it: one long wall of
// pipes with six red wheels, a paper tag on each, the board with six handles and six locks, the small table where she poured his tea, and two iron steps out of the wet.
//
// Metres, y up. He comes from the market, at +z, and looks at the wall, at -z. In the city it is a closed place of the story's own (room.ts), and `liesOf` says where.
import * as THREE from 'three/webgpu';
import { float, mix } from 'three/tsl';
import type { Beat, BuildPlace, Extra, Game, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { WaterView } from '../../kit/flood-view';
import { HazardView } from '../../kit/hazard-view';
import { Hazards, type Cue } from '../../kit/hazards';
import { Rings } from '../../kit/rings';
import { cat } from '../../look/kit/climb-wall';
import { FONG } from '../folk';
import { once } from '../m2/talks';
import { Set4 } from '../../look/hall/build';
import { P, Shape, type Paint } from '../../look/hall/paints';
import type { Nav } from '../../foes/nav';
import { Doorway } from '../m3/where';
import type { Goes } from '../plain';
import { headed, Standing } from '../standing';
import { HALL, PAIRS, VALVES, Valves, Works, type ValveEvent } from './valves';

/** the story's level for it (story/quests/m19.json) */
export const LEVEL = 19;
const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), PI = Math.PI, mark = (x: number, z: number, facing = PI): Mark => ({ at: V(x, 0.02, z), facing });
const plain = (tint: [number, number, number], more: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint, wet: 0, ...more });
/** the dials: over the wheels, along the pipes, and on the three other walls, at the height of a man's chest and head. Whoever passes one hides it */
const DIALS: readonly { at: Vec; yaw: number }[] = [
  ...HALL.wheels.flatMap((x) => [{ at: V(x - 0.62, 1.75, HALL.z0 + 0.05), yaw: 0 }, { at: V(x + 1.4, 1.3, HALL.z0 + 0.05), yaw: 0 }]),
  ...[-11.4, -9.2, -7, -4.8, -2.6, 2.6, 4.8, 7, 9.2, 11.4].map((x, i) => ({ at: V(x, i % 2 ? 1.62 : 1.24, HALL.z1 - 0.04), yaw: PI })), ...[-2.8, -0.6, 1.6, 3.4].flatMap((z, i) => [{ at: V(-HALL.hx + 0.04, i % 2 ? 1.3 : 1.66, z), yaw: PI / 2 }, { at: V(HALL.hx - 0.04, i % 2 ? 1.66 : 1.3, z), yaw: -PI / 2 }]),
];
export const GLOW = 'what the dials light', TAG = 'the tag of the last wheel';
/** how far round each wheel is, 0 to 1: the place draws it, whoever turns it writes it */
export const TURN = [0, 0, 0, 0, 0, 0];
/** the keys on the board, one to a street: where the first hangs, and how many are off their hooks. The stack of cans that she lets by the hour; and the cat of the old woman in the queue */
export const HALL_AT = { key: { x: HALL.hx - 0.16, y: 1.44, z: -3.24, apart: 0.27 }, stack: V(9.15, 0.42, HALL.z0 + 0.5) } as const, KEYS = { gone: 0 }, CAT = { x: 0, y: -40, z: 0, turn: 0 };

/** The last tag is the only one that can be read: the script names no other of the six streets. The others hang with their backs to the hall */
function tag(): THREE.Mesh {
  const m = new THREE.MeshStandardNodeMaterial({ color: 0xcbb98c, roughness: 0.9, side: THREE.DoubleSide }); if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = 256; c.height = 384; const g = c.getContext('2d')!; g.fillStyle = '#cdbb8e'; g.fillRect(0, 0, 256, 384); g.fillStyle = '#6b5a38'; g.beginPath(); g.arc(128, 34, 13, 0, 7); g.fill(); g.strokeStyle = '#8d2a1e'; g.lineWidth = 5; g.strokeRect(16, 64, 224, 304); g.fillStyle = '#1c1712'; g.textAlign = 'center';
    g.font = '700 78px "Kaiti SC", "STKaiti", "Noto Serif TC", serif'; for (const [i, t] of [...'樓梯街'].entries()) g.fillText(t, 128, 146 + i * 78); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.map = t; m.color.set(0xffffff);
  }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.225), m); o.name = TAG; o.position.set(HALL.wheels[5] + 0.3, HALL.up - 0.62, HALL.z0 + 0.42); o.rotation.set(-0.08, 0.06, 0.05); return o;
}
/** all of it that stands still */
export function builds(s: Set4): void {
  const { shape } = s, { hx, z0, z1, high, wheels, up, pipes, mouth, steps, half, stand } = HALL, W: Paint = { scan: 'concrete-cast', tint: [0.42, 0.44, 0.4], wet: 0.6, grime: 0.9 }, RUST: Paint = { scan: 'metal-flaking', tint: [0.5, 0.3, 0.2], wet: 0.5, grime: 0.7 };
  s.floor(-hx, hx, 0, z0 - 0.4, z1, W, 0.5, { wet: true }); s.box(-hx - 0.4, -hx, 0, high, z0 - 0.4, z1, W); s.box(hx, hx + 0.4, 0, high, z0 - 0.4, z1, W); s.box(-hx, hx, 0, high, z0 - 0.8, z0 - 0.4, W); shape.box([-hx, high, z0 - 0.4], [hx, high + 0.2, z1], W);
  // the door from the market, and a few steps of dark behind it
  s.box(-hx, -1.1, 0, high, z1, z1 + 0.4, W); s.box(1.1, hx, 0, high, z1, z1 + 0.4, W); s.box(-1.1, 1.1, 2.4, high, z1, z1 + 0.4, W); s.box(-1.1, 1.1, 0, 2.4, z1 + 0.02, z1 + 0.4, W, { unseen: true, clear: true }); shape.box([-1.5, 0, z1 + 2], [1.5, 2.6, z1 + 2.1], plain([0.02, 0.02, 0.02])); shape.box([-1.5, -0.02, z1], [1.5, 0, z1 + 2], W); for (const x of [-1.6, 1.5]) shape.box([x, 0, z1 + 0.4], [x + 0.1, 2.6, z1 + 2.1], plain([0.02, 0.02, 0.02])); shape.box([-1.6, 2.6, z1 + 0.4], [1.6, 2.7, z1 + 2.1], plain([0.02, 0.02, 0.02])); for (const x of [-1, 1]) shape.box([Math.min(x * 1.1, x * 1.22), 0, z1 - 0.06], [Math.max(x * 1.1, x * 1.22), 2.5, z1 + 0.02], IRON);
  // the wall of pipes: nobody goes behind them
  s.box(-hx, hx, 0, high, z0 - 0.4, z0 + 0.04, W, { unseen: true, clear: true }); for (const [y, q] of [[2.75, 0.2], [3.4, 0.14], [3.95, 0.24], [0.32, 0.17]] as const) { shape.tube([[-hx, y, z0 - 0.12], [hx, y, z0 - 0.12]], q, RUST, 14); for (let x = -hx + 1.6; x < hx; x += 3.1) shape.tube([[x, y, z0 - 0.12], [x + 0.14, y, z0 - 0.12]], q * 1.28, IRON, 14, true); }
  for (const x of wheels) { shape.tube([[x, 0, z0 - 0.1], [x, high, z0 - 0.1]], 0.21, RUST, 16); shape.tube([[x, up, z0 - 0.1], [x, up, z0 + 0.26]], 0.13, IRON, 14, true); shape.tube([[x, up - 0.36, z0 - 0.1], [x, up - 0.22, z0 - 0.1]], 0.29, IRON, 16, true); shape.tube([[x, up + 0.22, z0 - 0.1], [x, up + 0.36, z0 - 0.1]], 0.29, IRON, 16, true); shape.tube([[x + 0.3, up - 0.1, z0 + 0.4], [x + 0.3, up - 0.52, z0 + 0.42]], 0.004, plain([0.5, 0.42, 0.3]), 5); }
  for (const x of wheels.slice(0, 5)) shape.box([x + 0.225, up - 0.74, z0 + 0.415], [x + 0.375, up - 0.515, z0 + 0.418], plain([0.6, 0.53, 0.38])); for (const x of pipes) { shape.tube([[x, mouth, z0 - 0.3], [x, mouth, z0 + 0.02]], 0.17, RUST, 14); shape.tube([[x, mouth, z0 - 0.16], [x, 2.75, z0 - 0.16]], 0.1, RUST, 12); }
  // the board beside them: six handles for the lamps, six locks for the gates
  const bx = hx - 0.06; s.box(bx - 0.06, bx, 1.05, 2.05, -3.4, -1.7, P.wood, { ghost: true }); for (let i = 0; i < 6; i++) { const z = -3.24 + i * 0.27; shape.tube([[bx - 0.06, 1.72, z], [bx - 0.2, 1.86, z]], 0.018, IRON, 8); shape.tube([[bx - 0.2, 1.86, z], [bx - 0.21, 1.9, z]], 0.032, plain([0.5, 0.05, 0.04], { wet: 0.6 }), 10, true); shape.tube([[bx - 0.06, 1.26, z], [bx - 0.085, 1.26, z]], 0.05, plain([0.55, 0.4, 0.15], { metal: 1, wet: 0.5 }), 14, true); }
  // her cans, in threes, twos and one
  const { stack } = HALL_AT, CAN: Paint = { scan: 'metal-flaking', tint: [0.62, 0.7, 0.62], wet: 0.4, grime: 0.3 }; s.box(stack.x - 0.24, stack.x + 0.24, 0, 0.62, stack.z - 0.16, stack.z + 0.16, IRON, { unseen: true, clear: true }); shape.box([stack.x - 0.26, 0, stack.z - 0.18], [stack.x + 0.26, 0.06, stack.z + 0.18], P.wood); for (const [row, n] of [4, 3, 2].entries()) for (let i = 0; i < n; i++) for (const d of row < 2 ? [-0.08, 0.08] : [0]) shape.tube([[stack.x + (i - (n - 1) / 2) * 0.122, 0.07 + row * 0.19, stack.z + d], [stack.x + (i - (n - 1) / 2) * 0.122, 0.25 + row * 0.19, stack.z + d]], 0.056, CAN, 14, true);
  // out of the wet: two iron steps on four legs, with a tread to them
  for (const p of steps) { s.box(p.x - half.x, p.x + half.x, stand - 0.05, stand, p.z - half.z, p.z + half.z, IRON, { bevel: 0.01 }); s.box(p.x - half.x, p.x + half.x, 0, stand - 0.05, p.z - half.z, p.z + half.z, IRON, { unseen: true, clear: true }); s.box(p.x - half.x + 0.3, p.x + half.x - 0.3, stand / 2 - 0.05, stand / 2, p.z - half.z - 0.32, p.z - half.z, IRON); for (const x of [-1, 1]) for (const z of [-1, 1]) shape.box([p.x + x * (half.x - 0.1) - 0.05, 0, p.z + z * (half.z - 0.1) - 0.05], [p.x + x * (half.x - 0.1) + 0.05, stand - 0.05, p.z + z * (half.z - 0.1) + 0.05], IRON); for (let k = 1; k < 10; k++) shape.box([p.x - half.x + k * 0.4 - 0.012, stand, p.z - half.z + 0.05], [p.x - half.x + k * 0.4 + 0.012, stand + 0.012, p.z + half.z - 0.05], RUST); }
  // where she poured his tea
  const tx = -hx + 1.1, tz = z1 - 0.9, CLOTH = plain([0.75, 0.72, 0.64]); s.box(tx - 0.5, tx + 0.5, 0, 0.74, tz - 0.42, tz + 0.42, CLOTH, { unseen: true }); shape.box([tx - 0.5, 0.71, tz - 0.42], [tx + 0.5, 0.74, tz + 0.42], CLOTH, { bevel: 0.01 }); for (const x of [-0.44, 0.44]) for (const z of [-0.36, 0.36]) shape.tube([[tx + x, 0, tz + z], [tx + x, 0.71, tz + z]], 0.02, P.wood, 8); shape.tube([[tx + 0.1, 0.74, tz], [tx + 0.1, 0.795, tz]], 0.036, plain([0.8, 0.8, 0.74], { wet: 0.6 }), 16);
  for (const [x, z] of [[-9.6, 0.6], [-3.2, -0.6], [3.2, 0.8], [9.6, -0.4]] as const) { shape.tube([[x, high, z], [x, 4.76, z]], 0.012, IRON, 6); s.lamp([x, 4.62, z], [1, 0.76, 0.46], 44, 12); }
  // (high: at 3.5 m the glass of one hung before the lens and hid the fight)
}
const RED: Paint = { scan: 'metal-flaking', tint: [0.95, 0.13, 0.08], wet: 0.4, grime: 0.35 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.3, 0.29, 0.28], wet: 0.6, grime: 0.6 };
/** What moves in it, each drawn round its own middle: the six wheels, the keys on their hooks, and the cat */
export interface Moves { draw(l: Shape): void; at(m: THREE.Matrix4): void }
export function moving(): Moves[] {
  const q = 0.42, wheel = (l: Shape): void => { const ring = Array.from({ length: 33 }, (_, i): [number, number, number] => [Math.cos((i / 32) * PI * 2) * q, Math.sin((i / 32) * PI * 2) * q, 0]); l.tube(ring, q * 0.075, RED, 10); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; l.tube([[0, 0, 0], [Math.cos(a) * q, Math.sin(a) * q, 0]], q * 0.055, RED, 8); } l.tube([[0, 0, -0.1], [0, 0, 0.05]], q * 0.17, IRON, 14, true); };
  const key = (l: Shape): void => { const k = plain([0.62, 0.47, 0.2], { metal: 1, wet: 0.5 }); l.tube([[0, 0, 0], [0, -0.075, 0]], 0.006, k, 6); l.box([-0.004, -0.075, 0], [0.004, -0.05, 0.022], k); l.tube(Array.from({ length: 13 }, (_v, j): [number, number, number] => [0, 0.018 + Math.cos(j / 12 * PI * 2) * 0.018, Math.sin(j / 12 * PI * 2) * 0.018]), 0.004, k, 5); };
  return [
    ...HALL.wheels.map((x, i): Moves => ({ draw: wheel, at(m) { m.makeRotationZ(i * 0.7 + TURN[i]! * 5); m.setPosition(x, HALL.up, HALL.z0 + 0.32); } })),
    ...Array.from({ length: 6 }, (_, i): Moves => ({ draw: key, at(m) { m.makeTranslation(HALL_AT.key.x, i < KEYS.gone ? -40 : HALL_AT.key.y, HALL_AT.key.z + i * HALL_AT.key.apart); } })),
    { draw(l) { cat(l, 7); }, at(m) { m.makeRotationY(CAT.turn); m.setPosition(CAT.x, CAT.y, CAT.z); } },
  ];
}
/** The dials, with a light of their own, for they go on when the lamps are out; and the tag of the last wheel */
export function hangs(): THREE.Object3D[] {
  const face = new THREE.InstancedMesh(new THREE.CircleGeometry(0.075, 24), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0.16, 1.25, 0.42) }), DIALS.length), rim = new THREE.InstancedMesh(new THREE.TorusGeometry(0.085, 0.014, 8, 28), new THREE.MeshStandardNodeMaterial({ color: 0x6b5526, roughness: 0.4, metalness: 0.8 }), DIALS.length), hand = new THREE.InstancedMesh(new THREE.BoxGeometry(0.008, 0.06, 0.003).translate(0, 0.024, 0.006), new THREE.MeshBasicNodeMaterial({ color: 0x03140a }), DIALS.length), o = new THREE.Object3D();
  DIALS.forEach(({ at, yaw }, i) => { o.position.set(at.x + Math.sin(yaw) * 0.03, at.y, at.z + Math.cos(yaw) * 0.03); o.rotation.set(0, yaw, 0); o.updateMatrix(); face.setMatrixAt(i, o.matrix); rim.setMatrixAt(i, o.matrix); o.rotateZ(1.9 - ((i * 7) % 11) * 0.3); o.updateMatrix(); hand.setMatrixAt(i, o.matrix); }); for (const m of [face, rim, hand]) { m.frustumCulled = false; m.name = 'the dials'; }
  return [face, rim, hand, tag()];
}
/** where he and the others begin, in its metres */
export const HALL_MARKS: Readonly<Record<string, Mark>> = { start: mark(0, 3.6), water: mark(-2, 2.6), dark: mark(2, 2.6), last: mark(8.95, -3.25, PI / 2) };
export const valveHall: BuildPlace = () => {
  const s = new Set4(), { hx, z0, z1 } = HALL; builds(s);
  // (dark from the first picture on: it is turned up when the lamps go out)
  const glow = new THREE.PointLight(0x48ff9a, 0, 9, 1.6); glow.name = GLOW; glow.castShadow = false; glow.position.set(0, 1.5, HALL.z0 + 0.8);
  return {
    look: { shapes: { all: s.shape }, movers: moving().map(({ draw, at }) => { const shape = new Shape(); draw(shape); return { shape, at: (_t: number, m: THREE.Matrix4): void => { at(m); } }; }), wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: s.shape.lamps, things: [...hangs(), glow], lights: { clock: 21, open: 0.1, faces: 1.1 }, gone: -3,
    marks: HALL_MARKS, box: { min: V(-hx, -0.5, z0), max: V(hx, 2, z1) },
  };
};
/** Where it lies in the city, by the game of the place (room.ts): there the steam and the water are drawn, what is heard of them is heard there, and its lamps are the room's */
export interface Lies { readonly city: Game; readonly door: Doorway; /** what is drawn in the city's metres: seen only while he is in it */ readonly world: THREE.Object3D; /** the ways on its floor */ nav(): Nav; /** its lamps are out */ dark: boolean }
export const liesOf = new WeakMap<object, Lies>();

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** what of the page's light the water needs, and a test has not got */
interface Lit { air?: { mirror?: { water(grids: N, falls: (p: N) => N, swell: N, own: N): N } | null; light: { grids: N } }; wet?(m: N): void }
/** what stays from pair to pair: the pipes, the water on the floor, the dials' light, and she herself */
class Hall implements Extra {
  readonly works: Works; readonly fong: Standing; dark = false; open = 0; /** where it lies in the city; null: the old page's, at zero */ readonly lies: Lies | null; private readonly city: Game; private readonly drawn: THREE.Scene; private readonly rings: Rings; private readonly steam: HazardView; private water: WaterView | null = null; private readonly glow: THREE.PointLight | null;
  constructor(private readonly game: Game) {
    const lies = (this.lies = liesOf.get(game) ?? null); this.city = lies?.city ?? game; this.drawn = (lies?.world ?? game.scene) as THREE.Scene; this.works = new Works(lies?.door);
    this.rings = new Rings(game.fight, this.works.flood); this.steam = new HazardView({ all: this.works.steam, onCue() {} } as unknown as Hazards, this.drawn, game.fight); this.glow = (game.scene.getObjectByName(GLOW) as THREE.PointLight | undefined) ?? null;
    this.fong = new Standing(game.scene, FONG, { x: HALL.wheels[5], z: HALL.z0 + 1.1, facing: 0 }); this.fong.looks = () => game.hero.pos; game.light.edge?.on(this.fong.body.group); void headed(this.fong.body, 'mrs-fong'); game.extras.add(this);
  }
  lampsOut(yes: boolean): void { if (yes === this.dark) return; this.dark = yes; const { game, lies } = this; game.sound(yes ? 'blackout_down' : 'blackout_up'); if (lies) lies.dark = yes; else if (yes) game.light.blackout(); else game.light.back(); }
  /** what is heard of the steam comes from where it blows */ heard(id: string, at: Vec): void { this.city.sound(id, at); }
  tick(dt: number): void { this.rings.tick(); this.fong.tick(dt); }
  draw(dt: number): void {
    const { game, glow, city } = this; if (this.lies && !this.drawn.visible) return; if (!this.water) {
      const air = (game.light as unknown as Lit).air, mirror = air?.mirror; this.water = new WaterView(this.drawn, { flood: this.works.flood, rings: this.rings, hero: city.hero, water: mirror ? (own) => mirror.water(air!.light.grids, (p: N) => p.x.mul(0), mix(float(0.03), float(0.03), 0), own) : null }); for (const m of this.water.meshes) (game.light as unknown as Lit).wet?.(m.material);
    }
    this.water.draw(dt, city.hero.pos, city.camera, 0); this.steam.draw(dt, city.hero.pos, city.camera); this.fong.draw(dt);
    // (enough to see one's own hands by, and no man: he shows only where he hides a dial)
    if (glow) { glow.position.x += (game.hero.pos.x - glow.position.x) * Math.min(1, dt * 3); glow.intensity += ((this.dark ? 1.6 : 0) - glow.intensity) * Math.min(1, dt * 4); }
  }
  stop(): void { this.fong.stop(); if (this.glow) this.glow.intensity = 0; }
}
export const hallOf = once((game: Game) => new Hall(game));

const HEARD: Partial<Record<Cue['what'], string>> = { knock: 'hit_metal', on: 'blackout_down', hit: 'slap' }, MARKS = ['start', 'water', 'dark'] as const;
/** One pair of hers. `open`: so many wheels are open if it begins here, as it was after the pair before */
export const pairs = (pair: 0 | 1 | 2): Beat => ({ game, fresh, tries }) => {
  const hall = hallOf(game), { fong } = hall, begins = PAIRS[pair].wheels[0]!; if (fresh || tries) game.put(MARKS[pair]); if (fresh) hall.open = begins; for (const [i] of TURN.entries()) TURN[i] = i < hall.open ? 1 : 0; hall.lampsOut(false);
  const v = new Valves(game.fight, { pair, open: hall.open, level: LEVEL, works: hall.works, nav: hall.lies?.nav() }), { hero } = game; let gone = false; if (tries) game.cue('retry');
  v.onCue((c) => { if (gone) return; const s = HEARD[c.what]; if (s) hall.heard(s, c.at); });
  v.on((e: ValveEvent) => {
    if (e.type === 'open') { hall.open = e.wheel + 1; TURN[e.wheel] = 1; game.sound('wall_fall', v.at(e.wheel)); } else if (e.type === 'broken') { TURN[e.wheel] = 0; game.sound('hit_metal', v.at(e.wheel)); } else if (e.type === 'pulled') game.sound('cloth', hero.pos);
    else if (e.trick === 'dark') { hall.lampsOut(e.on); if (e.on) game.cue('the-lamp-goes'); }
  });
  const playing: Goes & { valves: Valves } = {
    get hands() { return 'all' as const; }, get count() { return `Wheels ${v.open} of 6`; }, get prompt() { return v.can === null ? null : { press: 'interact' as const, text: 'Turn the wheel', hold: VALVES.hold, far: v.turning ? v.turning.t / VALVES.hold : 0 }; },
    /** the wheel that takes something from her now */ get to() { const n = v.due; return n === null ? null : { ...v.at(n), y: HALL.up }; }, valves: v, skip() { for (const f of v.up) game.fight.remove(f); while (v.due !== null) { TURN[v.open] = 1; hall.open = ++v.open; } },
    tick(dt: number) { v.tick(game.hand); if (v.turning) TURN[v.turning.wheel] = v.turning.t / VALVES.hold; else if (v.due !== null && TURN[v.due]! > 0) TURN[v.due] = Math.max(0, TURN[v.due]! - dt * 2); const p = v.fong.pos; if (Math.abs(p.x - fong.pos.x) > 0.25) fong.goes(p.x, p.z, 0, 1.3); return v.state === 'on' ? 'on' : v.state === 'won' ? 'done' : 'lost'; },
    stop() { gone = true; v.stop(); },
  };
  return playing;
};
