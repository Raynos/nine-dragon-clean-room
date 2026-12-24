// Lady Sung's gaming room (mission 9), the ground floor of the last house before the river stair: low, red, no window, tables along all four sides with their people
// behind them, and a floor in the middle that is kept clear. It is a place of its own for good; the city has its front, its steps and its shutters.
//
// Metres, y up. He comes from +z, between the tables, and looks to -z, where she has her own table.
import * as THREE from 'three/webgpu';
import { mx_noise_float, smoothstep, time, uniform, uv, vec2, vec3 } from 'three/tsl';
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { openGames, type GamesName } from '../../look/catalogue/games';
import { Green } from '../../look/green/green';
import { dice } from '../../look/stand/street';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import type { Lamp } from '../../zone/stories/inside';
import type { Over } from './sung';
import { ROOM_AT } from './where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, z: number, facing = Math.PI): Mark => ({ at: V(x, 0, z), facing });
const plain = (tint: [number, number, number], more: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint, wet: 0, ...more });
const OVER: readonly Over[] = [{ a: V(-3.2, 0, 0), b: V(-6, 0, 0) }, { a: V(3.2, 0, 0), b: V(6, 0, 0) }];
/** half the clear floor, and half the room; where she stands as it begins and where she sits; the two tables in the middle of the floor; the lamp; the four bowls he lays his answer in */
export const ROOM = {
  hx: 7.2, hz: 4.5, wide: 9.2, deep: 6.9, high: 3.9, at: V(0, 0, -1.4), sits: V(0, 0, -5.55), tables: [-4.6, 4.6], over: OVER, lamp: { at: V(0, 3.8, 0), low: 1.75, yaw: 0.6 }, bowls: [-1.65, -0.55, 0.55, 1.65], cup: V(0, 0.8, -4.72),
} as const;
/** things that hang and move, by name */
export const LAMP = 'the lamp over the floor', CLOCK = 'the clock', WICKS = 'the candles on her table', SMOKE = 'the smoke under the lamps';
/** what hangs on the wall behind her table (m): the mirror under the clock, the two pictures and what the house plays with; all of it over the heads of those who stand there, but the mirror */
const WALL = { z: -ROOM.deep, mirror: { x: 1.32, y0: 1.36, y1: 2.62 }, pictures: [-3.55, 3.55], pic: { x: 0.62, y0: 1.9, y1: 2.72 }, posts: [-7.1, -4.75, -2.2, 2.2, 4.75, 7.1] } as const;

/** a lamp with an enamel shade on two metres of cord: its origin is where the cord is held */
function lamp(): THREE.Group {
  const g = new THREE.Group(), long = ROOM.lamp.at.y - ROOM.lamp.low, enamel = new THREE.MeshStandardNodeMaterial({ color: 0x1d3a2c, roughness: 0.3, side: THREE.DoubleSide }), white = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(5, 3.4, 1.7) });
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, long, 6).translate(0, -long / 2, 0), new THREE.MeshStandardNodeMaterial({ color: 0x15110e, roughness: 0.9 })), shade = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.34, 0.2, 32, 1, true).translate(0, -long + 0.12, 0), enamel), bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12).translate(0, -long + 0.04, 0), white);
  bulb.name = 'bulb'; g.add(cord, shade, bulb); g.name = LAMP; g.position.set(ROOM.lamp.at.x, ROOM.lamp.at.y, ROOM.lamp.at.z); return g;
}
/** the clock over her table */
function clock(): THREE.Group {
  const g = new THREE.Group(), brass = new THREE.MeshStandardNodeMaterial({ color: 0x9c7430, roughness: 0.35, metalness: 0.9 }), face = new THREE.MeshBasicNodeMaterial({ color: 0x8f8266 }), ink = new THREE.MeshStandardNodeMaterial({ color: 0x15110e, roughness: 0.8 });
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 12, 48), brass), new THREE.Mesh(new THREE.CircleGeometry(0.32, 48), face));
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(i % 3 ? 0.012 : 0.022, i % 3 ? 0.035 : 0.055, 0.004), ink), a = (i / 12) * Math.PI * 2; m.position.set(Math.sin(a) * 0.27, Math.cos(a) * 0.27, 0.006); m.rotation.z = -a; g.add(m); }
  const hand = (long: number, w: number, z: number): THREE.Group => { const h = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, long, 0.004).translate(0, long / 2 - 0.03, 0), ink); h.add(m); h.position.z = z; g.add(h); return h; };
  g.userData.hands = [hand(0.18, 0.022, 0.01), hand(0.27, 0.014, 0.016)]; g.name = CLOCK; g.position.set(0, 3.15, -ROOM.deep + 0.03); setClock(g, 30); return g;
}
/** candles on her table, burnt down to three heights. They are lit when the lamps are out */
function wicks(): THREE.Group {
  const g = new THREE.Group(), wax = new THREE.MeshStandardNodeMaterial({ color: 0xd8c8a0, roughness: 0.6 }), fire = new THREE.MeshBasicNodeMaterial({ color: 0x000000 }), { cup } = ROOM; g.name = WICKS;
  for (const [x, z, h] of [[-0.62, 0.05, 0.16], [-0.5, -0.14, 0.09], [0.66, -0.08, 0.13], [2.3, -0.1, 0.15], [-2.4, 0, 0.11]] as const) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, h, 14).translate(cup.x + x, cup.y + h / 2, cup.z + z), wax), f = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8).scale(1, 2.4, 1).translate(cup.x + x, cup.y + h + 0.032, cup.z + z), fire); c.castShadow = true; f.name = 'flame'; g.add(c, f); }
  // (and a weak likeness of three of them in the old glass behind her; they burn with the others)
  for (const [x, y] of [[-0.74, 1.66], [-0.6, 1.58], [0.8, 1.63]] as const) g.add(new THREE.Mesh(new THREE.SphereGeometry(0.0075, 10, 8).scale(1, 2.4, 0.2).translate(x, y, WALL.z + 0.024), fire));
  return g;
}
/** two old pictures of the river, ink on brown silk: mountains in the haze, a moon, a boat. One sheet for both */
function pictures(): THREE.Object3D[] {
  if (typeof document === 'undefined') return []; const c = document.createElement('canvas'), r = dice(77), W = 512, H = 340; c.width = W * 2; c.height = H; const g = c.getContext('2d')!;
  for (const k of [0, 1]) {
    g.save(); g.beginPath(); g.rect(k * W, 0, W, H); g.clip(); g.translate(k * W, 0); const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#8d744c'); sky.addColorStop(0.7, '#b0935f'); sky.addColorStop(1, '#7d6440'); g.fillStyle = sky; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(232,206,150,.75)'; g.beginPath(); g.arc(k ? 130 : 372, 74, 25, 0, 7); g.fill();
    for (let far = 0; far < 4; far++) { const base = 158 + far * 34, up = 92 - far * 13; g.fillStyle = `rgba(${44 - far * 8},${38 - far * 7},${32 - far * 6},${0.26 + far * 0.17})`; g.beginPath(); g.moveTo(0, H); let y = base; for (let x = 0; x <= W; x += 7) { y = base - up * Math.abs(Math.sin(x * (0.0075 + far * 0.003) + k * 2.1 + far * 1.7)) ** 1.7 - r() * 5; g.lineTo(x, y); } g.lineTo(W, H); g.fill(); }
    const mist = g.createLinearGradient(0, 226, 0, 296); mist.addColorStop(0, 'rgba(190,164,112,0)'); mist.addColorStop(0.5, 'rgba(190,164,112,.72)'); mist.addColorStop(1, 'rgba(150,126,82,.35)'); g.fillStyle = mist; g.fillRect(0, 226, W, H); const bx = k ? 340 : 150; g.fillStyle = '#1d1712'; g.beginPath(); g.moveTo(bx - 42, 286); g.quadraticCurveTo(bx, 304, bx + 46, 282); g.quadraticCurveTo(bx, 295, bx - 42, 286); g.fill(); g.beginPath(); g.moveTo(bx + 2, 288); g.lineTo(bx + 4, 236); g.quadraticCurveTo(bx + 30, 258, bx + 26, 284); g.fill();
    g.strokeStyle = 'rgba(60,46,28,.35)'; g.lineWidth = 1; for (let n = 0; n < 60; n++) { const x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + r() * 14); g.stroke(); } g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardNodeMaterial({ map: t, roughness: 0.75 }), { pic } = WALL;
  return WALL.pictures.map((x, k) => { const q = new THREE.PlaneGeometry(pic.x * 2 - 0.14, pic.y1 - pic.y0 - 0.14), a = q.getAttribute('uv'); for (let n = 0; n < a.count; n++) a.setX(n, (a.getX(n) + k) / 2); const o = new THREE.Mesh(q, m); o.position.set(x, (pic.y0 + pic.y1) / 2, WALL.z + 0.052); o.receiveShadow = true; o.name = 'a picture of the river'; return o; });
}
/** Smoke of a long evening, in slow sheets over the tables. It has no light of its own: `lights` turns it down with the lamps */
const lit = uniform(1);
function smoke(): THREE.Object3D {
  const { x, y } = uv(), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, color: 0xffffff }), t = time.mul(0.035);
  // (out of the engine's own noise: one made with sin(...) * 43758 grew every rounding error into a torn edge)
  const noise = (p: THREE.Node<'vec2'>) => mx_noise_float(p.mul(1.15)).mul(0.62).add(0.5);
  const at = vec2(x.mul(5).add(t), y.mul(3.2)), bent = at.add(vec2(noise(at.mul(0.8).add(vec2(0, t))).mul(1.6), noise(at.add(vec2(7.3, t.mul(-1.4)))).mul(0.9))), thick = noise(bent).mul(0.6).add(noise(bent.mul(2.3)).mul(0.4));
  m.colorNode = vec3(0.92, 0.62, 0.42).mul(lit); m.opacityNode = smoothstep(0.38, 0.85, thick).mul(smoothstep(0, 0.25, x)).mul(smoothstep(1, 0.75, x)).mul(smoothstep(0, 0.35, y)).mul(smoothstep(1, 0.6, y)).mul(0.17).mul(lit);
  const g = new THREE.Group(), q = new THREE.PlaneGeometry(1, 1), sheet = (px: number, py: number, pz: number, wide: number, high: number, yaw: number): void => { const o = new THREE.Mesh(q, m); o.position.set(px, py, pz); o.scale.set(wide, high, 1); o.rotation.y = yaw; o.frustumCulled = false; o.renderOrder = 4; g.add(o); };
  sheet(-3.6, 2.75, -4.7, 8.5, 1.7, 0); sheet(3.9, 2.6, -5, 8, 1.6, 0.08); sheet(0, 2.95, 4.9, 13, 1.5, 0); for (const s of [-1, 1]) sheet(s * 7.4, 2.7, 0, 9, 1.6, Math.PI / 2); g.name = SMOKE; return g;
}
/** paper lanterns over the tables: where they hang. Their paper glows by itself, and goes out with the lamps (in one piece with the room it burned on in the dark) */
const LANTERNS = [[-6, -5.3], [-3, -5.3], [3, -5.3], [6, -5.3], [-6, 5.3], [-3, 5.3], [3, 5.3], [6, 5.3], [-8, -2.2], [-8, 2.2], [8, -2.2], [8, 2.2]] as const, burn = uniform(1);
function paper(): THREE.Object3D {
  const m = new THREE.MeshBasicNodeMaterial(), g = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.35, 16, 1).translate(0, 2.725, 0), m, LANTERNS.length); m.colorNode = vec3(1.7, 0.52, 0.22).mul(burn).add(vec3(0.02, 0.006, 0.004));
  LANTERNS.forEach(([x, z], i) => { g.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, z)); }); g.frustumCulled = false; g.name = 'paper lanterns'; return g;
}
/** what of its light is on: every lamp of the house, none, or the candles on her table */
export type Lights = 'lamp' | 'none' | 'candles';
export const LIGHT: { how: Lights } = { how: 'lamp' };
/** The lamp over the floor and the candles: as every night, or all out, or the candles only */
export function lights(scene: THREE.Object3D, how: Lights): void {
  LIGHT.how = how; const bulb = scene.getObjectByName(LAMP)?.getObjectByName('bulb') as THREE.Mesh | undefined, flame = scene.getObjectByName(WICKS)?.getObjectByName('flame') as THREE.Mesh | undefined; lit.value = how === 'lamp' ? 1 : how === 'candles' ? 0.3 : 0.02; burn.value = how === 'lamp' ? 1 : 0;
  const burns = (o: THREE.Mesh | undefined, r: number, g: number, b: number): void => { if (o) (o.material as THREE.MeshBasicNodeMaterial).color.setRGB(r, g, b); };
  if (how === 'lamp') burns(bulb, 5, 3.4, 1.7); else burns(bulb, 0.05, 0.045, 0.04); if (how === 'candles') burns(flame, 6, 3.4, 1.1); else burns(flame, 0.01, 0.01, 0.01);
}
const hangs = new THREE.Vector3(), at = (x: number, y: number, z: number, colour: Lamp['colour'], power: number): Lamp => { const p = ROOM_AT.to(x, y, z); return { at: [p.x, p.y, p.z], colour, power }; };
/** four lamps are all that burn in a room of the city (zone/city/indoors.ts): the one over the floor, wherever it swings, and three round it; by candlelight one that stands as high as her face and to one side, a good way before her, and a weak one behind him */
export function burning(scene: THREE.Object3D): Lamp[] {
  const { cup } = ROOM; if (LIGHT.how === 'none') return []; if (LIGHT.how === 'candles') return [at(cup.x - 0.8, cup.y + 0.98, cup.z + 0.72, [1, 0.72, 0.46], 9), at(2.4, 1.5, -4.2, [1, 0.6, 0.3], 4), at(-3.6, 1.6, -4.4, [1, 0.6, 0.3], 3)];
  const bulb = scene.getObjectByName(LAMP)?.getObjectByName('bulb'), p = bulb ? bulb.getWorldPosition(hangs) : ROOM_AT.to(0, ROOM.lamp.low, 0);
  return [{ at: [p.x, p.y - 0.05, p.z], colour: [1, 0.72, 0.45], power: 30 }, /* (right over her it drew a beard of shadow under her nose and chin: so it stands before her and to one side, no higher than her eyes) */ at(-0.85, 1.7, -4.25, [1, 0.68, 0.43], 21), at(-5.2, 2.9, 1.6, [1, 0.6, 0.32], 24), at(5.2, 2.9, 1.6, [1, 0.6, 0.32], 24)];
}
/** and what of it lies on everything */
export const haze = (): { sky: [number, number, number]; ground: [number, number, number] } => { const k = LIGHT.how === 'lamp' ? 0.2 : LIGHT.how === 'candles' ? 0.03 : 0.006; return { sky: [k * 1.1, k * 0.66, k * 0.42], ground: [k * 0.8, k * 0.42, k * 0.26] }; };
/** `minutes` after eight */
export function setClock(g: THREE.Object3D | undefined, minutes: number): void { const h = g?.userData.hands as THREE.Object3D[] | undefined; if (!h) return; h[0].rotation.z = -((8 + minutes / 60) / 12) * Math.PI * 2; h[1].rotation.z = -(minutes / 60) * Math.PI * 2; }

/** the room itself, drawn into `s` */
export function room(s: Set4): void {
  const { shape } = s, r = dice(909), { hx, hz, wide: W, deep: D, high: H } = ROOM;
  const RED: Paint = { scan: 'plaster-pink', tint: [0.62, 0.16, 0.13], wet: 0.1, grime: 0.6 }, FELT = plain([0.03, 0.13, 0.08]), GOLD = plain([0.62, 0.38, 0.1], { metal: 1, wet: 0.6 }), RUG = plain([0.2, 0.03, 0.035]);
  s.floor(-W, W, 0, -D, D, P.planks); shape.box([-hx + 0.9, 0, -hz + 0.9], [hx - 0.9, 0.012, hz - 0.9], RUG); shape.box([-hx + 1.1, 0, -hz + 1.1], [hx - 1.1, 0.014, hz - 1.1], plain([0.42, 0.26, 0.09])); shape.box([-hx + 1.18, 0, -hz + 1.18], [hx - 1.18, 0.016, hz - 1.18], RUG);
  for (const x of [-1, 1]) s.box(Math.min(x * W, x * (W + 0.5)), Math.max(x * W, x * (W + 0.5)), 0, H, -D - 0.5, D + 0.5, RED); s.box(-W, W, 0, H, -D - 0.5, -D, RED); s.box(-W, -1.2, 0, H, D, D + 0.5, RED); s.box(1.2, W, 0, H, D, D + 0.5, RED); s.box(-1.2, 1.2, 2.5, H, D, D + 0.5, RED);
  // the door he came by, its steel shutter down
  s.box(-1.2, 1.2, 0, 2.5, D + 0.2, D + 0.3, P.black); for (let y = 0.12; y < 2.5; y += 0.14) shape.box([-1.2, y, D + 0.17], [1.2, y + 0.05, D + 0.2], P.iron);
  // boards to the height of a table, and the beams that hold the house up
  for (const x of [-1, 1]) shape.box([x * W - 0.04, 0, -D], [x * W + 0.04, 1.05, D], P.wood); shape.box([-W, 0, -D - 0.04], [W, 1.05, -D + 0.04], P.wood); s.box(-W, W, H, H + 0.4, -D, D, P.wood);
  for (let i = -3; i <= 3; i++) shape.box([-W, H - 0.22, i * 2.1 - 0.09], [W, H, i * 2.1 + 0.09], P.wood); for (const x of [-hx, 0, hx]) shape.box([x - 0.08, H - 0.34, -D], [x + 0.08, H - 0.2, D], P.wood);
  for (const x of [-hx - 0.35, hx + 0.35]) for (const z of [-hz - 0.3, hz + 0.3]) s.box(x - 0.15, x + 0.15, 0, H, z - 0.15, z + 0.15, P.red, { bevel: 0.03, clear: true });
  // the wall behind her: posts and a rail, an old mirror in a carved frame, two pictures, a rack of cues and a board with the evening's tallies
  const { z: wz, mirror: mi, pic } = WALL, DARK: Paint = { scan: 'wood-dark', tint: [0.5, 0.3, 0.22], wet: 0.25, grime: 0.3 }, frame = (x0: number, x1: number, y0: number, y1: number, w: number, deep: number, paint: Paint): void => { shape.box([x0 - w, y1, wz], [x1 + w, y1 + w, wz + deep], paint, { bevel: 0.012 }); shape.box([x0 - w, y0 - w, wz], [x1 + w, y0, wz + deep], paint, { bevel: 0.012 }); for (const [a, b] of [[x0 - w, x0], [x1, x1 + w]] as const) shape.box([a, y0, wz], [b, y1, wz + deep], paint, { bevel: 0.012 }); };
  for (const x of WALL.posts) { shape.box([x - 0.09, 1.05, wz], [x + 0.09, H - 0.2, wz + 0.09], DARK, { bevel: 0.015 }); shape.box([x - 0.13, H - 0.44, wz], [x + 0.13, H - 0.36, wz + 0.13], GOLD, { bevel: 0.01 }); } shape.box([-W, 1.05, wz], [W, 1.11, wz + 0.07], DARK, { bevel: 0.012 }); shape.box([-W, 1.115, wz], [W, 1.127, wz + 0.05], GOLD); shape.box([-W, H - 0.62, wz], [W, H - 0.57, wz + 0.05], DARK);
  shape.box([-mi.x, mi.y0, wz], [mi.x, mi.y1, wz + 0.02], plain([0.045, 0.04, 0.034], { metal: 1, wet: 1 })); frame(-mi.x, mi.x, mi.y0, mi.y1, 0.1, 0.07, DARK); frame(-mi.x + 0.03, mi.x - 0.03, mi.y0 + 0.03, mi.y1 - 0.03, 0.03, 0.045, GOLD); for (const x of [-mi.x - 0.05, mi.x + 0.05]) for (const y of [mi.y0 - 0.05, mi.y1 + 0.05]) shape.tube([[x, y, wz + 0.06], [x, y, wz + 0.09]], 0.05, GOLD, 16, true);
  for (const x of WALL.pictures) { shape.box([x - pic.x, pic.y0, wz], [x + pic.x, pic.y1, wz + 0.04], plain([0.1, 0.075, 0.045])); frame(x - pic.x, x + pic.x, pic.y0, pic.y1, 0.06, 0.06, DARK); }
  for (const y of [1.42, 2.44]) shape.box([5.15, y, wz], [6.7, y + 0.09, wz + 0.1], DARK, { bevel: 0.012 }); for (let i = 0; i < 9; i++) if (i !== 3 && i !== 6) { const x = 5.29 + i * 0.158, lean = (r() - 0.5) * 0.02; shape.tube([[x, 1.3, wz + 0.07], [x + lean * 0.4, 1.78, wz + 0.07]], 0.0155, i % 3 ? P.red : DARK, 10, true); shape.tube([[x + lean * 0.4, 1.78, wz + 0.07], [x + lean, 2.7, wz + 0.07]], 0.0095, plain([0.52, 0.36, 0.19], { wet: 0.4 }), 10, true); shape.tube([[x + lean, 2.7, wz + 0.07], [x + lean, 2.725, wz + 0.07]], 0.008, plain([0.2, 0.36, 0.42]), 8, true); }
  shape.box([-6.7, 1.5, wz], [-5.15, 2.68, wz + 0.035], DARK, { bevel: 0.01 }); for (let row = 0; row < 3; row++) { shape.box([-6.62, 2.56 - row * 0.37, wz + 0.03], [-5.23, 2.575 - row * 0.37, wz + 0.05], GOLD); for (let i = 0; i < 11; i++) if (r() > 0.22) { const x = -6.55 + i * 0.124, y = 2.55 - row * 0.37, long = 0.2 + r() * 0.05; shape.box([x - 0.028, y - long, wz + 0.04], [x + 0.028, y, wz + 0.05], r() > 0.3 ? plain([0.5, 0.36, 0.18]) : plain([0.42, 0.05, 0.04])); } }
  // the long tables round the floor: felt in a wooden edge
  const long = (x0: number, x1: number, z0: number, z1: number): void => {
    s.box(x0, x1, 0, 0.8, z0, z1, P.wood, { unseen: true, clear: true }); shape.box([x0, 0.7, z0], [x1, 0.79, z1], P.wood, { bevel: 0.025 }); shape.box([x0 + 0.05, 0.75, z0 + 0.05], [x1 - 0.05, 0.795, z1 - 0.05], FELT); shape.box([x0 + 0.08, 0.08, z0 + 0.08], [x1 - 0.08, 0.7, z1 - 0.08], P.red);
  };
  // (beside her own there is a way through on either side: she comes out by it)
  for (const [a, b] of [[-hx + 0.2, -2.3], [2.3, hx - 0.2]]) { long(a < 0 ? a : a + 0.9, b < 0 ? b - 0.9 : b, -hz - 0.72, -hz); long(a, b, hz, hz + 0.72); } long(-2.2, 2.2, -hz - 0.62, -hz + 0.1);
  for (const x of [-1, 1]) for (const [a, b] of [[-hz + 0.2, -0.1], [0.1, hz - 0.2]]) long(Math.min(x * hx, x * (hx + 0.7)), Math.max(x * hx, x * (hx + 0.7)), a, b);
  // (beside the door a low wall, and nobody goes out before it is over)
  for (const x of [-2.2, 2.2]) s.box(x - 0.1, x + 0.1, 0, 1, hz, D, P.wood, { clear: true }); s.box(-1.2, 1.2, 0, 2.5, D - 0.02, D + 0.2, P.black, { unseen: true });
  for (const [x, z, w, d] of [[0, -hz + 0.13, 4.4, 0], [-hx, 0, 0, 2 * hz - 0.4], [hx, 0, 0, 2 * hz - 0.4]] as const) shape.tube([[x - w / 2, 0.22, z - d / 2], [x + w / 2, 0.22, z + d / 2]], 0.022, GOLD, 8);
  // the two she goes over: turned legs, a raised edge
  for (const x of ROOM.tables) {
    s.box(x - 0.75, x + 0.75, 0, 0.8, -0.75, 0.75, P.wood, { unseen: true, clear: true }); shape.box([x - 0.75, 0.7, -0.75], [x + 0.75, 0.79, 0.75], P.red, { bevel: 0.03 }); shape.box([x - 0.67, 0.75, -0.67], [x + 0.67, 0.796, 0.67], FELT);
    for (const a of [-0.58, 0.58]) for (const b of [-0.58, 0.58]) { shape.tube([[x + a, 0, b], [x + a, 0.7, b]], 0.05, P.red, 10); shape.tube([[x + a, 0.3, b], [x + a, 0.42, b]], 0.075, P.red, 10, true); }
  }
  // the four bowls, each with its buttons in the wood under it: none, one, two, three
  ROOM.bowls.forEach((x, n) => {
    const z = -hz - 0.02, y = 0.6, f = -hz + 0.1; shape.tube([[x, 0.795, z], [x, 0.85, z]], 0.12, GOLD, 20); shape.tube([[x, 0.795, z], [x, 0.81, z]], 0.11, plain([0.02, 0.015, 0.01]), 20, true);
    for (let i = 0; i < n; i++) { const a = x + (i - (n - 1) / 2) * 0.07; shape.tube([[a, y, f - 0.01], [a, y, f + 0.015]], 0.026, GOLD, 12, true); } if (!n) shape.tube([[x - 0.05, y, f], [x + 0.05, y, f]], 0.008, GOLD, 6);
  });
  // lanterns over the tables, red paper and gold
  for (const [x, z] of LANTERNS) {
    shape.tube([[x, 2.95, z], [x, H - 0.2, z]], 0.008, P.iron, 5); for (const y of [2.52, 2.9]) shape.tube([[x, y, z], [x, y + 0.04, z]], 0.1, GOLD, 14, true); shape.lamp({ at: [x, 2.45, z], colour: [1, 0.6, 0.32], power: 24, reach: 9, kind: 'lamp' });
  }
  // (from over the floor an even light, so that a face is seen under a hat)
  for (const [x, z] of [[-3.4, -2.2], [3.4, -2.2], [-3.4, 2.4], [3.4, 2.4]] as const) shape.lamp({ at: [x, 3.3, z], colour: [1, 0.72, 0.46], power: 34, reach: 10, kind: 'lamp' });
}
/** and what hangs and lies in it: the lamp, the clock, the candles; and the games on the tables, which come from the art set */
export const hung = (): THREE.Object3D[] => [lamp(), clock(), wicks(), smoke(), paper(), ...pictures()];
export async function games(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return []; const { hx, hz } = ROOM, r = dice(910), things: THREE.Object3D[] = [];
  try {
    const props = await openGames(), g = new Green(), put = (name: GamesName, x: number, z: number): void => g.at([x, 0.796, z], r() * 360, () => props.put(g, name)), games: readonly GamesName[] = ['coins-heap', 'cards', 'dice-bowl', 'coins-pile', 'coins-few', 'dice-lid', 'coins-heap'], any = (): GamesName => games[Math.floor(r() * games.length)];
    for (const x of ROOM.tables) { put('mahjong', x, 0); put('coins-pile', x + 0.52, 0.4); put('coins-few', x - 0.5, -0.45); }
    for (const z of [-hz - 0.36, hz + 0.36]) for (const side of [-1, 1]) for (let i = 0; i < 6; i++) put(any(), side * ((z < 0 ? 3.5 : 2.7) + i * (z < 0 ? 0.64 : 0.78)), z + (r() - 0.5) * 0.25);
    for (const x of [-hx - 0.35, hx + 0.35]) for (let i = 0; i < 9; i++) put(any(), x + (r() - 0.5) * 0.22, -3.7 + i * 0.92);
    const m = props.mesh(g); m.frustumCulled = false; things.push(m);
  } catch (e) { console.warn('the games on the tables do not come:', e); }
  return things;
}
export const ROOM_MARKS: Readonly<Record<string, Mark>> = { start: mark(0, 3.4), floor: mark(0, 1.7), table: mark(0, -3.4) };
/** that point is in the room */
export const inRoom = (p: Vec): boolean => Math.abs(p.x) < ROOM.wide + 1 && Math.abs(p.z) < ROOM.deep + 1 && p.y > -2 && p.y < ROOM.high + 1;
