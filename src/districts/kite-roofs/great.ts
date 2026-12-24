// What one sees first at the stop: a swallow in vermilion and a carp in turquoise on the two masts of the first wind, bigger than a man, and the faded swallow
// on the dark side of the first house. Painted here on three sheets; the cloth is thin, so some of its colour shows even where no lamp reaches it.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { positionLocal } from 'three/tsl';
import { sin, uniform, uv, vec3 } from '../../look/tsl';
import { GUSTS, mastsOf } from './air';
import { STREET, houseOf } from './where';

const RED = '#d94b29', DEEP = '#a5301b', TEAL = '#208e89', DARKTEAL = '#14615f', CREAM = '#f5d58f', INK = '#34231d';
/** the two masts of the first wind, from the stop on: the carp's and the swallow's */
export const GREAT = mastsOf(GUSTS[0]!).filter((m) => m.y === STREET).sort((a, b) => a.z - b.z).slice(0, 2);
/** is this mast one of them? It carries no ribbon then and no small kite */
export const isGreat = (m: { x: number; z: number }): boolean => GREAT.some((g) => g.x === m.x && g.z === m.z);
type Pen = CanvasRenderingContext2D; type P = readonly [number, number];
/** a sheet so many metres large, painted in metres from its middle, y up */
function sheet(w: number, h: number, dots: number, draw: (g: Pen) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = Math.round(w * dots); c.height = Math.round(h * dots); const g = c.getContext('2d')!; g.translate(c.width / 2, c.height / 2); g.scale(dots, -dots); g.lineJoin = g.lineCap = 'round'; draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
const both = (f: (e: 1 | -1) => void): void => { f(1); f(-1); };
const fill = (g: Pen, by: string, path: () => void): void => { g.beginPath(); path(); g.closePath(); g.fillStyle = by; g.fill(); };
const line = (g: Pen, by: string, wide: number, pts: readonly P[]): void => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = by; g.lineWidth = wide; g.stroke(); };
/** 2.5 x 2.2 m, its head up */
function swallow(g: Pen): void {
  both((e) => {
    // the tail's two blades, then the wing with seven feathers on canes
    fill(g, RED, () => { g.moveTo(0, -.1); g.quadraticCurveTo(e * .3, -.5, e * .62, -1.07); g.quadraticCurveTo(e * .12, -.7, 0, -.34); }); line(g, CREAM, .035, [[e * .12, -.36], [e * .47, -.88]]);
    fill(g, RED, () => { g.moveTo(e * .06, .52); g.bezierCurveTo(e * .5, .9, e * .95, 1, e * 1.23, .98); g.bezierCurveTo(e * 1.08, .5, e * .72, .02, e * .1, -.2); });
    // nine feathers from the shoulder to the wing's hind edge, cream and orange by turns, red between them and along the edge
    const hind = (t: number): P => { const u = 1 - t; return [e * (1.23 * u ** 3 + 3 * 1.08 * u * u * t + 3 * .72 * u * t * t + .1 * t ** 3), .98 * u ** 3 + 3 * .5 * u * u * t + 3 * .02 * u * t * t - .2 * t ** 3]; };
    for (let i = 0; i < 9; i++) { const a = hind(.03 + i * .105), b = hind(.03 + i * .105 + .082), root: P = [e * (.62 - i * .055), .62 - i * .045], to = (q: P, k: number): P => [root[0] + (q[0] - root[0]) * k, root[1] + (q[1] - root[1]) * k], p = to(a, .9), q = to(b, .9), mid = to([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], .97); fill(g, i % 2 ? CREAM : '#f0b56a', () => { g.moveTo(...root); g.lineTo(...p); g.quadraticCurveTo(...mid, ...q); }); line(g, INK, .01, [root, mid]); }
    line(g, INK, .022, [[e * .06, .5], [e * .55, .82], [e * 1.21, .96]]); g.beginPath(); g.moveTo(e * .06, .52); g.bezierCurveTo(e * .5, .9, e * .95, 1, e * 1.23, .98); g.bezierCurveTo(e * 1.08, .5, e * .72, .02, e * .1, -.2); g.strokeStyle = DEEP; g.lineWidth = .035; g.stroke();
  });
  fill(g, DEEP, () => { g.ellipse(0, .25, .2, .56, 0, 0, 7); }); fill(g, CREAM, () => { g.ellipse(0, .1, .12, .36, 0, 0, 7); }); for (let i = 0; i < 4; i++) line(g, DEEP, .02, [[-.09, .3 - i * .13], [0, .25 - i * .13], [.09, .3 - i * .13]]);
  fill(g, RED, () => { g.ellipse(0, .84, .125, .19, 0, 0, 7); }); fill(g, INK, () => { g.moveTo(-.05, .97); g.lineTo(0, 1.09); g.lineTo(.05, .97); }); both((e) => fill(g, INK, () => { g.ellipse(e * .07, .88, .022, .022, 0, 0, 7); })); fill(g, CREAM, () => { g.ellipse(0, .7, .1, .06, 0, 0, 7); }); line(g, INK, .02, [[0, .66], [0, -.3]]);
}
/** 1.4 x 2.5 m, its head up */
function carp(g: Pen): void {
  const body = (): void => { g.moveTo(0, 1.22); g.bezierCurveTo(.42, 1.15, .52, .5, .4, .05); g.bezierCurveTo(.32, -.3, .16, -.55, .1, -.72); g.lineTo(-.1, -.72); g.bezierCurveTo(-.16, -.55, -.32, -.3, -.4, .05); g.bezierCurveTo(-.52, .5, -.42, 1.15, 0, 1.22); };
  const fan = (from: P, pts: readonly P[], by: string): void => { fill(g, by, () => { g.moveTo(...from); for (const p of pts) g.lineTo(...p); }); for (const p of pts) line(g, CREAM, .014, [from, [from[0] + (p[0] - from[0]) * .92, from[1] + (p[1] - from[1]) * .92]]); };
  fan([0, -.62], [[-.62, -1.2], [-.4, -1.16], [-.2, -1.02], [0, -.92], [.2, -1.02], [.4, -1.16], [.62, -1.2]], TEAL);
  both((e) => { fan([e * .36, .42], [[e * .68, .3], [e * .69, .12], [e * .62, -.05], [e * .5, -.1]], TEAL); fan([e * .24, -.24], [[e * .5, -.38], [e * .48, -.54], [e * .36, -.6]], DARKTEAL); });
  fill(g, TEAL, body); g.save(); g.beginPath(); body(); g.clip();
  // scales in rows, each with a light rim; the belly's middle lighter
  for (let r = 0; r < 27; r++) for (let k = -7; k <= 7; k++) { const x = (k + (r % 2) / 2) * .08, y = .6 - r * .05; fill(g, Math.abs(k) < 2 ? '#2f9d95' : TEAL, () => { g.ellipse(x, y, .043, .052, 0, 0, 7); }); g.beginPath(); g.ellipse(x, y, .038, .047, 0, Math.PI, 0); g.strokeStyle = '#f3ce78'; g.lineWidth = .015; g.stroke(); }
  g.restore(); fill(g, DARKTEAL, () => { g.moveTo(0, 1.22); g.bezierCurveTo(.34, 1.16, .46, .85, .46, .66); g.quadraticCurveTo(0, .48, -.46, .66); g.bezierCurveTo(-.46, .85, -.34, 1.16, 0, 1.22); }); g.beginPath(); g.moveTo(.46, .66); g.quadraticCurveTo(0, .48, -.46, .66); g.strokeStyle = CREAM; g.lineWidth = .03; g.stroke();
  both((e) => { fill(g, CREAM, () => { g.ellipse(e * .24, .9, .062, .062, 0, 0, 7); }); fill(g, INK, () => { g.ellipse(e * .245, .905, .034, .034, 0, 0, 7); }); line(g, CREAM, .016, [[e * .06, 1.17], [e * .2, 1.23]]); });
  g.beginPath(); body(); g.strokeStyle = INK; g.lineWidth = .02; g.stroke(); line(g, INK, .016, [[0, 1.2], [0, -.9]]);
}
const luck = (n: number): number => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };
/** 3.4 x 2 m on dark plaster: a swallow that flies to the left, a quarter of its paint gone with the plaster */
function onTheWall(g: Pen): void {
  const BLUE = '#46616a', SAND = '#b99669', RUST = '#99462e';
  // (a broad brush: every corner of the wings is round)
  const fill = (g: Pen, by: string, path: () => void): void => { g.beginPath(); path(); g.closePath(); g.fillStyle = by; g.fill(); if (by === BLUE) { g.strokeStyle = by; g.lineWidth = .075; g.stroke(); } };
  fill(g, BLUE, () => { g.moveTo(-.7, .12); g.bezierCurveTo(-.2, .55, .45, .95, 1.62, .92); g.bezierCurveTo(1.05, .62, .7, .3, .12, .06); }); fill(g, BLUE, () => { g.moveTo(-.62, -.05); g.bezierCurveTo(-.3, -.4, -.12, -.72, .3, -.96); g.bezierCurveTo(.4, -.55, .35, -.3, .1, -.08); });
  for (let i = 0; i < 8; i++) { const t = i / 7; line(g, i % 2 ? SAND : '#6d8288', .035, [[-.35 + t * .42, .22 - t * .12], [1.42 - t * .85, .82 - t * .52]]); if (i < 5) line(g, i % 2 ? SAND : '#6d8288', .03, [[-.4 + t * .4, -.12], [.22 + t * .12, -.82 + t * .5]]); }
  fill(g, BLUE, () => { g.moveTo(.1, .1); g.bezierCurveTo(.6, .05, 1.1, -.12, 1.65, -.5); g.bezierCurveTo(1.05, -.25, .8, -.16, .5, -.12); g.bezierCurveTo(.85, -.3, 1.1, -.5, 1.35, -.85); g.bezierCurveTo(.85, -.45, .4, -.2, .05, -.12); });
  fill(g, BLUE, () => { g.ellipse(-.42, .02, .72, .2, .06, 0, 7); }); fill(g, SAND, () => { g.ellipse(-.38, -.07, .56, .12, .06, 0, 7); }); fill(g, BLUE, () => { g.ellipse(-1.06, .1, .25, .2, 0, 0, 7); }); fill(g, RUST, () => { g.ellipse(-1.04, -.02, .22, .1, .1, 0, 7); }); fill(g, SAND, () => { g.moveTo(-1.28, .13); g.lineTo(-1.5, .05); g.lineTo(-1.27, .03); }); fill(g, INK, () => { g.ellipse(-1.13, .13, .03, .03, 0, 0, 7); });
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { /* (small chips in the body, so that it hangs together, larger ones towards the edges) */ const x = (luck(i) - .5) * 3.4, y = (luck(i + 300) - .5) * 2, far = Math.min(1, Math.hypot(x * .55, y)), r = .012 + luck(i + 600) ** 3 * (.03 + .11 * far); g.globalAlpha = .55 + luck(i + 900) * .45; g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, q = r * (.6 + luck(i * 11 + k) * .8); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); } g.globalAlpha = 1;
}
/** cloth, bowed a little about its spine as the canes hold it */
function cloth(w: number, h: number, bow: number): THREE.BufferGeometry { const g = new THREE.PlaneGeometry(w, h, 10, 6), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const k = p.getX(i) / w * 2; p.setZ(i, -bow * k * k); } g.computeVertexNormals(); return g; }
/** two tails, 2 m, that taper; they hang from the kite's foot and blow to the left as one comes from the stop */
function tails(apart: number): THREE.BufferGeometry { return mergeGeometries([-1, 1].map((e) => { const g = new THREE.PlaneGeometry(1, 2, 1, 18), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const down = (1 - p.getY(i)) / 2; p.setXYZ(i, e * apart + p.getX(i) * (.13 - down * .1) - down ** 1.4 * .85, -down * (e > 0 ? 1.55 : 1.8), 0); } g.computeVertexNormals(); return g; }))!; }
export interface Great { group: THREE.Group; draw(dt: number): void; end(): void }
export function great(phone: boolean): Great {
  const group = new THREE.Group(), t = uniform(0), dots = phone ? 100 : 200, up = new THREE.Vector3(0, 1, 0), to = new THREE.Vector3(), foot = new THREE.Vector3(); group.name = 'the great kites';
  const thin = (map: THREE.Texture): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .25, roughness: .85, alphaTest: .45, side: THREE.DoubleSide });
  const cane = new THREE.MeshStandardNodeMaterial({ color: 0xc08a35, roughness: .65 }), flown = ([['carp', 1.4, 2.5, carp, 0x208e89, -.45, 3.75, .16], ['swallow', 2.5, 2.2, swallow, 0xd94b29, .35, 4.6, .24]] as const).map(([name, w, h, draw, colour, off, high, bow], i) => {
    const kite = new THREE.Mesh(cloth(w, h, bow), thin(sheet(w, h, dots, draw))), ribbon = new THREE.MeshStandardNodeMaterial({ color: colour, emissive: colour, emissiveIntensity: .12, roughness: .9, side: THREE.DoubleSide }), down = uv().y.oneMinus(), tail = new THREE.Mesh(tails(name === 'carp' ? .2 : .34), ribbon), pole = new THREE.Mesh(new THREE.CylinderGeometry(.028, .045, 1, 6).translate(0, .5, 0), cane);
    ribbon.positionNode = positionLocal.add(vec3(sin(down.mul(6).sub(t.mul(4.2)).add(i * 2)).mul(down).mul(.2), sin(down.mul(4).sub(t.mul(3.1))).mul(down).mul(.1), sin(down.mul(7).sub(t.mul(5))).mul(down).mul(.22))); tail.position.set(0, -h / 2 + (name === 'carp' ? .35 : .5), .02); kite.name = `the great ${name}`; kite.castShadow = true; kite.add(tail); group.add(kite, pole); return { kite, pole, off, high, m: GREAT[i]!, n: i * 2.1 };
  });
  // (just before the plaster; what is dark behind it is the wall's own)
  const w1 = houseOf('w1'), painted = sheet(3.4, 2, phone ? 80 : 130, onTheWall), wall = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 1.6), new THREE.MeshStandardNodeMaterial({ map: painted, emissive: 0xffffff, emissiveMap: painted, emissiveIntensity: .85, transparent: true, depthWrite: false, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2 })); wall.position.set(w1.x - 2.5, STREET + 3.1, w1.z - w1.hz - .16); wall.rotation.set(0, Math.PI, .14); wall.name = 'the painted swallow'; group.add(wall);
  // and five small ones a long way off, over the street's far end: each its own colour, each with a tail
  const far = ([[176.4, 405.4, -98, 0xeba43b], [174.7, 408, -95, 0xbf5746], [175.7, 411.4, -102, 0xf0d9a8], [177, 413.6, -93, 0xeba43b], [174.4, 403.4, -104, 0xbf5746]] as const).map(([x, y, z, colour], i) => { const g = new THREE.BufferGeometry(), w = .5 + (i % 3) * .14, h = w * (i % 2 ? 1.5 : 1.15); g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, 0, h, 0, w, 0, 0, -w, 0, 0, w, 0, 0, 0, -h, 0, -.04, -h, 0, .04, -h, 0, .5, -h - 1.7, 0], 3)); g.computeVertexNormals(); const kite = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ color: colour, emissive: colour, emissiveIntensity: .3, roughness: .9, side: THREE.DoubleSide })); group.add(kite); return { kite, x, y, z, i }; });
  // what the canes stand in: a drum of stone with an iron collar, or they look stuck into the paving
  const stone = new THREE.MeshStandardNodeMaterial({ color: 0x57524a, roughness: .92 }), iron = new THREE.MeshStandardNodeMaterial({ color: 0x3a2c22, roughness: .6, metalness: .5 }); for (const { m } of flown) for (const [r0, r1, h, y, by] of [[.27, .31, .3, 0, stone], [.29, .29, .035, .2, iron], [.075, .09, .3, .28, iron]] as const) { const x = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 18).translate(0, h / 2, 0), by); x.position.set(m.x, STREET + y, m.z); x.castShadow = x.receiveShadow = true; group.add(x); }
  let s = 0; const draw = (dt: number): void => { s += dt; t.value = s; for (const { kite, x, y, z, i } of far) { kite.position.set(x + Math.sin(s * .31 + i * 2) * .8, y + Math.sin(s * .53 + i) * .5, z); kite.rotation.z = Math.sin(s * .6 + i * 1.7) * .3; } for (const { kite, pole, off, high, m, n } of flown) {
    kite.position.set(m.x + off + Math.sin(s * .7 + n) * .1, STREET + high + Math.sin(s * 1.1 + n) * .08, m.z + .1); kite.rotation.set(-.14 + Math.sin(s * .9 + n) * .05, Math.PI + Math.sin(s * .5 + n) * .12, (off < 0 ? -.52 : -.1) + Math.sin(s * .8 + n) * .05);
    foot.set(m.x, STREET, m.z); to.copy(kite.position).sub(foot); const long = to.length(); pole.position.copy(foot); pole.quaternion.setFromUnitVectors(up, to.divideScalar(long)); pole.scale.set(1, long, 1); } };
  draw(0); return { group, draw, end() { group.removeFromParent(); group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); const k = o.material as THREE.MeshStandardNodeMaterial; k.map?.dispose(); k.dispose(); } }); } };
}
