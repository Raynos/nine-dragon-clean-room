// An actor's false beard: long, white, in one piece on a band of gauze, which one sees along its upper edge from near by. It hangs on a head (Worn.hang) or
// lies in a hand: one mesh, in the head's own measure (metres, the eyes at about y = 0, z forward), and its middle is the upper lip.
import * as THREE from 'three/webgpu';

type P = readonly [number, number, number];
/** along the skin from the middle of the upper lip to before the ear (mm), read from Mr Gao's own face */
const EDGE: readonly P[] = [[0, -50, 34], [12, -51, 32], [24, -57, 26.5], [38, -54, 20.5], [50, -46, 15], [61, -34, 5], [70, -23, -8], [74.5, -10, -28], [77, 2, -46]];
/** its tip hangs so far below the eyes (mm) */ const LONG = 325;
const mix = (a: number, b: number, k: number): number => a + (b - a) * k, soft = (k: number): number => k * k * (3 - 2 * k);

/** a point of the beard: `s` from ear to ear (-1..1), `v` down from the band (0..1); mm */
function at(s: number, v: number, to: THREE.Vector3): THREE.Vector3 {
  const a = Math.abs(s), side = Math.sign(s), f = a * (EDGE.length - 1), i = Math.min(EDGE.length - 2, Math.floor(f)), e = [0, 1, 2].map((k) => mix(EDGE[i][k], EDGE[i + 1][k], f - i));
  const chin = [57 * Math.sin(1.35 * a), -106 + 10 * a, -16 + 58 * Math.cos(1.35 * a)], tip = [30 * Math.sin(1.3 * a), -LONG + 120 * a * a, 27 + 14 * Math.cos(1.3 * a)];
  // (round the chin first, then straight down before the chest)
  const down = v < 0.32 ? [0, 1, 2].map((k) => mix(e[k], chin[k], k === 1 ? v / 0.32 : soft(v / 0.32) ** 0.7)) : [0, 1, 2].map((k) => mix(chin[k], tip[k], k === 1 ? (v - 0.32) / 0.68 : soft((v - 0.32) / 0.68)));
  return to.set(side * down[0], down[1], down[2]);
}

/** the beard with its band. The same for everybody who asks: who takes it away for good disposes of it */
export function falseBeard(seed = 7): THREE.Mesh {
  let n = seed; const rand = (a: number, b: number): number => { n = (n * 16807) % 2147483647; return a + (b - a) * (n / 2147483647); };
  const pos: number[] = [], col: number[] = [], tri: number[] = [], p = new THREE.Vector3(), q = new THREE.Vector3(), out = new THREE.Vector3();
  const put = (v: THREE.Vector3, c: readonly number[]): number => { pos.push(v.x / 1000, v.y / 1000, v.z / 1000); col.push(...c); return pos.length / 3 - 1; };
  const quad = (a: number, b: number, c: number, d: number): void => { tri.push(a, c, b, b, c, d); };
  const away = (s: number, v: number): THREE.Vector3 => { at(s - 0.02, v, p); at(s + 0.02, v, q); return out.set(q.z - p.z, 0, -(q.x - p.x)).normalize().negate(); };
  // what lies behind the locks, so that no throat shows between them
  { const S = 24, V = 9; let last: number[] = []; for (let j = 0; j <= V; j++) { const row: number[] = []; for (let i = 0; i <= S; i++) { const s = (i / S) * 2 - 1, c = 0.5 - 0.12 * (j / V); row.push(put(at(s, (j / V) * 0.86, new THREE.Vector3()), [c, c * 0.97, c * 0.9])); } if (last.length) for (let i = 0; i < S; i++) quad(last[i], last[i + 1], row[i], row[i + 1]); last = row; } }
  // the locks, each a little bent across, in three layers; those at the sides end sooner
  const LOCKS = 108, ROWS = 9;
  for (let k = 0; k < LOCKS; k++) {
    const layer = k % 3, s0 = ((k + rand(0.1, 0.9)) / LOCKS) * 1.96 - 0.98, from = layer === 0 ? 0.005 : rand(0.01, 0.2 * layer), to = Math.min(1, from + rand(0.72, 0.99)), wide = rand(4.5, 8), white = rand(0.62, 0.86), wave = rand(0, 6), sway = rand(0.008, 0.03), lift = 1.5 + layer * 2.2 + rand(0, 2.5); let last: number[] = [];
    for (let j = 0; j <= ROWS; j++) {
      const t = j / ROWS, v = mix(from, to, t), s = THREE.MathUtils.clamp(s0 + sway * Math.sin(wave + 7 * v) * t, -1, 1), o = away(s, v).clone(), mid = at(s, v, new THREE.Vector3()).addScaledVector(o, lift * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.7))), half = wide * 0.5 * Math.min(1, 0.55 + 3 * t) * (1 - 0.9 * t ** 2.4), row: number[] = [];
      for (const x of [-1, 0, 1]) { const c = white * (0.72 + 0.28 * Math.min(1, t * 3)) * (x ? 0.8 : 1); row.push(put(new THREE.Vector3(mid.x - o.z * x * half, mid.y, mid.z + o.x * x * half).addScaledVector(o, x ? 0 : half * 0.45), [c, c * 0.975, c * 0.91])); }
      if (last.length) { quad(last[0], last[1], row[0], row[1]); quad(last[1], last[2], row[1], row[2]); } last = row;
    }
  }
  // the gauze: a woven strip a little wider than the hair, with a frayed upper edge
  { const S = 72; let last: number[] = []; for (let i = 0; i <= S; i++) { const s = (i / S) * 2 - 1, o = away(s, 0.01).clone(), base = at(s, 0, new THREE.Vector3()), c = 0.58 + 0.09 * (i % 2), row = [-4.5, 0.5, 6 + rand(-0.9, 0.9)].map((up, k) => put(base.clone().addScaledVector(o, k === 2 ? 0.7 : 1.3).add(new THREE.Vector3(0, up, 0)), [c * (k === 2 ? 1.12 : 1), c * 0.88, c * 0.68])); if (last.length) { quad(row[0], last[0], row[1], last[1]); quad(row[1], last[1], row[2], last[2]); } last = row; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(tri); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, side: THREE.DoubleSide })); mesh.name = 'false beard'; mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
