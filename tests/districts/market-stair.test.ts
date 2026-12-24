// The stair from Dragon Gate Square down to the Night Market holds whoever is on it: he walks, runs and dashes at its railings, straight on and slantwise, on every landing and every flight, with the
// real body, and with nothing round it but its own steps and railings. (24 December 2026: they were only drawn. Whoever ran straight on over the top landing fell 20 m, in his first minute.)
import { beforeAll, expect, it } from 'vitest';
import { Physics, turn as about } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { railings, railingSolids } from '../../src/night/stair-house';

const ALL = railings(), FLIGHTS = ALL.filter(([a, b]) => a[1] !== b[1]).filter((_, i) => i % 2 === 0).map(([a, b]) => ({ x0: a[0], y0: a[1], x1: b[0], y1: b[1], z: a[2] + 1.4 })), LANDINGS = ALL.filter(([a, b]) => a[1] === b[1] && a[2] === b[2] && a[2] < 0).map(([a, b]) => ({ x0: a[0], x1: b[0], y: a[1] }));
const steps = (): Solid[] => [...FLIGHTS.map((f): Solid => { const dx = f.x1 - f.x0, dy = f.y1 - f.y0, up = Math.atan2(dy, dx), long = Math.hypot(dx, dy); return { tone: 'floor', x: (f.x0 + f.x1) / 2 + Math.sin(up) * .1, y: (f.y0 + f.y1) / 2 - Math.cos(up) * .1, z: f.z, hx: long / 2, hy: .1, hz: 1.4, rot: about('z', up) }; }), ...LANDINGS.map(({ x0, x1, y }): Solid => ({ tone: 'floor', x: (x0 + x1) / 2, y: y - .1, z: 0, hx: (x1 - x0) / 2, hy: .1, hz: 3.24 })),
  /* the hall's wall beside its western landings, which stands in the city; under its foot the market's floor, and at its head the square's deck */ { tone: 'wall', x: 14.5, y: 11.9, z: 0, hx: .12, hy: 11.9, hz: 6 }, { tone: 'floor', x: 14, y: -.1, z: 0, hx: 12, hy: .1, hz: 12 }, { tone: 'floor', x: 5.1, y: 23.9, z: 0, hx: 12, hy: .1, hz: 16 }];
let place: Place;
beforeAll(async () => { place = new Place(await Physics.create(), { solids: [...steps(), ...railingSolids()], anchors: [], updrafts: [], labels: [], spawn: { x: 12, y: .1, z: 0 } }); place.phys.step(); place.phys.refreshQueries(); }, 60_000);
type How = 'walks' | 'runs' | 'dashes' | 'dashes twice';
/** he goes that way for so long: how far he fell in one piece, and where he was before it */
function fell(from: { x: number; y: number; z: number }, deg: number, how: How, secs = 1.2): { m: number; at: string; down: number } {
  const yaw = deg * Math.PI / 180, look = { yaw: yaw + Math.PI, pitch: 0 }, h = new Climber(place, from, yaw), pad = new CodePad(), k = how === 'walks' ? .45 : 1; h.roams = true; let last = { ...h.pos }, m = 0, at = '';
  for (let t = 0, n = 0; t < secs; t += M.tick, n++) { pad.now += M.tick; if (n > 3) pad.world(Math.sin(yaw) * k, Math.cos(yaw) * k, look); if (how.startsWith('dash') && (n === 8 || (how === 'dashes twice' && n === 40))) pad.press('dodge'); if (n === 14 || n === 46) pad.release('dodge'); h.tick(pad, look); place.phys.step(); if (h.grounded) last = { ...h.pos }; else if (last.y - h.pos.y > m) { m = last.y - h.pos.y; at = `${last.x.toFixed(1)}, ${last.y.toFixed(1)}, ${last.z.toFixed(1)}`; } if (m > 2) break; }
  return { m, at, down: from.y - last.y };
}
it('has eight flights and seven landings', () => { expect(FLIGHTS).toHaveLength(8); expect(LANDINGS).toHaveLength(7); });
it('nobody walks, runs or dashes through its railings, from any landing or flight', () => {
  const out: string[] = [], /* (every storey is the same: the upper half of the stair) */ from = [...LANDINGS.slice(4).flatMap(({ x0, x1, y }) => [-2.4, 0, 2.4].map((z) => ({ x: (x0 + x1) / 2, y: y + .1, z }))), ...FLIGHTS.slice(4).flatMap((f) => [.08, .5, .92].flatMap((q) => [-.7, .7].map((z) => ({ x: f.x0 + (f.x1 - f.x0) * q, y: f.y0 + (f.y1 - f.y0) * q + .15, z: f.z + z })))) ];
  for (const p of from) for (let deg = 0; deg < 360; deg += 20) for (const how of ['walks', 'runs', 'dashes', 'dashes twice'] as const) { const { m, at, down } = fell(p, deg, how); /* (a dash down a flight flies level, out over the lower landing and its railing, on whose top he touches down 0.6 m or more under his start: that is a leap of his own, DECISIONS.md. Whoever walks or runs is held everywhere) */ if (m > 2 && !(how.startsWith('dash') && down > .6)) out.push(`${how} at ${deg} from ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}: over the edge at ${at}`); }
  expect(out.slice(0, 30), `${out.length} of them`).toEqual([]);
}, 110_000);
it('without the railings he does fall, so this test can turn red', async () => {
  const had = place; place = new Place(await Physics.create(), { solids: steps(), anchors: [], updrafts: [], labels: [], spawn: { x: 12, y: .1, z: 0 } }); place.phys.step(); place.phys.refreshQueries();
  try { const top = LANDINGS.at(-1)!; expect(fell({ x: (top.x0 + top.x1) / 2, y: top.y + .1, z: 1 }, 90, 'runs').m).toBeGreaterThan(2); } finally { place = had; }
});
