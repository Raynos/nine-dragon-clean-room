// Weapon and prop meshes. Local space of a hand: +Z runs along the blade / barrel, origin at the grip.
import * as THREE from 'three';
import { GeoBuilder, rgb, type RGB } from '../world/geo';

export interface WeaponMesh {
  group: THREE.Group;
  /** blade length from the grip (for trails / reach) */
  len: number;
  /** where the trail starts along +Z */
  base: number;
  glow: number;
}

const STEEL: RGB = rgb(0x8f9db4);
const DARK: RGB = rgb(0x14171f);
const GOLD: RGB = rgb(0xc9a24e);
const RED: RGB = rgb(0xb5382a);
const WOOD: RGB = rgb(0x4a2f22);

function fin(g: GeoBuilder, len: number, base: number, glow: number): WeaponMesh {
  const group = g.build();
  group.traverse((o) => { (o as THREE.Mesh).frustumCulled = false; });
  return { group, len, base, glow };
}
/** box whose long axis is Z, given z range */
function zbox(g: GeoBuilder, kind: string, z0: number, z1: number, sx: number, sy: number, c: RGB, params?: number[], x = 0, y = 0, id?: number) {
  g.box(kind, x, y, (z0 + z1) / 2, sx, sy, z1 - z0, c, { params: params ? [params[0], params[1] ?? 0, 0, 0] : undefined, id });
}

export function makeJian(color = 0x4ff0ff): WeaponMesh {
  const g = new GeoBuilder(0);
  const neon = rgb(color);
  const id = g.nextId();
  zbox(g, 'solid', -0.17, -0.13, 0.04, 0.04, GOLD, undefined, 0, 0, id); // pommel
  zbox(g, 'solid', -0.13, 0.05, 0.026, 0.03, RED, undefined, 0, 0, id); // grip
  zbox(g, 'solid', 0.05, 0.085, 0.15, 0.04, GOLD); // guard
  // blade: flat, tapering in three sections
  const bid = g.nextId();
  zbox(g, 'solid', 0.085, 0.6, 0.05, 0.012, STEEL, undefined, 0, 0, bid);
  zbox(g, 'solid', 0.6, 0.92, 0.042, 0.01, STEEL, undefined, 0, 0, bid);
  zbox(g, 'solid', 0.92, 1.04, 0.026, 0.008, STEEL, undefined, 0, 0, bid);
  // neon filament down the fuller and both edges
  zbox(g, 'neon', 0.1, 0.98, 0.012, 0.016, neon, [2.6, 0]);
  zbox(g, 'neon', 0.1, 0.9, 0.004, 0.006, neon, [1.6, 0], 0.026);
  zbox(g, 'neon', 0.1, 0.9, 0.004, 0.006, neon, [1.6, 0], -0.026);
  // tassel
  g.beam('solid', [0, 0, -0.17], [0, -0.16, -0.22], 0.012, 0.012, RED);
  return fin(g, 1.04, 0.12, 1);
}

export function makeGuandao(color = 0xff5a36): WeaponMesh {
  const g = new GeoBuilder(0);
  const neon = rgb(color);
  g.cyl('solid', 0, 0, 0, 0.022, 0.022, 1, 6, WOOD, { caps: true });
  // GeoBuilder cylinders stand on Y: build the pole from boxes along Z instead
  const g2 = new GeoBuilder(0);
  zbox(g2, 'solid', -0.85, 1.05, 0.036, 0.036, WOOD);
  zbox(g2, 'solid', -0.92, -0.85, 0.05, 0.05, GOLD);
  zbox(g2, 'solid', 1.02, 1.1, 0.07, 0.06, GOLD);
  for (const z of [-0.3, 0.3]) zbox(g2, 'solid', z, z + 0.05, 0.044, 0.044, RED);
  // the crescent blade: broad, curving back, with the hook on its spine
  const id = g2.nextId();
  zbox(g2, 'solid', 1.1, 1.5, 0.016, 0.2, STEEL, undefined, 0, 0.05, id);
  zbox(g2, 'solid', 1.5, 1.74, 0.014, 0.16, STEEL, undefined, 0, 0.09, id);
  zbox(g2, 'solid', 1.74, 1.9, 0.012, 0.09, STEEL, undefined, 0, 0.14, id);
  // hook: points back toward the wielder from the spine
  zbox(g2, 'solid', 1.3, 1.36, 0.016, 0.14, STEEL, undefined, 0, -0.1, id);
  zbox(g2, 'solid', 1.16, 1.36, 0.016, 0.04, STEEL, undefined, 0, -0.16, id);
  // edge glow
  zbox(g2, 'neon', 1.12, 1.5, 0.02, 0.014, neon, [2.6, 0], 0, 0.155);
  zbox(g2, 'neon', 1.5, 1.74, 0.018, 0.014, neon, [2.6, 0], 0, 0.175);
  zbox(g2, 'neon', 1.74, 1.9, 0.016, 0.012, neon, [2.6, 0], 0, 0.19);
  zbox(g2, 'neon', 1.16, 1.34, 0.02, 0.012, neon, [2.0, 0], 0, -0.185);
  // red horsehair tassel under the blade
  g2.beam('solid', [0, -0.03, 1.08], [0, -0.26, 1.0], 0.03, 0.03, RED);
  return fin(g2, 1.9, 1.05, 1);
}

export function makeRopeDart(color = 0xffd27a): WeaponMesh {
  const g = new GeoBuilder(0);
  zbox(g, 'solid', -0.08, 0.06, 0.03, 0.03, RED);
  zbox(g, 'solid', 0.06, 0.1, 0.05, 0.05, GOLD);
  void color;
  return fin(g, 0.2, 0.05, 1);
}
/** the dart head itself (flies on the rope) */
export function makeDartHead(color = 0xffd27a): THREE.Group {
  const g = new GeoBuilder(0);
  const neon = rgb(color);
  zbox(g, 'solid', -0.06, 0.1, 0.05, 0.016, STEEL);
  zbox(g, 'solid', 0.1, 0.24, 0.03, 0.012, STEEL);
  zbox(g, 'neon', -0.04, 0.22, 0.012, 0.02, neon, [3, 0]);
  zbox(g, 'solid', -0.1, -0.06, 0.03, 0.03, GOLD);
  const grp = g.build();
  grp.traverse((o) => { (o as THREE.Mesh).frustumCulled = false; });
  return grp;
}

export function makeCrossbow(color = 0x39ff88): WeaponMesh {
  const g = new GeoBuilder(0);
  const neon = rgb(color);
  const id = g.nextId();
  zbox(g, 'solid', -0.22, 0.42, 0.05, 0.06, WOOD, undefined, 0, 0, id); // stock
  zbox(g, 'solid', -0.3, -0.2, 0.045, 0.12, WOOD, undefined, 0, -0.04, id); // butt
  zbox(g, 'solid', -0.04, 0.02, 0.035, 0.12, DARK, undefined, 0, -0.08); // grip
  // magazine box on top: the Zhuge repeater's signature
  zbox(g, 'solid', 0.0, 0.34, 0.06, 0.13, rgb(0x5a3a28), undefined, 0, 0.095);
  zbox(g, 'solid', 0.0, 0.34, 0.066, 0.02, GOLD, undefined, 0, 0.165);
  zbox(g, 'neon', 0.04, 0.3, 0.068, 0.012, neon, [2.2, 0], 0, 0.11);
  // lever
  g.beam('solid', [0, 0.16, 0.0], [0, 0.22, -0.2], 0.02, 0.02, DARK);
  // prod (bow arms), swept back
  g.beam('solid', [0, 0.01, 0.4], [0.32, 0.01, 0.26], 0.03, 0.022, DARK);
  g.beam('solid', [0, 0.01, 0.4], [-0.32, 0.01, 0.26], 0.03, 0.022, DARK);
  g.beam('neon', [0.32, 0.01, 0.26], [0, 0.01, 0.1], 0.006, 0.006, neon, undefined, [1.8, 0]);
  g.beam('neon', [-0.32, 0.01, 0.26], [0, 0.01, 0.1], 0.006, 0.006, neon, undefined, [1.8, 0]);
  zbox(g, 'solid', 0.42, 0.47, 0.03, 0.03, GOLD); // muzzle
  // iron sights
  zbox(g, 'solid', 0.4, 0.42, 0.008, 0.03, DARK, undefined, 0, 0.19);
  zbox(g, 'neon', 0.405, 0.415, 0.01, 0.01, neon, [3, 0], 0, 0.205);
  return fin(g, 0.47, 0.4, 1);
}

export function makeFirework(color = 0xffb040): WeaponMesh {
  const g = new GeoBuilder(0);
  const neon = rgb(color);
  // a bundle of four lacquered bamboo tubes bound with brass
  for (const [x, y] of [[-0.04, 0.04], [0.04, 0.04], [-0.04, -0.04], [0.04, -0.04]]) {
    zbox(g, 'solid', -0.1, 0.62, 0.07, 0.07, RED, undefined, x, y + 0.04);
    zbox(g, 'solid', 0.6, 0.64, 0.05, 0.05, DARK, undefined, x, y + 0.04);
  }
  for (const z of [-0.06, 0.24, 0.52]) zbox(g, 'solid', z, z + 0.04, 0.17, 0.17, GOLD, undefined, 0, 0.04);
  zbox(g, 'solid', -0.02, 0.04, 0.04, 0.13, DARK, undefined, 0, -0.1); // grip
  zbox(g, 'solid', 0.3, 0.34, 0.035, 0.1, DARK, undefined, 0, -0.08); // foregrip
  zbox(g, 'neon', 0.08, 0.2, 0.172, 0.02, neon, [2.4, 3], 0, 0.04);
  zbox(g, 'solid', -0.3, -0.1, 0.05, 0.08, WOOD, undefined, 0, 0.0); // stock
  // fuse
  g.beam('neon', [0, 0.13, -0.08], [0.03, 0.2, -0.14], 0.008, 0.008, rgb(0xffe9a0), undefined, [3, 5]);
  return fin(g, 0.64, 0.6, 1);
}

/** fan of talismans in the hand */
export function makeTalismans(color = 0xb48cff): WeaponMesh {
  const g = new GeoBuilder(0);
  const neon = rgb(color);
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.2;
    const x = Math.sin(a) * 0.16, z = 0.05 + Math.cos(a) * 0.16;
    g.box('solid', x, 0, z, 0.05, 0.004, 0.2, rgb(0xe8d890), { rotY: a });
    g.box('neon', x, 0.004, z, 0.012, 0.004, 0.14, neon, { rotY: a, params: [2.4, i + 3, 0, 0] });
  }
  return fin(g, 0.3, 0.1, 1);
}

/** oil-paper umbrella: canopy opens along +Y (handle hangs down) */
export function makeUmbrella(color = 0xb5382a): THREE.Group {
  const g = new GeoBuilder(0);
  const c = rgb(color);
  const ribs = 12;
  const R = 1.25, drop = 0.34;
  for (let i = 0; i < ribs; i++) {
    const a0 = (i / ribs) * Math.PI * 2, a1 = ((i + 1) / ribs) * Math.PI * 2;
    const p0 = [Math.cos(a0) * R, -drop, Math.sin(a0) * R], p1 = [Math.cos(a1) * R, -drop, Math.sin(a1) * R];
    const m0 = [Math.cos(a0) * R * 0.5, -drop * 0.3, Math.sin(a0) * R * 0.5], m1 = [Math.cos(a1) * R * 0.5, -drop * 0.3, Math.sin(a1) * R * 0.5];
    const shade = i % 2 ? 0.82 : 1;
    const cc: RGB = [c[0] * shade, c[1] * shade, c[2] * shade];
    const id = g.nextId();
    g.triangle('solid_ds', [0, 0, 0], m1, m0, cc, id, [0.35, 0, 0, 0]);
    g.triangle('solid_ds', m0, m1, p1, cc, id, [0.35, 0, 0, 0]);
    g.triangle('solid_ds', m0, p1, p0, cc, id, [0.35, 0, 0, 0]);
    g.beam('solid', [0, -0.01, 0], p0, 0.012, 0.012, DARK);
    g.beam('solid', [Math.cos(a0) * 0.12, -0.5, Math.sin(a0) * 0.12], m0, 0.008, 0.008, DARK);
  }
  g.beam('solid', [0, 0.1, 0], [0, -1.15, 0], 0.022, 0.022, WOOD);
  g.box('solid', 0, 0.1, 0, 0.05, 0.06, 0.05, GOLD);
  const grp = g.build();
  grp.traverse((o) => { (o as THREE.Mesh).frustumCulled = false; });
  return grp;
}

// ---------------------------------------------------------------- enemy gear
export function makePipe(): WeaponMesh {
  const g = new GeoBuilder(0);
  zbox(g, 'solid', -0.12, 0.8, 0.035, 0.035, rgb(0x5a6068));
  zbox(g, 'solid', 0.74, 0.86, 0.06, 0.06, rgb(0x70504a));
  return fin(g, 0.86, 0.2, 0);
}
export function makeShiv(color = 0xff4fa3): WeaponMesh {
  const g = new GeoBuilder(0);
  zbox(g, 'solid', -0.1, 0.02, 0.028, 0.03, DARK);
  zbox(g, 'solid', 0.02, 0.4, 0.04, 0.008, STEEL);
  zbox(g, 'neon', 0.04, 0.38, 0.006, 0.012, rgb(color), [2.4, 0], 0.018);
  return fin(g, 0.4, 0.05, 1);
}
export function makeHammer(color = 0xffb040): WeaponMesh {
  const g = new GeoBuilder(0);
  zbox(g, 'solid', -0.5, 1.0, 0.045, 0.045, WOOD);
  zbox(g, 'solid', 0.95, 1.3, 0.3, 0.42, rgb(0x4a4f5a));
  zbox(g, 'solid', 0.93, 1.32, 0.32, 0.06, GOLD, undefined, 0, 0.2);
  zbox(g, 'solid', 0.93, 1.32, 0.32, 0.06, GOLD, undefined, 0, -0.2);
  zbox(g, 'neon', 1.0, 1.25, 0.31, 0.04, rgb(color), [2.2, 0]);
  return fin(g, 1.3, 0.9, 1);
}
export function makeSpear(color = 0x9fe8ff): WeaponMesh {
  const g = new GeoBuilder(0);
  zbox(g, 'solid', -0.9, 1.3, 0.03, 0.03, rgb(0xd8dce4));
  zbox(g, 'solid', 1.3, 1.36, 0.07, 0.05, GOLD);
  zbox(g, 'solid', 1.36, 1.72, 0.05, 0.012, STEEL);
  zbox(g, 'neon', 1.38, 1.7, 0.01, 0.018, rgb(color), [2.6, 0]);
  g.beam('solid', [0, -0.02, 1.3], [0, -0.22, 1.22], 0.03, 0.03, RED);
  return fin(g, 1.72, 1.3, 1);
}
export function makePistol(color = 0xff4fa3): WeaponMesh {
  const g = new GeoBuilder(0);
  zbox(g, 'solid', -0.03, 0.03, 0.03, 0.11, DARK, undefined, 0, -0.05);
  zbox(g, 'solid', -0.06, 0.26, 0.036, 0.05, rgb(0x3a3f4a), undefined, 0, 0.02);
  zbox(g, 'neon', 0.0, 0.24, 0.04, 0.008, rgb(color), [2.6, 0], 0, 0.03);
  return fin(g, 0.26, 0.2, 1);
}
export function makeStaff(color = 0xb48cff): WeaponMesh {
  const g = new GeoBuilder(0);
  zbox(g, 'solid', -0.8, 0.9, 0.03, 0.03, WOOD);
  zbox(g, 'solid', 0.9, 0.96, 0.08, 0.08, GOLD);
  g.ball('neon', 0, 0, 1.04, 0.07, 0.07, 0.07, rgb(color), { params: [3, 0, 0, 0] });
  return fin(g, 1.1, 0.9, 1);
}
/** twin war fans (madam boss) */
export function makeFan(color = 0xff4fa3): WeaponMesh {
  const g = new GeoBuilder(0);
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.24;
    g.beam('solid', [0, 0, 0], [Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5], 0.03, 0.006, i % 2 ? RED : GOLD);
    g.beam('neon', [Math.sin(a) * 0.46, 0, Math.cos(a) * 0.46], [Math.sin(a + 0.24) * 0.46, 0, Math.cos(a + 0.24) * 0.46], 0.012, 0.01, rgb(color), undefined, [2.4, 0]);
  }
  return fin(g, 0.5, 0.1, 1);
}
