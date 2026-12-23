// What one sees in the New Tower's windows from the Kite Roofs (missions/m16-m20.md, M16, steps 7 and 8): a room behind each, with its lamp, its curtains and whoever is
// at home. Sixteen rooms are drawn once, on one sheet; every window shows one of them. On the fortieth floor, one window: a mother, and a boy of ten who reads.
// The tower is the city's (districts/new-tower/plan.ts). From here, 310 m off, the city draws it with any windows; so its side towards the roofs gets a face of its own, a little
// before the wall, floor by floor as the tower is built, and it is there only for whoever looks from up here.
import * as THREE from 'three/webgpu';
import { attribute, float, mix, smoothstep, texture, uv, varying, vec2, vec3 } from 'three/tsl';
import { hash2 } from '../../core/rng';
import type { Vec } from '../../core/hook';
import { face, FLOORS, floorsOf, SILL, STOREY, TOWER, WIDE, Y } from '../../districts/new-tower/plan';

type Pen = CanvasRenderingContext2D;
const W = 256, H = 160, SIDE = 4, DARK = '#120a06';
/** the drawing of the two; no other window has it */ export const THEIRS = 0;
const box = (g: Pen, c: string, x: number, y: number, w: number, h: number): void => { g.fillStyle = c; g.fillRect(x, y, w, h); };
/** somebody, as a dark shape before the light: the middle of the foot of what is seen of him, how high he is, which way he looks (-1, 0, 1), and his hair */
function person(g: Pen, x: number, y: number, h: number, turn: number, hair: 'short' | 'bun' | 'long', arm = 0): void {
  const u = h / 100; g.save(); g.translate(x, y); g.scale(u, u); g.fillStyle = DARK; g.beginPath(); g.moveTo(-21, 0); g.bezierCurveTo(-23, -30, -26, -46, -23, -57); g.bezierCurveTo(-20, -66, -9, -67, -5.5, -71); g.lineTo(-5, -77); g.lineTo(5, -77); g.lineTo(5.5, -71); g.bezierCurveTo(9, -67, 20, -66, 23, -57); g.bezierCurveTo(26, -46, 23, -30, 21, 0); g.fill();
  g.beginPath(); g.ellipse(turn * 1.5, -87, 9.5, 12, turn * 0.1, 0, 7); g.fill(); if (turn) { g.beginPath(); g.moveTo(turn * 9, -91); g.lineTo(turn * 13.5, -85.5); g.lineTo(turn * 9, -83); g.fill(); }
  if (hair === 'bun') { g.beginPath(); g.ellipse(-turn * 10 || 0, -97, 6.5, 6, 0, 0, 7); g.fill(); } if (hair === 'long') { g.beginPath(); g.ellipse(-turn * 4, -80, 11.5, 17, 0, 0, 7); g.fill(); }
  if (arm) { g.strokeStyle = DARK; g.lineWidth = 8; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(arm * 18, -56); g.lineTo(arm * 27, -36); g.lineTo(arm * 40, -44); g.stroke(); } g.restore();
}
function lamp(g: Pen, x: number, y: number, r: number): void { const s = g.createRadialGradient(x, y, 2, x, y, r); s.addColorStop(0, 'rgba(255,240,196,.95)'); s.addColorStop(0.16, 'rgba(255,205,128,.6)'); s.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = s; g.fillRect(0, 0, W, H); }
/** one room, 256 by 160 */
function room(g: Pen, n: number): void {
  const d = (k: number): number => hash2(n * 7 + 3, k), hue = n === THEIRS ? 33 : 24 + d(1) * 20, wall = g.createLinearGradient(0, 0, 0, H); wall.addColorStop(0, n === THEIRS ? '#f4bc78' : `hsl(${hue},62%,${46 + d(2) * 10}%)`); wall.addColorStop(0.7, n === THEIRS ? '#c98342' : `hsl(${hue - 5},58%,${27 + d(2) * 8}%)`); wall.addColorStop(1, `hsl(${hue - 9},50%,13%)`); g.fillStyle = wall; g.fillRect(0, 0, W, H);
  // the corner of the room and its ceiling, a picture or a shelf, a cupboard or a door
  const c = 40 + d(3) * 60; box(g, 'rgba(40,16,4,.22)', 0, 0, c, H); g.fillStyle = 'rgba(255,226,170,.2)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, 13); g.lineTo(c, 13); g.fill(); const side = d(4) < 0.5 ? 1 : 0, wide = 34 + d(5) * 22;
  if (n % 6 === 0) { box(g, 'rgba(48,20,8,.8)', c + 14, 50, 72, 4); for (let i = 0; i < 11; i++) { const h = 11 + hash2(n, i + 40) * 12; box(g, `hsl(${[8, 30, 190, 45, 120][i % 5]},38%,${17 + hash2(n, i + 60) * 16}%)`, c + 16 + i * 6.2, 50 - h, 4.8, h); } } else if (n % 3 === 1) { box(g, 'rgba(52,22,8,.75)', c + 20, 28, 40, 28); box(g, 'rgba(240,190,120,.5)', c + 23, 31, 34, 22); } else box(g, 'rgba(38,17,8,.8)', side * (W - wide), 34, wide, H - 34);
  const at = n === THEIRS ? 84 : 60 + d(6) * 136, low = n % 4 === 2; if (n !== THEIRS) { box(g, '#1a0d06', at - 0.6, 0, 1.4, low ? 40 : 18); lamp(g, at, low ? 46 : 21, low ? 100 : 84); g.fillStyle = low ? '#b4331a' : '#ffe9bc'; g.beginPath(); g.ellipse(at, low ? 42 : 20, 13, low ? 7 : 5, 0, 0, 7); g.fill(); }
  if (n === THEIRS) {
    // a table under the window; he sits at it over a book, with a small lamp of his own; she stands behind him, a hand on his chair
    lamp(g, 176, 62, 118); person(g, 62, 158, 126, 1, 'bun', 1); box(g, '#1d0e06', 108, 96, 5, 60); person(g, 134, 162, 88, 1, 'short', 0); box(g, '#241008', 104, 132, 134, 7); box(g, '#1d0e06', 112, 139, 5, 21); box(g, '#1d0e06', 226, 139, 5, 21); g.fillStyle = '#f6e6c2'; g.beginPath(); g.moveTo(154, 131); g.lineTo(158, 110); g.lineTo(172, 116); g.lineTo(186, 109); g.lineTo(190, 130); g.lineTo(172, 132); g.fill(); box(g, '#5a2a12', 171, 115, 2, 17);
    box(g, '#1d0e06', 205, 100, 3, 32); g.fillStyle = '#ffe3a6'; g.beginPath(); g.moveTo(192, 102); g.lineTo(199, 86); g.lineTo(214, 86); g.lineTo(221, 102); g.fill(); for (let i = 0; i < 4; i++) box(g, ['#7a2416', '#27525c', '#8a6420', '#3f5a30'][i]!, 212, 127 - i * 4.6, 22 - i * 2, 4);
  } else if (n === 5) { const s = g.createRadialGradient(188, 118, 4, 188, 118, 96); s.addColorStop(0, 'rgba(130,205,255,.85)'); s.addColorStop(1, 'rgba(70,120,255,0)'); g.fillStyle = s; g.fillRect(0, 0, W, H); box(g, '#d2ecff', 172, 106, 34, 23); person(g, 70, 162, 78, 1, 'short'); person(g, 112, 162, 72, 1, 'bun'); } else if (n === 2) { person(g, 90, 162, 82, 1, 'short', 1); person(g, 178, 162, 80, -1, 'long', -1); box(g, '#241008', 96, 134, 76, 6); g.fillStyle = '#e8c890'; g.beginPath(); g.ellipse(134, 131, 12, 4, 0, 0, 7); g.fill(); } else if (n === 7) person(g, 150, 162, 122, 0, 'short'); else if (n === 9) person(g, 96, 162, 118, -1, 'bun', -1); else if (n === 12) { person(g, 142, 162, 116, 1, 'long'); person(g, 178, 162, 56, -1, 'short'); }
  else { box(g, '#1c0e07', 34 + d(8) * 90, 128, 60 + d(9) * 40, 34); if (n % 2) { const x = 40 + d(10) * 170; box(g, '#a5522a', x, 143, 15, 17); g.fillStyle = '#1c2c12'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(x + 7 + (i - 3) * 5, 134 - (i % 3) * 7, 3.4, 11, (i - 3) * 0.3, 0, 7); g.fill(); } } }
  // curtains, half open; in two rooms they are drawn, and the light comes through the cloth
  const cloth = `hsl(${[14, 36, 200, 350][n % 4]},${n % 4 === 2 ? 22 : 48}%,`, full = n === 10 || n === 14, open = n === THEIRS ? 20 : 14 + d(11) * 34, part = (x0: number, x1: number): void => { for (let x = x0; x < x1; x += 4) box(g, `${cloth}${(full ? 37 : 24) + 9 * Math.sin(x * 0.42 + n)}%)`, x, 0, Math.min(4.4, x1 - x), H); };
  if (full) { part(0, W); g.globalAlpha = 0.55; lamp(g, at, 60, 120); g.globalAlpha = 1; } else if (n % 5 !== 3) { part(0, open); part(W - (n === THEIRS ? 16 : open * (0.6 + d(12))), W); } else for (let i = 0; i < 7 + d(12) * 8; i++) box(g, 'rgba(60,30,12,.9)', 0, i * 5.6, W, 3.4);
}
/** the slices one sees from the roofs, from left to right; three windows each. The story's floor 40 is the 30th over the sill, as in districts/new-tower/foot.ts */
const SLICES = Array.from({ length: 14 }, (_, i) => 31 - i), WINDOWS = SLICES.length * 3, LOWEST = 11, OUT = 2.6;
/** the storey of a floor, from 0 */ const storey = (floor: number): number => floor - LOWEST;
/** how high the middle of that floor's windows is (m); it need not be a whole one */
export const highOf = (floor: number): number => SILL[1] + storey(floor) * STOREY + 2;
/** how many of its floors stand all the way across */ export const FLOOR = { lowest: LOWEST, highest: LOWEST + FLOORS - 1, windows: WINDOWS } as const;
/** where a window's middle is, `out` m before the wall */
export function windowAt(floor: number, window: number, out = OUT + 0.12): Vec & { turn: number; slice: number } { const slice = SLICES[Math.floor((window - 1) / 3)]!, k = ((window - 1) % 3) - 1, { at, turn } = face(slice, out), a = (turn * Math.PI) / 180, x = (k * WIDE) / 3; return { x: at[0] + Math.cos(a) * x, y: highOf(floor), z: at[2] - Math.sin(a) * x, turn: a, slice }; }
export interface Homes { readonly group: THREE.Group; /** how much of its light a window has: 0 none, 1 as in the evening */ set(floor: number, window: number, k: number): void; paint(): void }
/** That side of the tower. `his`: the window that is told about */
export function homes(his: { floor: number; window: number }): Homes {
  const n = FLOORS * WINDOWS, sheet = document.createElement('canvas'); sheet.width = W * SIDE; sheet.height = H * SIDE; const g = sheet.getContext('2d')!;
  for (let i = 0; i < SIDE * SIDE; i++) { g.save(); g.translate((i % SIDE) * W, Math.floor(i / SIDE) * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); room(g, i); g.restore(); }
  const map = new THREE.CanvasTexture(sheet); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const pane = new THREE.PlaneGeometry(2.5, 1.8), what = new Float32Array(n * 4), glow = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); glow.setUsage(THREE.DynamicDrawUsage); const of = (f: number, w: number): number => storey(f) * WINDOWS + w - 1;
  for (let f = LOWEST; f < LOWEST + FLOORS; f++) for (let w = 1; w <= WINDOWS; w++) { const own = f === his.floor && w === his.window, pick = own ? THEIRS : 1 + Math.floor(hash2(f, w) * 15); what.set([pick % SIDE, SIDE - 1 - Math.floor(pick / SIDE), own ? 1.5 : 0.5 + 0.5 * hash2(w, f + 90), !own && hash2(f + 7, w) < 0.5 ? 1 : 0], of(f, w) * 4); }
  pane.setAttribute('iRoom', new THREE.InstancedBufferAttribute(what, 4)); pane.setAttribute('iGlow', glow);
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }), q = varying(attribute('iRoom', 'vec4')) as unknown as ReturnType<typeof vec3> & { w: ReturnType<typeof float> }, k = varying(attribute('iGlow', 'float')) as unknown as ReturnType<typeof float>, p = uv(), x = mix(p.x, p.x.oneMinus(), q.w);
  const inside = texture(map, vec2(q.x.add(x.mul(0.98).add(0.01)), q.y.add(p.y.mul(0.97).add(0.015))).div(SIDE)).rgb;
  // out: glass that has the last of the sky on it, a little more towards its top
  m.colorNode = inside.mul(mix(vec3(0.8, 0.92, 1.12), vec3(1.12, 0.98, 0.8), smoothstep(1.1, 1.4, q.z))).mul(q.z).mul(k).mul(1.55).add(vec3(0.034, 0.054, 0.092).mul(p.y.mul(1.5).add(0.25)).mul(q.z.mul(q.z)));
  const panes = new THREE.InstancedMesh(pane, m, n), a4 = new THREE.Matrix4(), v = new THREE.Vector3(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), none = new THREE.Vector3(0, 0, 0);
  for (let f = LOWEST; f < LOWEST + FLOORS; f++) for (let w = 1; w <= WINDOWS; w++) { const at = windowAt(f, w); panes.setMatrixAt(of(f, w), a4.compose(v.set(at.x, at.y, at.z), turn.setFromAxisAngle(up, at.turn), storey(f) < floorsOf(at.slice) ? one : none)); }
  // the wall between them: a sheet to a slice, and a sill to a floor
  const wall: number[] = [], dark: number[] = [], stone: number[] = [], quad = (n: number, out: number, y0: number, y1: number, tint: number): void => { const { at, turn } = face(n, out), a = (turn * Math.PI) / 180, h = WIDE / 2 + 0.2, c = Math.cos(a) * h, s = -Math.sin(a) * h, l: [number, number] = [at[0] - c, at[2] - s], r: [number, number] = [at[0] + c, at[2] + s]; for (const [[X, Z], y] of [[l, y0], [r, y0], [r, y1], [l, y0], [r, y1], [l, y1]] as const) { wall.push(X, y, Z); dark.push(Math.sin(a), 0, Math.cos(a)); stone.push(tint, tint, tint); } };
  for (const n of SLICES) { const top = floorsOf(n); quad(n, OUT, Y + 5, SILL[1] + top * STOREY + 1, 0.55); for (let f = 0; f <= top; f++) quad(n, OUT + 0.06, SILL[1] + f * STOREY - 0.2, SILL[1] + f * STOREY + 0.25, 1); }
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(wall, 3)); body.setAttribute('normal', new THREE.Float32BufferAttribute(dark, 3)); body.setAttribute('color', new THREE.Float32BufferAttribute(stone, 3));
  const faces = new THREE.Mesh(body, new THREE.MeshStandardNodeMaterial({ color: 0x8d857c, roughness: 0.8, vertexColors: true })), group = new THREE.Group(); panes.frustumCulled = faces.frustumCulled = false; group.add(faces, panes); group.name = 'the rooms of the New Tower'; group.visible = false;
  return { group, set: (f, w, to) => { glow.setX(of(f, w), to); }, paint() { glow.needsUpdate = true; } };
}
