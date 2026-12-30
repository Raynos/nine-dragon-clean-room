// The same frame for both swallows. Cut the scallops at the end feathers
// into the paper. The sheet only carries ink.
import * as THREE from 'three/webgpu';
import { normals } from './wash';

type P = [number, number, number];
const { sin, cos, PI } = Math;
export const LINKS = 9, STRING = 5;
export const SLIPS = [2, 4, 6, LINKS];

export function cutKites(phone: boolean) {
  const g = new THREE.BufferGeometry();
  const p: number[] = [], u: number[] = [], surface: number[] = [], index: number[] = [];
  const pt = (a: P, x: number, y: number, open: number, thin: number) => {
    p.push(...a); u.push(x / 1024, y / 2048); surface.push(open, thin);
  };
  const paper = (a: P, open = 1) => pt(a, 512 + 640 * a[0], 366 - 640 * a[1], open, 1);
  const grid = (rows: number, cols: number, point: (i: number, j: number) => void, flip = false) => {
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
      const a = p.length / 3, b = a + cols + 1;
      point(i, j);
      if (i < rows && j < cols) {
        if (flip) index.push(a, a + 1, b, b, a + 1, b + 1);
        else index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  };
  // A ridge across the width of each split catches a grazing light.
  const cane = (path: P[], radius: number, gilt = false) => {
    grid(path.length - 1, 2, (i, j) => {
      const a = path[i]!, b = path[Math.max(0, i - 1)]!, c = path[Math.min(path.length - 1, i + 1)]!;
      const dx = c[0] - b[0], dy = c[1] - b[1], f = (j - 1) * radius / Math.max(.0001, Math.hypot(dx, dy));
      pt([a[0] - dy * f, a[1] + dx * f, a[2] + (j === 1 ? radius : 0)], 21 + 19 * (i % 20), gilt ? 957 : 901, j === 1 ? 1 : .67, 0);
    });
  };
  const span = phone ? 15 : 26, depth = phone ? 5 : 8;
  for (const side of [-1, 1]) {
    const wing = (i: number, t: number): P => {
      const a = i / span * PI / 2, q = sin(a), x = .111 + q * .649;
      const high = .123 + cos(a) * (.108 + .171 * q + .025 * sin(8 * a));
      const low = .113 - cos(a) * (.202 + .155 * q) - .013 * cos(a) * (i % 2);
      // A tight cross spar interrupts the belly of the silk. Between
      // ribs the thin paper puckers a few millimetres at each scallop.
      const hollow = sin(t * PI) * cos(a);
      const z = -.008 + hollow * (.056 + .006 * sin(58 * q + 3 * t) - .023 * Math.exp(-150 * (t - .69) ** 2))
        - .016 * q * q + .013 * sin(q * 10 + t * 3) * q;
      return [x * side, low + (high - low) * t, z];
    };
    grid(span, depth, (i, j) => paper(wing(i, j / depth), (i ? 1 : .56) * (j === 0 || j === depth ? .81 : 1)), side < 0);
    for (const t of [0, 1, .69]) cane(Array.from({ length: span + 1 }, (_, i) => wing(i, t)), t === .69 ? .0035 : .0048, t === 1);
    const fan = (v: number, k: number): P => {
      const x = .007 + .113 * k + v * (.545 - .106 * k);
      return [x * side, -.278 + .168 * k - v * (.28 + .158 * k) + .042 * sin(PI * v) * k,
        -.005 + .038 * sin(PI * k) - .035 * v * v + .013 * sin(PI * v)];
    };
    const f = phone ? 6 : 10;
    grid(f, 5, (i, j) => paper(fan(i / f, j / 5), i ? .97 : .62), side < 0);
    for (const k of [0, 1]) cane(Array.from({ length: f + 1 }, (_, i) => fan(i / f, k)), .004, k === 0);
    cane([[side * .107, -.187, .021], [0, -.5, 0]], .0032, true);
  }
  const body = [
    [-.28, .073], [-.24, .113], [-.176, .129], [-.121, .127], [-.041, .153],
    [.071, .17], [.194, .151], [.252, .132], [.352, .131], [.411, .116],
    [.447, .078], [.464, .045], [.47, .013],
  ] as const;
  const breast = (i: number, t: number): P => {
    const [y, half] = body[i]!;
    return [half * t, y, .044 + .051 * (1 - t * t) * sin(i / 12 * PI)];
  };
  const rows = phone ? 6 : 10;
  grid(12, rows, (i, j) => paper(breast(i, j * 2 / rows - 1), j === 0 || j === rows ? .84 : 1), true);
  for (const k of [-1, 1]) {
    cane(body.map((_, i) => breast(i, k)), .0047, true);
    cane([[k * .128, .246, .044], [k * .06, .423, .032], [0, .494, 0]], .0038);
    cane([[k * .127, -.18, .049], [0, -.263, .059], [0, -.493, 0]], .0029);
    // Three ties gather at the bridle in front of the spars.
    cane([[k * .255, .144, .012], [0, .04, .122]], .0017, true);
  }
  cane([[0, -.212, .072], [0, .04, .122]], .00175);
  // The two wing stays and the lower line meet in a rolling knot.
  // The raised middle turn is wrapped in gold thread.
  const wraps = phone ? 6 : 10;
  grid(6, wraps, (i, j) => {
    const a = i * PI / 6, b = j * 2 * PI / wraps;
    const r = .015 * sin(a);
    pt([r * sin(b), .04 + .017 * cos(a), .122 + r * cos(b)], 213 + 8 * j, i === 3 ? 957 : 901,
      i === 3 ? 1 : .74, 0);
  });
  for (const end of [-1, 1]) {
    const loop = Array.from({ length: 13 }, (_, i): P => {
      const a = i * PI / 6;
      return [.015 * sin(a), end * (.492 + .018 * cos(a)), 0];
    });
    cane(loop, .0035, true);
  }
  // Ten physical knots carry one continuous silk and short, twisting
  // embroidered strips. Their actual positions arrive with the flight.
  const free = p.length / 3;
  grid(LINKS, 2, (i, j) => pt([0, 0, 0], 16 + 472 * i / LINKS, 775 + 36 * j, j === 1 ? 1 : .85, 1));
  for (let k = 0; k < SLIPS.length; k++) {
    grid(4, 2, (i, j) => pt([0, 0, 0], 528 + k * 120 + j * 48, 766 + 58 * i, i ? 1 : .73, .87));
  }
  const cord = p.length / 3;
  grid(STRING, 1, (i, j) => pt([0, 0, 0], 21 + 19 * i, 957, .8 + .2 * j, 0));
  const n = p.length / 3, xyz = new Float32Array(2 * p.length), lit = new Float32Array(xyz.length);
  const pos = new THREE.BufferAttribute(xyz, 3), normal = new THREE.BufferAttribute(lit, 3);
  pos.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', pos);
  g.setAttribute('normal', normal.setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u.concat(u.map((y, i) => i % 2 ? y + .5 : y)), 2));
  g.setAttribute('lining', new THREE.Float32BufferAttribute(surface.concat(surface), 2));
  g.setIndex(index.concat(index.map(i => i + n)));
  g.boundingSphere = new THREE.Sphere();
  // Each bird has the same local triangle numbers. Update only the halves
  // that still fly or hang at the stall, straight into the upload arrays.
  const faces = g.index!.array.subarray(0, index.length);
  const a = xyz.subarray(0, p.length), b = xyz.subarray(p.length);
  const left = lit.subarray(0, p.length), right = lit.subarray(p.length);
  const relight = (live: number) => {
    if (live & 1) normals(a, faces, left);
    if (live & 2) normals(b, faces, right);
    normal.needsUpdate = pos.needsUpdate = true;
  };
  return { g, pos, free, cord, relight, model: new Float32Array(p), points: n, indices: index.length };
}
