// Mission 7, home under Kang's umbrella in three goes, by the real body over the city's real rock: whoever follows nothing but the arrow, or the lamp that the hint names, comes down on all three roofs. (25 December 2026: the
// straight line to the last one ran into the rock's edge 27 m over it, and he was set back to the roof before it for good.)
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import type { Beat, Cue, Game, Mission, Playing } from '../../pages/one/types';
import now from '../../pages/city/now.json';
import type { BoxCol } from '../../src/core/physics';
import { M } from '../../src/metrics';
import { glide, ROUND, starts } from '../../src/one/m7/glide';
import { HUT_FRONT, LAMPS, ROOFS } from '../../src/one/m7/where';
import { unpackLand } from '../../src/zone/city/land';
import { open } from './m12-bare';

type P = { x: number; y: number; z: number };
const land = unpackLand(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`))).buffer), deck = (p: P, half: number): BoxCol => ({ x: p.x, y: p.y - 0.3, z: p.z, hx: half, hy: 0.3, hz: half });
/** he stands on the hoist and goes home; `turn`: how fast he turns (degrees a second), `late`: s he waits at each edge, `lamp`: he looks at the lamp and not at the arrow */
async function flies(turn: number, late: number, lamp = false): Promise<{ done: boolean; back: number; t: number }> {
  const from = starts(0), solids = [deck(from.at, 1.8), ...ROOFS.map((r, i) => deck(r, i === 2 ? 7 : 6))], box = { min: { x: 120, y: 200, z: -60 }, max: { x: 260, y: 420, z: 90 } };
  const g = await open({ id: 'm7', beats: [], starts: {}, places: { here: { build: async () => ({ ground: { solids }, marks: { start: from }, box, gone: 180 }) } } } as unknown as Mission, 'here', 7); for (const [, tris] of land) g.fight.phys.addStatic([], tris);
  let back = -1; const put = g.put.bind(g); (g as { put: unknown }).put = (m: never) => { back++; put(m); }; const p = (await (glide(g as unknown as Game, async () => {}) as Beat)({ fresh: true } as unknown as Cue)) as Playing & { to: P }; let yaw = from.facing, stood = 0, t = 0; const { hero, hand } = g;
  for (; t < 90; t += M.tick) {
    hand.now += M.tick; const { pos } = hero, next = ROOFS.findIndex((r) => pos.y > r.y + 6), at = lamp && next >= 0 && p.to !== HUT_FRONT ? LAMPS[next]! : p.to, want = Math.atan2(at.x - pos.x, at.z - pos.z), off = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)); yaw += Math.sign(off) * Math.min(Math.abs(off), turn * Math.PI / 180 * M.tick);
    stood = hero.grounded ? stood + M.tick : 0; const asks = p.prompt?.press === 'jump'; hand.move.x = 0; hand.move.y = stood && asks && stood < late ? 0 : 1; if (!hero.grounded ? hero.st === 'glide' || hero.vel.y < 1 : asks && stood > late + 0.25) { if (!hand.isHeld('jump')) hand.press('jump'); } else if (hand.isHeld('jump')) hand.release('jump');
    if (p.to === HUT_FRONT) { p.stop(); return { done: true, back, t }; } g.fight.tick(hand as never, { yaw: yaw + Math.PI, pitch: 0 } as never); p.tick(M.tick);
  }
  p.stop(); return { done: false, back, t };
}
it.each([[130, 0], [90, 0.7], [160, 0.3], [110, 1.2], [75, 0.5]])('by the arrow alone he is home at the first go (%s degrees a second, %s s at each edge)', async (turn, late) => { const r = await flies(turn, late); expect(r.done, JSON.stringify(r)).toBe(true); expect(r.back).toBe(0); }, 60_000);
it('and by the lamps alone', async () => { const r = await flies(110, 0.5, true); expect(r.done, JSON.stringify(r)).toBe(true); expect(r.back).toBe(0); }, 60_000);
it('the arrow\'s lines clear the rock, the one over its edge by 4 m', async () => {
  const g = await open({ id: 'm7', beats: [], starts: {}, places: { here: { build: async () => ({ ground: { solids: [] }, marks: { start: starts(0) }, box: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } }, gone: 0 }) } } } as unknown as Mission, 'here', 7); for (const [, tris] of land) g.fight.phys.addStatic([], tris);
  const hits = (a: P, b: P): boolean => { const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); return !!g.fight.phys.cast(a.x, a.y, a.z, (b.x - a.x) / d, (b.y - a.y) / d, (b.z - a.z) / d, d); }, over = (p: P, up: number): P => ({ ...p, y: p.y + up }), second = over(ROOFS[1]!, 1);
for (const under of [0, 4]) { expect(hits(over(ROOFS[1]!, 1 - under), over(ROUND.by, -under)), `${under} m under it`).toBe(false); expect(hits(over(ROUND.by, -under), over(ROOFS[2]!, 1))).toBe(false); } expect(hits(over(ROOFS[0]!, 1), second)).toBe(false);
});
it('whoever hangs by his hands on the way is told to jump, and after some seconds begins again from the last roof', async () => {
  const from = starts(0), g = await open({ id: 'm7', beats: [], starts: {}, places: { here: { build: async () => ({ ground: { solids: [deck(from.at, 1.8)] }, marks: { start: from }, box: { min: { x: 120, y: 200, z: -60 }, max: { x: 260, y: 420, z: 90 } }, gone: 180 }) } } } as unknown as Mission, 'here', 7); let back = -1; (g as { put: unknown }).put = () => { back++; };
  const hero = { pos: { x: 215, y: 358, z: 14 }, vel: { x: 0, y: 0, z: 0 }, st: 'hang', grounded: false, dead: false, umbrella: false, fold() {} }; (g as { hero: unknown }).hero = hero; const p = (await (glide(g as unknown as Game, async () => {}) as Beat)({ fresh: true } as unknown as Cue)) as Playing;
  for (let t = 0; t < 4; t += M.tick) p.tick(M.tick); expect([back, p.prompt?.text]).toEqual([0, 'Jump']); for (let t = 0; t < 3; t += M.tick) p.tick(M.tick); expect(back).toBe(1); p.stop();
});
