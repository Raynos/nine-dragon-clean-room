// The ice man's round in the night market: he comes, they help, and afterwards everybody is on his own way again.
import { describe, expect, it } from 'vitest';
import { HALL } from '../../src/kit/wreck-hall';
import { PILLARS, ROOM } from '../../src/look/market/hall';
import { GAP, HERE as STANDS } from '../../src/night/dress';
import { COUNTER } from '../../src/night/hall';
import { BLOCK, COMES, FETCH, GOES, HERE, ICEMAN, IceRound, ROUND, TAKES } from '../../src/night/ice-round';
import { WAYS } from '../../src/night/people';
import { Walker } from '../../src/night/walk';

const THINGS = [
  ...HALL.stalls.filter((_, i) => i + 1 !== GAP).map((s) => ({ id: s.id, x: s.at.x, z: s.at.z, hx: s.hx, hz: s.hz })), ...PILLARS.map(([x, z], i) => ({ id: `pillar ${i}`, x, z, hx: 0.63, hz: 0.63 })),
  { id: 'fruit counter', ...COUNTER }, { id: 'shops west', x: 0.25, z: 10, hx: 2.35, hz: 3.1 }, ...STANDS.filter((s) => !s.small && s.at[1] === 0).map((s) => ({ id: s.name as string, x: s.at[0], z: s.at[2], hx: 0.4, hz: 0.3 })),
];
const inside = (x: number, z: number, by = 0): string | null => THINGS.find((b) => Math.abs(x - b.x) < b.hx + by && Math.abs(z - b.z) < b.hz + by)?.id ?? null;
const hall = (x: number, z: number): boolean => (x > ROOM.x0 && x < ROOM.x1 && z > ROOM.z0 && z < ROOM.z1) || (Math.abs(z) < 1.7 && x < 0 && x > -15.9);
const made = (rings: string[] = []): { own: Walker[]; round: IceRound; run(s: number, him?: { x: number; z: number }, may?: boolean, each?: () => void): void } => {
  const own = WAYS.map((w, i) => new Walker(w, 1210 + i * 17)), round = new IceRound(own, (what) => { rings.push(what); }, () => 0.5);
  return { own, round, run(s, him = { x: 4, z: 0 }, may = true, each) { for (let t = 0; t < s * 60; t++) { round.tick(1 / 60, him, may); const all = round.walkers(); for (const w of all) w.tick(1 / 60, all, him); each?.(); } } };
};

describe('the round of the ice man', () => {
  it('goes by ways that are free of stalls, pillars and walls', () => {
    const faults: string[] = []; for (const [id, { stops }] of Object.entries({ comes: COMES, goes: GOES, one: FETCH[0]!, two: FETCH[1]! })) for (let k = 0; k < stops.length - 1; k++) for (let t = 0; t <= 1; t += 0.02) { const x = stops[k]![0] + (stops[k + 1]![0] - stops[k]![0]) * t, z = stops[k]![1] + (stops[k + 1]![1] - stops[k]![1]) * t, hit = inside(x, z, 0.15) ?? (hall(x, z) ? null : 'wall'); if (hit) { faults.push(`${id} ${k}: ${hit}`); break; } }
    expect(faults).toEqual([]); expect(inside(BLOCK.x, BLOCK.z, 0.2)).toBeNull(); expect(Math.hypot(BLOCK.x - HERE.x, BLOCK.z - HERE.z)).toBeCloseTo(1.35, 1);
  });
  it('begins and ends at a stop of his own way, and those who help leave theirs at one too', () => {
    expect(WAYS[ICEMAN]!.stops[0]!.slice(0, 2)).toEqual(COMES.stops[0]!.slice(0, 2)); expect(GOES.stops.at(-1)!.slice(0, 2)).toEqual(COMES.stops[0]!.slice(0, 2));
    for (const [i, { from, to }] of Object.entries(TAKES)) for (const at of [from, to]) expect(WAYS[Number(i)]!.stops.some(([x, z]) => x === at[0] && z === at[1]), `way ${i} at ${at.join()}`).toBe(true);
  });
  it('comes by itself, is broken and carried off, and all are on their own ways again', () => {
    const rings: string[] = [], { round, run } = made(rings), seen = new Set<string>(); let tubs = 0, worst = 0; const where = new Set<string>();
    run(420, undefined, true, () => { seen.add(round.leg); const w = round.walkers(); w.forEach((q, i) => { if (round.does(i, false)?.holds.includes('chips')) tubs++; /* (their own ways: walk.test.ts) */ if (round.does(i, false)) if (inside(q.x, q.z)) { worst++; where.add([round.leg, i, inside(q.x, q.z), q.x.toFixed(1), q.z.toFixed(1)].join(" ")); } }); });
    expect([...seen].sort()).toEqual(['breaks', 'comes', 'goes', 'laughs', 'none', 'sets']); expect(rings.filter((r) => r === 'bell').length).toBeGreaterThan(0); expect(tubs, 'somebody takes some of it along').toBeGreaterThan(0); expect(worst, [...where].join('; ')).toBeLessThan(60);
    // (whatever is still going on ends by itself, and no second one begins)
    run(150, undefined, false); expect(round.on).toBe(false); expect(round.at).toBeNull(); WAYS.forEach((_, i) => { expect(round.does(i, true), `way ${i}`).toBeNull(); });
  });
  it('does not begin while something else goes on, nor with him beside the ice man, nor far away', () => {
    for (const [him, may] of [[{ x: 4, z: 0 }, false], [{ x: -11, z: 0.4 }, true], [{ x: 80, z: 0 }, true]] as const) { const { round, run } = made(); let on = false; run(240, him, may, () => { on ||= round.on; }); expect(on, `${him.x} ${may}`).toBe(false); }
  });
  it('works on at his block while one looks at him', () => {
    const { round, own } = made(), him = { x: -1.75, z: 1.8 }, lens = [{ x: HERE.x, z: HERE.z, room: 0.95 }, { x: -0.9, z: 3.4, room: 0.95 }]; let worst = 0, n = 0;
    for (let t = 0; t < 300 * 60; t++) { round.tick(1 / 60, him, true); const all = round.walkers(); all.forEach((w, i) => { w.tick(1 / 60, all, him, round.stays(i) ? [] : lens); }); if (round.leg === 'breaks' || round.leg === 'laughs') { n++; const m = all[ICEMAN]!; worst = Math.max(worst, Math.hypot(m.x - HERE.x, m.z - HERE.z)); } }
    expect(own.length).toBe(WAYS.length); expect(n).toBeGreaterThan(60); expect(worst).toBeLessThan(0.6);
  });
  it('ends even if he stands in the way', () => { const { round, run } = made(); run(200, { x: 4, z: 0 }, true, () => undefined); run(ROUND.late * 3, { x: -1.75, z: 2 }, false); expect(round.on).toBe(false); });
});
