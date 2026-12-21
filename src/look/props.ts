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

/** The first-person bow and both hands share a draw. In the lens frame
 * the bolt travels down -Z and the stock runs back towards the shoulder. */
export function crossbow(dress: { stock?: number; accent?: number; coat?: number; cuff?: number; type?: 'company' | 'tram' | 'arc' } = {}): THREE.Mesh {
  const g = new Geo(), hide = 0x43271f, brass = 0xc9974b, steel = 0x47545d;
  const trim = dress.accent ?? GILT, enamel = dress.stock ?? CINNABAR;
  const light = dress.accent === undefined ? new THREE.Color(.38, 1.05, 1.65) : new THREE.Color(trim).multiplyScalar(1.4);
  const glow = () => g.color(light.r, light.g, light.b).surf(S.emissive);
  // Chamfered walnut tiller, with the receiver let into its upper edges.
  g.hex(0x4b2418).surf(S.timber).box(.052, .047, .523, 0, -.003, -.095);
  g.hex(0x2e1b18).surf(S.lacquer).box(.046, .07, .22, 0, -.019, .153);
  g.hex(INK).surf(S.bareMetal).box(.036, .01, .44, 0, .024, -.134);
  for (const side of [-1, 1]) {
    const x = side * .024;
    g.hex(0x682f1c).surf(S.lacquer).cyl(.009, .011, .47, 10, x, .017, -.355, 'z');
    g.hex(steel).surf(S.bareMetal).cyl(.005, .005, .39, 10, side * .012, .029, -.36, 'z');
    g.hex(brass).surf(S.gold).box(.0025, .002, .42, x, .028, -.14);
    g.hex(enamel).surf(S.lacquer).box(.009, .02, .41, side * .028, .003, -.137);
    // Each drum sits below the path of the string. The gear colour is
    // enamel between seams rather than a solid luminous block.
    const drumX = side * .043;
    const n = dress.type === 'arc' ? 7 : dress.type === 'tram' ? 5 : 3;
    g.hex(dress.type === 'tram' ? hide : 0x253138).surf(S.bareMetal).cyl(.016, .017, .167, 12, drumX, .006, -.245, 'z');
    g.hex(steel).cyl(.017, .009, .018, 12, drumX, .006, -.078, 'z');
    for (let i = 0; i <= n; i++) {
      const z = -.245 + i * .16 / n;
      g.hex(i === 0 || i === n ? brass : trim).surf(S.gold).cyl(.018, .018, .005, 12, drumX, .006, z, 'z');
    }
    if (dress.type === 'arc') glow().box(.003, .003, .15, drumX, .023, -.161);
    else g.hex(enamel).surf(S.lacquer).box(.008, .003, .15, drumX, .023, -.161);
    // Laminate and narrow polished back follow the same recurved limb.
    const limb = (y: number) => [
      V3(side * .026, y, -.335), V3(side * .095, y + .008, -.324),
      V3(side * .167, y + .012, -.304), V3(side * .223, y + .007, -.275),
      V3(side * .261, y, -.242), V3(side * .28, y + .003, -.247)
    ];
    g.hex(0x182127).surf(S.bareMetal).tube(limb(.01), .011, 10, true);
    g.hex(0x758389).tube(limb(.019), .0045, 8, true);
    const band = (x: number, y: number, z: number, r: number, w: number) => {
      g.cyl(r, r, w, 10, side * x - w / 2, y, z, 'x');
    };
    g.hex(brass).surf(S.gold);
    band(.043, .014, -.333, .019, .021);
    band(.105, .02, -.322, .015, .006);
    band(.269, .014, -.244, .015, .012);
    for (let i = 0; i < 7; i++) {
      const x = .053 + i * .006;
      g.hex(i % 3 ? 0x6d1a15 : enamel).surf(S.cloth);
      band(x, .016, -.334 + (x - .03) * .16, .016, .0056);
    }
    g.hex(0xc5bba4).surf(S.cloth).tube([V3(side * .268, .017, -.24), V3(side * .035, .033, -.109)], .0016, 5);
    glow().tube([V3(side * .036, .033, -.11), V3(0, .037, -.09)], .0017, 5);
    // Two ears guide the sight. Leave the centre open in aim.
    g.hex(0x253239).surf(S.bareMetal).cyl(.005, .003, .023, 8, side * .021, .026, -.333);
    glow().sphere(.0025, side * .021, .049, -.333, 8, 4);
    // Riveted latch cheeks and the brass axle of the rolling nut.
    g.hex(0x29343a).surf(S.bareMetal).box(.013, .014, .063, side * .021, .032, -.065);
    for (const z of [-.088, -.046]) g.hex(brass).surf(S.gold).cyl(.0034, .003, .002, 8, side * .021, .039, z);
  }
  g.hex(brass).surf(S.gold).cyl(.007, .007, .062, 12, -.031, .031, -.027, 'x');
  g.hex(0x292022).surf(S.lacquer).cyl(.009, .009, .028, 10, -.014, .031, -.027, 'x');
  // The bolt, steel broadhead, and feather binding in the exposed channel.
  g.hex(BAMBOO).surf(S.timber).cyl(.004, .004, .283, 9, 0, .036, -.37, 'z');
  g.hex(steel).surf(S.bareMetal).cyl(.001, .008, .038, 7, 0, .036, -.408, 'z');
  for (let i = 0; i < 4; i++) g.hex(CINNABAR).surf(S.cloth).cyl(.005, .005, .006, 9, 0, .036, -.146 + i * .009, 'z');
  glow().cyl(.001, .003, .012, 6, 0, .036, -.415, 'z');
  g.hex(0x241610).surf(S.lacquer).box(.038, .12, .05, 0, -.085, .08);
  g.hex(GILT).surf(S.gold).tube([V3(0, -.03, -.02), V3(0, -.075, -.01), V3(0, -.085, .05)], .004, 6);

  // A fingerless glove wraps around the side of the grip. The support
  // thumb rests against the stock, clear of the path of the bowstring.
  function hand(side: number, x: number, y: number, z: number, ax: number, ay: number, az: number) {
    const wrist = (t: number) => V3(x + ax * t, y + ay * t, z + az * t);
    g.hex(hide).surf(S.cloth).sphere(.044, x, y, z, 12, 7, .94, .87, 1.15);
    for (let i = 0; i < 4; i++) {
      const fy = y + .023 - i * .016, fx = x - side * .029;
      g.hex(0xa96749).surf(S.cloth).tube([V3(fx, fy, z), V3(fx - side * .006, fy, z - .025),
        V3(fx - side * .023, fy, z - .034)], .0087, 7, true);
    }
    const tx = x + side * .017;
    g.hex(0xbb7953).tube([V3(x + side * .023, y, z + .015), V3(tx, y + .024, z - .009),
      V3(tx, y + .032, z - .042)], .013, 9);
    g.sphere(.013, tx, y + .032, z - .042, 9, 5);
    g.hex(hide).tube([wrist(.018), wrist(.196)], .039, 10, true);
    for (const t of [.064, .079, .16]) g.hex(brass).surf(S.gold).tube([wrist(t), wrist(t + .007)], .041, 10);
    g.hex(dress.coat ?? 0x1e2c58).surf(S.cloth).tube([wrist(.183), wrist(.35), wrist(.75)], .062, 10, true);
    g.hex(dress.cuff ?? CINNABAR).tube([wrist(.182), wrist(.202)], .064, 10);
  }
  hand(1, .025, -.08, .078, .42, -.6, .68);
  hand(-1, -.033, -.052, -.244, -.62, -.5, .6);
  return mesh(g);
}
