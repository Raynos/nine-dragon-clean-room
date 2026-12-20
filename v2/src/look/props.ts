// Props: the things of the story that somebody holds. Yee's lantern, which the Courier carries up the Goldfish Steps
// and hangs; the crowbar, the kitten, the box of dumplings, the shoes; and the crossbow, seen from behind it with the
// two hands that hold it. Each is one mesh, built once before play, all of one material: a quest gives no new shader.
import * as THREE from 'three/webgpu';
import { Geo, NY, PY, S, V3 } from './geo';
import { attribute, float, mix, step } from './tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

let shared: THREE.MeshStandardNodeMaterial | null = null;
/** the one material of every prop: the colour a Geo was given; paper that is lit shines, lacquer and metal are smooth */
export function propMaterial(): THREE.MeshStandardNodeMaterial {
  if (shared) return shared;
  const m = new THREE.MeshStandardNodeMaterial();
  const c: N = attribute('aCol', 'vec4'), s: N = c.w, is = (id: number): N => step(id - 0.1, s).mul(step(s, id + 0.6));
  const glow: N = is(S.emissive), metal: N = is(S.bareMetal).add(is(S.gold)), smooth: N = is(S.lacquer).add(metal);
  m.colorNode = c.xyz.mul(float(1).sub(glow));
  m.emissiveNode = c.xyz.mul(glow);
  m.roughnessNode = mix(float(0.82), float(0.32), smooth);
  m.metalnessNode = metal.mul(0.85);
  return (shared = m);
}
const mesh = (g: Geo): THREE.Mesh => { const m = new THREE.Mesh(g.build(), propMaterial()); m.castShadow = true; return m; };

const BAMBOO = 0xb59a5a, CINNABAR = 0x7a140e, GILT = 0xb8862a, IRON = 0x2a2c2e, INK = 0x14110f;

/**
 * Yee's lantern: six panes of oiled paper between ribs of dark bamboo, a cinnabar cap and foot with gilt rims, a
 * wire bail to carry it by, a red tassel. Its middle is the origin; it hangs from 0.27 above that. It is lit: the
 * story is that it must hang true.
 */
export function lanternGeo(g = new Geo()): Geo {
  const r = 0.13, h = 0.15;
  // the paper, warm from the flame inside
  g.color(1.9, 1.05, 0.38).surf(S.emissive).lathe([[r * 0.66, -h], [r, -h * 0.45], [r, h * 0.45], [r * 0.66, h]], 6);
  // ribs, cap and foot
  g.hex(INK).surf(S.lacquer);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6, x = Math.cos(a) * (r + 0.004), z = Math.sin(a) * (r + 0.004); g.tube([V3(x * 0.68, -h, z * 0.68), V3(x, -h * 0.45, z), V3(x, h * 0.45, z), V3(x * 0.68, h, z * 0.68)], 0.007, 4); }
  g.hex(CINNABAR).cyl(r * 0.7, r * 0.6, 0.045, 6, 0, h, 0, 'y', true).cyl(r * 0.6, r * 0.7, 0.04, 6, 0, -h - 0.04, 0, 'y', true);
  g.hex(GILT).surf(S.gold).cyl(r * 0.73, r * 0.73, 0.012, 6, 0, h - 0.004, 0, 'y', false).cyl(r * 0.73, r * 0.73, 0.012, 6, 0, -h - 0.008, 0, 'y', false).cyl(0.02, 0.012, 0.03, 6, 0, h + 0.045, 0, 'y', true);
  // the bail, and the tassel under it
  g.hex(IRON).surf(S.bareMetal).tube([V3(-r * 0.55, h + 0.03, 0), V3(-r * 0.5, h + 0.09, 0), V3(0, h + 0.12, 0), V3(r * 0.5, h + 0.09, 0), V3(r * 0.55, h + 0.03, 0)], 0.005, 4);
  g.hex(GILT).surf(S.gold).sphere(0.016, 0, -h - 0.06, 0, 6, 4);
  g.hex(0x8f1a10).surf(S.cloth).cyl(0.012, 0.022, 0.13, 5, 0, -h - 0.2, 0, 'y', true);
  return g;
}

/** what a quest puts in the Courier's hands: its middle at the origin, its front to +z */
export function carried(): Record<'crowbar' | 'lantern' | 'kitten' | 'dumplings' | 'shoes', THREE.Mesh> {
  // a crowbar: a hexagon bar in worn red paint, a claw bent over at one end, a flat at the other
  const bar = new Geo();
  bar.hex(0x8a2a20).surf(S.paintedMetal).tube([V3(0, -0.36, 0), V3(0, 0.26, 0)], 0.014, 6);
  bar.hex(IRON).surf(S.bareMetal).tube([V3(0, 0.26, 0), V3(0, 0.33, 0.012), V3(0, 0.37, 0.05), V3(0, 0.36, 0.1)], 0.014, 6).box(0.04, 0.012, 0.05, 0, 0.356, 0.12);
  bar.box(0.034, 0.07, 0.01, 0, -0.39, 0);

  // a kitten, asleep in the hands: a curl of fur, a head on its paws, ears, a tail round it
  const cat = new Geo();
  cat.hex(0xd9b98a).surf(S.cloth).sphere(0.1, 0, 0, -0.02, 10, 6, 0.72, 0.95, 1.3);
  cat.sphere(0.06, 0.02, 0.035, 0.11, 9, 6, 0.9);
  cat.hex(0xb58c5a);
  for (const s of [-1, 1]) cat.cyl(0.022, 0.002, 0.04, 4, 0.02 + s * 0.035, 0.075, 0.1, 'y', false);
  cat.tube([V3(-0.02, 0.0, -0.14), V3(-0.1, -0.02, -0.08), V3(-0.12, -0.03, 0.02), V3(-0.08, -0.035, 0.1)], 0.016, 5, true);
  cat.hex(INK).sphere(0.008, 0.02, 0.03, 0.168, 5, 3);
  cat.hex(0xe9dcc4).sphere(0.03, 0.06, -0.04, 0.12, 6, 4, 0.6, 1, 1.4);

  // dumplings: two bamboo steamers under a woven lid, tied with red string
  const box = new Geo();
  box.hex(BAMBOO).surf(S.timber);
  for (let i = 0; i < 2; i++) box.cyl(0.17, 0.17, 0.062, 14, 0, -0.08 + i * 0.07, 0, 'y', i === 0);
  box.hex(0xa08444).lathe([[0.18, 0.06], [0.18, 0.075], [0.1, 0.1], [0.03, 0.11], [0, 0.11]], 14);
  box.hex(0x3a2c18).cyl(0.174, 0.174, 0.008, 14, 0, -0.016, 0, 'y', false).cyl(0.174, 0.174, 0.008, 14, 0, 0.054, 0, 'y', false);
  box.hex(0x9a1a12).surf(S.cloth).box(0.014, 0.21, 0.37, 0, 0.01, 0).box(0.37, 0.21, 0.014, 0, 0.01, 0);

  // a pair of cloth shoes, soles together, tied by a cord: black uppers, thick soles of sewn cloth
  const shoes = new Geo();
  for (const s of [-1, 1]) {
    shoes.hex(0xbfb49a).surf(S.cloth).box(0.085, 0.022, 0.25, s * 0.05, -0.04, 0, NY);
    shoes.hex(INK).sphere(0.046, s * 0.05, -0.03, 0.055, 8, 5, 0.9, 0.92, 1.5);
    shoes.box(0.082, 0.04, 0.12, s * 0.05, -0.012, -0.055, PY);
  }
  shoes.hex(0x9a1a12).box(0.2, 0.012, 0.012, 0, 0.012, -0.02);
  return { crowbar: mesh(bar), lantern: mesh(lanternGeo()), kitten: mesh(cat), dumplings: mesh(box), shoes: mesh(shoes) };
}

/**
 * The lantern where it was hung: an iron bracket out from a bamboo pole 2.5 m high, and the lantern under its end.
 * The pole's foot is the origin; the arm reaches along +x.
 */
export function hungLantern(): THREE.Mesh {
  const g = new Geo();
  g.hex(BAMBOO).surf(S.timber).cyl(0.03, 0.026, 2.5, 7, 0, 0, 0, 'y', true);
  g.hex(0x6a5a30);
  for (const y of [0.5, 1.05, 1.6, 2.15]) g.cyl(0.033, 0.033, 0.015, 7, 0, y, 0, 'y', false);
  g.hex(IRON).surf(S.bareMetal).tube([V3(0, 2.42, 0), V3(0.3, 2.46, 0), V3(0.5, 2.42, 0), V3(0.52, 2.36, 0)], 0.008, 5).tube([V3(0, 2.2, 0), V3(0.3, 2.44, 0)], 0.006, 4);
  g.at(0.52, 2.36 - 0.27, 0);
  lanternGeo(g);
  g.pop();
  return mesh(g);
}

/**
 * The arc crossbow from behind it, and the hands that hold it: a tiller of dark lacquered wood with cinnabar let into
 * its sides and gilt bands across it; a bolt in its groove; a steel bow bound on with cord; a string that is a line of
 * cold light, and a ring of it at the nose; the right hand on the grip and the left under the fore-end, in the Courier's
 * blue sleeves and leather bracers. The lens looks along -z; the origin is the tiller's middle.
 */
export function crossbow(dress: { stock?: number; accent?: number; coat?: number; cuff?: number; type?: 'company' | 'tram' | 'arc' } = {}): THREE.Mesh {
  const g = new Geo(), SKIN = 0xb98a66, COAT = dress.coat ?? 0x1e2c58, HIDE = 0x4a2c1a;
  const light = dress.accent === undefined ? new THREE.Color(0.45, 1.1, 1.7) : new THREE.Color(dress.accent).multiplyScalar(1.65);
  const COLD: [number, number, number] = [light.r, light.g, light.b];
  // the tiller: a long stock, deeper at the butt, a groove for the bolt along its top
  g.hex(0x241610).surf(S.lacquer).box(0.05, 0.06, 0.52, 0, 0, -0.1).box(0.046, 0.085, 0.16, 0, -0.02, 0.2);
  g.hex(INK).box(0.012, 0.004, 0.36, 0, 0.032, -0.17);
  // (nothing stands higher than the bolt: the eye looks along it)
  // cinnabar panels let into its sides, gilt bands across it, the nut that holds the string
  g.hex(dress.stock ?? CINNABAR);
  for (const s of [-1, 1]) g.box(0.004, 0.034, 0.3, s * 0.026, 0, -0.14, PY | NY);
  g.hex(dress.accent ?? GILT).surf(S.gold).box(0.054, 0.064, 0.012, 0, 0, -0.32).box(0.054, 0.064, 0.01, 0, 0, 0.04).cyl(0.012, 0.012, 0.03, 8, -0.015, 0.03, -0.1, 'x', true);
  // the bolt in its groove: a bamboo shaft, a steel head, cold at its point
  g.hex(BAMBOO).surf(S.timber).cyl(0.0045, 0.0045, 0.26, 5, 0, 0.037, -0.36, 'z', false);
  g.hex(0x3c4046).surf(S.bareMetal).cyl(0.002, 0.007, 0.035, 5, 0, 0.037, -0.395, 'z', false);
  g.color(0.5, 1.2, 1.8).surf(S.emissive).cyl(0.0005, 0.003, 0.012, 4, 0, 0.037, -0.405, 'z', false);
  // the bow: steel, recurved, bound to the nose with cord
  g.hex(0x3c4046).surf(S.bareMetal).tube([V3(-0.27, 0.012, -0.235), V3(-0.22, 0.012, -0.27), V3(-0.12, 0.012, -0.315), V3(0, 0.012, -0.33), V3(0.12, 0.012, -0.315), V3(0.22, 0.012, -0.27), V3(0.27, 0.012, -0.235)], 0.011, 6, true);
  g.hex(0x6b5a3a).surf(S.cloth).cyl(0.034, 0.034, 0.05, 7, 0, -0.012, -0.35, 'z', false);
  // the string and the ring at the nose: cold light
  g.color(...COLD).surf(S.emissive).tube([V3(-0.268, 0.014, -0.235), V3(0, 0.036, -0.1), V3(0.268, 0.014, -0.235)], 0.0018, 4);
  g.cyl(0.03, 0.03, 0.006, 10, 0, 0.012, -0.372, 'z', false);
  // The attachments stay clear of the sight line along the bolt.
  if (dress.type) for (const side of [-1, 1]) {
    const x = side * 0.043;
    if (dress.type === 'tram') {
      g.hex(0x4b2e1d).surf(S.timber).cyl(0.021, 0.021, 0.093, 10, x, 0.002, -0.224, 'z', true);
      for (let i = 0; i < 6; i++) g.hex(dress.accent ?? GILT).surf(S.gold).cyl(0.023, 0.023, 0.005, 10, x, 0.002, -0.22 + i * 0.015, 'z', false);
    } else {
      g.hex(dress.stock ?? INK).surf(S.bareMetal).box(0.036, 0.044, 0.21, x, 0.006, -0.125);
      g.hex(0x2a2521).box(0.023, 0.009, 0.177, x, 0.028, -0.125);
      if (dress.type === 'arc') {
        for (let i = 0; i < 8; i++) g.color(...COLD).surf(S.emissive).cyl(0.014, 0.014, 0.008, 9, x, 0.022, -0.2 + 0.019 * i, 'z', true);
      } else g.hex(dress.accent ?? GILT).surf(S.gold).box(0.009, 0.003, 0.144, x, 0.033, -0.125);
    }
  }
  // the grip and its guard
  g.hex(0x241610).surf(S.lacquer).box(0.038, 0.12, 0.05, 0, -0.085, 0.08);
  g.hex(GILT).surf(S.gold).tube([V3(0, -0.03, -0.02), V3(0, -0.075, -0.01), V3(0, -0.085, 0.05)], 0.004, 4);
  // the right hand on the grip: fingers round it, the thumb over, the wrist in its bracer, the sleeve behind
  const hand = (side: number, x: number, y: number, z: number, ax: number, ay: number, az: number): void => {
    g.hex(SKIN).surf(S.cloth).sphere(0.043, x, y, z, 8, 5, 0.9, 1, 1.12);
    for (let i = 0; i < 4; i++) g.sphere(0.014, x - side * 0.034, y + 0.03 - i * 0.02, z - 0.012 + i * 0.004, 5, 3, 0.85, 1.3, 1);
    g.sphere(0.016, x + side * 0.012, y + 0.04, z - 0.03, 5, 3, 0.8, 1, 1.6);
    const wx = x + ax * 0.06, wy = y + ay * 0.06, wz = z + az * 0.06;
    g.hex(HIDE).surf(S.cloth).tube([V3(wx, wy, wz), V3(x + ax * 0.2, y + ay * 0.2, z + az * 0.2)], 0.04, 8, true);
    g.hex(GILT).surf(S.gold).tube([V3(x + ax * 0.075, y + ay * 0.075, z + az * 0.075), V3(x + ax * 0.09, y + ay * 0.09, z + az * 0.09)], 0.042, 8);
    g.hex(COAT).surf(S.cloth).tube([V3(x + ax * 0.19, y + ay * 0.19, z + az * 0.19), V3(x + ax * 0.34, y + ay * 0.34, z + az * 0.34), V3(x + ax * 0.75, y + ay * 0.75, z + az * 0.75)], 0.062, 8);
    g.hex(dress.cuff ?? 0x8f1a10).tube([V3(x + ax * 0.185, y + ay * 0.185, z + az * 0.185), V3(x + ax * 0.2, y + ay * 0.2, z + az * 0.2)], 0.064, 8);
  };
  hand(-1, 0.012, -0.085, 0.082, 0.42, -0.6, 0.68);
  hand(1, -0.018, -0.058, -0.2, -0.62, -0.5, 0.6);
  return mesh(g);
}
