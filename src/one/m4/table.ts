// The table on the roof with what they eat at it: rice, three dishes, soup and tea, and steamers from the catalogue. In metres of its own, its middle at zero.
import * as THREE from 'three/webgpu';
import { openProps } from '../../look/catalogue/catalogue';
import { Green } from '../../look/green/green';
import type { Paint, RGB, Shape, V3 } from '../../look/hall/paints';
import { household } from '../../look/hall/stock';
import { dice } from '../../look/stand/street';
import { BARE, CHINA, WOOD, between, bowl, legs, plain, soft, turned, worn } from '../../look/things/make';

/** half its top, and how high that is */ export const TOP = { x: 1.1, z: 0.6, high: 0.78 } as const;
const flat = (tint: RGB, more: Partial<Paint> = {}): Paint => plain(tint, more);
/** what is eaten: the bowls and plates of four, tea, and the dishes in the middle. Drawn at the middle of a table's top */
function meal(s: Shape): void {
  const glaze = flat([0.05, 0.12, 0.22], { wet: 0.95 }), clay = flat([0.17, 0.06, 0.03], { wet: 0.55 }), stick = flat([0.3, 0.11, 0.045], { wet: 0.4 }), rice = flat([0.72, 0.7, 0.62]), plate = (x: number, z: number, q: number): void => turned(s, [x, 0, z], [[q * 0.5, 0], [q * 0.62, 0.012], [q, 0.028], [q * 0.97, 0.032], [q * 0.6, 0.016], [0, 0.014]], CHINA, 18, { paints: [CHINA, CHINA, glaze, CHINA, CHINA] });
  const place = (x: number, z: number, turn: number, full: boolean): void => s.at([x, 0, z], turn, () => { bowl(s, [0, 0, 0], 0.062, 0.055, CHINA, CHINA, 16); if (full) soft(s, [0, 0.034, 0], [0.1, 0.034, 0.1], rice, 3, 10, 2.2); bowl(s, [0.15, 0, -0.03], 0.032, 0.045, glaze, CHINA, 12); s.tube([[0.09, 0.004, 0.11], [0.098, 0.006, -0.12]], 0.0035, stick, 5); s.tube([[0.102, 0.004, 0.11], [0.106, 0.006, -0.12]], 0.0035, stick, 5); });
  place(0.2, 0.44, 180, true); place(0.93, 0.08, 90, true); place(-0.93, -0.1, -90, false); place(-0.05, -0.45, 0, true);
  const lumps = (x: number, z: number, n: number, reach: number, size: V3, all: readonly RGB[], wet: number): void => { const r = dice(Math.round(x * 100) * 7 + Math.round(z * 100) + 900); for (let i = 0; i < n; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.4) / n) * reach, up = 0.016 + 0.02 * (1 - d / reach) * 1.6; soft(s, [x + Math.cos(a) * d, up, z + Math.sin(a) * d], [size[0] * between(r, 0.8, 1.2), size[1], size[2] * between(r, 0.8, 1.2)], flat(all[i % all.length]!, { wet }), i, 7); } };
  plate(-0.42, 0.12, 0.15); lumps(-0.42, 0.12, 16, 0.095, [0.045, 0.034, 0.04], [[0.24, 0.055, 0.02], [0.32, 0.09, 0.03], [0.2, 0.04, 0.018]], 0.9);
  plate(0.42, 0.14, 0.15); lumps(0.42, 0.14, 20, 0.1, [0.07, 0.022, 0.028], [[0.04, 0.17, 0.03], [0.07, 0.24, 0.05], [0.28, 0.38, 0.14]], 0.8);
  plate(0.36, -0.3, 0.13); lumps(0.36, -0.3, 7, 0.075, [0.07, 0.05, 0.07], [[0.75, 0.68, 0.54]], 0.1);
  bowl(s, [-0.45, 0, -0.26], 0.13, 0.085, glaze, CHINA, 20); turned(s, [-0.45, 0.062, -0.26], [[0.112, 0], [0, 0.001]], flat([0.4, 0.2, 0.05], { wet: 1 }), 20);
  // the teapot
  s.at([0.02, 0, 0.27], 40, () => { turned(s, [0, 0, 0], [[0.05, 0], [0.078, 0.03], [0.082, 0.065], [0.055, 0.105], [0.05, 0.11], [0.02, 0.122], [0.009, 0.126], [0.014, 0.14], [0, 0.146]], clay, 18); s.tube([[0.07, 0.05, 0], [0.108, 0.07, 0], [0.128, 0.108, 0]], 0.0105, clay, 8, true); s.tube([[-0.066, 0.095, 0], [-0.112, 0.092, 0], [-0.118, 0.055, 0], [-0.076, 0.038, 0]], 0.007, clay, 7); });
}
/** the table, and all that is drawn on it */
export function laid(s: Shape): void { worn(s, [-TOP.x, TOP.high - 0.05, -TOP.z], [TOP.x, TOP.high, TOP.z], WOOD, BARE, 0.014); legs(s, TOP.x * 1.9, TOP.z * 1.84, TOP.high - 0.05, 0.065, WOOD, { rungs: 0.14 }); s.at([0, TOP.high, 0], 0, () => meal(s)); }
/** the stools of those `sits`, one that waits for him, and the steamers. Without a page there is none of it; if they do not come, the table stands without them */
export async function about(sits: readonly { readonly x: number; readonly z: number }[]): Promise<THREE.Object3D[]> {
  const homes = await household((put) => { put('newspapers', [0.8, TOP.high, -0.36], 24); put('rice-cooker', [-0.78, TOP.high, 0.38], 160); for (const [i, { x, z }] of sits.entries()) put('wood-stool', [x, 0, z], i * 40); put('wood-stool', [-0.95, 0, -1.05], 20); }); if (typeof document === 'undefined') return homes;
  try { const props = await openProps(), g = new Green(), put = (name: 'steamer' | 'pears', at: V3, turn: number): void => { g.at(at, turn, () => { props.put(g, name, { near: 2 }); }); }; put('steamer', [0.05, TOP.high, 0.02], 180); put('steamer', [-0.2, TOP.high, -0.08], 150); put('steamer', [0.62, TOP.high, -0.32], 210); put('pears', [0.72, TOP.high, 0.34], 190); return [...homes, props.mesh(g)]; }
  catch (e) { console.warn('the table stands without its steamers:', e); return homes; }
}
