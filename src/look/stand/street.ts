// A test ground for surfaces, parts and light. It is not the city and not a plan of it: a straight lane of parts, a
// piece of a round tower, and a rack of the 24 surfaces, so that every look can be photographed and timed alone.
import { ROOMS } from '../parts/panes';
import { COLD, DOOR, GOLD, GREEN, PINK, RED, TEAL, VIOLET, WARM, arch, awning, balcony, coveredBridge, door, lantern, neonSign, pier, pipes, rail, shop, shutFront, signBoard, stool, towerRing, wallWith, window, type Hole } from '../parts/parts';
import type { ScanSet } from '../scans/scans';
import type { Paint, Shape, V3 } from '../parts/shape';

export type RGB = readonly [number, number, number];
export interface Spot { eye: V3; yaw: number; pitch: number; fov?: number }

/** a steady dice: the same lane every time */
export const dice = (seed: number): (() => number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ (a >>> 15), a | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };

export const BAY = 4.4;
const GROUND = 3.7, FLOOR = 2.95;
export type Kind = 'shop' | 'shut' | 'open' | 'closed' | 'blank';
const WALLS: [string, RGB][] = [['concrete-cast', [.5, .52, .56]], ['tile-white', [.34, .34, .32]], ['plaster-mossy', [.52, .55, .55]], ['concrete-stained', [.5, .52, .56]], ['tile-mosaic', [.8, .8, .8]], ['plaster-teal', [.36, .38, .36]], ['concrete-boards', [.6, .62, .66]], ['plaster-pink', [.55, .6, .6]], ['tile-worn', [1.5, 1.5, 1.5]], ['concrete-dark', [1, 1.05, 1.15]]];

/** `rich`: balconies, plants and more of all that hangs on walls */
export function house(s: Shape, bays: number, floors: number, seed: number, kinds: readonly Kind[], o: { rich?: boolean; /** the bay with room for a cook behind its counter */ kitchen?: number } = {}): void {
  const more = dice(seed + 1000);
  const r = dice(seed);
  const neons: [string, RGB, RGB][] = [['茶館', PINK, TEAL], ['麵', RED, GOLD], ['藥房', GREEN, GREEN], ['酒家', TEAL, TEAL], ['燒臘', RED, RED], ['雲吞麵', GOLD, RED], ['旅館', PINK, VIOLET], ['冰室', TEAL, PINK], ['海鮮', TEAL, GOLD], ['麻雀館', PINK, PINK], ['押', RED, GREEN], ['電器', VIOLET, TEAL]];
  let sign = Math.floor(r() * neons.length), wall = WALLS[Math.floor(r() * WALLS.length)];
  const calm = o.rich ? 9 : 30, rooms = [ROOMS.roast, ROOMS.goods, ROOMS.tea, ROOMS.repairs, ROOMS.tailor, ROOMS.noodleShop];
  for (let b = 0; b < bays; b++) {
    if (b % 2 === 0 || r() < .3) wall = WALLS[Math.floor(r() * WALLS.length)];
    // (a rich street wears tiles and bare concrete at eye level, so that the neon has something to fall on)
    if (o.rich) wall = ([['tile-white', [.36, .46, .4]], ['tile-brown', [.9, .85, .8]], ['concrete-stained', [.95, .92, .88]], ['tile-worn', [1.5, 1.5, 1.45]], ['concrete-cast', [.8, .8, .8]]] as [string, RGB][])[(b * 2 + seed) % 5];
    const kind = kinds[b % kinds.length], near = b < 9, paint: Paint = { scan: wall[0], tint: wall[1], wet: .75, grime: .9 }, base: Paint = { ...paint, grime: 1 };
    s.at([(b + .5) * BAY, 0, 0], 0, () => {
      const h = BAY / 2, wide = o.rich ? 3.95 : 3.5, high = 2.75, hole: Hole = kind === 'shop' || kind === 'shut' ? [-wide / 2, 0, wide / 2, high] : [-DOOR.wide / 2 - .7, 0, DOOR.wide / 2 - .7, DOOR.high];
      const extra: Hole[] = kind === 'open' || kind === 'closed' ? [[.45, 1.1, 1.75, 2.3]] : [];
      wallWith(s, [-h, 0, h, GROUND], kind === 'blank' ? [] : [hole, ...extra], base, kind === 'shop' ? (o.kitchen === b ? 1.43 : .76) : .3);
      if (kind !== 'shop' && r() < .8) for (let i = 0, n = 2 + Math.floor(r() * 5), x = kind === 'shut' ? -h + .04 : -h + .12; i < n; i++) s.bill(Math.floor(r() * 12), [kind === 'shut' && i % 2 ? h - .5 : x + (kind === 'shut' ? 0 : (i % 3) * .3), .9 + Math.floor(i / 2) * .42 + r() * .2, .006 + i * .002], .36 + r() * .1);
      if (kind === 'shop') {
        const tube = r() < .4 ? [PINK, o.rich ? PINK : TEAL, COLD][Math.floor(r() * 3)] : undefined;
        shop(s, { wide, high, stand: o.kitchen === b ? .9 : undefined, room: o.kitchen === b ? ROOMS.noodleShop : rooms[(b * 3 + seed) % rooms.length], tube: o.kitchen === b ? PINK : tube, stools: r() < .6 ? 3 : 0, front: ['tile-white', 'tile-brown', 'wood-dark', 'metal-green'][Math.floor(r() * 4)] });
        const tint = ([[.8, .22, .18], [.5, .55, .5], [.35, .5, .42], [.9, .5, .3]] as RGB[])[Math.floor(r() * 4)];
        s.at([0, high + .5, .02], 0, () => awning(s, { wide: wide + .3, out: 1 + r() * .5, drop: .42, tint, tin: r() < .35 }));
      } else if (kind === 'shut') shutFront(s, { wide, high, tint: ([[.6, .64, .66], [.45, .6, .55], [.7, .5, .42]] as RGB[])[Math.floor(r() * 3)] });
      else if (kind !== 'blank') { s.at([-.7, 0, 0], 0, () => door(s, { open: kind === 'open' })); window(s, { at: [.45, 1.1], wide: 1.3, tall: 1.2, lit: kind === 'open' ? .8 : 0, room: ROOMS.corridor, cage: false }); }
      // the way up over the shops: a ledge, floors, and what hangs on them
      s.box([-h, GROUND - .12, 0], [h, GROUND + .1, .22], { scan: 'concrete-stained', tint: [.5, .52, .55], wet: .9, grime: 1 }, { bevel: .025, skip: 'xXz' });
      for (let f = 0; f < floors; f++) {
        const y = GROUND + f * FLOOR, out = r(), holes: Hole[] = out < .72 ? [[-1.75, y + .95, -.25, y + 2.3], [.35, y + .95, 1.7, y + 2.3]] : [[-1.5, y + .85, 1.5, y + 2.35]];
        const mossy = r() < .28;
        // (above the shops a rich street is pale wet concrete and old tiles: what the sky and the signs can be seen on)
        const face: Paint = o.rich ? ([{ scan: 'concrete-stained', tint: [1.7, 1.85, 1.95] }, { scan: 'tile-white', tint: [.7, .92, .84] }, { scan: 'concrete-cast', tint: [1.75, 1.85, 1.95] }, { scan: 'plaster-mossy', tint: [1.35, 1.5, 1.5] }] as Paint[]).map((q): Paint => ({ ...q, wet: 1, grime: .5 }))[(b * 3 + f + seed) % 4] : mossy ? { scan: 'plaster-mossy', tint: [.42, .45, .46], wet: .7, grime: 1 } : paint;
        const old = r() < .34 && f > (kind === 'shop' ? 1 : 0) ? .75 + r() * .4 : 0;
        // (in a rich street every home is a box of its own, stuck out by as much as it dared)
        const bulge = o.rich ? (f > (kind === 'shop' ? 0 : -1) && more() < .72 ? .3 + more() * .85 : 0) : old;
        s.at([0, 0, bulge], 0, () => {
          wallWith(s, [-h, y, h, y + FLOOR], holes, face, .2);
          if (bulge) { s.box([-h, y - .12, -bulge], [h, y, .02], { scan: 'concrete-dark', wet: .6, grime: 1 }, { skip: 'z' }); s.quad([-h, y, -bulge], [-h, y, 0], [-h, y + FLOOR, 0], [-h, y + FLOOR, -bulge], face); s.quad([h, y, 0], [h, y, -bulge], [h, y + FLOOR, -bulge], [h, y + FLOOR, 0], face); s.box([-h - .06, y + FLOOR, -bulge], [h + .06, y + FLOOR + .06, .12], { scan: 'roof-tin', tint: [1.2, 1.4, 1.5], wet: 1 }, { skip: 'z' }); }
          for (const q of holes) { const lit = r() < .52 ? .25 + r() * .75 : 0; window(s, { at: [q[0], q[1]], wide: q[2] - q[0], tall: q[3] - q[1], lit, room: Math.floor(r() * 8), cage: near && r() < .3, cool: near && r() < .34, tint: r() < .5 ? [1.2, 1.25, 1.15] : [.6, .4, .32] }); }
        });
        if (o.rich && !bulge && f > (kind === 'shop' ? 0 : -1) && f < 9 && more() < .55) s.at([0, y + .02, 0], 0, () => balcony(s, { wide: BAY * (.55 + more() * .4), out: .8 + more() * .45, kind: more() < .3 ? 'cage' : more() < .5 ? 'wall' : 'rail', plants: near && more() < .5 ? 2 + Math.floor(more() * 3) : 0, seed: b * 7 + f }));
        if (near && r() < (o.rich ? .4 : .22)) washing(s, [-1.6, y + 2.2, bulge + .9], 3, r);
      }
      if (r() < .7) s.at([h - .18, 0, 0], 0, () => pipes(s, { from: .2, to: GROUND + floors * FLOOR, count: 1 + Math.floor(r() * 3), radius: .04 + r() * .05 }));
      // signs stand out over the lane, and lie over the shops
      const [text, colour, edge] = neons[sign % neons.length];
      if (kind === 'shop') {
        sign++;
        // (a rich street has great signs of its own: few and large, as in 02b)
        if (o.rich) { /* bare wall */ } else if (r() < .62) s.at([-h + .1, GROUND + .5 + r() * 1.3, 1.05], 90, () => { neonSign(s, text, { size: .78 + r() * .35, colour, edge, upright: true, both: true, power: calm }); });
        else s.at([0, GROUND + .22, .2], 0, () => { neonSign(s, text, { size: .8, colour, edge, power: calm }); });
      } else if (kind === 'open') s.at([-.7, 2.62, .12], 0, () => signBoard(s, ['tea', 'barber', 'herbalist'][b % 3], { wide: [.6, 1.1, 1.5][b % 3], tall: .52, glow: 1 }));
      else if (r() < .7) s.at([0, 2.95, .14], 0, () => signBoard(s, ['hardware', 'rice', 'cakes', 'oil'][b % 3], { wide: 1.5, tall: .72 }));
      if (kind === 'shop' && r() < .5) for (const x of [-1.2, 1.2]) s.at([x, 2.35, 1.2], 0, () => lantern(s, { size: .2 }));
    });
  }
}

function washing(s: Shape, [x, y, z]: V3, n: number, r: () => number): void {
  s.tube([[x - .3, y, z], [x + n * .95, y - .03, z]], .012, { scan: 'metal-sheet' }, 4);
  for (const q of [x - .2, x + n * .9]) s.tube([[q, y, z], [q, y, z - .9]], .012, { scan: 'metal-sheet' }, 4);
  for (let i = 0; i < n; i++) { const a = x + i * .92, w = .6 + r() * .2, l = .7 + r() * .4, tint = ([[1.4, 1.35, 1.2], [.9, .4, .35], [.45, .6, .85], [1.2, 1, .6]] as RGB[])[Math.floor(r() * 4)], p: Paint = { scan: 'plaster-mossy', tint, wet: .4, grime: 0 };
    for (let k = 0; k < 3; k++) { const x0 = a + w * k / 3, x1 = a + w * (k + 1) / 3, d = (v: number): number => z + Math.sin(v * 9 + i) * .05, q0 = d(x0), q1 = d(x1); s.quad([x0, y - l, q0], [x1, y - l, q1], [x1, y, z], [x0, y, z], p); s.quad([x1, y - l, q1], [x0, y - l, q0], [x0, y, z], [x1, y, z], p); } }
}

export const LANE = { half: 4.1, long: 97 };

/** `wet` takes the ground that mirrors. It must be a mesh and a material of its own: a mirror leaves out all that wears the mirroring material. */
export function lane(s: Shape, wet: Shape = s): void {
  const { half, long } = LANE, left: Kind[] = ['shop', 'open', 'shop', 'shut', 'shop', 'closed', 'shop', 'shop', 'open', 'shop', 'shut'], right: Kind[] = ['closed', 'shop', 'shut', 'shop', 'open', 'shop', 'shop', 'shut', 'shop', 'closed', 'shop'];
  s.at([-half, 0, 4], 90, () => house(s, 23, 8, 5, left));
  s.at([half, 0, 4 - 23 * BAY], -90, () => house(s, 23, 8, 11, [...right].reverse()));
  // the ground: slabs with a gutter each side, all level so that it can mirror
  wet.quad([-half, 0, 6], [half, 0, 6], [half, 0, -long], [-half, 0, -long], { scan: 'paving-slabs', tint: [.62, .64, .7], wet: 1, grime: .55 });
  for (const x of [-half, half - .4]) s.box([x, 0, -long], [x + .4, .1, 6], { scan: 'concrete-plain', tint: [.7, .7, .74], wet: 1, grime: .8 }, { bevel: .02, skip: 'yzZ' });
  // over the lane: covered bridges and arches, one behind another
  s.at([0, 9.2, -21], 0, () => coveredBridge(s, { long: half * 2 + 1.4, wide: 2.6 }));
  s.at([0, 5.6, -34], 0, () => arch(s, { span: half * 2 - .4, rise: 2.7, deep: 2.6, foot: .8 }));
  s.at([0, 8.95, -34], 0, () => { for (const z of [-1.25, 1.25]) rail(s, [[-half, .2, z], [half, .2, z]]); });
  s.at([0, 15, -47], 0, () => coveredBridge(s, { long: half * 2 + 1.4, wide: 2.8, roof: 'tin', seed: 4 }));
  s.at([0, 8.2, -60], 0, () => arch(s, { span: half * 2 - .4, rise: 3.2, deep: 3, foot: .8 }));
  s.at([0, 17, -74], 0, () => coveredBridge(s, { long: half * 2 + 1.4, seed: 8 }));
  // wires with bulbs
  const r = dice(3);
  for (let i = 0; i < 9; i++) { const z = -3 - i * 6.4 - r() * 3, y = 4.6 + r() * 3, n = 12; s.tube(Array.from({ length: n + 1 }, (_, k) => [-half + half * 2 * k / n, y - Math.sin(k / n * Math.PI) * (.4 + r() * .02), z + k * .06] as V3), .011, { scan: 'plain', tint: [.02, .02, .02] }, 4);
    if (i % 2) for (const k of [3, 6, 9]) s.at([-half + half * 2 * k / n, y - Math.sin(k / n * Math.PI) * .4 - .55, z + k * .06], 0, () => lantern(s, { size: .24 })); }
  for (const [x, z] of [[-2.6, -2.2], [-2, -2.7], [2.7, -11], [2.2, -11.6], [-2.7, -13]] as const) s.at([x, 0, z], x * 40, () => stool(s));
}

/** Where the piece of round tower stands. */
export const TOWER: V3 = [220, 0, 0];
export function tower(s: Shape): void {
  s.at(TOWER, 0, () => {
    for (let f = -4; f < 7; f++) s.at([0, f * 3.6, 0], 0, () => towerRing(s, { radius: 24, from: 0, to: 360, seed: f + 9, rail: f === 0, lit: .9 }));
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; s.at([Math.cos(a) * 23.6, -14.4, Math.sin(a) * 23.6], -a * 180 / Math.PI, () => pier(s, { high: 40, wide: .8, deep: .7, head: false })); }
    s.quad([-24, -14.4, 24], [24, -14.4, 24], [24, -14.4, -24], [-24, -14.4, -24], { scan: 'paving-slabs', tint: [.7, .7, .75], wet: 1 });
    const r = dice(8);
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 17; s.at([Math.cos(a) * q, -14.4, Math.sin(a) * q], r() * 360, () => { s.at([0, 2.5, 0], 0, () => awning(s, { wide: 2.8, out: 2.2, drop: .5, tint: [.9, .2, .15] })); s.box([-1.2, 0, .3], [1.2, .9, 1.1], { scan: 'wood-dark' }); s.lamp({ at: [0, 1.9, 1.1], colour: WARM, power: 60, reach: 10, kind: 'room' }); s.box([-1, 1.95, .9], [1, 1.99, .96], { scan: 'plain', tint: WARM, glow: .7 }); }); }
    ([['茶館', GOLD, 17], ['夜市', TEAL, 27], ['麵', RED, 38], ['旅館', PINK, 55]] as const).forEach(([text, colour, a]) => s.at([Math.cos(a * Math.PI / 180) * 25.4, 2.35, Math.sin(a * Math.PI / 180) * 25.4], 180 - a, () => { neonSign(s, text, { size: .52, colour, both: true, power: 14 }); }));
  });
}

/** One surface alone, as a wall or a floor, under one raking lamp and one of another colour: how a surface is judged. */
export const WALL = { wide: 16, tall: 9,
  spot: (far: number, ground: boolean): Spot => ground ? far < 5 ? { eye: [0, .95 * far, 1.2], yaw: 8, pitch: -48, fov: 60 } : { eye: [0, far * .42, far * .88], yaw: 0, pitch: -25, fov: 20 }
    : far < 5 ? { eye: [.35, 1.6, far], yaw: 16, pitch: -4, fov: 60 } : { eye: [3, 3, far], yaw: 8.5, pitch: 3.5, fov: 23 } };
export function wall(s: Shape, set: ScanSet, mine: boolean): void {
  const { wide, tall } = WALL, w = wide / 2, paint: Paint = { scan: set.id, wet: set.kind === 'paving' ? 1 : .6, grime: .8 };
  if (mine) { if (set.kind === 'paving') s.quad([-w, 0, tall / 2], [w, 0, tall / 2], [w, 0, -tall / 2], [-w, 0, -tall / 2], paint); else s.quad([-w, 0, 0], [w, 0, 0], [w, tall, 0], [-w, tall, 0], paint); }
  else s.box([60, 0, 60], [61, 1, 61], paint);
  const up = set.kind === 'paving' ? 1.3 : 0, z = set.kind === 'paving' ? 0 : .8;
  s.lamp({ at: [-2.2, 2.6 - up * .4, z], colour: WARM, power: 42, reach: 11, kind: 'lamp' }); s.lamp({ at: [5.5, 4.4 - up * 2, z + .5], colour: PINK, power: 34, reach: 9, kind: 'sign' }); s.lamp({ at: [-6.5, 5 - up * 2, z + .5], colour: TEAL, power: 30, reach: 9, kind: 'sign' }); s.lamp({ at: [1.4, 2.4, 2.4], colour: [.7, .85, 1], power: 30, reach: 11, kind: 'lamp' });
}

export const SPOTS: Record<string, Spot> = {
  lane: { eye: [.7, 1.62, 1.5], yaw: 3, pitch: 7, fov: 62 },
  up: { eye: [-.4, .75, -8], yaw: 2, pitch: 27, fov: 74 },
  deep: { eye: [-1.4, 1.62, -22], yaw: -4, pitch: 4, fov: 58 },
  doors: { eye: [0, 1.62, -2.6], yaw: 90, pitch: 0, fov: 70 },
  shop: { eye: [.6, 1.62, -7], yaw: 90, pitch: 2, fov: 62 },
  wall: { eye: [-1.2, 1.7, -12.5], yaw: 60, pitch: 18, fov: 50 },
  bridge: { eye: [1.4, 7.4, -10.5], yaw: 6, pitch: 8, fov: 50 },
  arch: { eye: [-1, 1.62, -26], yaw: -6, pitch: 30, fov: 62 },
  tower: { eye: [TOWER[0] + 25.1, 1.65, 3], yaw: 158, pitch: -5, fov: 74 },
};
