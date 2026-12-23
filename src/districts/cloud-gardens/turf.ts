// The mown lawn: no scan of ours is grass, so its picture is drawn here, some thousand strokes on a small sheet. The stripes the mower leaves are in the material, for a
// sheet with stripes in it would show where it begins again. Everything else that stands out of it is in plants.ts.
import * as THREE from 'three/webgpu';
import { dice } from '../../look/stand/street';
import { between } from '../../look/things/make';
import { dot, float, mix, positionWorld, sin, smoothstep, texture, vec3 } from '../../look/tsl';
import type { Rect } from './where';

/** drawn once, for all lawns */ let drawn: THREE.CanvasTexture | null = null;
const SIDE = 512, METRES = 1.7;
function sheet(): THREE.CanvasTexture {
  const c = document.createElement('canvas'), d = c.getContext('2d')!, r = dice(4711); c.width = c.height = SIDE; d.fillStyle = 'rgb(38,58,22)'; d.fillRect(0, 0, SIDE, SIDE); d.lineCap = 'round';
  for (let i = 0; i < 15000; i++) {
    const x = r() * SIDE, y = r() * SIDE, a = r() * 6.2832, l = between(r, 5, 15), k = (i / 15000) ** 1.4, dry = r() < .06; d.strokeStyle = dry ? `rgb(${150 * k + 40},${140 * k + 40},${70 * k + 20})` : `rgb(${(44 + 78 * k) * between(r, .8, 1.15)},${(66 + 92 * k) * between(r, .88, 1.1)},${(22 + 36 * k) * between(r, .8, 1.2)})`; d.lineWidth = between(r, .9, 2.1);
    // (what runs over one side comes in again at the other)
    for (const ox of [-SIDE, 0, SIDE]) for (const oy of [-SIDE, 0, SIDE]) { const px = x + ox, py = y + oy; if (px < -16 || py < -16 || px > SIDE + 16 || py > SIDE + 16) continue; d.beginPath(); d.moveTo(px, py); d.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); d.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
/** all lawns in one mesh. `y`: their ground */
export function turf(lawns: readonly Rect[], y: number): THREE.Mesh {
  const at: number[] = [], uv: number[] = [], index: number[] = [];
  for (const { x0, x1, z0, z1 } of lawns) { const n = at.length / 3; for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x1, z0]] as const) { at.push(x, y, z); uv.push(x / METRES, z / METRES); } index.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  const m = new THREE.MeshStandardNodeMaterial({ roughness: .95, metalness: 0 }), stripe = smoothstep(-.25, .25, sin(positionWorld.x.mul(Math.PI / 1.1))), patch = sin(positionWorld.x.mul(.9).add(sin(positionWorld.z.mul(.7)))).mul(sin(positionWorld.z.mul(1.1).add(1.3))).mul(.09), /* (held back towards grey: at noon it was a neon sheet that everything else stood on) */ blade = texture(drawn ??= sheet()).rgb;
  m.colorNode = mix(blade, vec3(dot(blade, vec3(.3, .6, .1))).mul(vec3(1.05, 1.05, .7)), .4).mul(mix(vec3(1.6, 1.45, 1.4), vec3(2, 1.85, 1.75), stripe)).mul(float(1).add(patch)); const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.name = 'lawn'; return mesh;
}
