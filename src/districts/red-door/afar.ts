// The theatre as one sees it from across the gorge, from the cable car of mission 1 on: until 24 December 2026 a bare grey block of the plain city stood there, for the terrace's own look goes when he is
// 130 m away. In the look that is always there (src/zone/city/skyline.ts):
//   far off   its two walls over the gorge with the very windows, balconies and washing that hang there near by (afar.json, read by tools/zone/theatre-afar.mjs), flat. Away while the terrace itself stands
//   always    its name down the corner, 24 m tall; a line of light and bulbs along the roof's edge
// Once mission 6 is over none of it is there any more, at once and in every game loaded later. Not one solid thing of its own: the sign hangs 28 m over the terrace.
import * as THREE from 'three/webgpu';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { spot } from '../../look/street/where';
import { stands } from '../../zone/city/now';
import afar from './afar.json';
import { FOOT, HIGH, HUNG, LOW, WALLS } from './afar-where';
import name from './name-down.webp?url';

/** after which mission the theatre lies on its terrace (m6.ts) */ const FALLS = 'm6';
const plain = (tint: V3, glow = 0): Paint => ({ scan: 'plain', tint, ...(glow && { glow }) });
const WALL: readonly Paint[] = [/* (as bright as the kit's wall is near by, measured from one spot just before and just after the change; the scan of cast concrete was a grid of dots from here) */ { scan: 'concrete-stained', tint: [.47, .45, .54], grime: .5 }, { scan: 'concrete-stained', tint: [.4, .38, .45], grime: .6 }], BAND: Paint = { scan: 'concrete-stained', tint: [.41, .39, .47], grime: .6 }, IRON = plain([.05, .035, .035]), BOARD = plain([.16, .012, .015]);
const TUBE = plain([1, .1, .05], 1), GOLD = plain([.46, .25, .1], .05), BULB = plain([1, .74, .4], .9);
const TIN: readonly Paint[] = [[.3, .13, .09], [.13, .22, .2], [.28, .25, .22], [.24, .17, .1]].map((t) => plain(t as unknown as V3)), CLOTH: readonly Paint[] = [[.62, .12, .1], [.75, .7, .6], [.12, .3, .42], [.72, .5, .14], [.2, .4, .3]].map((t) => plain(t as unknown as V3));
/** how far before the plain city's wall, and behind the walls that stand there near by (m) */ const BACK = -.14;

/** the two walls, flat; for a phone without the windows' frames */
export function walls(phone = false): Shape {
  const s = new Shape(), on = (i: number, draw: (long: number) => void): void => { const w = WALLS[i]!, a = spot(w.from[0], w.from[1]), b = spot(w.to[0], w.to[1]); s.at([a[0], FOOT, a[2]], w.turn, () => draw(Math.hypot(b[0] - a[0], b[2] - a[2]))); }, flat = (x0: number, y0: number, x1: number, y1: number, z: number, by: Paint): void => s.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], by);
  WALLS.forEach((_, i) => on(i, (long) => {
    flat(i ? 0 : -1.02, LOW, long, HIGH, BACK, WALL[i]!); for (let y = LOW + 2.9; y < HIGH - 1; y += 2.9) flat(i ? 0 : -1.02, y - .12, long, y + .12, BACK + .03, BAND);
    for (const [wall, x, y, w, h, lit, r, g, b] of afar.panes as number[][]) { if (wall !== i) continue; const cx = x! / 100, cy = y! / 100, hw = w! / 200, hh = h! / 200, dim = b! > 200 ? .32 : .5, /* (the evening sun is on them too: in the room's full colour they stood out of the wall as paper squares, measured beside the near ones) */ tint = [r! / 255 * dim, g! / 255 * dim, b! / 255 * dim] as const, seed = (x! * 7 + y! * 3) % 5;
      if (!phone) flat(cx - hw - .12, cy - hh - .12, cx + hw + .12, cy + hh + .12, BACK + .05, IRON);
      if (lit! < 5) { flat(cx - hw, cy - hh, cx + hw, cy + hh, BACK + .08, plain([.006, .007, .01])); continue; }
      // (a lamp behind a curtain: the cloth's colour on one side, the room's light on the other)
      const k = (.07 + lit! / 99 * .13) * .4, part = seed === 0 ? 1 : seed === 1 ? .5 : .3, mid = cx - hw + 2 * hw * part; flat(cx - hw, cy - hh, mid, cy + hh, BACK + .08, plain([tint[0], tint[1] * (seed === 2 ? .45 : .75), tint[2] * (seed === 2 ? .3 : .55)], k * .7)); if (part < 1) flat(mid, cy - hh, cx + hw, cy + hh, BACK + .08, plain([tint[0], tint[1] * .9, tint[2] * .75], k)); }
    for (const [kind, wall, x, y] of afar.hung as number[][]) { if (wall !== i) continue; const cx = x! / 100, cy = y! / 100, n = x! * 3 + y!, tin = TIN[n % 4]!;
      switch (HUNG[kind!]) {
        case 'balcony': s.box([cx - 1, cy - .1, BACK], [cx + 1, cy + .85, .75], tin, { skip: 'z' }); break;
        case 'cage': for (const e of [0, .62, 1.24]) s.box([cx - .9, cy + e - .03, BACK], [cx + .9, cy + e + .03, .5], tin, { skip: 'z' }); break;
        case 'roof': s.quad([cx - .95, cy - .12, .75], [cx + .95, cy - .12, .75], [cx + .95, cy + .2, BACK], [cx - .95, cy + .2, BACK], tin); break;
        case 'washing': for (let c = 0; c < 4; c++) flat(cx - .9 + c * .46, cy - .75 - (n + c) % 3 * .12, cx - .52 + c * .46, cy, .55, CLOTH[(n + c * 3) % 5]!); break;
        case 'cooler': s.box([cx - .4, cy - .28, BACK], [cx + .4, cy + .28, .35], TIN[2]!, { skip: 'z' }); break;
      } }
  }));
  // the red door, the light it throws up the wall, and the name over it
  on(0, () => { const at = 16.3; for (let a = -4; a < 4; a++) for (let u = 0; u < 7; u++) { const k = Math.max(0, 1 - Math.hypot((a + .5) / 4, u / 7)); if (k > .06) flat(at + a * 1.6, LOW + u * 1.5, at + (a + 1) * 1.6, LOW + (u + 1) * 1.5, BACK + .04, plain([.5, .05, .03], k * k * .16)); }
    flat(at - 1.9, LOW, at + 1.9, LOW + 3.4, BACK + .12, plain([.34, .03, .025], .05)); flat(at - 3.3, 8.4, at + 3.3, 10.2, BACK + .12, plain([.3, .035, .025], .02)); for (let c = 0; c < 4; c++) flat(at - 2.45 + c * 1.3, 8.85, at - 1.45 + c * 1.3, 9.75, BACK + .16, GOLD); });
  s.lamps.length = 0; return s;
}

/** where the name hangs: before the corner over the gorge, looking west to the cable car and the start square. Its middle, half as wide, from and to (m over the sea) */
export const SIGN = { at: [spot(-1.16, 0)[0] - 1.75, spot(-1.16, 0)[2]], half: 2.75, from: 220, to: 244.4 } as const;
/** the sign's box with its tubes, and the lights along the roof's edge */
export function crown(phone = false): Shape {
  const s = new Shape(), { at: [x, z], half, from, to } = SIGN;
  s.at([x, 0, z], -90, () => {
    s.box([-half, from, -.3], [half, to, 0], BOARD, { bevel: .04 }); for (const e of [-1, 1]) { s.tube([[e * (half + .12), from, .06], [e * (half + .12), to, .06]], .09, TUBE, 5); s.tube([[-half, e < 0 ? from - .1 : to + .1, .06], [half, e < 0 ? from - .1 : to + .1, .06]], .09, TUBE, 5); }
    for (const y of [from + 3, from + 11, to - 5]) s.box([-.12, y, -1.9], [.12, y + .22, -.3], IRON, { skip: 'zZ' });
  });
  const top = FOOT + HIGH + .75, edge = [spot(-1.3, -14.4), spot(-1.3, .15), spot(25.4, .15)].map((p): V3 => [p[0], top, p[2]]);
  for (let i = 0; i < 2; i++) { const a = edge[i]!, b = edge[i + 1]!, n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / (phone ? 3.8 : 1.9)); s.tube([a, b], .07, TUBE, 4); for (let k = i ? 1 : 0; k <= n; k++) { const px = a[0] + (b[0] - a[0]) * k / n, pz = a[2] + (b[2] - a[2]) * k / n; s.box([px - .02, top - .5, pz - .02], [px + .02, top + .5, pz + .02], IRON, { skip: 'yY' }); s.box([px - .15, top + .5, pz - .15], [px + .15, top + .8, pz + .15], BULB); } }
  s.lamps.length = 0; return s;
}

export interface Afar { movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[]; things: THREE.Object3D[]; draw(): void }
export function theatreAfar({ phone = false, done }: { phone?: boolean; done?: (mission: string) => boolean } = {}): Afar {
  const fallen = (): boolean => done?.(FALLS) ?? false, shows = (yes: boolean, m: THREE.Matrix4): void => { if (yes) m.identity(); else m.makeScale(0, 0, 0); }, { at: [x, z], half, from, to } = SIGN;
  const by = new THREE.MeshStandardNodeMaterial({ roughness: .62, color: 0x401210 }), face = new THREE.Mesh(new THREE.PlaneGeometry(half * 2 - .3, to - from - .3), by); face.position.set(x - .03, (from + to) / 2, z); face.rotation.y = -Math.PI / 2; face.castShadow = false; face.name = 'the theatre\'s name'; face.updateMatrixWorld();
  if (typeof document !== 'undefined') { const t = new THREE.TextureLoader().load(name); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; by.color.set(0xffffff); by.map = t; by.emissiveMap = t; by.emissive.setRGB(2.2, 1.6, 1); }
  // (near by the terrace draws its walls itself: until all of it stands these stay)
  return { movers: [{ shape: walls(phone), at: (_, m) => shows(!fallen() && !stands('red-door'), m) }, { shape: crown(phone), at: (_, m) => shows(!fallen(), m) }], things: [face], draw: () => { face.visible = !fallen(); } };
}
