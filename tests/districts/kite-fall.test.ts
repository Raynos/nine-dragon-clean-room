// The yard where the cut kites come down: its way, its people and all he is sent to stand free of what is ours there; the kites that hang leave him room, those that fall come down where one can stand,
// and stay clear of the houses; the bridge is walked to its platform; and it costs what it may.
import { describe, expect, it } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card as court } from '../../src/districts/goodnight-bridge-end/card';
import { card } from '../../src/districts/kite-fall/card';
import { people } from '../../src/districts/kite-fall/people';
import { ground, shapes, stood } from '../../src/districts/kite-fall/shapes';
import { FALLS, LANDS, LIES, ROUND, fall, fallen, risen } from '../../src/districts/kite-fall/sky';
import { THINGS } from '../../src/districts/kite-fall/strung';
import { BRIDGE, PLATFORM, WAY, Y, span } from '../../src/districts/kite-fall/where';
import { zone } from '../../src/districts/kite-fall/zone';
import { KITE_ROOFS } from '../../src/look/catalogue/kite-roofs';
import { whose } from '../../src/zone/city/district';

const within = (b: Solid, x: number, z: number, more: number): boolean => { const t = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) < b.hx + more && Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) < b.hz + more; };
const things = stood().filter((b) => b.tone !== 'floor' && !b.edge), floor = ground().filter((b) => b.tone === 'floor'), free = (x: number, z: number, more: number): boolean => !things.some((b) => within(b, x, z, more)), paved = (x: number, z: number): boolean => floor.some((b) => within(b, x, z, 0));
const along = (way: readonly (readonly [number, number])[]): [number, number][] => way.slice(1).flatMap(([bx, bz], i) => { const [ax, az] = way[i]!, n = Math.ceil(Math.hypot(bx - ax, bz - az) / .25); return Array.from({ length: n + 1 }, (_, k): [number, number] => [ax + (bx - ax) * k / n, az + (bz - az) * k / n]); });
describe('the yard where the cut kites come down', () => {
  it('has a way without a hole and without a thing on it, and so has the bridge', () => {
    for (const [x, z] of along(WAY)) { expect(paved(x, z), `paved at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true); expect(free(x, z, .45), `free at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true); }
    for (let s = 1; s < 52; s += .25) { const [x, z] = span(s); expect(free(x, z, .45), `the bridge at ${s} m`).toBe(true); }
  });
  it('nobody stands or walks in a thing, and nothing he is sent to stands in one', () => {
    for (const { id, at, role } of people.stands) if (role !== 'sitter') expect(free(at.x, at.z, .2), id).toBe(true); for (const { id, along: way } of people.rounds) for (const [x, z] of along(way.map((p) => [p.x, p.z] as const))) expect(free(x, z, .25), `${id} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
    for (const [name, { at }] of Object.entries(card.spots)) expect(free(at.x, at.z, .25), name).toBe(true); for (const { at } of zone.camps[0]!.bands.flat()) expect(free(at.x, at.z, .4)).toBe(true); for (const { id, work } of zone.jobs) if (work?.kind === 'run') for (const p of work.through) expect(free(p.x, p.z, .4), id).toBe(true);
    for (const { id, work } of zone.jobs) if (work?.kind === 'find') for (const p of work.at) expect(Array.from({ length: 24 }, (_, i): [number, number] => [p.x + Math.cos(i * Math.PI / 12) * 1.1, p.z + Math.sin(i * Math.PI / 12) * 1.1]).some(([x, z]) => paved(x, z) && free(x, z, .35)), `${id}: a place to stand by ${p.x}, ${p.z}`).toBe(true);
    const { min, max } = zone.camps[0]!.box; for (const { id, at } of people.stands) expect(at.x < min.x || at.x > max.x || at.z < min.z - 3 || at.z > max.z + 3, id).toBe(true);
  });
  it('is its own ground up to the ball court, and the court stays the bridge\'s', () => { expect(card.partOf).toBe('kite-roofs'); for (const [x, z] of [...along(WAY).slice(2), span(20), [PLATFORM.x, PLATFORM.z] as const]) { const c = whose({ x, y: BRIDGE + .1, z }, null, [court, { ...card, open: true }]); expect(c?.id, `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe('kite-fall'); } expect(whose({ x: 173.6, y: 330.5, z: -83.6 }, null, [court, { ...card, open: true }])?.id).toBe('goodnight-bridge-end'); expect(whose({ x: 161, y: 337.7, z: -61 }, null, [court, { ...card, open: true }])?.id).toBe('goodnight-bridge-end'); });
  it('leaves him room under what hangs over the way', () => { for (const [name, x, y, z, , hangs] of THINGS) if (hangs === true && along(WAY).some(([a, b]) => Math.hypot(a - x, b - z) < KITE_ROOFS[name].size[0] / 2 + .3)) expect(y - Y, `${name} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(1.95); });
  it('one kite after another comes down where one can stand, from the gorge\'s side and not through a house', () => {
    for (const [i, [x, z]] of LANDS.entries()) { expect(paved(x, z), `${x}, ${z}`).toBe(true); expect(free(x, z, .35), `${x}, ${z}`).toBe(true); for (let k = 0; k <= 1; k += .01) { const [px, py] = fall(i, k); if (py > Y + 6) expect(px, `kite ${i} at ${(k * 100).toFixed(0)} %`).toBeLessThan(213); } const [, top] = fall(i, 0); expect(top).toBeGreaterThan(Y + 60); }
    for (let t = 0; t < ROUND; t += .5) { const all = LANDS.map((_, i) => fallen(i, t)); expect(all.some((k) => k !== null && k < 1), `something falls at ${t} s`).toBe(true); } expect(FALLS + LIES).toBeLessThan(ROUND);
    for (let t = 0; t < 48; t += 1) { const [, y] = risen(0, t); expect(y).toBeGreaterThan(BRIDGE + 1); }
  });
  it('costs little', () => { const { look, lamps } = shapes({ phone: false }); let n = 0; for (const s of [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet]) n += s?.triangles ?? 0; for (const [name] of THINGS) n += KITE_ROOFS[name].near[0]!.triangles; console.log(n, 'triangles', lamps.length, 'lamps', THINGS.length, 'things'); expect(n).toBeLessThan(150_000); expect(lamps.length).toBeLessThan(60); });
});
