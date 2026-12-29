import type { Frame } from '../../zone/rooms/street/build';
import { STOREY, type Flight } from '../../zone/rooms/street/gallery';
import { BRASS, DARK, STEEL, WOOD, can, painted } from '../../look/things/make';
import { FIRST, STREET, kitchens, linen, spans, starts } from './site';
import { paving, china, iron, bronze, trim, jade } from './silk';

export const main = kitchens.at[0] + kitchens.walk;
export const east = kitchens.at[0] - kitchens.depth - kitchens.walk;
export const west = linen.at[0] + linen.depth + linen.walk;
export const first = 1.275, side = .84, x = 130.58, tread = .31, steps = 20, foot = first + steps * tread;
export const approaches: Flight[] = starts.map(z => ({
  low: [x, STREET, z + foot], high: [x, FIRST, z + first], width: side * 2, steps,
}));

// The old roadside railing stays where it was. The landing crosses it
// above head height and the foot of the stair turns along the kerb.
export function entry(f: Frame): void {
  const { s } = f, low = x - side, high = x + side, y = FIRST, rise = (FIRST - STREET) / steps;
  // These two posts of the old awning are still solid in the joined city.
  // The house hid their drawing. Bring them back as a pair of braces.
  for (const [u, z] of [[130.4, -179.87], [130, -182.33]] as const) {
    can(s, [u, STREET, z], .046, 2.49, jade, 6);
    can(s, [u, STREET, z], .081, .15, iron, 6);
    can(s, [u, 332.48, z], .072, .1, BRASS, 6);
    const end = Math.max(z, starts[1] - first + .04);
    s.tube([[u, 332.57, z], [u, 332.72, z], [u, y - .208, end]], .042, jade, 6);
  }
  for (const flight of approaches) {
    const z = flight.high[2] - first, a = z - first, b = z + first;
    f.block([main, y - .21, a], [high, y, b], iron, true, true, paving);
    f.rail([main, y, a - .05], [high, y + 1.1, a + .05], jade);
    f.rail([main, y, b - .05], [low, y + 1.1, b + .05], jade);
    f.rail([high - .05, y, a], [high + .05, y + 1.1, b], jade);
    // Narrow stringers clear a standing person under the full landing.
    for (const edge of [a, b]) s.box([main, y - .4, edge - .071], [high, y - .21, edge + .071], bronze);
    for (let i = 0; i < steps; i++) {
      const p = b + i * tread, q = p + tread, h = y - i * rise;
      f.block([low, h - .207, p], [high, h, q], iron, true, false, paving);
      if (i >= 6 && i < steps - 1)
        f.block([low + .015, STREET - .03, p], [high - .015, h - .207, q], i % 5 ? iron : trim);
      for (const m of [-1, 1]) {
        const u = x + m * (side - .035);
        f.solid([u - .046, h, p], [u + .046, h + 1.1, q]);
      }
      s.box([low + .09, h, q - .067], [high - .09, h + .004, q - .015], i % 5 ? STEEL : BRASS);
      if (i % 3 === 0) s.box([low + .1, h - .127, q], [low + .27, h - .066, q + .012], china);
    }
    f.handrail(flight, jade);
    // Warm light under a scalloped lip, not a sign on Tower Road.
    for (const h of [y - .24, STREET + 1.26]) {
      const z0 = h === y - .24 ? a + .13 : b + 4.36;
      s.box([high - .06, h, z0 - .13], [high + .057, h + .17, z0 + .13], china);
      s.box([high - .09, h + .17, z0 - .16], [high + .092, h + .236, z0 + .16], bronze);
      s.lamp({ at: [high + .23, h + .04, z0], colour: [1, .73, .48], power: 11.2, reach: 4.65, kind: 'lamp' });
    }
  }
}

// Two ways across on the lowest floor, and two shorter circuits above it.
export function bridges(f: Frame): void {
  const { s } = f;
  for (const { z, level, width } of spans) {
    const y = FIRST + level * STOREY, a = z - width / 2, b = z + width / 2;
    f.block([west, y - .19, a], [east, y, b], iron, true, true, level ? WOOD : paving);
    for (const edge of [a, b]) {
      f.rail([west, y, edge - .05], [east, y + 1.1, edge + .05], level === 2 ? jade : bronze, edge === a ? 'z' : 'Z');
      s.box([west - .1, y - .32, edge - .08], [east + .1, y - .19, edge + .08], trim);
    }
    for (let i = 0; i < 6; i++) {
      const u = west + (east - west) * (i + .5) / 6;
      s.box([u - .018, y, a + .05], [u + .018, y + .004, b - .05], level ? DARK : bronze);
    }
    // Two wheel tracks run directly between the goods doors.
    if (level === 0) for (const k of [-.36, .36])
      s.box([west, y + .004, z + k - .02], [east, y + .007, z + k + .02], painted([.36, .29, .14]));
  }
}
