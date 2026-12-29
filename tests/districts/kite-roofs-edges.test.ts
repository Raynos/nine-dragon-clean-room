// Nobody is lost over an edge of the Kite Roofs: tried with the real body, running, without a leap, with one and with two, the umbrella shut, at every metre
// of the street's lip and its ends, the net's own rim, the red bridge, and every roof. He may fall, for that is the place; but into a net or onto a floor.
// With KITE_CITY=<the city's file, .city.gz>, for without the real towers there is nothing on the other side.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import places from '../../pages/city/places.json';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { card as lift } from '../../src/districts/kite-lift/card';
import { ground as liftGround } from '../../src/districts/kite-lift/shapes';
import { HIGH as landing, TERRACE } from '../../src/districts/kite-lift/where';
import { card } from '../../src/districts/kite-roofs/card';
import { GANGWAYS, SPAN, ROOFS, ROOFTOPS, WALK, ridge, ridgeRims, ridgeSofts, ridgeSolids } from '../../src/districts/kite-roofs/ridge';
import { HIGH, NETS, RING, rimsOf, softsOf, solidsOf } from '../../src/districts/kite-roofs/solid';
import { bodies } from '../../src/districts/kite-roofs/things';
import { BRIDGE, ENGINE, HALF, HOUSES, NET, STREET, middle } from '../../src/districts/kite-roofs/where';
import { zone } from '../../src/districts/kite-roofs/zone';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { RockLand } from '../../src/page/rock';
import { CARDS } from '../../src/zone/city/district';
import { Edge } from '../../src/zone/city/edge';
import { undress } from '../../src/zone/city/undress';

type Out = readonly [x: number, z: number];
interface Try { what: string; x: number; y: number; z: number; out: Out }
const WEST: Out = [-1, 0], EAST: Out = [1, 0], NORTH: Out = [0, -1], SOUTH: Out = [0, 1], BACK = 2.6;
const range = (a: number, b: number, by = 1): number[] => Array.from({ length: Math.max(1, Math.floor((b - a) / by) + 1) }, (_, i) => a + i * by);
/** the four sides of a flat floor, from so far inside each */
const sides = (what: string, x0: number, x1: number, y: number, z0: number, z1: number, by = 1.5): Try[] => { const b = Math.min(BACK, (x1 - x0) / 2), c = Math.min(BACK, (z1 - z0) / 2); return [
  ...range(z0 + .5, z1 - .5, by).flatMap((z) => [{ what, x: x0 + b, y, z, out: WEST }, { what, x: x1 - b, y, z, out: EAST }]), ...range(x0 + .5, x1 - .5, by).flatMap((x) => [{ what, x, y, z: z0 + c, out: NORTH }, { what, x, y, z: z1 - c, out: SOUTH }]) ]; };
const TRIES: readonly Try[] = [
  ...range(-177.5, -99.5).map((z) => ({ what: 'lip', x: middle(z) - HALF + BACK, y: STREET, z, out: WEST })),
  ...[-2.5, -1, .5, 2].flatMap((o) => [{ what: 'north end', x: middle(-175) + o, y: STREET, z: -175, out: NORTH }, { what: 'south end', x: middle(-101) + o, y: STREET, z: -101, out: SOUTH }]),
  ...NETS.flatMap((n, i) => sides(`net ${i}`, n.x0, n.x1, NET, n.z0, n.z1, 2)),
  ...RING.flatMap((n, i) => sides(`high net ${i}`, n.x0, n.x1, HIGH, n.z0, n.z1, 2)),
  ...range(168, 204).flatMap((x) => [{ what: 'bridge', x, y: BRIDGE.top, z: BRIDGE.z, out: NORTH }, { what: 'bridge', x, y: BRIDGE.top, z: BRIDGE.z, out: SOUTH }]),
  // the roof of a house below the street's south end, onto which one may leap from the lip. It has no railing: from there the border of what is open brings him back
  ...sides('terrace', 161, 171, 394, -111.5, -101, 2),
  ...HOUSES.flatMap((h) => sides(h.id, h.x - h.hx, h.x + h.hx, h.top, h.z - h.hz, h.z + h.hz)), ...sides('engine', ENGINE.x - 4.4, ENGINE.x + 4.4, ENGINE.deck, ENGINE.z - 4.4, ENGINE.z + 4.4),
];
/** the ridge with its own roofs in the real city, and somebody who walks from place to place on it, or leaps */
async function ridgeIn(): Promise<{ hero(x: number, y: number, z: number): Climber; go(h: Climber, to: readonly (readonly [number, number])[], secs: number, jump?: number): number }> {
  const file = JSON.parse(gunzipSync(readFileSync(process.env.KITE_CITY!)).toString()) as Packed; undress(file, [...CARDS, { ...card, gone: [ROOFTOPS], covers: [] }]);
  const city = builtCity(file, places as never).geo.solids.filter((b: Solid) => b.x > 125 && b.x < 235 && b.z > -300 && b.z < -150 && b.y + b.hy > 300);
  const place = new Place(await Physics.create(), { solids: [...city, ...solidsOf(), ...bodies(), ...rimsOf(), ...ridgeSolids(), ...ridgeRims()], anchors: [], updrafts: [], labels: [], spawn: { x: 171, y: STREET, z: -170 } }); place.phys.step(); place.phys.refreshQueries();
  return { hero(x, y, z) { const h = new Climber(place, { x, y, z }, 0); h.catches.add('kite-roofs', [...softsOf(), ...ridgeSofts()]); place.phys.refreshQueries(); return h; }, go(h, to, secs, jump = 0) {
    const pad = new CodePad(); let i = 0, look = { yaw: 0, pitch: 0 }; for (let t = 0, n = 0; t < secs && !h.dead && (i < to.length || t < 2); t += M.tick, n++) { pad.now += M.tick; const p = to[i]; if (p) { const dx = p[0] - h.pos.x, dz = p[1] - h.pos.z, d = Math.hypot(dx, dz); if (d < .4) i++; else { look = { yaw: Math.atan2(dx, dz) + Math.PI, pitch: 0 }; pad.world(dx / d, dz / d, look); } } else pad.world(0, 0, look); if (jump && n === jump) pad.press('jump'); else if (n % 5 === 0) pad.release('jump'); h.tick(pad, look); place.phys.step(); }
    return i; } };
}
describe.runIf(process.env.KITE_CITY)('the kite ridge', () => {
  it('is walked from the engine house to its north end, and whoever slips lies in a net and has boards back up', async () => {
    const { hero, go } = await ridgeIn(), wrong: string[] = [], at = (h: Climber): string => `${h.pos.x.toFixed(1)} ${h.pos.y.toFixed(1)} ${h.pos.z.toFixed(1)}${h.dead ? ' dead' : ''}`;
    for (const s of [-1, 1]) { const h = hero(ROOFS[0]!.x + s * 5, ENGINE.top + .1, -178.4); if (go(h, [[ROOFS[0]!.x + s * 5, -179.6], [ROOFS[0]!.x, -179.65], [ROOFS[0]!.x + .1, -184]], 9) < 3) wrong.push(`up from the engine house ${s}: ${at(h)}`); }
    { const h = hero(ROOFS[0]!.x, 423.3, -180.5), way = Array.from({ length: 22 }, (_, i) => [ridge(-181 - i * 2) + .3, -181 - i * 2] as const); if (go(h, way, 22) < way.length) wrong.push(`along: ${at(h)}`); }
    for (const r of ROOFS) for (const s of [-1, 1]) for (const d of [-2, 0, 2]) for (const from of [0, 4.6]) for (const j of [0, 10, 22]) { const h = hero(r.x + s * from, from ? 420.6 : 423.3, r.z + d); go(h, [[r.x + s * 20, r.z + d]], 4, j); if (h.dead || h.pos.y < HIGH - 2) wrong.push(`off ${s} at ${r.z + d} from ${from}, leap ${j}: ${at(h)}`); }
    for (const x of [183, 186, 189]) for (const j of [0, 10, 22]) { const h = hero(x, x === 186 ? 423.3 : 421.6, -221); go(h, [[x, -240]], 4, j); if (h.dead || h.pos.y < HIGH - 2) wrong.push(`north ${x}, leap ${j}: ${at(h)}`); }
    for (const g of GANGWAYS) { const h = hero(g.foot.x + (g.foot.x - g.head.x) * .15, HIGH + .2, g.foot.z + (g.foot.z - g.head.z) * .15); if (go(h, [[g.head.x, g.head.z], [ridge(g.head.z), g.head.z]], 7) < 2) wrong.push(`boards at ${g.head.z.toFixed(0)}: ${at(h)}`); }
    // the footbridge: down it, up it, and against its railings from the middle of each piece
    const line = SPAN.map((p) => [p.x, p.z] as const), a = SPAN[0]!, b = SPAN.at(-1)!;
    { const h = hero(a.x - 1.2, ENGINE.top + .1, a.z - 1.6); if (go(h, [...line, [b.x + 1.4, b.z + 2]], 14) < line.length + 1) wrong.push(`down the footbridge: ${at(h)}`); }
    { const h = hero(b.x + 1.4, b.y + .1, b.z + 2); if (go(h, [...[...line].reverse(), [a.x - 1.2, a.z - 1.6]], 16) < line.length + 1) wrong.push(`up the footbridge: ${at(h)}`); }
    // the storm warning's run (zone.ts), as a player goes it: down the board from the ridge on to the engine's slab, across between its legs, and down to the footbridge. Half as much again as he needs is what he gets
    { const { work } = zone.jobs.find((j) => j.work?.kind === 'run')!, w = work as Extract<typeof work, { kind: 'run' }>, posts = w.through.slice(0, -2), h = hero(posts[0]!.x, WALK + .1, posts[0]!.z), way = [...posts.map((p) => [p.x, p.z] as const), [180.4, -180.4] as const, [180.7, -178.7] as const, [181.9, -174.7] as const, [182.9, -171.6] as const, ...line]; let secs = 0; for (const p of way) { let t = 0; const was = { ...h.pos }; go(h, [p], 9); t = Math.hypot(h.pos.x - was.x, h.pos.z - was.z) / M.runSpeed; secs += t; if (Math.hypot(h.pos.x - p[0], h.pos.z - p[1]) > 1.2) { wrong.push(`the warning's run, at ${p}: ${at(h)}`); break; } } if (secs * 1.3 > w.secs || secs * 2.2 < w.secs) wrong.push(`the warning's run takes ${secs.toFixed(1)} s, and he gets ${w.secs}`); }
    SPAN.slice(1).forEach((q, i) => { const p = SPAN[i]!, m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, z: (p.z + q.z) / 2 }, l = Math.hypot(q.x - p.x, q.z - p.z); for (const s of [-1, 1]) for (const j of [0, 10]) { const h = hero(m.x, m.y + .15, m.z); go(h, [[m.x - (q.z - p.z) / l * s * 9, m.z + (q.x - p.x) / l * s * 9]], 2.5, j); if (Math.abs(h.pos.y - m.y) > 1.6) wrong.push(`over the footbridge's railing ${s} at piece ${i}, leap ${j}: ${at(h)}`); } });
    expect(wrong).toEqual([]);
  }, 900_000);
});
describe.runIf(process.env.KITE_CITY)('the edges of the Kite Roofs', () => {
  it('lose nobody, however he leaps', async () => {
    const file = JSON.parse(gunzipSync(readFileSync(process.env.KITE_CITY!)).toString()) as Packed; undress(file);
    const city = builtCity(file, places as never).geo.solids.filter((b: Solid) => b.x > 125 && b.x < 235 && b.z > -262 && b.z < -60 && b.y + b.hy > 300);
    // the rock, as the same triangles that the page draws
    const { land } = file.city, verts: number[] = [], idx: number[] = []; new RockLand(land.rock, land.rooms).mesh((t) => { if (t.some(([x, , z]) => x! > 135 && x! < 230 && z! > -215 && z! < -70)) for (const v of t) { idx.push(idx.length); verts.push(...v); } });
    // The rope in rimsOf opens for the washers' lift. Its landing belongs to
    // that street, so include the actual terrace on the far side of the gap.
    const terrace = lift.open ? liftGround() : [];
    const place = new Place(await Physics.create(), { solids: [...city, ...solidsOf(), ...bodies(), ...rimsOf(), ...ridgeSolids(), ...ridgeRims(), ...terrace], anchors: [], updrafts: [], labels: [], spawn: { x: 171, y: STREET, z: -157 } }); place.phys.addStatic([], { verts, idx }); place.phys.step(); place.phys.refreshQueries();
    let crossed = 0;
    const lost: string[] = [], hurt = new Map<string, number>(); let runs = 0, fetched = 0;
    for (const { what, x, y, z, out } of TRIES) for (const leaps of [0, 1, 2]) {
      runs++; const h = new Climber(place, { x, y: y + .1, z }, 0), pad = new CodePad(), look = { yaw: Math.atan2(out[0], out[1]) + Math.PI, pitch: 0 }; h.catches.add('kite-roofs', [...softsOf(), ...ridgeSofts()]); place.phys.refreshQueries();
      const border = what === 'terrace' ? new Edge([{ ...card, open: true }]) : null; let back = false;
      let n = 0, still = 0; for (let t = 0; t < 7 && still < .5; t += M.tick, n++) {
        pad.now += M.tick; if (t > .1 && t < 2.2) pad.world(out[0], out[1], look); else pad.world(0, 0, look); if (leaps && (n === 44 || (leaps > 1 && n === 66))) pad.press('jump'); else if (n % 5 === 0) pad.release('jump');
        h.tick(pad, look); place.phys.step(); if (border?.tick(h, M.tick)) { back = true; break; } if (h.dead || h.pos.y < NET - (border ? 20 : 2.4)) break; still = t > 2.3 && h.grounded ? still + M.tick : 0;
      }
      if (back) fetched++; else if (h.dead || h.pos.y < NET - 2.4) lost.push(`${what} ${x.toFixed(1)} ${z.toFixed(1)} to ${out} with ${leaps}: ${h.dead ? 'dead ' : ''}${h.pos.x.toFixed(1)} ${h.pos.y.toFixed(1)} ${h.pos.z.toFixed(1)}`); else if (h.vital.hp < h.vital.max) hurt.set(what, Math.max(hurt.get(what) ?? 0, 1 - h.vital.hp / h.vital.max));
      if (what === 'south end' && lift.open) {
        const at = `from x ${x}, ${leaps} leaps`;
        expect(h.grounded, at).toBe(true);
        expect(h.pos.z, at).toBeGreaterThan(TERRACE.z0);
        expect(h.pos.z, at).toBeLessThan(TERRACE.z1);
        expect(h.pos.y, at).toBeCloseTo(landing, 1);
        expect(h.vital.hp, at).toBe(h.vital.max);
        crossed++;
      }
      h.catches.drop('kite-roofs');
    }
    console.log(runs, 'runs, lost', lost.length, 'fetched back by the border', fetched, 'hurt at most', JSON.stringify([...hurt].map(([k, v]) => `${k} ${v.toFixed(2)}`)));
    expect(lost).toEqual([]);
    if (lift.open) expect(crossed).toBe(12);
  }, 900_000);
});
it('nothing unseen stands between the engine house and the next roof, nor between their nets, where the ridge begins', () => {
  for (const r of [...rimsOf(), ...ridgeRims()]) for (let x = 172; x < 187.8; x += .5) for (let z = -178.5; z > -186; z -= .5) for (const y of [418.5, 421, 424, 428]) expect([x, z, Math.abs(x - r.x) < (Math.abs(r.rot!.y) > .5 && Math.abs(r.rot!.y) < .9 ? .35 : r.hx) && Math.abs(z - r.z) < (Math.abs(r.rot!.y) > .5 && Math.abs(r.rot!.y) < .9 ? r.hx : .35) && Math.abs(y - r.y) < r.hy]).toEqual([x, z, false]);
});
