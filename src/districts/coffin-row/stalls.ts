// Where one trades and eats on Coffin Row: noodles on the lower road, tea and a mender on the upper one. Each stands in a gap between two racks with its back to the rock,
// under a tin roof on two poles, and leaves the walk before it free.
import type { Solid } from '../../core/place';
import { openProps, type PropName } from '../../look/catalogue/catalogue';
import { openWorkshop, type WorkshopName } from '../../look/catalogue/workshop';
import type { Green } from '../../look/green/green';
import { lantern } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { on, type Road } from './where';

/** its middle on the road, and how wide its roof is. In its own frame +z looks at the gorge, x runs to the north */
export const STALLS: readonly { id: 'noodles' | 'tea' | 'bench'; road: Road; z: number; wide: number }[] = [{ id: 'noodles', road: 'low', z: -78.62, wide: 2.7 }, { id: 'tea', road: 'high', z: -78.67, wide: 2.6 }, { id: 'bench', road: 'high', z: -67.63, wide: 2.6 }];
/** the front of a counter lies so far from the road's middle (m) */
const FRONT = .35, WOOD: Paint = { scan: 'wood-dark', tint: [1.9, 1.45, 1.1], wet: .15, grime: .4 }, TIN: Paint = { scan: 'roof-tin', tint: [1.1, .8, .62], wet: .5, grime: .45 }, UNDER: Paint = { scan: 'wood-planks', tint: [1.5, 1.2, .95], wet: 0, grime: .3 };
/** the two wide counters stand this much to the north of their gap's middle (m): south of them the road turns in, and he has to get round the corner */
const ASIDE = { noodles: .3, tea: 0, bench: .3 } as const;
/** half of a counter: along the road and across it (m), as it is drawn */
const HALVES = { noodles: [1.13, .42], tea: [.62, .4], bench: [.95, .33] } as const;
type Put = readonly [name: string, at: V3, turn?: number];
const MARKET: Readonly<Record<string, readonly Put[]>> = {
  noodles: [['noodle-cart', [ASIDE.noodles, 0, -.25]], ['soup-boiler', [-.85, 0, -1.25], 20], ['steamer', [.72 + ASIDE.noodles, .99, -.35], 10], ['stool', [-.72, 0, .78]], ['stool', [.05, 0, .82], 40], ['bin', [1.02, 0, -1.2], -10]],
  tea: [['tea-cart', [-.35, 0, -.2]], ['stool', [.72, 0, -.35], 15], ['stool', [.62, 0, .45], 70], ['steamer-shelf', [.75, 0, -1.55]]],
};
/** The mender's own counter, knocked together to fit its gap: the workshop's bench is 2.7 m long, and the gap 2.6 */
const TOP = .94;
function bench(s: Shape): void {
  const [w, d] = HALVES.bench, x = ASIDE.bench, z = -.05;
  for (let i = 0; i < 4; i++) s.box([x - w, TOP - .05, z - d + i * d / 2 + .004], [x + w - .02 * (i % 2), TOP - .004 * (i % 3), z - d + (i + 1) * d / 2 - .004], i % 2 ? WOOD : UNDER, { bevel: .008, shift: i * .7 });
  for (const q of [-w + .06, w - .06]) for (const v of [-d + .06, d - .06]) s.box([x + q - .04, 0, z + v - .04], [x + q + .04, TOP - .05, z + v + .04], WOOD, { bevel: .008 });
  // (closed to the walk with boards that do not match, open to him who sits behind it, with a shelf)
  for (let i = 0; i < 9; i++) { const u = x - w + .04 + i * (2 * w - .08) / 9; s.box([u, .1 + .03 * (i % 3), z + d - .05], [u + (2 * w - .08) / 9 - .012, TOP - .06, z + d - .022], i % 4 === 1 ? UNDER : WOOD, { bevel: .005, shift: i * 1.3 }); }
  s.box([x - w + .06, .34, z - d + .04], [x + w - .06, .37, z + d - .06], UNDER);
}
const SHOP: readonly Put[] = [['task-lamp', [.5 + ASIDE.bench, TOP, -.18], -15], ['parts-tray', [-.1 + ASIDE.bench, TOP, .02], 10], ['magnifier', [-.45 + ASIDE.bench, TOP, -.03], -20], ['pegboard', [0, 1.1, -1.72]], ['fuse-drawers', [-.78 + ASIDE.bench, TOP, -.15], 6]];
const frame = (z: number, road: Road): { at: V3; turn: number } => { const p = on(road, z, FRONT), q = on(road, z, FRONT + 1); return { at: [p.x, p.y, p.z], turn: Math.atan2(q.x - p.x, q.z - p.z) * 180 / Math.PI }; };

export function stalls(s: Shape): void {
  for (const { road, z, wide, id } of STALLS) { const { at, turn } = frame(z, road), w = wide / 2; s.at(at, turn, () => {
    if (id === 'bench') bench(s);
    for (const x of [-w + .05, w - .05]) s.tube([[x, 0, .12], [x, 2.5, .12]], .04, WOOD, 7); s.tube([[-w, 2.46, .12], [w, 2.46, .12]], .035, WOOD, 7);
    // the roof falls to the gorge; boards under it
    const a: V3 = [-w - .08, 2.86, -2.3], b: V3 = [w + .08, 2.86, -2.3], c: V3 = [w + .08, 2.5, .6], d: V3 = [-w - .08, 2.5, .6], low = (p: V3): V3 => [p[0], p[1] - .035, p[2]]; s.quad(d, c, b, a, TIN); s.quad(low(a), low(b), low(c), low(d), UNDER); s.quad(low(d), low(c), c, d, TIN); s.quad(low(c), low(b), b, c, TIN); s.quad(low(a), low(d), d, a, TIN);
    // a shelf at the back, and two lanterns at the front that say from afar that somebody is there
    s.box([-w + .1, 1.72, -1.95], [w - .1, 1.76, -1.65], UNDER, { bevel: .008 }); for (const x of id === 'bench' ? [w - .3] : [-w + .3, w - .3]) s.at([x, 2.2, .3], 0, () => lantern(s, { size: .17, colour: id === 'tea' ? [.62, .3, .1] : [.62, .11, .04] }));
    s.lamp({ at: [0, 2.05, .15], colour: [1, .7, .42], power: 20, reach: 6.5, kind: 'lamp' });
  }); }
}
export async function wares(market: Green, shop: Green): Promise<{ market: Awaited<ReturnType<typeof openProps>>; shop: Awaited<ReturnType<typeof openWorkshop>> }> {
  const [m, w] = await Promise.all([openProps(), openWorkshop()]);
  for (const { road, z, id } of STALLS) { const { at, turn } = frame(z, road); if (id === 'bench') shop.at(at, turn, () => { for (const [name, p, t = 0] of SHOP) shop.at(p, t, () => w.put(shop, name as WorkshopName, { dirt: .5 })); }); else market.at(at, turn, () => { for (const [name, p, t = 0] of MARKET[id]!) market.at(p, t, () => m.put(market, name as PropName, { dirt: .5 })); }); }
  return { market: m, shop: w };
}
/** the counters stop him; the stools do not */
export const counters = (): Solid[] => STALLS.map(({ road, z, id }) => { const { x, y, z: at } = on(road, z - ASIDE[id], FRONT + (id === 'noodles' ? -.25 : id === 'tea' ? -.15 : -.05)), { turn } = frame(z, road), a = turn * Math.PI / 360; return { x, y: y + .5, z: at, hx: HALVES[id][0], hy: .5, hz: HALVES[id][1], tone: 'wall', rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }; });
