// The noodle man's cap, folded out of white paper: a turned-up band, creased sides and a flat top a little sunk in. It sits on his head (Worn.hang) or lies in
// the gutter: one mesh, in the head's own measure (metres, the eyes at about y = 0, z forward).
import * as THREE from 'three/webgpu';

/** half its width and depth where it sits, over the hair (mm), the middle of the head, and how it leans back */
const WIDE = 80, DEEP = 92, MID = -82, LOW = 49, HIGH = 124, LEAN = 0.07;

/** the cap. Who takes it away for good disposes of it */
export function paperCap(seed = 11): THREE.Mesh {
  let n = seed; const rand = (a: number, b: number): number => { n = (n * 16807) % 2147483647; return a + (b - a) * (n / 2147483647); };
  const pos: number[] = [], col: number[] = [], N = 26, bends = Array.from({ length: N }, (_, i) => (i % 2 ? 1.2 : -1.2) + rand(-0.9, 0.9)), tones = Array.from({ length: N }, () => rand(0.9, 1));
  type V = [number, number, number];
  const at = (i: number, y: number, more: number, k = 1): V => { const a = ((i % N) / N) * Math.PI * 2, r = k * (1 - 0.05 * ((y - LOW) / (HIGH - LOW))), out = more + bends[i % N] * ((y - LOW) / (HIGH - LOW)), z = Math.cos(a) * (DEEP * r + out); return [Math.sin(a) * (WIDE * r + out), y + LEAN * z, MID + z]; };
  // (every side of the paper is flat, with its own light: no corner is shared)
  const flat = (a: V, b: V, c: V, tone: number): void => { for (const v of [a, b, c]) { pos.push(v[0] / 1000, v[1] / 1000, v[2] / 1000); col.push(0.8 * tone, 0.785 * tone, 0.735 * tone); } };
  const side = (i: number, y0: number, y1: number, m0: number, m1: number, tone: number, k0 = 1, k1 = 1): void => { const a = at(i, y0, m0, k0), b = at(i + 1, y0, m0, k0), c = at(i, y1, m1, k1), d = at(i + 1, y1, m1, k1); flat(a, b, d, tone); flat(a, d, c, tone); };
  for (let i = 0; i < N; i++) {
    side(i, LOW, HIGH, 0, 0, tones[i]);
    // the band, turned up outside: a little of it stands off, and it is worn along the edge
    side(i, LOW - 1, LOW + 30, 2.2, 3.6 + (i % 3) * 0.4, tones[(i + 5) % N] * 0.97); side(i, LOW + 30, LOW + 29, 3.6 + (i % 3) * 0.4, 0.4, 0.8); side(i, LOW - 1, LOW, 2.2, -1.5, 0.7);
    // over the edge and down into the top, folded towards the middle
    side(i, HIGH, HIGH - 9, 0, -3, 0.86); side(i, HIGH - 9, HIGH - 11 + (i % 2) * 2.5, -3, 0, i % 2 ? 0.93 : 0.84, 1, 0.04);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, side: THREE.DoubleSide })); mesh.name = 'paper cap'; mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
