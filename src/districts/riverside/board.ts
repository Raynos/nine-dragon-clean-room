// The board with the dam's hours, at the quay's edge under a tin lamp of its own: an enamel dial of twenty-four hours without a word on it. Blue is when the river stands high,
// the colour of gravel when it is low, and between them where it turns. A red hand goes round with the city's hour.
import * as THREE from 'three/webgpu';
import type { Shape } from '../../look/parts/shape';
import { P } from '../../look/hall/paints';
import { stand } from './tide';
import { BANK, STREET, by, over } from './where';

const AT = { z: -82.6, out: BANK + 1.3, high: 2.15, r: 0.62 } as const, SIDE = 512;
/** it looks to the houses, where they stand who want to know */
const turn = over(AT.z) + Math.PI, foot = by(AT.z, AT.out, STREET + 0.03);
/** an hour as an angle of the dial: midnight on top, and round with the clock */
export const angleOf = (hour: number): number => (hour / 24) * Math.PI * 2;

/** its post, and the round tin the dial sits in */
export function post(s: Shape): void {
  s.at([foot.x, foot.y, foot.z], (turn * 180) / Math.PI, () => { s.box([-0.045, 0, -0.1], [0.045, AT.high + 0.5, -0.02], P.iron, { bevel: 0.01 }); s.box([-0.2, 0, -0.26], [0.2, 0.1, 0.14], P.dark, { bevel: 0.02 }); s.tube([[0, AT.high, -0.03], [0, AT.high, 0.035]], AT.r + 0.05, P.dark, 32, true);
    s.tube([[0, AT.high + 0.5, -0.06], [0, AT.high + 0.98, 0], [0, AT.high + 0.98, 0.42]], 0.016, P.iron, 6); s.tube([[0, AT.high + 0.98, 0.42], [0, AT.high + 0.88, 0.42]], 0.11, P.dark, 14, true); s.lamp({ at: [0, AT.high + 0.8, 0.5], colour: [1, 0.74, 0.44], power: 7, reach: 4, kind: 'lamp' }); });
}
function painted(): THREE.Texture {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, m = SIDE / 2, on = (h: number, r: number): [number, number] => [m + Math.sin(angleOf(h)) * r * m, m - Math.cos(angleOf(h)) * r * m]; c.width = c.height = SIDE;
  g.fillStyle = '#d8d0ba'; g.fillRect(0, 0, SIDE, SIDE);
  // (its colour is reckoned from the river itself, so that it can never say anything else)
  for (let i = 0; i < 288; i++) { const h = i / 12, k = stand(h), mix = (a: number, b: number): number => Math.round(a + (b - a) * k); g.fillStyle = `rgb(${mix(150, 26)},${mix(126, 82)},${mix(92, 128)})`; g.beginPath(); g.moveTo(...on(h, 0.66)); g.lineTo(...on(h, 0.95)); g.lineTo(...on(h + 0.1, 0.95)); g.lineTo(...on(h + 0.1, 0.66)); g.fill(); }
  g.strokeStyle = '#2a2622'; g.lineCap = 'round'; for (let h = 0; h < 24; h++) { g.lineWidth = h % 6 ? 3 : 8; g.beginPath(); g.moveTo(...on(h, h % 6 ? 0.6 : 0.56)); g.lineTo(...on(h, 0.66)); g.stroke(); }
  g.fillStyle = '#2a2622'; g.font = '700 58px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const h of [0, 6, 12, 18]) g.fillText(String(h), ...on(h, 0.41));
  // waves in the blue, stones in the brown
  g.strokeStyle = 'rgba(232,238,236,.8)'; g.lineWidth = 4; g.fillStyle = 'rgba(60,46,32,.75)'; for (const h of [8, 10, 20, 22]) { const [x, y] = on(h, 0.8); g.beginPath(); for (let i = -18; i <= 18; i++) g.lineTo(x + i, y + Math.sin(i / 4) * 5); g.stroke(); } for (const h of [2, 4, 14, 16]) for (const [dx, dy] of [[-10, 4], [2, -5], [12, 5]] as const) { const [x, y] = on(h, 0.8); g.beginPath(); g.ellipse(x + dx, y + dy, 6, 4, 0, 0, 7); g.fill(); }
  // rust from the rim
  for (let i = 0; i < 26; i++) { const [x, y] = on((i * 7.3) % 24, 0.97), r = 8 + ((i * 13) % 20), f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, 'rgba(92,44,20,.7)'); f.addColorStop(1, 'rgba(92,44,20,0)'); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export interface Board { group: THREE.Group; set(hour: number): void }
export function board(): Board {
  const group = new THREE.Group(); group.name = 'the dam\'s hours'; if (typeof document === 'undefined') return { group, set() {} };
  group.position.set(foot.x, foot.y + AT.high, foot.z); group.rotation.y = turn;
  const map = painted(), face = new THREE.Mesh(new THREE.CircleGeometry(AT.r, 48), new THREE.MeshStandardNodeMaterial({ map, roughness: 0.35, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.05 })), hand = new THREE.Mesh(new THREE.BoxGeometry(0.035, AT.r * 0.92, 0.012).translate(0, AT.r * 0.36, 0), new THREE.MeshStandardNodeMaterial({ color: 0xa81f14, roughness: 0.5 }));
  face.position.z = 0.042; hand.position.z = 0.056; face.receiveShadow = true; group.add(face, hand); return { group, set(hour) { hand.rotation.z = -angleOf(hour); } };
}
