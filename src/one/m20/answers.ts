// Cutscene C12, the city answers (missions/m16-m20.md, M20): forty seconds, seven pictures, no words but the enamel on a wall. The lever is in its catch, and in the first six pictures
// twenty minutes go by.
//
//   1  4 s  the paper: the pen climbs, out of the stain and straight on up
//   2  6 s  straight down from the roof. Black, and one street, no wider than a thread. The cheer takes a second and a half to come up
//   3  5 s  three fingers on a row of handles, one for every street, under two signs in Foreman Wu's mother's writing. The first is down already
//   4  6 s  the riverside: the flood doors go up, the wind comes in, a line of washing lifts, lamp after lamp, and again upside down in the water. A kettle
//   5  5 s  one red sign flickers and holds. On the wall under it the meter's wheel has stopped, and the light is still on
//   6  9 s  her sash goes round the lever: he ties it and the light crosses the roof to her; or it comes up a stair past nine students, and over her, going down; or she ties it, with both hands
//   7  5 s  from high up. All of it is lit. In the next city one window goes dark, and then another
//
// The third to the fifth are three small places of their own, hung in the dark before the tower (`PLACES`, in the roof's metres): nothing is loaded for them.
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import lines from '../../../story/lines/m20.json';
import type { Vec } from '../../core/hook';
import { clamp, lerp } from '../../core/rng';
import type { HeroState } from '../../hero/state';
import type { Paint, Shape } from '../../look/parts/shape';
import { once } from '../m2/talks';
import { WU_ROLE } from '../m5-folk';
import { wuHead } from '../m5-hall';
import { ROOF, roofOf } from '../roof/roof';
import { shot, Standing } from '../standing';
import { AT, hand, stands } from './both-hands';
import { leaves, LIES, SHE, zhen, type Chose } from './end';
import { LATCH as DOWN } from '../roof/pull';
import { his, pen, PULL } from './lever';
import { STAIR } from './stairs';
import { nine } from './students';
import { topOf, type Answers, type Top } from './up';
import { STAIRS, TOP } from './where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), EAST = Math.PI / 2, PI = Math.PI, ease = (k: number): number => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
/** when each picture ends (s) */ export const C12 = { ends: [4, 10, 15, 21, 26, 35, 40], /** the cheer comes so long after the street (s) */ cheer: 1.5, /** the second handle, and the third (s) */ pulls: [1.1, 3.7] as const } as const;
export const pictureAt = (t: number): { n: number; k: number } => { const n = Math.min(C12.ends.length - 1, C12.ends.filter((e) => e <= t).length); return { n: n + 1, k: t - (n ? C12.ends[n - 1]! : 0) }; };
/** where the three lie, in the roof's metres: over the drop to the north, each with its back to the city */ export const PLACES: Readonly<Record<Answers, Vec>> = { handles: V(-17, -5, -38), quay: V(0, -5, -42), market: V(17, -5, -38) };
const said = (id: string): string => (lines.scenes.find((s) => s.id === 'city-answers')!.lines.find((l) => 'id' in l && l.id === id) as { han: string }).han;

const WALL: Paint = { scan: 'concrete-plain', tint: [0.5, 0.47, 0.41], wet: 0.15, grime: 0.6 }, TILE: Paint = { scan: 'tile-white', tint: [0.75, 0.8, 0.72], wet: 0.25, grime: 0.5 }, IRON: Paint = { scan: 'plain', tint: [0.13, 0.13, 0.13], metal: 0.7, wet: 0.35, grime: 0.4 }, WOOD: Paint = { scan: 'wood-planks', tint: [0.4, 0.28, 0.18], wet: 0.2, grime: 0.5 };
/** x of a handle on its wall */ export const HANDLES = 9; const handleX = (i: number): number => -1.76 + i * 0.44, AXLE = 1.02, LONG = 0.42;
/** the walls and floors of the three, from the middle of each */
export const drawn: Readonly<Record<Answers, (s: Shape) => void>> = {
  handles(s) { s.box([-4, -0.1, -0.2], [4, 0, 4], WALL); s.box([-4, 0, -0.2], [4, 3.6, 0], TILE); s.box([-2.15, 0.86, 0], [2.15, 1.18, 0.1], IRON, { bevel: 0.02 }); for (let i = 0; i < HANDLES; i++) { const x = handleX(i); s.box([x - 0.05, 0.7, 0.02], [x + 0.05, 1.34, 0.08], IRON); s.tube([[x, 1.34, 0.05], [x, 3.6, 0.05]], 0.022, IRON, 8); } },
  quay(s) {
    s.box([-13, -0.9, -3.4], [13, 0, 1], WALL); s.box([-13, 0, -3.7], [13, 6.5, -3.4], WALL); for (const x of [-11.3, -7.55, -3.8, -0.05, 3.7, 7.45, 11.2]) s.box([x - 0.14, 0, 0.8], [x + 0.14, 6.6, 1.05], IRON); s.box([-13, 3.25, 0.82], [13, 3.4, 1.03], IRON);
    /* a step upstairs, with a rail and a door; and doors below */ s.box([1.2, 2.9, -3.4], [4.6, 3.05, -1.9], WOOD); for (let x = 1.25; x < 4.7; x += 0.55) s.tube([[x, 3.05, -1.93], [x, 3.85, -1.93]], 0.016, IRON, 6); s.tube([[1.2, 3.85, -1.93], [4.6, 3.85, -1.93]], 0.022, IRON, 6); for (const [x, y] of [[-9, 0], [-5.4, 0], [-1.6, 0], [2.4, 3.05], [6.2, 0], [9.6, 0]] as const) s.box([x - 0.5, y, -3.42], [x + 0.5, y + 2.1, -3.34], WOOD, { bevel: 0.01 });
    s.tube([[-6.8, 2.5, -1.2], [-3, 2.32, -1.15], [0.8, 2.5, -1.1]], 0.008, IRON, 5); for (const x of [-6.8, 0.8]) s.tube([[x, 0, -1.15], [x, 2.6, -1.15]], 0.035, IRON, 8);
  },
  market(s) { s.box([-3.4, -2, -0.25], [3.4, 4.2, 0], WALL); s.box([-0.95, 0.9, 0], [0.95, 2.75, 0.12], IRON, { bevel: 0.03 }); s.box([-0.3, -0.62, 0], [0.3, 0.16, 0.16], IRON, { bevel: 0.02 }); s.tube([[0, 0.16, 0.08], [0, 0.9, 0.08]], 0.02, IRON, 8); s.tube([[-0.18, -0.62, 0.08], [-0.18, -2, 0.08]], 0.02, IRON, 8); },
};
/** the lamps of each, in its own metres */
const LAMPS: Readonly<Record<Answers, readonly (readonly [number, number, number])[]>> = { handles: [[0.6, 2.9, 1.7]], quay: [[-7.8, 2.4, -0.9], [-3.4, 2.4, -0.9], [1, 2.4, -0.9], [5.4, 2.4, -0.9]], market: [[0, 1.9, 1.1], [0, -0.1, 0.9]] };
const BULBS = [-9.8, -7.8, -5.6, -3.4, -1.2, 1, 3.2, 5.4, 7.6, 9.8] as const, WATER = -0.75;

/** an enamel plate with one line of ink, as somebody's mother wrote it; or a sign that burns */
function plate(text: string, w: number, h: number, ground: string, ink: string): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardNodeMaterial> {
  const c = document.createElement('canvas'), W = 768, H = Math.round((W * h) / w); c.width = W; c.height = H; const g = c.getContext('2d')!; g.fillStyle = ground; g.fillRect(0, 0, W, H); g.strokeStyle = g.fillStyle = ink; g.lineWidth = 12; g.strokeRect(16, 16, W - 32, H - 32); g.textAlign = 'center'; g.textBaseline = 'middle'; let size = H * 0.66; const font = (): void => { g.font = `600 ${size}px "Kaiti TC","BiauKai","STKaiti","PingFang TC","Noto Sans TC",serif`; }; font(); const is = g.measureText(text).width; if (is > W - 90) { size *= (W - 90) / is; font(); } g.fillText(text, W / 2, H / 2 + size * 0.04);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardNodeMaterial({ map, roughness: 0.4 }));
}
const plain = (color: number, roughness = 0.8, metalness = 0): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness, metalness });
const glows = (r: number, g: number, b: number): { mat: THREE.MeshBasicNodeMaterial; set(k: number): void } => { const mat = new THREE.MeshBasicNodeMaterial({ color: 0, fog: false }); return { mat, set(k) { mat.color.setRGB(r * k, g * k, b * k); } }; };

/** the lever as it lies in its catch: how far over (rad), the place on its iron where the sash goes round, and whoever ties it stands on the lever's south side */
const LEANS = ROOF.lever.down + (ROOF.lever.catch - ROOF.lever.down) * (DOWN - 1), KNOT = V(ROOF.lever.x - Math.sin(LEANS) * 0.62, ROOF.lever.y + Math.cos(LEANS) * 0.62, ROOF.lever.z), TIES = V(KNOT.x - 0.04, 0, KNOT.z + 0.52);
/** two hands at the knot, one over the other and back */ const knots = (w: number): Pick<NonNullable<HeroState['contact']>, 'left' | 'right' | 'lean'> => ({ left: hand(V(KNOT.x - 0.08, KNOT.y + 0.05 + w, KNOT.z + 0.09)), right: hand(V(KNOT.x + 0.08, KNOT.y + 0.05 - w, KNOT.z + 0.09)), lean: 0.6 });
/** All that moves in them. Made once, with the roof, so that nothing comes new in a film */
export const film = once((game: Game) => {
  const root = (which: Answers): THREE.Group => { const g = new THREE.Group(), p = PLACES[which]; g.position.set(p.x, p.y, p.z); g.visible = false; g.name = `the city answers: ${which}`; game.scene.add(g); return g; }, all = { handles: root('handles'), quay: root('quay'), market: root('market') };
  // ---- the handles, and who pulls them
  const red = plain(0x7a1a10, 0.45), steel = plain(0x4a4a4c, 0.4, 0.8), handles = Array.from({ length: HANDLES }, (_, i) => { const g = new THREE.Group(), bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, LONG, 10).translate(0, LONG / 2, 0), steel), knob = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.15, 12).rotateZ(PI / 2).translate(0, LONG, 0), red); g.add(bar, knob); g.position.set(handleX(i), AXLE, 0.12); all.handles.add(g); return g; });
  const signs = [plate(said('first'), 0.62, 0.28, '#e9e6d6', '#1d3a68'), plate(said('second'), 1.1, 0.28, '#e9e6d6', '#1d3a68')]; signs[0]!.position.set(-1.35, 1.78, 0.085); signs[1]!.position.set(-0.05, 1.78, 0.085); all.handles.add(...signs); const wu = new Standing(all.handles, WU_ROLE, { x: handleX(1) - 0.1, z: 0.72, facing: PI }); void wuHead(wu.body); wu.hide(true); game.extras.add(wu);
  // ---- the quay: five doors, the washing, ten bulbs and each of them again in the water
  const doors = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.15, 0.08), plain(0x3c4a4a, 0.55, 0.6)); m.position.set(-9.42 + i * 3.75, 1.58, 0.92); m.castShadow = true; for (let r = -1; r <= 1; r++) { const b = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.08, 0.05), plain(0x2b3434, 0.6, 0.6)); b.position.set(0, r, 0.06); m.add(b); } all.quay.add(m); return m; });
  const cloths = [0x9a3a2a, 0xc9c0a8, 0x35566a, 0xb98a3a, 0x6a7a5a, 0xc9c0a8, 0x7a3a52].map((c, i) => { const h = 0.75 + 0.3 * ((i * 7) % 3) / 2, g = new THREE.PlaneGeometry(0.72, h, 6, 10).translate(0, -h / 2, 0), m = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ color: c, roughness: 0.95, side: THREE.DoubleSide })); m.position.set(-6.2 + i * 1.02, 2.38, -1.14); m.castShadow = true; m.userData.rest = Float32Array.from(g.getAttribute('position').array as Float32Array); all.quay.add(m); return m; });
  const bulbs = BULBS.map((x) => { const up = glows(3.4, 1.9, 0.75), low = glows(0.8, 0.42, 0.15), m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), up.mat), w = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 4.6).rotateX(-PI / 2), low.mat); low.mat.transparent = true; low.mat.blending = THREE.AdditiveBlending; low.mat.depthWrite = false; m.position.set(x, 2.55, -0.9); w.position.set(x, WATER + 0.02, 4.6); all.quay.add(m, w); return { up, low, w }; });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(60, 26).rotateX(-PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x070b0d, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.82 })); river.position.set(0, WATER, 14); all.quay.add(river); const kettle = new THREE.Group(), pot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 10), plain(0xb0b4b0, 0.25, 0.9)), light = glows(4, 0.5, 0.2), dot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), light.mat); pot.scale.y = 0.85; dot.position.set(0, -0.07, 0.115); kettle.add(pot, dot); kettle.position.set(3.6, 3.17, -2.15); all.quay.add(kettle);
  // ---- the sign over the market, and the meter under it
  const sign = plate(said('market'), 1.5, 1.5, '#120504', '#ffffff'); sign.position.set(0, 1.82, 0.14); const burn = new THREE.MeshBasicNodeMaterial({ map: sign.material.map, fog: false }); sign.material = burn as never; all.market.add(sign); const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.3), plain(0xcfd2c4, 0.5)), wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.012, 40), plain(0xb9bcb8, 0.3, 0.9)), stripe = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.014, 0.05), new THREE.MeshBasicNodeMaterial({ color: 0xb01808 })); pane.position.set(0, -0.02, 0.165); wheel.position.set(0, -0.32, 0.16); stripe.position.set(0, 0, 0.155); wheel.add(stripe); all.market.add(pane, wheel);
  // ---- her sash, round the iron: three turns and two ends
  const cloth = new THREE.MeshStandardNodeMaterial({ color: 0x7a1424, roughness: 0.9, side: THREE.DoubleSide }), sash = new THREE.Group(), coil = new THREE.Group(), turns = [0, 1, 2, 3].map((i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.02, 8, 20), cloth); r.rotation.x = PI / 2 + 0.14 * (i - 1.5); r.position.y = 0.034 * (i - 1.5); coil.add(r); return r; }); coil.rotation.z = LEANS; sash.add(coil); const ends = [-1, 1].map((e) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.42, 1, 8).translate(0, -0.21, 0), cloth); m.position.set(-0.05, -0.02, 0.03 * e); m.rotation.set(0.1 * e, EAST, 0.22 * e); sash.add(m); return m; }); sash.visible = false; sash.name = 'her sash'; game.scene.add(sash);
  // ---- the first street, seen from the roof: a thread. (What stands over it is dark, and hides none of it)
  const lamp1 = glows(3, 1.9, 0.9), THREAD = 46, thread = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.1, 2.1).rotateX(-PI / 2), lamp1.mat, THREAD), at1 = new THREE.Matrix4(); lamp1.mat.depthTest = false; lamp1.mat.transparent = true; lamp1.set(1); for (let i = 0; i < THREAD; i++) { const u = i / (THREAD - 1) - 0.5; thread.setMatrixAt(i, at1.makeTranslation(-2 + u * 74 + 2.2 * Math.sin(i * 2.4), -300, -118 + 9 * Math.sin(u * 5) + 1.6 * Math.sin(i * 5.1))); } thread.frustumCulled = false; thread.visible = false; thread.renderOrder = 9; thread.name = 'the first street'; game.scene.add(thread);
  // ---- the next city, up the river, at the very edge of what there is: rows of small windows, and two of them go
  const N = 520, next = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.9), new THREE.MeshBasicNodeMaterial({ color: 0xffffff, fog: false, side: THREE.DoubleSide }), N), m4 = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -TOP.out, 0)); for (let i = 0; i < N; i++) { const r = (k: number): number => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, house = Math.floor(r(1) * 22), p = TOP.from(V(-150 + house * 13 + Math.floor(r(2) * 3) * 3.2, 404 + Math.floor(r(3) * (8 + (house * 5) % 11)) * 3.6, -246)); m4.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(1, 1, 1)); next.setMatrixAt(i, m4); next.setColorAt(i, c.setRGB(1.5, 0.85 + 0.3 * r(4), 0.4 + 0.3 * r(5)).multiplyScalar(0.5 + 0.6 * r(6))); } next.frustumCulled = false; next.visible = false; next.name = 'the next city'; game.scene.add(next);
  /** the first ones go: whichever lie near the middle of the picture */ const goes = Array.from({ length: N }, (_, i) => i).sort((a, b) => { const d = (i: number): number => { next.getMatrixAt(i, m4); const p = TOP.to(m4.elements[12]!, m4.elements[13]!, m4.elements[14]!); return Math.hypot(p.x - NEXT.x, p.y - NEXT.y); }; return d(a) - d(b); }).slice(0, 12);
  for (const o of [...Object.values(all), sash]) o.traverse((x) => { x.frustumCulled = false; });
  return {
    all, wu, sash, next, /** the first street that is lit, so far along it, 0 to 1 */ street(k: number): void { thread.visible = k > 0; thread.count = Math.max(1, Math.ceil(k * THREAD)); }, shows(which: Answers | null): void { for (const [k, g] of Object.entries(all)) g.visible = k === which; wu.hide(which !== 'handles'); },
    pulls(i: number, k: number): Vec { /* (upright like the others, before it is pulled: leaning back it was in the wall, and he took hold of nothing) */ const a = lerp(0, 1.75, k), h = handles[i]!; h.rotation.x = a; return V(h.position.x, AXLE + Math.cos(a) * LONG, 0.12 + Math.sin(a) * LONG); },
    lifts(k: number, t: number): void { for (const [i, d] of doors.entries()) d.position.y = 1.58 + 3.25 * ease(k * 1.25 - i * 0.05); const w = ease((k - 0.45) * 2.2); for (const [i, m] of cloths.entries()) { const p = m.geometry.getAttribute('position') as THREE.BufferAttribute, rest = m.userData.rest as Float32Array; for (let j = 0; j < p.count; j++) { const y = rest[j * 3 + 1]!, d = -y; p.setXYZ(j, rest[j * 3]! + 0.05 * w * d * Math.sin(t * 3 + i), y * (1 - 0.42 * w * d), -d * w * (0.75 + 0.22 * Math.sin(t * 4.2 - d * 5 + i * 1.3))); } p.needsUpdate = true; m.geometry.computeVertexNormals(); } },
    lamp(i: number, k: number): void { const b = bulbs[i]!; b.up.set(k); b.low.set(k); b.w.scale.x = 0.9 + 0.3 * Math.sin(i * 2.1 + k * 9); }, kettle: (on: boolean): void => { light.set(on ? 1 : 0); },
    burns(k: number): void { burn.color.setRGB(0.03 + 3.4 * k, 0.02 + 0.32 * k, 0.02 + 0.14 * k); }, wheel(a: number): void { wheel.rotation.y = a; },
    ties(k: number, at: Vec): void { sash.visible = k > 0; sash.position.set(at.x, at.y, at.z); turns.forEach((r, i) => { r.scale.setScalar(clamp(k * 4 - i, 0.001, 1)); }); ends.forEach((e) => { e.scale.y = clamp(k * 4 - 3, 0.001, 1); }); },
    away(n: number): void { goes.forEach((i, j) => { if (j < n) next.setColorAt(i, c.setRGB(0.01, 0.012, 0.018)); }); next.instanceColor!.needsUpdate = true; },
  };
});
/** what the last picture looks at out there, in the city's metres */ const NEXT = V(-8, 424, -246);
type Lamps = NonNullable<Top['lends']>;
const lampsOf = (which: Answers, k: (i: number) => number, colour: readonly [number, number, number], power: number): Lamps => LAMPS[which].map(([x, y, z], i) => { const p = PLACES[which]; return { at: V(p.x + x, p.y + y, p.z + z), colour, power: power * k(i) }; });

/** the stair of the way up, seen from the roof's metres; where the nine sit on it, and where she is on her way down */
const onStair = (x: number, y: number, z: number): Vec => TOP.from(STAIRS.to(x, y, z)), FLIGHT = STAIR.second.z1, treads = (i: number): Vec => V(0, STAIR.second.y + i * 0.17, FLIGHT - i * 0.3);
const SITS = [[13, -1.1], [12, 1.15], [10, -1.2], [9, 1], [8, -1.05], [6, 1.2], [5, -1.15], [3, 1.1], [2, -1.2]] as const;

export const answersOf = (chosen: () => Chose): Beat => ({ game }) => {
  const which = chosen(), shared = which === 'hand', roof = roofOf(game), top = topOf(game.id), f = film(game), line = pen(game), heard = new Set<string>(), was = game.armed; let t = 0, out = false; game.light.reset(); game.armed = false; line.away(); f.next.visible = false; roof.lever(DOWN); game.put({ at: { ...AT, y: 0.02 }, facing: EAST });
  const first = (n: string, does: () => void): void => { if (!heard.has(n)) { heard.add(n); does(); } }, stairs = (yes: boolean): void => { top.stairs?.(yes); };
  const students = (yes: boolean): void => { if (typeof document === 'undefined') return; const s = stairGame.get(game); if (!s) return; nine(s).forEach((one, i) => { one.hide(!yes); if (!yes) { one.st.mode = 'move'; one.st.seat = undefined; return; } const [n, x] = SITS[i]!, p = treads(n); one.put(x, p.z + 0.12, 0); one.pos.y = p.y - 0.17; one.st.mode = 'sit'; one.st.seat = 0.34; one.looks = null; }); };
  let at = 0; const cut = (n: number): void => { // (once for every new picture)
    f.shows(n === 3 ? 'handles' : n === 4 ? 'quay' : n === 5 ? 'market' : null); top.answers?.(n === 3 ? 'handles' : n === 4 ? 'quay' : n === 5 ? 'market' : null); const on = n === 6 && which === 'turn'; if (!on) { stairs(false); students(false); } f.next.visible = n === 7; if (n !== 6) top.lends = null; if (n === 7) top.dawn = 1;
  };
  const step = (): void => {
    const { n, k } = pictureAt(t); if (n !== at) { at = n; cut(n); }
    if (n === 1) line.draws(lerp(0.16, 1, ease(k / 4.4))); f.street(n === 2 ? ease((k - 0.6) / 1.2) : 0); if (n === 2) { top.dawn = 0.02 + 0.06 * ease((k - 2) / 4); if (k > C12.cheer) first('cheer', () => { game.sound('crowd', V(0, -30, -20)); }); }
    if (n === 3) { top.dawn = 0.12; f.pulls(0, 1); const [a, b] = C12.pulls, p = f.pulls(1, ease((k - a) / 0.5)), q = f.pulls(2, ease((k - b) / 0.5)), on = k < 2.9 ? p : q, x = lerp(handleX(1), handleX(2), ease((k - 2.6) / 0.8)); f.wu.pos.x = x - 0.02; f.wu.st.contact = { weight: k > 2.2 && k < 3.1 ? 0.6 : 1, right: hand(on), lean: 0.2 }; if (k > a + 0.4) first('second', () => { game.sound('grapple_hit'); }); if (k > b + 0.4) first('third', () => { game.sound('grapple_hit'); }); top.lends = lampsOf('handles', () => 1, [1, 0.82, 0.58], 34); }
    if (n === 4) { top.dawn = 0.3; f.lifts(clamp(k / 2.6, 0, 1), t); first('doors', () => { game.sound('hit_metal', world('quay', V(0, 2, 1))); }); if (k > 1) first('wind', () => { game.sound('wind-back'); }); const lit = (i: number): number => ease((k - 2 - i * 0.24) / 0.12); BULBS.forEach((_, i) => { f.lamp(i, lit(i)); if (lit(i) > 0.5) first(`lamp ${i}`, () => { game.sound('lantern_pop', world('quay', V(BULBS[i]!, 2, 0))); }); }); f.kettle(k > 4.7); if (k > 4.7) first('kettle', () => { game.sound('table_tap', world('quay', V(3.6, 3, -2))); }); top.lends = lampsOf('quay', (i) => lit([1, 3, 5, 7][i]!), [1, 0.7, 0.4], 70); }
    if (n === 5) { top.dawn = 0.5; const on = k < 0.5 ? 0 : k > 1.7 ? 1 : Math.sin(k * 47) * Math.sin(k * 19) > 0.1 ? 1 : 0.06; f.burns(on); f.wheel(0.7); if (k > 0.5) first('buzz', () => { game.sound('neon_buzz', world('market', V(0, 1.8, 0.5))); }); top.lends = lampsOf('market', (i) => (i ? 0.55 : on), [1, 0.25, 0.14], 18); }
    if (n === 6) {
      top.dawn = lerp(0.6, 0.95, k / 9); f.ties(which === 'turn' && k > 3.2 ? 1 : ease((k - 0.6) / 2.2), KNOT); const her = zhen(game);
      if (which === 'cut') { const u = ease((k - 3.2) / 3.6), x = lerp(-9.5, LIES.x - 0.5, u); top.lends = k > 3 ? [{ at: V(x, lerp(0.8, 2.1, u), lerp(3.9, LIES.z + 0.5, u)), colour: [1, 0.74, 0.44], power: 34 * ease((k - 3) / 0.8) }, { at: V(-9.2, 1.9, 3.6), colour: [1, 0.74, 0.44], power: 16 * ease((k - 3) / 0.5) }] : null; }
      if (which === 'turn' && k > 3.2) { const m = (k - 3.2) * 0.8, i = 9.5 - m * 1.5, p = treads(i), q = onStair(0.05, p.y, p.z + 0.1); stairs(true); first('students', () => { students(true); }); her.st.mode = 'move'; her.bare = true; const front = STAIR.second.y - 0.3 + (k - 3.2) * 0.95, stops = k > 5.4 && k < 6.9; her.put({ ...q }, STAIRS.out - TOP.out); her.st.vel = stops ? V(0, 0, 0) : V(0, 0, 0.8); her.looks = null; top.lends = [0, 1, 2, 3].map((j) => { const l = treads(j * 4 + 1), a = onStair(-1.5, l.y + 2.2, l.z); return { at: a, colour: [1, 0.72, 0.42] as const, power: 20 * ease((front - l.y) / 0.35 + 0.5) }; }); }
      if (shared) { const w = 0.05 * Math.sin(k * 5) * (k < 5 ? 1 : 0), on = k < 7 ? 1 : 0; her.hand = null; her.put(TIES, PI); her.st.dips = on; her.looks = () => ({ x: KNOT.x, y: KNOT.y - 1.5, z: KNOT.z }); her.holds = { weight: on, ...knots(w) }; }
    }
    if (n === 7) { top.dawn = 1; if (k > 1.9) first('one', () => { f.away(1); }); if (k > 3.1) first('two', () => { f.away(2); }); if (k > 4) first('three', () => { f.away(3); }); }
  };
  const lens = (): Lens => {
    const { n, k } = pictureAt(t), a = game.camera.aspect, from = (w: Answers, x: number, y: number, z: number, tx: number, ty: number, tz: number, fov: number): Lens => shot(world(w, V(x, y, z)), world(w, V(tx, ty, tz)), fov, a);
    if (n === 1) { const q = line.at(ease(k / 4.4) * 0.8); return shot(V(q.x - 0.78, q.y + 0.03, q.z - 0.2), V(q.x, q.y + 0.02, q.z - 0.06), 40, a); } if (n === 2) return shot(V(-2, 3.5, -12), V(-2.4, -150, -40), 40, a);
    if (n === 3) return from('handles', 0.95 - 0.04 * k, 1.66, 2.5, -0.72, 1.4, 0, 42); if (n === 4) return k < 4.6 ? from('quay', -1.4 + 0.2 * k, 1.5, 11, -0.6, 0.75, -1, 48) : from('quay', 2.4, 3.7, 0.4, 3.5, 3.2, -2.2, 34); if (n === 5) return from('market', 0.75, 0.55 - 0.03 * k, 3.6, 0, 0.98, 0, 48);
    if (n === 7) { const u = ease(k / 2.2); return shot(V(-1 + 0.1 * k, 7.5, -8.5), TOP.from(V(NEXT.x, NEXT.y - 130 * (1 - u), NEXT.z)), lerp(56, 9, u), a); }
    if (which === 'turn' && k > 3.2) { const e = onStair(-0.5, STAIR.second.y + 1.7, FLIGHT + 2.7), l = onStair(0.1, STAIR.second.y + 1.55, FLIGHT - 2.4); return shot(e, l, 54, a); } if (which === 'cut' && k > 3) return shot(V(3.6, 2.3, 3.4), V(-3.4, 0.5, 1.4), 54, a); return shot(V(KNOT.x - 1.35, 1.18, KNOT.z - 1.75), V(KNOT.x - 0.12 - (shared ? 0.2 : 0), 0.72, KNOT.z + 0.2), 44, a);
  };
  const playing: Playing & { readonly picture: number } = {
    film: true, hands: 'none', get picture() { return pictureAt(t).n; }, skip() { out = true; }, lens,
    body(): HeroState { const { n, k } = pictureAt(t); if (n !== 6) return his(game, 2, shared); if (shared) return stands(V(TIES.x - 1.05, 0, TIES.z - 0.1), EAST + 0.5, { armed: false, lookAt: KNOT }); const w = k < 3 ? 0.05 * Math.sin(k * 5) : 0; return which === 'cut' && k > 3.2 ? stands(TIES, PI + 1.5 * ease((k - 3.6) / 1), { armed: false, lookAt: { ...LIES, y: 0.3 } }) : stands(TIES, PI, { armed: false, dips: 1, lookAt: KNOT, contact: { weight: 1, ...knots(w) } }); },
    tick(dt) { t += dt; step(); return out || t >= C12.ends.at(-1)! ? 'done' : 'on'; },
    stop() { cut(0); f.street(0); at = 0; top.lends = null; top.dawn = 1; f.sash.visible = false; line.away(); const h = zhen(game); h.holds = null; h.st.dips = 0; leaves(game); game.armed = was; },
  };
  step(); return playing;
};
const world = (which: Answers, p: Vec): Vec => { const o = PLACES[which]; return V(o.x + p.x, o.y + p.y, o.z + p.z); };
/** the game of the stair, for the picture that is seen there from the roof's */
const stairGame = new WeakMap<Game, Game>(); export const lendsStair = (roof: Game, stair: Game): void => { stairGame.set(roof, stair); };
export { PULL, SHE };
