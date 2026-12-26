// The outside of a rich tower, an hour before light, in the cloud (missions/m16-m20.md, M17, 1): a ledge along dark glass, wet and grey. Marksmen stand on the corners of
// the gardens, and their red lines hang in the mist. Whoever stands in one is shot at; between the broad stone ribs nobody finds him. Then a lit window, and music.
// Its own metres: he goes to -z, the glass is at +x, and at -x there is nothing.
import * as THREE from 'three/webgpu';
import { abs, float, mx_noise_float, normalView, positionWorld, smoothstep, uniform, vec3 } from 'three/tsl';
import type { Beat, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import { playing } from './ballroom';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), PI = Math.PI;
/** the ledge: how wide (from the glass at 0 to the edge), from where to where; the ribs, how far they stand out; the window at its end */
export const LEDGE = { edge: -2.1, from: 2.5, to: -39, ribs: [-4, -11, -18, -25, -32], out: 1.05, deep: 0.55, window: V(-0.3, 0, -37.2) } as const;
/** the lines: which stretch each of them combs, how long it takes there and back (s); how near is in it (m), how long until the shot (s), and what one costs (of his health) */
export const LINES = { all: [{ z: [-5, -10.2], secs: 5.2, from: V(-34, 9, -4) }, { z: [-12, -17.2], secs: 4.6, from: V(-38, 12, -20) }, { z: [-19, -24.2], secs: 5.6, from: V(-33, 8, -28) }, { z: [-26, -31.2], secs: 4.2, from: V(-36, 11, -38) }], near: 0.75, sees: 0.32, costs: 0.14, /** no line sees him for so long after a hit: time to read where he is safe, and to get there (s) */ rest: 3, /** after a hit the screen says so long where he is safe (s) */ told: 6 } as const;
/** where a line lies on the ledge at this time (s): it goes there and back, and rests a little at either end behind a rib */
export function lineAt(i: number, t: number): number { const { z, secs } = LINES.all[i]!, u = 0.5 - 0.5 * Math.cos((t / secs) * PI * 2), k = Math.min(1, Math.max(0, u * 1.24 - 0.12)); return z[0] + (z[1] - z[0]) * k; }
/** behind a rib or against the glass beside it: they don't see him there */
export const hidden = (p: Vec): boolean => LEDGE.ribs.some((z) => Math.abs(p.z - z) < 0.95 && p.x > -LEDGE.out - 0.35);
export const CLOUD = { hot: [0, 0, 0, 0], t: 0 };

const mark = (z: number, x = -1.2): Mark => ({ at: V(x, 0.05, z), facing: PI });
export const LEDGE_MARKS: Readonly<Record<string, Mark>> = { start: mark(1), window: mark(LEDGE.window.z + 1.4) };
/** The whole of it is in the cloud: nothing of the city is seen from there. `s`: where it is drawn and what is solid of it */
export const ledge = (s: Set4): { things: readonly THREE.Object3D[]; draw(dt: number): void } => {
  const { shape } = s, { edge, from, to, ribs, out, deep, window: w } = LEDGE, STONE: Paint = { scan: 'concrete-cast', tint: [0.62, 0.6, 0.54], wet: 1, grime: 0.5 }, GLASS: Paint = { scan: 'plain', tint: [0.012, 0.018, 0.022], wet: 1 }, GOLD: Paint = { scan: 'plain', tint: [0.42, 0.29, 0.1], metal: 1, wet: 0.7 }; CLOUD.t = 0;
  s.floor(edge, 0.2, 0, to, from, STONE, 0.7, { wet: true }); shape.box([edge - 0.06, -0.25, to], [edge + 0.16, 0.1, from], STONE, { bevel: 0.03 }); s.box(edge - 0.2, edge, 0, 4, to, from, GLASS, { unseen: true, clear: true }); s.box(edge, 0.2, 0, 4, from, from + 0.2, STONE); s.box(edge, 0.2, 0, 4, to - 0.2, to, STONE);
  // the glass in its gold bars, three storeys of it, and the ribs
  s.box(0, 0.4, 0, 12, to, from, GLASS); for (let z = from; z > to; z -= 1.75) if (Math.abs(z - w.z) > 1.4) shape.box([-0.05, 0, z - 0.035], [0.02, 12, z + 0.035], GOLD); for (const y of [0.3, 3.3, 6.6, 9.9]) shape.box([-0.06, y, to], [0.02, y + 0.09, from], GOLD);
  for (const z of ribs) { s.box(-out, 0.1, 0, 14, z - deep, z + deep, STONE, { bevel: 0.05 }); shape.box([-out - 0.06, 0, z - deep - 0.06], [0.1, 0.4, z + deep + 0.06], STONE, { bevel: 0.03 }); }
  // the kitchen's window: the only light there is
  shape.box([-0.09, 0, w.z - 1.1], [0.01, 2.6, w.z + 1.1], { scan: 'plain', tint: [1, 0.66, 0.3], glow: 0.45 }); for (const z of [-1.12, 0, 1.12]) shape.box([-0.13, 0, w.z + z - 0.05], [0, 2.65, w.z + z + 0.05], P.wood); shape.lamp({ at: [-1, 1.9, w.z], colour: [1, 0.68, 0.36], power: 42, reach: 11, kind: 'lamp' }); for (const z of [-1, -7.5, -14.5, -21.5, -28.5]) s.lamp([-0.12, 3.05, z], [0.7, 0.85, 1], 15, 9);
  // the cloud: soft sheets that drift by, and the four lines in it
  const time = uniform(0), mist = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, color: 0x2b3036 }), n = mx_noise_float(vec3(positionWorld.x.mul(0.11).add(time.mul(0.12)), positionWorld.y.mul(0.16), positionWorld.z.mul(0.09).sub(time.mul(0.2)))); mist.opacityNode = smoothstep(-0.55, 0.7, n).mul(0.34);
  const things: THREE.Object3D[] = []; for (const [i, x] of [-3.2, -6, -10, -16, -26].entries()) { const m = new THREE.Mesh(new THREE.PlaneGeometry(110, 60).rotateY(PI / 2), mist); m.position.set(x, 2, -18); m.renderOrder = 5 - i; m.frustumCulled = false; m.name = 'cloud'; things.push(m); }
  const beams = LINES.all.map((l) => { const hot = uniform(0), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xff2a14, side: THREE.DoubleSide }); m.opacityNode = abs(normalView.z).pow(1.5).mul(float(0.32).add(hot)); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 8, 1, true).translate(0, 0.5, 0).rotateX(PI / 2), m); b.position.set(l.from.x, l.from.y, l.from.z); b.frustumCulled = false; b.renderOrder = 9; b.name = 'a red line'; things.push(b); return { b, hot }; });
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(9, 0.7, 0.35) }), LINES.all.length), m4 = new THREE.Matrix4(), to3 = new THREE.Vector3(), way = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1); dots.frustumCulled = false; dots.name = 'where they rest'; things.push(dots); let t = 0;
  return {
    things,
    draw(dt) { t += dt; time.value = t; LINES.all.forEach((l, i) => { const at = to3.set(-0.55, 0.9, lineAt(i, CLOUD.t)), { b, hot } = beams[i]!; b.quaternion.setFromUnitVectors(Z, way.copy(at).sub(b.position).normalize()); b.scale.set(1, 1, b.position.distanceTo(at)); (hot as unknown as { value: number }).value = CLOUD.hot[i]! * 1.6; dots.setMatrixAt(i, m4.makeTranslation(at.x, at.y, at.z)); }); dots.instanceMatrix.needsUpdate = true; },
  };
};
/** Up through the cloud: from rib to rib, past four red lines, to a lit window */
export const cloud: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('start'); const { hero, fight } = game, end = LEDGE.window; let left = false, rest = 0, /** s that the screen still says where they don't see him */ told = 0; const band = playing(game, 1); CLOUD.hot.fill(0);
  /** (whoever only walks is shielded in every beat, pages/one/game.ts: the shots struck him here and took nothing. Off with it for the shot, and for nothing else) */
  const shoots = (): void => { const was = fight.shield; fight.shield = false; try { fight.fighter.scathe('a shot out of the cloud', LINES.costs, { x: 1, y: 0, z: 0 }, 2, 'flinch'); } finally { fight.shield = was; } };
  const there = (): boolean => Math.hypot(hero.pos.x - end.x, hero.pos.z - end.z) < 1.7;
  return {
    hands: 'walk', to: end, /** s that the red lines have swept: for whoever plays it by keys (tests/one/m17-hands.ts) */ get swept() { return CLOUD.t; }, /** (nothing else says that the stone between the panes hides him. Not at the window: the advice took the place of "Climb in", and on glass that is the only button) */ get prompt() { return told > 0 && !there() ? { press: 'walk' as const, text: 'Keep behind the stone' } : null; }, skip() { left = true; }, use: () => (there() ? { at: { ...end, y: 1.3 }, word: 'Climb in', press() { left = true; game.sound('grille', end); } } : null),
    tick(dt: number) {
      CLOUD.t += dt; rest -= dt; told -= dt; if (hero.pos.z < -14) band.tick(dt, Math.max(0.55, Math.min(1, 0.55 + (hero.pos.z - end.z) / 40)));
      LINES.all.forEach((_, i) => { const on = rest <= 0 && !hidden(hero.pos) && Math.abs(hero.pos.z - lineAt(i, CLOUD.t)) < LINES.near; CLOUD.hot[i] = Math.max(0, Math.min(1, CLOUD.hot[i]! + (on ? dt / LINES.sees : -dt * 3))); if (CLOUD.hot[i]! >= 1) { CLOUD.hot[i] = 0; rest = LINES.rest; told = LINES.told; game.sound('hit_metal', hero.pos); if (!hero.dead) shoots(); } });
      return fight.fighter.down || !fight.fighter.alive ? 'lost' : left ? 'done' : 'on';
    },
    stop() { CLOUD.hot.fill(0); band.stop(); },
  } as unknown as Playing;
};
