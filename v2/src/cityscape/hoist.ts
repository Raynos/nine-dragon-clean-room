// The freight lifts use the existing kinematic body and the viewer's own
// interpolation. The gate meshes have the same indices as the door boxes.
import * as THREE from 'three/webgpu';
import { Geo, S, V3 } from '../look/geo';
import { abs, attribute, float, min, mix, normalWorldGeometry, smoothstep, step, vec3 } from '../look/tsl';
import type { RideSpec, RideStop } from '../core/rides';

export const STEEL = 0x414d4f, LINEN = 0xeadcbb, OXIDE = 0x993820;
export const AMBER = 0xe4a338, JADE = 0x20716d, TIMBER = 0x876242;
export const BOTH = [-1, 1] as const;
export const CIRCLE = Math.PI * 2;

export function workshopMetal(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial();
  const c = attribute('aCol', 'vec4'), face = attribute('aFace', 'vec4');
  const rim = min(face.xy, face.zw.sub(face.xy)), lip = float(1).sub(smoothstep(0, 0.018, min(rim.x, rim.y)));
  const lamp = float(1).sub(step(0.4, abs(c.w.sub(S.emissive))));
  const col = mix(c.rgb, vec3(0.45, 0.34, 0.21), lip.mul(0.24));
  const cloth = float(1).sub(step(0.4, abs(c.w.sub(S.cloth))));
  m.name = 'Derrick enamel, polished edges and canvas';
  m.colorNode = col;
  m.roughnessNode = cloth.mul(0.54).add(0.36);
  m.metalnessNode = float(1).sub(cloth).mul(0.29);
  m.emissiveNode = col.mul(normalWorldGeometry.y.mul(0.09).add(0.31).sub(cloth.mul(0.09))).add(c.rgb.mul(lamp));
  return m;
}

// Clothes hang about the clips, retaining a rolled hem. Alternating lengths
// keep the laundry lines readable both from the yard and from the roof.
export function garment(g: Geo, x: number, y: number, z: number, width: number, h: number, paint: number, shirt = false) {
  const seed = z * 3.73 + y * 0.77 - x, bias = Math.sin(seed);
  g.at(x, y, z, bias * 0.069, 0.059 - bias * 0.09);
  const n = 12, folds = (u: number, v: number) => Math.sin(u * CIRCLE * 2.9 + seed + v * 0.43) * 0.052 +
    Math.sin(u * CIRCLE * 4.74 + v * 1.1) * 0.019;
  function point(u: number, v: number, out: THREE.Vector3) {
    const sleeve = shirt ? (v <= 0.125 ? v * 2.28 : v < 0.31 ? 0.228 : 0) : 0;
    const sag = Math.cos((u - 0.5) * Math.PI * 1.21);
    const neck = shirt ? Math.max(0, 1 - Math.abs(u - 0.5) * 5.7) * 0.084 : 0;
    const wave = folds(u, v);
    out.set((u - 0.5) * (width * (0.9 + v * 0.12) + sleeve) + bias * v * 0.048,
      -h * v - (1 - v) * (sag * 0.038 + neck) + v * (wave * 0.46 + 0.064 * u * bias),
      (0.37 + v * 0.96) * wave + Math.sin(v * Math.PI) * (0.105 + bias * 0.044));
  }
  const start = g.col.length;
  g.surf(S.cloth).hex(paint).grid(n, 8, point, width, h, true);
  // Dye bleaches on the crests and darkens under each fold. The hem
  // curves round with the cloth, including the back seen while riding.
  for (let i = start; i < g.col.length; i += 4) {
    const node = (i - start) / 4, u = (node % (n + 1)) / n;
    const v = (Math.floor(node / (n + 1)) % 9) / 8;
    const faded = 0.85 + folds(u, v) * 3.39 + v * 0.159 + bias * 0.066;
    for (let c = 0; c < 3; c++) g.col[i + c] *= faded;
  }
  g.hex(LINEN).grid(n, 1, (u, v, out) => {
    point(u, 0.909 + v * 0.039, out); out.z += 0.011;
  }, width, h * 0.039, true);
  g.surf(S.concrete);
  for (const d of BOTH) {
    g.at(d * width * 0.355, -0.007, 0, 0, d * 0.23, d * 0.1);
    g.hex(0xc89865).box(0.043, 0.153, 0.086);
    g.hex(STEEL).box(0.048, 0.031, 0.097).pop();
  }
  g.pop();
}

function gate(g: Geo, x: number, z: number, w: number, h: number, alongX: boolean, paint: number) {
  const n = Math.max(2, Math.ceil(w / 0.38));
  g.at(x, 0, z, alongX ? 0 : Math.PI / 2);
  g.hex(paint).box(w, 0.135, 0.08, 0, 0.083).box(w, 0.089, 0.086, 0, h - 0.054);
  g.hex(STEEL).box(w, 0.044, 0.064, 0, 0.35);
  for (let i = 0; i <= n; i++) g.hex(i === 0 || i === n ? paint : STEEL)
    .post(0.053, h - 0.07, 0.053, (w - 0.05) * (i / n - 0.5));
  g.pop();
}

function rigging(g: Geo, phone: boolean, ring: readonly [number, number, number]) {
  for (const x of BOTH) for (const z of BOTH) {
    g.hex(JADE).post(0.084, 3.22, 0.084, x * 1.52, 0, z * 1.7);
    g.hex(AMBER).box(0.13, 0.31, 0.13, x * 1.52, 1.1, z * 1.7);
    g.hex(STEEL).tube([V3(x * 1.52, 3.14, z * 1.7), V3(0, 3.75, 0)], 0.052, 5);
  }
  for (const d of BOTH) {
    g.hex(JADE).box(3.2, 0.11, 0.11, 0, 3.16, d * 1.7).box(0.11, 0.11, 3.51, d * 1.52, 3.16, 0);
    g.hex(BRASS).cyl(0.028, 0.028, 3.04, 6, -1.52, 2.82, d * 1.7, 'x');
  }
  const shirts = [0x86acae, 0xb04627, 0xe1b763, LINEN];
  // Full shirts on the outside pegs. The shorter folded cloths in the
  // middle leave a view of the rider and the far lip from both sides.
  for (let j = 0; j < 4; j++) {
    const outer = j===0 || j===3;
    garment(g, -1.14+j*.76, 2.82, -1.68, outer?.535:.635, [1.19,.448,.516,1.43][j], shirts[j], outer);
  }
  g.at(1.54, 0, 0, Math.PI / 2);
  for (let j = 0; j < 3; j++) garment(g, (j-1)*1.188, 3.13, 0, j===1?1.26:.664, [1.47,.715,1.56][j], shirts[3-j]);
  g.pop();
  g.hex(STEEL).cyl(0.19, 0.19, 0.27, 8, 0, 3.61, 0);
  const segments = phone ? 10 : 18, [a, b, c] = ring;
  g.hex(BRASS).box(0.21, 0.098, 0.47, a + 0.103, b + 0.27, c - 0.13);
  g.color(0.38, 2.62, 1.83).surf(S.emissive)
    .tube(Array.from({ length: segments + 1 }, (_, i) => V3(a + Math.cos(i * CIRCLE / segments) * 0.22,
      b + Math.sin(i * CIRCLE / segments) * 0.22, c)), 0.055, 6).surf(S.concrete);
}

const BRASS = 0xbd8646;
export function landingGrilles(scene: THREE.Scene, spec: RideSpec, stop: RideStop) {
  if (spec.id !== 'archive-pipe-lift') return null;
  const m = workshopMetal();
  return stop.gates?.map((box) => {
    const frame = new Geo(), w = box.hz * 2, h = box.hy * 2;
    gate(frame, 0, 0, w, h, false, JADE);
    for (const y of [.492, 1.151, 2.611]) frame.hex(AMBER).box(.121,.091,w,0,y,0);
    for (const d of BOTH) {
      frame.hex(STEEL).box(.139,.346,w/2,0,.229,d * w/4);
      frame.hex(BRASS).box(.139,.457,.319,0,1.346,d*.192);
      frame.hex(STEEL).box(.153,.349,.069,0,1.346,d*.171);
    }
    const mesh = new THREE.Mesh(frame.build(), m);
    mesh.position.set(box.x, box.y - box.hy, box.z);
    scene.add(mesh);
    return mesh;
  });
}

export function hoist(spec: RideSpec, phone: boolean) {
  const archive = spec.id === 'archive-pipe-lift';
  if (!('hoist' in spec) && !archive) return null;
  const ring = 'hoist' in spec ? spec.hoist as readonly [number, number, number] | null : null;
  const laundry = !!ring, paint = laundry ? JADE : AMBER;
  const frame = new Geo(), { hx, hz } = spec.car;
  frame.hex(STEEL).box(2 * hx, 0.16, 2 * hz, 0, -0.13, 0);
  for (let n = 0; n < 13; n++) frame.hex(laundry ? (n % 2 ? TIMBER : 0x9b7347) : (n % 2 ? 0x5f6967 : 0x434e4b))
    .box(2 * hx / 13 - 0.012, 0.07, 2 * hz - 0.12, ((n + 0.5) / 13 - 0.5) * hx * 2, -0.03, 0);
  for (const d of BOTH) {
    frame.hex(paint).box(2 * hx, 0.23, 0.09, 0, -0.105, d * (hz - 0.04))
      .box(0.09, 0.23, 2 * hz, d * (hx - 0.04), -0.105, 0);
    for (let i = -1; i < 1.01; i += 0.5) frame.hex(STEEL).at(i, -0.105, d * (hz - 0.04), 0, 0, 0.45)
      .box(0.15, 0.171, 0.107).pop();
  }
  for (const b of spec.car.boxes.slice(1)) gate(frame, b.x, b.z, Math.max(b.hx, b.hz) * 2, b.hy * 2, b.hx > b.hz, paint);
  if (ring) rigging(frame, phone, ring);
  else if (archive) for (const d of BOTH) {
    frame.hex(STEEL).post(.141, 2.358, .131, hx - .076, 0, d * (hz - .071));
    frame.hex(AMBER).box(.219, .524, .274, hx - .128, 1.563, d * (hz - .143));
    frame.hex(BRASS).box(.143, .113, 2.471, hx - .087, 2.31);
    frame.surf(S.emissive).color(.221, 2.168, 1.571)
      .box(.039, .343, .114, hx - .247, 1.564, d * (hz - .143)).surf(S.concrete);
  } else for (const d of BOTH) {
    frame.hex(STEEL).post(0.14, 2.19, 0.15, -1.68, 0, d * 1.48);
    frame.hex(AMBER).box(0.21, 0.28, 0.25, -1.69, 1.85, d * 1.48);
    frame.surf(S.emissive).color(0.33, 2.23, 1.46).box(0.06, 0.86, 0.071, -1.59, 1.26, d * 1.48).surf(S.concrete);
  }
  const m = workshopMetal(), g = new THREE.Group();
  g.name = spec.id;
  g.add(new THREE.Mesh(frame.build(), m));
  const doors = spec.car.doors.map((b) => {
    const leaf = new Geo();
    gate(leaf, b.x, b.z, Math.max(b.hx, b.hz) * 2, b.hy * 2, b.hx > b.hz, paint);
    const mesh = new THREE.Mesh(leaf.build(), m);
    g.add(mesh);
    return mesh;
  });
  return { g, doors };
}
