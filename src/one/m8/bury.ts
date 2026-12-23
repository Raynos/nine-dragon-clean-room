// WAITS FOR THE OWNER. Mission 8, steps 2 and 3 (missions/m06-m10.md): the wall, and the show. Staged once, as plainly as the script allows, so that he can
// decide by something he sees; the mission stays shut until he has said yes. Nobody speaks here: the script's words come in when he has decided.
// Open: which flowers, who stands nearest, and whether the show plays on (show.ts): all three in one line, `ANSWERS`.
import * as THREE from 'three/webgpu';
import type { Beat, BuildPlace, Game, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { SHEK } from '../../foes/bosses/shek-body';
import type { GangRole } from '../../hero/gang';
import { openBacks, type BackName } from '../../look/catalogue/backs';
import { Green } from '../../look/green/green';
import { dice } from '../../look/stand/street';
import { HEAD, NOODLE_MAN } from '../../zone/shops/noodle-man';
import type { Bearing } from '../bearing';
import { block } from '../../kit/grey';
import { flat, once } from '../m2/talks';
import { RAIL_KING } from '../m2/folk';
import { Set4 } from '../m4/build';
import { Cast } from '../m4/cast';
import { Crowd4, type Sits } from '../m4/crowd';
import { FEI, FONG, RAIN_TALKS, YUN } from '../m4/folk';
import { P, type Paint } from '../m4/paints';
import { WU_ROLE } from '../m5-folk';
import { wuHead } from '../m5-hall';
import type { Goes } from '../plain';
import { headed, shot } from '../standing';
import { boxOf } from './carry';
import { THROWS, TOP, UP } from './lane';
import { free, parts, show } from './show';
import { hisHead } from './staged';
import './still.css';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), PI = Math.PI;
/** the screen of a film: only the goal's line is left on it (still.css) */
const quiet = (yes: boolean): void => { if (typeof document !== 'undefined') document.body.classList.toggle('mmo-quiet', yes); };
/** the coffin before the wall: its middle, along x. Under it two trestles */
export const BIER = { x: 31.9, y: TOP, z: -11.3, high: 0.52 } as const;
/** petals in rings, from the outside in: how many, how long (m) and how far they rise; half their width; the eye's size (m) and colour */
export const FLOWERS = {
  aster: { rings: [[13, 0.052, 0.012], [9, 0.036, 0.026]], wide: 0.0085, eye: 0.009, tint: 0xa89a4c },
  chrysanthemum: { rings: [[17, 0.05, 0.008], [15, 0.043, 0.022], [12, 0.033, 0.034], [8, 0.021, 0.042]], wide: 0.0075, eye: 0.004, tint: 0xd8d2a8 },
  lily: { rings: [[3, 0.078, 0.05], [3, 0.072, 0.056]], wide: 0.018, eye: 0.007, tint: 0xb07a2a },
} as const;
interface One { name: string; role: GangRole; x: number; z: number; how: Bearing }
export const MOURNERS = { yun: { role: YUN, how: 'before' }, king: { role: RAIL_KING, how: 'before' }, cook: { role: NOODLE_MAN, how: 'before' }, shek: { role: SHEK, how: 'before' }, fong: { role: FONG, how: 'before' }, fei: { role: FEI, how: 'loose' }, rain: { role: RAIN_TALKS, how: 'before' }, wu: { role: WU_ROLE, how: 'before' } } as const satisfies Record<string, { role: GangRole; how: Bearing }>;
type Who = keyof typeof MOURNERS;
/** What the owner decides. `flower`: a name from `FLOWERS`. `nearest`: who stands at the coffin itself, one to four of `MOURNERS`; the others stand a step behind them. `plays`: the last scene is played as the script has it; false: the stage stays empty */
export const ANSWERS: { flower: keyof typeof FLOWERS; nearest: readonly Who[]; plays: boolean } = { flower: 'aster', nearest: ['yun', 'king', 'cook', 'shek'], plays: false };
const AT = [[31.5, -12.45], [32.3, -10.15], [31.3, -10.1], [32.6, -12.4]] as const, STEP = [[30.4, -12.75], [29.7, -12.55], [30.3, -9.85], [29.6, -10], [28.9, -12.75], [28.8, -9.85], [28.1, -12.6]] as const;
const stands = (who: readonly Who[], at: readonly (readonly [number, number])[]): One[] => who.map((name, i) => ({ name, ...MOURNERS[name], x: at[i]![0], z: at[i]![1] }));
/** who stands at the coffin, and who a step behind it */
export const placed = (nearest: readonly Who[] = ANSWERS.nearest): { near: One[]; behind: One[] } => ({ near: stands(nearest, AT), behind: stands((Object.keys(MOURNERS) as Who[]).filter((n) => !nearest.includes(n)), STEP) });

/** a white flower on its stalk, open */
function flower(rings: readonly (readonly [number, number, number])[], w: number): { head: THREE.BufferGeometry; green: THREE.BufferGeometry } {
  const petal: number[] = [], index: number[] = []; for (const [n, long, up] of rings) for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + long * 90, c = Math.cos(a), s = Math.sin(a), k = petal.length / 3; petal.push(c * 0.006, 0.004, s * 0.006, c * long * 0.6 - s * w, up * 0.7, s * long * 0.6 + c * w, c * long * 0.6 + s * w, up * 0.7, s * long * 0.6 - c * w, c * long, up, s * long); index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const head = new THREE.BufferGeometry(); head.setAttribute('position', new THREE.Float32BufferAttribute(petal, 3)); head.setIndex(index); head.computeVertexNormals(); return { head, green: new THREE.CylinderGeometry(0.0035, 0.004, 0.34, 5).translate(0, -0.17, 0) };
}
/** the bank of them at the foot of the wall, and at its end a small bunch tied for itself */
function flowers(): THREE.Group {
  const g = new THREE.Group(), r = dice(58), kind = FLOWERS[ANSWERS.flower], { head, green } = flower(kind.rings, kind.wide), n = 1150, white = new THREE.InstancedMesh(head, new THREE.MeshStandardNodeMaterial({ color: 0xe6e3d8, roughness: 0.75, side: THREE.DoubleSide }), n), eye = new THREE.InstancedMesh(new THREE.SphereGeometry(kind.eye, 8, 6), new THREE.MeshStandardNodeMaterial({ color: kind.tint, roughness: 0.8 }), n), stalk = new THREE.InstancedMesh(green, new THREE.MeshStandardNodeMaterial({ color: 0x2f4a26, roughness: 0.8 }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const own = i >= n - 16, u = r(), v = r(); if (own) e.set((r() - 0.5) * 0.5, r() * 6, 0.7 + (r() - 0.5) * 0.5); else e.set((r() - 0.5) * 0.8, r() * 6, 0.35 + r() * 0.75); q.setFromEuler(e); m.compose(own ? new THREE.Vector3(33.75 + r() * 0.13, TOP + 0.3 + r() * 0.07, -9.78 + r() * 0.14) : new THREE.Vector3(34.86 - v * 0.95, TOP + 1.02 - v * 0.74 + r() * 0.1, -13.1 + u * 3.05), q, one.setScalar(1.15 + r() * 0.5)); for (const o of [white, eye, stalk]) o.setMatrixAt(i, m); }
  for (const o of [white, eye, stalk]) { o.castShadow = o !== eye; o.receiveShadow = true; o.frustumCulled = false; g.add(o); } const tie = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.007, 6, 14).rotateX(1), new THREE.MeshStandardNodeMaterial({ color: 0x6a5c44, roughness: 0.9 })); tie.position.set(33.78, TOP + 0.16, -9.71); g.add(tie); return g;
}
/** the coffin set down, closed, its cloth on it; two trestles; the flowers; and one lamp at its foot */
const set = once((game: Game) => {
  const g = new THREE.Group(), box = boxOf(), wood = new THREE.MeshStandardNodeMaterial({ color: 0x3a2a1c, roughness: 0.85 }), beam = (x: number, y: number, z: number, w: number, h: number, d: number): void => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); };
  box.position.set(BIER.x, TOP + BIER.high + 0.3, BIER.z); box.rotation.set(0, PI / 2, 0); g.add(box, flowers());
  for (const x of [-0.65, 0.65]) { beam(BIER.x + x, TOP + BIER.high - 0.04, BIER.z, 0.09, 0.08, 0.86); for (const z of [-0.36, 0.36]) beam(BIER.x + x, TOP + BIER.high / 2 - 0.04, BIER.z + z, 0.07, BIER.high - 0.08, 0.07); beam(BIER.x + x, TOP + 0.16, BIER.z, 0.05, 0.05, 0.7); }
  const brass = new THREE.MeshStandardNodeMaterial({ color: 0x9a6a2c, roughness: 0.35, metalness: 0.9 }), L = V(BIER.x - 1.55, TOP, BIER.z), glass = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.14, 16), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(2.4, 1.1, 0.3) })); glass.position.set(L.x, L.y + 0.095, L.z); g.add(glass); for (const y of [0.012, 0.175]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.024, 18), brass); c.position.set(L.x, L.y + y, L.z); g.add(c); }
  // (its light is one of the lane's own four, that are there from the first picture on: nobody walks under those now)
  const light = game.scene.getObjectByName(THROWS[0]) as THREE.PointLight | undefined; game.scene.add(g);
  return { lit(yes: boolean): void { g.visible = yes; if (light) { light.position.set(L.x, L.y + 0.32, L.z); light.intensity = yes ? 5 : 0; } }, off(): void { game.scene.remove(g); if (light) light.intensity = 0; } };
});
/** those who have come after him, on both sides of the way and up the steps */
const mourners = (): Sits[] => { const r = dice(611), all: Sits[] = []; for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, x = 18.6 + (i >> 1) * 0.78 + r() * 0.2, y = x > 27 ? Math.min(TOP, UP + 0.17 * Math.ceil((x - 27) / 0.45)) : UP; all.push({ at: V(x, y, -11.3 + side * (1.28 + r() * 0.35)), facing: PI / 2 - side * 0.25, pose: i % 3 ? 'listen' : 'fold', holds: [] }); } return all; };
const crowd = once((game: Game) => { const c = new Crowd4(game, mourners(), true); c.sees = V(BIER.x, TOP + 0.8, BIER.z); game.extras.add(c); return c; });
/** they are made while he still carries, and nobody sees them: made only at the coffin, they came one after another into an empty lane */
export const gathers = (game: Game): void => { crowd(game).here = 0; };

/** nobody walks through him, or over the flowers: from the lamp on, the lane is shut */
const shut = once((game: Game) => game.fight.phys.addStatic([block(BIER.x - 1.62, BIER.x + 3, TOP - 0.5, TOP + 3, BIER.z - 4, BIER.z + 4)]));
/** Step 2, "Say goodbye": he goes up through all of them to the coffin, and stands there. Nothing is asked of him; when he has stood a while, it is over */
export const wall: Beat = ({ game }) => {
  const c = Cast.in(game), scene = set(game), { hero } = game, foot = V(BIER.x - 2, TOP, BIER.z), was = game.armed, { near, behind } = placed(); let stood = 0; game.light.reset(); game.armed = false; crowd(game).here = Infinity; shut(game); scene.lit(true); game.put({ at: V(23.6, UP, BIER.z), facing: PI / 2 });
  for (const { name, role, x, z, how } of [...near, ...behind]) { const is = c.has(name), s = c.put(name, role, { x, y: TOP, z, facing: Math.atan2(BIER.x - x, BIER.z - z) }, (name === 'shek' ? { parts: { fittings: SHEK.fittings } } : {}) as object); s.bears = how; s.looks = () => V(BIER.x, TOP - 0.75, BIER.z); if (!is && typeof document !== 'undefined') { game.light.edge?.on(s.body.group); if (name === 'shek') void hisHead(s.body); if (name === 'cook') void headed(s.body, HEAD); if (name === 'wu') void wuHead(s.body); } }
  const last = { ...hero.pos }; quiet(true); const playing: Goes = {
    hands: 'walk',
    skip() { stood = 99; }, shot: { boom: 0.8, tilt: 0.06 },
    /* (by how far he comes, not by his keys: whoever leans on against the lane's end stands there too) */ tick(dt) { if (flat(hero.pos, foot) < 1.1 && flat(hero.pos, last) < 0.4 * dt) stood += dt; last.x = hero.pos.x; last.z = hero.pos.z; return stood > 9 ? 'done' : 'on'; },
    stop() { quiet(false); game.armed = was; scene.lit(false); c.clear(); },
  };
  return playing;
};

/** Step 3, the show: planks at the edge of the gap, a table, a lamp and an empty chair on them, one empty chair before them, and behind the street Kang's red door, shut */
export const SEAT = { his: V(0.42, 0, 0), mine: V(-0.42, 0, 0), stage: 0.55, door: V(0, 0, 9.6) } as const;
/** a white cloth over the back of his chair: it hangs in folds, and longer on one side */
function draped(): THREE.Mesh {
  const g = new THREE.PlaneGeometry(1, 1, 40, 30), p = g.getAttribute('position'), { x: cx, z: cz } = SEAT.his;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = 0.5 - p.getY(i), a = (u - 0.5) * 2, front = 0.46 + 0.05 * Math.sin(u * 5), back = 0.62 + 0.07 * u + 0.02 * Math.sin(u * 21), at = v * (front + back) - front; // (m from the chair's top: before it, and behind it)
    const hangs = Math.min(1, Math.abs(at) / 0.4), fold = Math.sin(u * 19 + 0.8 * Math.sin(u * 7)) * 0.6 + Math.sin(u * 33 + 1.3) * 0.4, side = at < 0 ? -1 : 1;
    p.setXYZ(i, cx + a * (0.205 + 0.022 * hangs) + 0.006 * fold * hangs, 0.965 - Math.max(0, Math.abs(at) - 0.022) - 0.006 * a * a, cz + 0.18 + side * Math.min(0.028, Math.abs(at)) + side * hangs * (0.032 + 0.021 * fold));
  }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ color: 0x7f8796, roughness: 0.95, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.name = 'the white cloth'; return m;
}
/** The city over the gap: backs of houses as every district has them (look/catalogue/backs.ts), three rows, each higher and further off in the haze */
async function across(shape: Set4['shape'], r: () => number, body: Paint): Promise<THREE.Object3D[]> {
  const kinds: readonly BackName[] = ['back-windows', 'back-concrete', 'back-windows', 'back-brick', 'back-sheets'], put: { at: [number, number, number]; what: BackName }[] = [];
  for (const [z, from, low, more, wide] of [[-36, -19.5, -5, 7, 64], [-60, -16, 5, 12, 88], [-94, -9, 18, 24, 124]] as const) for (let x = -wide - r() * 5; x < wide;) {
    const n = 2 + Math.floor(r() * 3), high = Math.max(2, Math.round((low + r() * more - from) / 3.5)), f = z - r() * 5, main = kinds[Math.floor(r() * kinds.length)]!, top = from + high * 3.5;
    shape.box([x + 0.05, -36, f - 9], [x + n * 4 - 0.05, top, f - 0.02], body); for (let i = 0; i < n; i++) { for (let k = 0; k < high; k++) put.push({ at: [x + 2 + i * 4, from + k * 3.5, f], what: r() < 0.72 ? main : kinds[Math.floor(r() * kinds.length)]! }); put.push({ at: [x + 2 + i * 4, top, f - 0.3], what: 'parapet' }); if (r() < 0.55) put.push({ at: [x + 2 + i * 4, top, f - 3 - r() * 3], what: (['tank-tower', 'shack', 'tank-box', 'tin-roof'] as const)[Math.floor(r() * 4)]! }); } x += n * 4 + (r() < 0.25 ? 1.6 : 0.1);
  }
  if (typeof document === 'undefined') return []; const backs = await openBacks(), g = new Green(); for (const { at, what } of put) g.at(at, 0, () => { backs.put(g, what, { near: 1 }); }); return [backs.mesh(g)];
}
export const noon: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, r = dice(1200), y = SEAT.stage, mark = (x: number, z: number, facing: number): Mark => ({ at: V(x, 0, z), facing });
  s.floor(-9, 9, 0, -3.2, 12, P.paving, 1.4); s.box(-9, 9, 0, 0.42, -3.2, -3, P.stone); s.box(-9.6, -9, 0, 7, -3.2, 12, P.plaster); s.box(9, 9.6, 0, 6, -3.2, 12, P.pink); s.box(-9.6, 9.6, 0, 2.2, 12, 12.6, P.stone);
  // the stage: planks on trestles, out over the edge
  for (let i = 0; i < 16; i++) { const x = -4 + i * 0.5; shape.box([x + 0.012, y - 0.05, -6.4 - 0.1 * r()], [x + 0.488, y, -2.5 + 0.12 * r()], P.planks, { bevel: 0.008 }); } s.box(-4, 4, 0, y, -6.4, -2.5, P.planks, { unseen: true, clear: true, tone: 'floor' }); for (const x of [-3.6, -1.2, 1.2, 3.6]) for (const z of [-2.7, -5.9]) shape.box([x - 0.06, -1.4, z - 0.06], [x + 0.06, y - 0.05, z + 0.06], P.wood);
  // (dark under them: no day comes up between the boards)
  shape.box([-3.98, y - 0.16, -6.3], [3.98, y - 0.07, -2.6], { scan: 'plain', tint: [0.012, 0.01, 0.008], wet: 0 });
  // on it: a table, a lamp and a chair. Nobody is there
  const chair = (x: number, b: number, z: number, way: 1 | -1): void => { shape.box([x - 0.21, b + 0.42, z - 0.21], [x + 0.21, b + 0.46, z + 0.21], P.wood, { bevel: 0.01 }); for (const u of [-0.18, 0.18]) { shape.box([x + u - 0.018, b, z - way * 0.18 - 0.018], [x + u + 0.018, b + 0.95, z - way * 0.18 + 0.018], P.wood); shape.box([x + u - 0.018, b, z + way * 0.18 - 0.018], [x + u + 0.018, b + 0.42, z + way * 0.18 + 0.018], P.wood); } for (const h of [0.66, 0.84]) shape.box([x - 0.17, b + h, z - way * 0.18 - 0.01], [x + 0.17, b + h + 0.07, z - way * 0.18 + 0.01], P.wood); };
  shape.box([-0.5, y + 0.72, -4.9], [0.5, y + 0.76, -4.3], P.wood, { bevel: 0.01 }); for (const x of [-0.44, 0.44]) for (const z of [-4.84, -4.36]) shape.box([x - 0.025, y, z - 0.025], [x + 0.025, y + 0.72, z + 0.025], P.wood); chair(0.95, y, -4.6, 1); if (ANSWERS.plays) chair(-0.95, y, -4.6, 1);
  shape.tube([[-0.12, y + 0.76, -4.6], [-0.12, y + 0.8, -4.6]], 0.06, P.brass, 14, true); if (!ANSWERS.plays) shape.tube([[-0.12, y + 0.8, -4.6], [-0.12, y + 0.95, -4.6]], 0.04, { scan: 'plain', tint: [1, 0.62, 0.28], glow: 0.8 }, 14, true); shape.lamp({ at: [-0.12, y + 1.1, -4.6], colour: [1, 0.66, 0.36], power: 9, reach: 5, kind: 'lamp' });
  // the front row: his chair, and one beside it. A white cloth lies over his
  chair(SEAT.his.x, 0, SEAT.his.z, -1); chair(SEAT.mine.x, 0, SEAT.mine.z, -1); for (const p of rows()) shape.box([p.at.x - 0.17, 0.36, p.at.z - 0.15], [p.at.x + 0.17, 0.4, p.at.z + 0.15], P.planks, { bevel: 0.01 }), [-0.13, 0.13].forEach((u) => shape.box([p.at.x + u - 0.02, 0, p.at.z - 0.12], [p.at.x + u + 0.02, 0.36, p.at.z + 0.12], P.wood));
  // his door in its frame: the house behind it is gone
  { const { z } = SEAT.door; for (const k of [-1, 1]) s.box(k > 0 ? 0.52 : -0.64, k > 0 ? 0.64 : -0.52, 0, 2.2, z - 0.09, z + 0.09, P.wood); s.box(-0.7, 0.7, 2.2, 2.34, z - 0.1, z + 0.1, P.wood); if (!ANSWERS.plays) s.box(-0.52, 0.52, 0, 2.2, z - 0.03, z + 0.03, P.red); const mat = ANSWERS.plays ? 0.98 : 0; /* (his mat lies on the street's side; as long as nobody goes there, on this one) */ shape.box([-0.5, 0, z - 0.8 + mat], [0.5, 0.02, z - 0.12 + mat], { scan: 'plain', tint: [0.2, 0.15, 0.1], wet: 0 }); if (!ANSWERS.plays) shape.tube([[0.4, 1.02, z - 0.03], [0.4, 1.02, z - 0.08]], 0.025, P.brass, 10, true); }
  const worn = (p: Paint, k: number): Paint => { const [a, b, c] = p.tint ?? [1, 1, 1]; return { ...p, tint: [a * k, b * k, c * k * 0.97], grime: 0.9 }; };
  shape.box([-190, -37, -230], [190, -36, 130], worn(P.stone, 0.4));
  // (down in the gap, roofs under roofs)
  for (let i = 0; i < 44; i++) { const x = -48 + r() * 96, z = -13 - r() * 21, h = -24 + r() * 9, w = 2 + r() * 3; shape.box([x - w, -36, z - w], [x + w, h, z + w], worn(i % 2 ? P.cast : P.plaster, 0.5)); shape.box([x - w - 0.3, h, z - w - 0.3], [x + w + 0.3, h + 0.25, z + w + 0.3], i % 3 ? P.roof : P.tiles); }
  const far = await across(shape, r, worn(P.cast, 0.45));
  return { look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, things: [draped(), ...far, ...(ANSWERS.plays ? parts(SEAT.stage) : [])], wet: 0.01, lights: { clock: 15.2, bearing: 215, open: 14 }, marks: { start: mark(-3.4, 1.2, PI), seat: mark(SEAT.mine.x, 0.75, PI) }, box: { min: V(-9, -0.5, -7), max: V(9, 3, 12) } };
};
/** the street, on its own stools, behind the two chairs */
function rows(): Sits[] { const r = dice(77), all: Sits[] = []; for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.92 + (row % 2) * 0.4; if (ANSWERS.plays ? !free(x) : row === 0 && Math.abs(x) < 0.5) continue; all.push({ at: V(x + r() * 0.1, 0, 1.7 + row * 1.25 + r() * 0.12), facing: PI, seat: 0.4, holds: [], child: (row * 9 + i) % 13 === 6 }); } return all; }
const street = once((game: Game) => { const c = new Crowd4(game, rows(), true); c.sees = V(0, 1.6, -4.6); game.extras.add(c); return c; });
/** The haze over the gap takes a warm colour: the hour's own is blue. Whenever the light has set its own again, it is warmed anew */
const warms = (game: Game): (() => void) => {
  let mine = -1; return () => { const c = (game as unknown as { view?: { light?: { air?: { haze: { sky: { value: THREE.Color } } | null } } } }).view?.light?.air?.haze?.sky.value; if (!c || c.r === mine) return; const l = (c.r + c.g + c.b) / 3; c.setRGB(l * 1.13, l * 1.0, l * 0.85); mine = c.r; };
};
/** "Sit down": beside the empty chair. The stage stays empty, and nobody says anything */
export const sit: Beat = (o) => {
  const { game } = o, { hero } = game, was = game.armed; let sat = 0; game.light.reset(); game.armed = false; street(game); game.put('start'); const warm = warms(game);
  const c = Cast.in(game); for (const [name, role, x] of [['yun', YUN, -1.7], ['fong', FONG, 1.6], ['fei', FEI, 2.5]] as const) { const s = c.put(name, role, { x, y: 0, z: 0.55, facing: PI }); s.st.mode = 'sit'; s.st.seat = 0.44; s.looks = () => V(0, 0.4, -4.6); }
  quiet(true); if (ANSWERS.plays) { const on = show(o, street(game), { mine: SEAT.mine, stage: SEAT.stage }, () => { quiet(false); game.armed = was; c.clear(); }), tick = on.tick.bind(on); return Object.assign(on, { tick: (dt: number) => { warm(); return tick(dt); } }); }
  const playing: Goes = {
    get hands() { return sat ? 'none' as const : 'walk' as const; }, skip() { sat = 99; },
    use: () => (!sat && flat(hero.pos, SEAT.mine) < 1.7 ? { at: SEAT.mine, word: 'Sit down', press: () => { sat = 0.01; game.sound('step_wood', SEAT.mine); } } : null),
    body: () => (sat ? { pos: V(SEAT.mine.x, 0, SEAT.mine.z + 0.02), facing: PI, vel: V(0, 0, 0), grounded: true, mode: 'sit', seat: 0.46, armed: false } : null),
    lens: () => { if (!sat) return null; const k = Math.min(1, sat / 11), e = k * k * (3 - 2 * k); return shot(V(0.05, 1.5 + 0.1 * e, 2.5 - 0.5 * e), V(0.05, 1.05, -4.6), game.camera.aspect < 1 ? 45 : 40, game.camera.aspect); },
    tick(dt) { warm(); if (sat) sat += dt; return sat > 11 ? 'done' : 'on'; }, stop() { quiet(false); game.armed = was; c.clear(); },
  };
  return playing;
};
