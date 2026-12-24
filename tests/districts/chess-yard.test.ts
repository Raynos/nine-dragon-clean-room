// The chess yard: the game over it is a real one, move for move, and the lanterns hang where it says; one gets round and under it everywhere, and nobody stands in a thing.
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/chess-yard/card';
import { EVERY, FIRST, LONG, MOVES, PIECES, START, ends, hangs } from '../../src/districts/chess-yard/game';
import { DRUM, SIGN } from '../../src/districts/chess-yard/lanterns';
import { people } from '../../src/districts/chess-yard/people';
import { QUARTER } from '../../src/districts/chess-yard/plan';
import { Play, clacks } from '../../src/districts/chess-yard/play';
import { ground, shapes, stood } from '../../src/districts/chess-yard/shapes';
import signs from '../../src/districts/chess-yard/signs.json';
import { BOARD, HANG, MASTS, RIDE, WIRES, Y, point } from '../../src/districts/chess-yard/where';
import { zone } from '../../src/districts/chess-yard/zone';
import { card as painters } from '../../src/districts/painters-yard/card';
import { PAGE } from '../../src/sound/page';
import { groundOf } from '../../src/zone/city/territory';
import { START as BEGIN, after, moves, reach } from './chess-rules';

const yawOf = (b: Solid): number => (b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0), within = (b: Solid, x: number, z: number, more = 0): boolean => { const t = yawOf(b), dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) <= b.hx + more && Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) <= b.hz + more; };
const FLOOR = ground().filter((b) => b.tone === 'floor'), THINGS = stood().filter((b) => b.tone === 'wall' && b.y - b.hy < Y + 2), paved = (x: number, z: number): boolean => FLOOR.some((b) => within(b, x, z, .01)), thing = (x: number, z: number, r: number): Solid | undefined => THINGS.find((b) => within(b, x, z, r));
const along = (line: readonly (readonly [number, number])[], r: number, who: string): void => { line.slice(1).forEach(([bx, bz], i) => { const [ax, az] = line[i]!, n = Math.ceil(Math.hypot(bx - ax, bz - az) / .2); for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, at = `${who} at ${x.toFixed(1)}, ${z.toFixed(1)}`; expect(paved(x, z), at).toBe(true); expect(thing(x, z, r), at).toBeUndefined(); } }); };

test('every move is one that the rules allow, and the last one is mate', () => {
  expect(START).toBe(BEGIN); let b = START, south = true; for (const [n, [from, to]] of MOVES.entries()) { expect(moves(b, south).some(([f, t]) => f === from && t === to), `move ${n + 1}, ${from} to ${to}`).toBe(true); b = after(b, [from, to]); south = !south; }
  expect(south).toBe(false); expect(moves(b, south)).toHaveLength(0); expect(MOVES.length).toBe(83);
});
test('after each move the lanterns that burn hang where the pieces stand, and what was taken is dark, up and beside the board', () => {
  let b = START; for (const [n, m] of MOVES.entries()) {
    b = after(b, m); const t = FIRST + (n + 1) * EVERY - .01, now = Array<string>(90).fill('.'), taken: string[] = [];
    for (const p of PIECES) { const h = hangs(p, t); if (h.lit) { expect(h.up, `${p.sign} after ${n + 1}`).toBe(0); now[Math.round(h.r) * 9 + Math.round(h.f)] = p.sign; } else { taken.push(p.sign); expect(h.f < -1 || h.f > 9, `${p.sign} after ${n + 1}`).toBe(true); expect(h.up).toBeGreaterThan(.3); } }
    expect(now.join(''), `after move ${n + 1}`).toBe(b); expect(taken.length).toBe(32 - [...b].filter((q) => q !== '.').length);
  }
});
test('no lantern jumps, and in the end each hangs again where it began', () => {
  for (const p of PIECES) { let was = hangs(p, 0); for (let t = 0; t <= LONG; t += .1) { const h = hangs(p, t); expect(Math.hypot(h.f - was.f, h.r - was.r), `${p.sign} at ${t.toFixed(1)}`).toBeLessThan(.75); expect(Math.abs(h.up - was.up), `${p.sign} at ${t.toFixed(1)}`).toBeLessThan(.3); was = h; } const e = hangs(p, LONG - .01); expect(Math.hypot(e.f - p.home[0], e.r - p.home[1])).toBeLessThan(.001); expect(e.lit).toBe(true); expect(e.up).toBeLessThan(.01); }
});
test('on the racks no lantern hangs in another, nor in a mast', () => {
  const t = FIRST + MOVES.length * EVERY, dark = PIECES.map((p) => hangs(p, t)).filter((h) => !h.lit).map((h) => { const [x, z] = point(h.f, h.r); return { x, z, y: h.up * (WIRES - HANG - 1.1) }; }); expect(dark.length).toBeGreaterThan(12);
  dark.forEach((a, i) => { for (const b of dark.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z) > DRUM.r * 2 || Math.abs(a.y - b.y) > DRUM.high, JSON.stringify([a, b])).toBe(true); for (const [x, z] of MASTS) expect(Math.hypot(a.x - x, a.z - z)).toBeGreaterThan(DRUM.r + .1); });
});
test('nobody bumps into a lantern, and each kind has its sign', () => { expect(HANG - DRUM.high / 2).toBeGreaterThan(2.9); expect(BOARD.step).toBeGreaterThan(DRUM.r * 2 + .3); for (const s of Object.values(SIGN)) expect((signs as Record<string, unknown[]>)[s]?.length, s).toBeGreaterThan(1); });
test('it is heard when a lantern comes to its point, once for each move, and only from near', () => {
  let came = 0; for (let t = 0; t < LONG; t += 1 / 30) if (ends(t, t + 1 / 30)) came++; expect(came).toBe(MOVES.length);
  let made = 0; const node = { connect: (n: unknown) => n, disconnect() { /* */ }, type: '', gain: { setValueAtTime() { /* */ }, linearRampToValueAtTime() { /* */ }, exponentialRampToValueAtTime() { /* */ } }, frequency: { value: 0 }, start() { made++; }, stop() { /* */ } }, ctx = { currentTime: 0, createOscillator: () => node, createGain: () => node } as unknown as AudioContext, was = PAGE.audio;
  PAGE.audio = { into: () => ({ ctx, to: node }) } as unknown as typeof PAGE.audio; for (const z of [-10, 90]) { made = 0; const p = new Play(), s = clacks({ hero: { pos: { x: 82, y: Y, z } } } as unknown as Parameters<typeof clacks>[0], p); for (let i = 0; i < 30 * 30; i++) { p.puts(1 / 30); s.draw!(1 / 30); } expect(made > 0).toBe(z < 0); } PAGE.audio = was;
});
test('of each piece one lantern is shown, the burning or the dark one', () => { const p = new Play(), m = new THREE.Matrix4(); for (let i = 0; i < 400; i++) p.puts(1); let shown = 0; for (const { at } of p.movers) { at(0, m); if (m.elements[13]! > 0) shown++; } expect(shown).toBe(32); });
test('the horse\'s way is a horse\'s way', () => { const b = `${'.'.repeat(90)}`; RIDE.slice(1).forEach(([f, r], i) => { const [a, c] = RIDE[i]!, from = c * 9 + a; expect(reach(`${b.slice(0, from)}H${b.slice(from + 1)}`, from)).toContain(r * 9 + f); }); for (const [f, r] of RIDE) { const [x, z] = point(f, r); expect(paved(x, z)).toBe(true); expect(thing(x, z, .6)).toBeUndefined(); } });
test('one gets everywhere: from the painters over the board to the tables, and up the lane to the carousel\'s fence', () => {
  along([[86.6, -.8], [86.2, -5], [86, -11], [84.6, -15.4], [78, -14.6], [71.5, -15.4], [62.6, -17], [62.6, -24.6], [62.8, -30], [64.2, -36.4], [64.4, -44], [58.4, -46.6], [55.4, -46.3]], .7, 'the way'); along([[78, -14.6], [76, -9], [76.4, -3], [86.6, -2]], .7, 'round the board'); along([[62.6, -17], [60.4, -16.4], [60.6, -13], [54, -13]], .4, 'round the tables');
  const j = card.joins!.find((q) => q.to === painters.id)!; expect(paved(j.at.x, j.at.z)).toBe(true); expect(painters.box.min.z).toBeLessThanOrEqual(j.at.z);
});
test('nobody stands or walks in a thing, and all are on the paving or on something', () => {
  for (const { id, at, role } of people.stands) { expect(paved(at.x, at.z), id).toBe(true); if (role !== 'sitter') expect(thing(at.x, at.z, .2), id).toBeUndefined(); } for (const { id, along: way } of people.rounds) along(way.map((p) => [p.x, p.z] as const), .25, id); for (const { along: way } of people.crowd!.places) along(way.map((p) => [p.x, p.z] as const), .25, 'the crowd');
});
test('his places and the gang\'s are free, on Riverside\'s ground, and nobody of the yard is in their midst', () => {
  for (const [name, { at }] of Object.entries(card.spots)) { expect(paved(at.x, at.z), name).toBe(true); expect(thing(at.x, at.z, .25), name).toBeUndefined(); expect(['riverside', 'red-door'], name).toContain(groundOf(at)); }
  const { box, bands } = zone.camps[0]!; for (const { at } of bands.flat()) { expect(paved(at.x, at.z)).toBe(true); expect(thing(at.x, at.z, .4)).toBeUndefined(); } for (const { id, at } of people.stands) expect(at.z > box.max.z + 3, id).toBe(true);
});
test('what it draws', () => {
  const { look, lamps } = shapes({ phone: false }), seen = new Set<unknown>(); let n = 0, own = 0; for (const s of [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet]) n += s?.triangles ?? 0; for (const { shape } of new Play().movers) { own += shape.triangles; seen.add(shape); }
  const says = `${n} and ${own} that move, ${seen.size} shapes, ${lamps.length} lamps`; expect(n + own, says).toBeLessThan(400_000); expect(lamps.length, says).toBeLessThan(40); expect(QUARTER.ground.length).toBeGreaterThan(5);
});
