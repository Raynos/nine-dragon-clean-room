// A test ground for light: a straight cut 220 m long and 120 m deep with a street on a ledge every 9 m up both sides and
// bridges across it. It is not the city and not a plan of it. It only holds what the approved pictures 01 and 02 need from
// the light: a street with stalls over a drop, neon far below, a slit of sky far above, roofs, and a floor of water.
import { ROOMS } from '../../src/look/parts/panes';
import { COLD, GOLD, GREEN, PINK, RED, TEAL, VIOLET, WARM, arch, awning, coveredBridge, lantern, neonSign, pier, pipes, rail, shop, shutFront, stool, window } from '../../src/look/parts/parts';
import { Shape, type Paint, type V3 } from '../../src/look/parts/shape';
import type { Turned } from '../../src/look/light/boxes';
import type { Source } from '../../src/look/light/light';
import type { District } from '../../src/look/light/power';

type RGB = readonly [number, number, number];
export interface Spot { eye: V3; yaw: number; pitch: number; fov?: number }
export const CUT = { wide: 22, walk: 4, long: 220, step: 9, low: -7, high: 5, bay: 4.4 };
/** the levels whose streets are fully dressed */
const NEAR = (level: number): boolean => level >= -1 && level <= 1 || level === CUT.low;
const dice = (seed: number): (() => number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ (a >>> 15), a | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };

/** every street hangs on a circuit of its own: 13 heights, two sides, three lengths. Two districts: the under city, and over it */
export const circuitOf = (x: number, y: number, z: number): number => { const L = Math.min(CUT.high, Math.max(CUT.low, Math.floor((y + 1.2) / CUT.step))) - CUT.low; return 1 + (L * 2 + (x > CUT.wide / 2 ? 1 : 0)) * 3 + Math.min(2, Math.max(0, Math.floor(-z / (CUT.long / 3)))); };
export function districts(): District[] {
  const of = (from: number, to: number): District['streets'] => { const out = []; for (let L = to; L >= from; L--) for (let k = 0; k < 3; k++) for (const x of [0, 1]) { const y = L * CUT.step - 1.2, z = -(k * CUT.long) / 3; out.push({ circuit: circuitOf(x ? CUT.wide : 0, y + 3, z - 1), lo: [x ? CUT.wide / 2 : -30, y, z - CUT.long / 3] as const, hi: [x ? 60 : CUT.wide / 2, y + CUT.step, z] as const }); } return out; };
  return [{ id: 'over', streets: of(0, CUT.high) }, { id: 'under', streets: of(CUT.low, -1) }];
}

export interface Canyon { shape: Shape; solids: Turned[]; sources: Source[]; water: number; bottom: number; top: number }

export function canyon(street: Shape): Canyon {
  const s = new Shape(), solids: Turned[] = [], { wide, walk, long, step, low, high, bay } = CUT, r = dice(21), base = low * step;
  /** seen, and in the way of light and rain */
  const block = (a: V3, b: V3, paint: Paint, o: Parameters<Shape['box']>[3] = {}): void => { s.box(a, b, paint, o); hard(a, b); };
  const hard = (a: V3, b: V3): void => { solids.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, hx: (b[0] - a[0]) / 2, hy: (b[1] - a[1]) / 2, hz: (b[2] - a[2]) / 2 }); };
  const walls: Paint[] = [['concrete-cast', [.5, .52, .56]], ['tile-white', [.36, .37, .36]], ['plaster-mossy', [.5, .54, .54]], ['concrete-stained', [.5, .52, .56]], ['tile-mosaic', [.7, .7, .7]], ['concrete-boards', [.55, .57, .6]], ['tile-worn', [1.2, 1.2, 1.2]], ['concrete-dark', [1, 1.05, 1.15]]].map(([scan, tint]) => ({ scan, tint, wet: .75, grime: 1 }) as unknown as Paint);
  const signs: [string, RGB, RGB][] = [['麵', RED, RED], ['海鮮', RED, PINK], ['茶館', RED, RED], ['旅館', TEAL, TEAL], ['藥房', GREEN, GREEN], ['酒家', PINK, TEAL], ['燒臘', GOLD, RED], ['冰室', TEAL, PINK], ['麻雀館', PINK, PINK], ['電器', VIOLET, TEAL]];
  const rooms = [ROOMS.roast, ROOMS.goods, ROOMS.tea, ROOMS.repairs, ROOMS.tailor, ROOMS.noodleShop], slabs: Paint = { scan: 'paving-slabs', tint: [.6, .62, .68], wet: 1, grime: .5 }, soaked: Paint = { scan: 'concrete-stained', tint: [.5, .52, .56], wet: .9, grime: 1 };
  let sign = 0;
  // (the deep's walls are soaked and black with soot; from the street at 0 up, where the sky is seen, the same walls and floors are pale and dry)
  const airy = (p: Paint, L: number): Paint => { const k = Math.min(1, Math.max(0, (L + 2) / 2)), of = p as unknown as { tint?: RGB; wet?: number; grime?: number }, mix = (a: number, b: number): number => a + (b - a) * k; return k === 0 ? p : ({ ...p, tint: (of.tint ?? [1, 1, 1]).map((v) => Math.min(1.6, v * (1 + k * 1.6))), wet: mix(of.wet ?? 1, .35), grime: mix(of.grime ?? 1, .45) } as unknown as Paint); };

  for (const side of [-1, 1] as const) {
    // out(x): so far from the drop's edge, into the rock on this side
    const edge = side < 0 ? 0 : wide, out = (d: number): number => edge + side * d, span = (a: number, b: number): [number, number] => [Math.min(out(a), out(b)), Math.max(out(a), out(b))];
    const turn = side < 0 ? 90 : -90;
    hard([span(walk, 40)[0], base - 2, -long], [span(walk, 40)[1], (high + 1) * step, 8]);
    for (let L = low; L <= high; L++) {
      const y = L * step, near = NEAR(L), floor = L === low, stone = airy(soaked, L), deck = airy(slabs, L);
      // the street: a slab with a lip, on brackets
      const [a, b] = span(0, walk);
      if (!floor) { block([a, y - .35, -long], [b, y, 8], stone, near ? { skip: 'Y' } : { top: deck }); if (near) street.quad([a, y, 8], [b, y, 8], [b, y, -long], [a, y, -long], deck); for (let z = 4; z > -long; z -= bay * 2) s.box([span(0, 1.6)[0], y - 1.1, z - .2], [span(0, 1.6)[1], y - .35, z + .2], stone, { skip: 'Y' }); }
      // (and on under the houses, and along the water: a gap under a shutter showed the bright day sky below the city)
      const under = (from: number, to: number, high: number): void => { const [c, d] = span(from, to); street.quad([c, high, 8], [d, high, 8], [d, high, -long], [c, high, -long], deck); };
      if (floor) under(-.6, walk, y); if (near || floor) under(walk, walk + 3, y - .02);
      if (!floor) rail(s, [[out(.12), y, 7.5], [out(.12), y, -long + .5]], near ? {} : { every: 8 });
      for (let i = 0, z = 6; z > -long + bay; i++, z -= bay) {
        const far = Math.abs(z), wall = airy(walls[Math.floor(r() * walls.length)], L), dressed = near && far < 70, k = r(), open = k < (L < 0 ? .62 : .5);
        // the front along the street
        s.at([out(walk), y, z - bay / 2], turn, () => {
          const h = bay / 2, w = 3.5, t = 2.75;
          if (dressed) {
            s.quad([-h, t, 0], [h, t, 0], [h, 4.2, 0], [-h, 4.2, 0], wall); for (const q of [[-h, -w / 2], [w / 2, h]]) s.quad([q[0], 0, 0], [q[1], 0, 0], [q[1], t, 0], [q[0], t, 0], wall);
            if (open) { shop(s, { wide: w, high: t, room: rooms[Math.floor(r() * rooms.length)], tube: r() < .3 ? [PINK, TEAL, COLD][Math.floor(r() * 3)] : undefined, stools: r() < .5 ? 3 : 0, front: ['tile-white', 'tile-brown', 'wood-dark'][Math.floor(r() * 3)] });
              if (r() < .6) s.at([0, t + .35, .02], 0, () => awning(s, { wide: w + .3, out: 1.1 + r() * .3, drop: .42, tint: ([[.8, .22, .18], [.4, .5, .42], [.8, .4, .3]] as RGB[])[Math.floor(r() * 3)] }));
              if (r() < .4) for (const x of [-1.2, 1.2]) s.at([x, 2.3, 1.35], 0, () => lantern(s, { size: .2 }));
            } else shutFront(s, { wide: w, high: t });
            if (r() < .6) s.at([h - .2, 0, 0], 0, () => pipes(s, { from: 0, to: 4.2, count: 2, radius: .05 }));
          } else {
            s.quad([-h, 0, 0], [h, 0, 0], [h, 4.2, 0], [-h, 4.2, 0], wall);
            if (open) { s.pane({ at: [-w / 2, 0, .03], wide: w, tall: t, room: rooms[Math.floor(r() * rooms.length)], lit: .9 }); s.lamp({ at: [0, 2.2, .9], colour: WARM, power: 11, reach: 8, kind: 'room' }); }
          }
          // signs: more of them, and stronger, the lower the street
          s.box([-bay / 2, 0, -1.3], [bay / 2, 4.2, -1.2], { scan: 'concrete-dark', wet: 0, grime: 1 }, { skip: 'zxXyY' });
          const want = L === 0 && i < 3 ? (i === 2 && side < 0 ? 1 : 0) : L <= -5 ? .42 : L <= -2 ? .3 : L < 0 ? .16 : .04;
          if (r() < want) { const low = L <= -4, [text, colour, rim] = L === 0 && i < 3 ? signs[2] : signs[(sign++ * 7) % signs.length], c = low ? ([PINK, PINK, VIOLET, TEAL, PINK, TEAL, RED] as RGB[])[sign % 7] : colour, size = low ? 1.5 + r() : .8 + r() * .35;
            if (dressed || far < 50) s.at([-h + .3, 2.5, 1.2], 90, () => { neonSign(s, text, { size: Math.min(size, 1.1), colour: c, edge: low ? c : rim, upright: true, both: true, ...(low ? { power: 34 } : {}) }); });
            else { s.box([-h + .2, 2.4, .9], [-h + .4, 2.4 + size * 1.9, .9 + size], { scan: 'plain', tint: c, glow: .22 }); s.lamp({ at: [-h - .1, 2.4 + size, 1.6], colour: c, power: low ? 34 : 18, reach: low ? 13 : 9, kind: 'sign' }); } }
        });
        // over the street: rooms that lean out, or the open height up to the next street
        if (L <= high && !(L === 0 && side < 0 && i === 3)) {
          const lean = k > .86 ? walk - .4 : r() * 1.5 + .5, y0 = y + 4.2, y1 = y + step - .35, [p, q] = span(lean, walk + .5);
          block([p, y0, z - bay], [q, y1, z], wall, { skip: side < 0 ? 'xY' : 'XY' });
          s.at([out(lean), y0, z - bay / 2], turn, () => { for (let f = 0; f < 2; f++) for (const x of [-1.6, .3]) { const lit = r() < .55 ? .25 + r() * .75 : 0, room = Math.floor(r() * 8);
            if (dressed && far < 45) s.at([0, 0, .15], 0, () => window(s, { at: [x, f * 2.2 + .5], wide: 1.3, tall: 1.25, lit, room, cage: r() < .25, cool: r() < .25 }));
            else s.pane({ at: [x, f * 2.2 + .5, .03], wide: 1.3, tall: 1.25, room, lit });
            if (lit && r() < .5) s.lamp({ at: [x + .6, f * 2.2 + 1, .8], colour: WARM, power: 2.6, reach: 5, kind: 'room' }); } });
        }
      }
    }
    // tall towers on the rim: they leave a slit of sky
    for (let z = 0; z > -long; z -= 26) { const d = 1 + r() * 9, h = 14 + r() * 44; block([span(d, 30)[0], (high + 1) * step, z - 24], [span(d, 30)[1], (high + 1) * step + h, z], airy(walls[Math.floor(r() * walls.length)], high)); }
  }
  // the end of the cut, and its floor
  block([-40, base - 2, -long - 12], [wide + 40, (high + 1) * step + 20, -long], { scan: 'concrete-dark', wet: .7, grime: 1 }); hard([-40, base - 3, -long], [wide + 40, base - 2.5, 40]);
  block([-40, base - 2, 8], [wide + 40, (high + 1) * step + 10, 14], { scan: 'concrete-dark', wet: .7, grime: 1 });
  // bridges: covered ones and arches, at many heights and distances
  const across = (y: number, z: number, kind: 'house' | 'arch' | 'plain', deep = 3): void => {
    s.at([wide / 2, y, z], 0, () => {
      if (kind === 'house') coveredBridge(s, { long: wide + 1, wide: deep, seed: Math.floor(-z) }); else if (kind === 'arch') s.at([0, -6.9, 0], 0, () => arch(s, { span: wide - .6, rise: 6, deep, foot: .8 }));
      if (kind !== 'house') { if (kind === 'plain') s.box([-wide / 2, -.7, -deep / 2], [wide / 2, 0, deep / 2], airy(soaked, y / step), { top: airy(slabs, y / step) }); for (const q of [-deep / 2 + .1, deep / 2 - .1]) rail(s, [[-wide / 2, 0, q], [wide / 2, 0, q]]);
        for (const x of [-6, 0, 6]) s.lamp({ at: [x, -1, 0], colour: x ? COLD : WARM, power: 9, reach: 9, kind: 'lamp' }); }
      else for (let x = -9; x <= 9; x += 3) s.lamp({ at: [x, 1.9, 0], colour: WARM, power: 10, reach: 8, kind: 'lamp' });
    });
    hard([0, y - (kind === 'arch' ? .9 : .7), z - deep / 2], [wide, y, z + deep / 2]); if (kind === 'house') hard([0, y + 2.9, z - deep / 2 - .3], [wide, y + 3.3, z + deep / 2 + .3]);
  };
  across(-9, -34, 'house', 3.6); across(-9.9 + 7, -36, 'arch', 0.01); across(9, -62, 'house', 3.4); across(27, -88, 'house', 3.4); across(0, -118, 'arch', 4); across(36, -46, 'plain', 4); across(18, -140, 'arch', 4); across(-27, -70, 'plain', 4); across(-36, -110, 'house', 3.4); across(-18, -160, 'house', 3.4); across(45, -120, 'plain', 5); across(-45, -26, 'plain', 4); across(-27, -14, 'arch', 4); across(-36, -48, 'plain', 4); across(0, -180, 'house', 3.4);
  for (const [x, z] of [[-3, -2.2], [-2.6, -2.9], [-3.1, -7]] as const) s.at([x, 0, z], x * 40, () => stool(s));
  void pier; void PINK;
  return { shape: s, solids, sources: s.lamps.map((l) => ({ ...l, circuit: circuitOf(...l.at as [number, number, number]) })), water: base + .12, bottom: base, top: (high + 1) * step };
}

export const SPOTS: Record<string, Spot> = {
  '01': { eye: [-1.15, 1.75, 3.2], yaw: -17, pitch: -3, fov: 62 },
  '02': { eye: [9.5, CUT.low * CUT.step + 1.5, -2], yaw: 4, pitch: 26, fov: 84 },
  street: { eye: [-2, 1.65, 2], yaw: 0, pitch: 0, fov: 60 },
  down: { eye: [1.2, 3.4, -6], yaw: -35, pitch: -42, fov: 65 },
  top: { eye: [2, 56, 4], yaw: -14, pitch: -22, fov: 62 },
};
