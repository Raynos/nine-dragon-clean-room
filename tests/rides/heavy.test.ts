// K30a: big doors and pumps that move, each at its own speed. They push him, none of them ever closes on him, and none goes
// through him, whatever he presses. Beside each kind of check, the broken case.
import RAPIER from '@dimforge/rapier3d-compat';
import { describe, expect, it } from 'vitest';
import { fromCar, type Ride } from '../../src/core/rides';
import { BODY_C, M } from '../../src/metrics';
import { crankOf, GATE, HEAVY, IRON, openHeavy, PUMP, STORM, type HeavyEvent, type HeavyId, type HeavyRun } from '../../src/rides/heavy';
import { HeavyBot } from '../../src/rides/heavy-bot';
import type { Common } from '../../src/rides/station';

const UP = { x: 0, y: 0, z: 0, w: 1 }, times = (a: typeof UP, b: typeof UP): typeof UP => ({ w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z, x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w });
/** how deep a body with its feet at `p` is in anything that moves, and in what stands still (m) */
function deep(run: HeavyRun, p = run.hero.pos): number {
  const c = { x: p.x, y: p.y + BODY_C, z: p.z }, me = new RAPIER.Capsule(M.bodyHalfHeight, M.bodyRadius); let most = 0;
  for (const r of run.rides.rides) for (const { pose } of r.cars) for (const b of r.spec.car.boxes) {
    const at = fromCar(pose, b); if (Math.hypot(at.x - c.x, at.y - c.y, at.z - c.z) > Math.hypot(b.hx, b.hy, b.hz) + 2) continue;
    const hit = me.contactShape(c, UP, new RAPIER.Cuboid(b.hx, b.hy, b.hz), at, b.rot ? times(pose.rot, b.rot) : pose.rot, 0); if (hit) most = Math.max(most, -hit.distance);
  }
  for (const s of run.station.solids) { const hit = me.contactShape(c, UP, new RAPIER.Cuboid(s.hx, s.hy, s.hz), s, s.rot ?? UP, 0); if (hit) most = Math.max(most, -hit.distance); }
  return most;
}
const TAKES: Record<HeavyId, number> = { gate: 60, pumps: 200, iron: 12, storm: 45 };
async function open(id: HeavyId, wild = false, seed = 'heavy') {
  const run = await openHeavy(id), bot = new HeavyBot(run, wild, seed), met: (HeavyEvent | Common)[] = []; run.on((e) => met.push(e)); run.onTurn = (by) => { bot.look.yaw += by; };
  return { run, bot, met, tick: (): void => { bot.think(); run.tick(bot.hand, bot.look); }, still: (): void => { bot.hand.move.x = bot.hand.move.y = 0; bot.hand.release('interact'); bot.hand.now += M.tick; run.tick(bot.hand, bot.look); } };
}
/** he slides under with his body low: only a whole body is measured */
const low = (r: HeavyRun): boolean => r.moves.arts.some((a) => a.busy);

describe('all four rooms', () => {
  it.each(HEAVY)('%s: does what it is for, unhurt, and he is never inside anything', async (id) => {
    const r = await open(id); let most = 0; for (let i = 0; i < TAKES[id] * 60 && !r.run.there; i++) { r.tick(); if (!low(r.run)) most = Math.max(most, deep(r.run)); }
    expect(r.run.there).toBe(true); expect(r.run.falls).toBe(0); expect(r.run.fight.fighter.hp).toBe(r.run.fight.fighter.maxHp); expect(most).toBeLessThan(0.02);
  }, 120_000);
  it.each(HEAVY)('%s: somebody who presses everything gets into no part of it', async (id) => {
    for (const seed of ['a', 'b', 'c', 'd']) {
      const r = await open(id, true, seed); let most = 0, hung = 0; for (let i = 0; i < 80 * 60; i++) { r.tick(); if (r.run.hero.dead || low(r.run)) continue; const d = deep(r.run); if (r.run.hero.st === 'hang' || r.run.hero.st === 'mantle') hung = Math.max(hung, d); else most = Math.max(most, d); }
      // (as his hands catch the top of a thin leaf his body swings against it: 0.052 for three ticks, and the leaf stands still)
      expect(most, seed).toBeLessThan(0.05); expect(hung, seed).toBeLessThan(0.06); expect(r.run.falls, seed).toBe(0);
    }
  }, 240_000);
  /** how far out of each room he may ever be seen: its walls, and what is over it (the storm doors stand in the open) */
  const ROOM: Record<HeavyId, { x: number; y: number; z: [number, number] }> = { gate: { x: 7, y: 7, z: [-13, 26] }, pumps: { x: 11, y: 9, z: [-50, 44] }, iron: { x: 5, y: 3.6, z: [-7, 11] }, storm: { x: 30, y: 12, z: [-30, 30] } };
  // (w0, w1, w7, w10 went over the top of the iron door's room, and w4, w6 and w12 were left lying in the floor before the storm doors)
  it.each(HEAVY)('%s: somebody who presses everything, twenty times over, never gets out of it, nor into its floor', async (id) => {
    const out: string[] = [], { x, y, z } = ROOM[id];
    for (let n = 0; n < 20; n++) {
      const r = await open(id, true, `w${n}`); let sunk = 0;
      for (let i = 0; i < 80 * 60; i++) {
        r.tick(); const p = r.run.hero.pos; sunk = p.y < -0.1 ? sunk + 1 : 0;
        if (Math.abs(p.x) > x || p.y > y || p.y < -1 || p.z < z[0] || p.z > z[1] || sunk > 30) { out.push(`w${n} at ${(i / 60).toFixed(1)} s: ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`); break; }
      }
    }
    expect(out).toEqual([]);
  }, 400_000);
  it('the broken one: who is put in the middle of a leaf, or of a pump, is seen', async () => {
    const g = await open('gate'); expect(deep(g.run)).toBeLessThan(0.02); expect(deep(g.run, { x: 0, y: 0, z: 0 })).toBeGreaterThan(0.3);
    const p = await open('pumps'); for (let i = 0; i < 30 * 60; i++) p.still(); const { pose } = p.run.rides.rides[0].cars[0]; expect(deep(p.run, { x: 0, y: 0.8, z: pose.z })).toBeGreaterThan(0.8);
  }, 60_000);
});

/** he stands there and does nothing until the ride is where it goes: how long it took (s), how far he was moved, how deep he ever was in it */
async function stands(id: HeavyId, which: number, at: { x: number; z: number }, begins: (r: HeavyRun) => boolean) {
  const r = await open(id), ride = (): Ride => r.run.rides.rides[which]; let most = 0, t = 0, n = 0; while (!begins(r.run) && n++ < 60 * 60) r.still();
  r.run.hero.teleport({ x: at.x, y: 0.03, z: at.z }, 0); while (ride().at === null && t < 90) { r.still(); t += M.tick; most = Math.max(most, deep(r.run)); }
  return { t, most, moved: Math.hypot(r.run.hero.pos.x - at.x, r.run.hero.pos.z - at.z), r };
}

describe('the steel door', () => {
  const alone = GATE.steel.tall / GATE.steel.falls;
  it.each([[0, 0], [0, 0.2], [2, -0.1], [-6.6, 0.05]])('comes down at its own speed with him under it, %f across and %f off its middle, and puts him out', async (x, off) => {
    const { t, most, moved } = await stands('gate', 1, { x, z: GATE.steel.z + off }, (r) => r.rides.rides[1].at === null);
    expect(most).toBeLessThan(0.02); expect(moved).toBeGreaterThan(0.2); expect(moved).toBeLessThan(1); expect(t).toBeLessThan(alone + 1.5);
  }, 60_000);
  it('waits when he has nowhere to go, and never closes on him', async () => {
    const r = await open('gate'); while (r.run.rides.rides[1].at !== null) r.still(); const { z } = GATE.steel, at = { x: 0, y: 0.03, z };
    // four posts round him, so near that he can go nowhere
    for (const [x, q] of [[0, 0.62], [0, -0.62], [0.62, 0], [-0.62, 0]]) r.run.place.phys.platform([]) && r.run.place.phys.movePlatform(r.run.place.phys.platform([{ x: 0, y: 0, z: 0, hx: x ? 0.2 : 0.7, hy: 0.8, hz: q ? 0.2 : 0.7 }]), x, 0.8, z + q);
    r.run.hero.teleport(at, 0); let most = 0; for (let i = 0; i < 50 * 60; i++) { r.still(); most = Math.max(most, deep(r.run)); }
    expect(r.run.rides.rides[1].at).toBeNull(); expect(r.run.rides.rides[1].s).toBeGreaterThan(1.6); expect(most).toBeLessThan(0.02);
  }, 60_000);
});

describe('the gate he winds up', () => {
  it('goes up a hand for every turn, keeps what he has won when he lets go, and is done in about eleven seconds', async () => {
    const r = await open('gate'), wind = crankOf(r.run)!, [bars] = r.run.rides.rides, press = (secs: number): void => { for (let i = 0; i < secs * 60; i++) { r.bot.hand.now += M.tick; r.bot.hand.move.x = r.bot.hand.move.y = 0; r.bot.hand.press('interact'); r.run.tick(r.bot.hand, r.bot.look); } };
    r.run.hero.teleport({ x: GATE.crank.x, y: 0.03, z: GATE.crank.z - 0.35 }, 0); for (let i = 0; i < 20; i++) r.still();
    press(5); const n = wind.asking.count; for (let i = 0; i < 3 * 60; i++) r.still(); expect(n).toBeGreaterThan(6); expect(wind.asking.count).toBe(n); expect(bars.s).toBeCloseTo(n * GATE.hand, 1);
    // he goes off, comes back, and it is where he left it
    r.run.hero.teleport({ x: 3, y: 0.03, z: -6 }, 0); for (let i = 0; i < 2 * 60; i++) r.still(); expect(bars.s).toBeCloseTo(n * GATE.hand, 1);
    r.run.hero.teleport({ x: GATE.crank.x, y: 0.03, z: GATE.crank.z - 0.35 }, 0); for (let i = 0; i < 20; i++) r.still(); press(7.5); expect(wind.asking.done).toBe(true); for (let i = 0; i < 60; i++) r.still(); expect(bars.at).toBe(1); expect(bars.s).toBeCloseTo(GATE.hand * GATE.turns, 2);
  }, 60_000);
});

describe('the pumps', () => {
  it('eleven of them, one every forty seconds; ten go into the fire, and the gate comes down on the last', async () => {
    const r = await open('pumps'), out: number[] = []; r.run.on((e) => { if (e.type === 'whistle') out.push(r.run.time); }); r.run.hero.teleport({ x: 9, y: 0.03, z: 0 }, 0);
    for (let i = 0; i < 520 * 60; i++) r.still(); expect(out.length).toBe(11); out.slice(1).forEach((t, i) => expect(t - out[i]).toBeCloseTo(PUMP.every, 1));
    expect(r.run.rides.rides.slice(0, 11).map((x) => x.at)).toEqual([...Array<number>(10).fill(2), 1]); expect(r.run.rides.rides[11].at).toBe(0);
  }, 240_000);
  it.each([[0], [0.35], [-0.6], [1.2]])('one puts whoever stands in its way, %f off the middle, to the side and rolls on', async (x) => {
    const r = await open('pumps'); r.run.hero.teleport({ x, y: 0.03, z: -6 }, 0); let most = 0, by = 0; const [p] = r.run.rides.rides;
    for (let i = 0; i < 90 * 60 && p.at !== 2; i++) { r.still(); most = Math.max(most, deep(r.run)); if (!by && p.cars[0].pose.z - PUMP.long > r.run.hero.pos.z) by = r.run.time; }
    expect(most).toBeLessThan(0.02); expect(by).toBeGreaterThan(0); expect(Math.abs(r.run.hero.pos.x)).toBeGreaterThan(PUMP.half); expect(p.at).toBe(2);
  }, 60_000);
});

describe('the iron door', () => {
  it.each([[0.55, 0.75], [0.2, 0.9], [0, 0]])('shuts with him in its way at %f, %f: it pushes him or waits, and is not in him', async (x, z) => {
    const r = await open('iron'); r.run.hero.teleport({ x: IRON.hinge.x + 0.55 + x, y: 0.03, z }, 0); for (let i = 0; i < 10; i++) r.still(); r.bot.hand.tap('interact'); let most = 0; for (let i = 0; i < 15 * 60; i++) { r.still(); most = Math.max(most, deep(r.run)); }
    expect(r.met.some((e) => e.type === 'starts')).toBe(true); expect(most).toBeLessThan(0.02); if (x || z) expect(r.run.rides.rides[0].at).toBe(1);
  }, 60_000);
  it('once shut, it stays shut', async () => { const r = await open('iron'); for (let i = 0; i < 12 * 60; i++) r.tick(); expect(r.run.rides.rides[0].at).toBe(1); for (let i = 0; i < 5 * 60; i++) { if (i % 30 === 0) r.bot.hand.tap('interact'); r.still(); } expect(r.run.rides.rides[0].at).toBe(1); }, 60_000);
});

describe('the storm doors', () => {
  it.each([[0, 0], [0.1, 0.2], [-3, 0], [5, -0.2]])('close across the street with him between them, at %f, %f, and put him out on one side', async (x, z) => {
    const { most, t } = await stands('storm', 0, { x, z }, (r) => r.rides.rides[0].at === null); expect(most).toBeLessThan(0.02); expect(t).toBeLessThan(STORM.half / STORM.speed + 4);
  }, 60_000);
  it('the small leaf goes across with its door, is wound up a turn at a time, and he can walk through', async () => {
    const r = await open('storm'), [, b, c] = r.run.rides.rides; let off = 0; for (let i = 0; i < 40 * 60 && c.at !== 2; i++) { r.still(); if (c.to === 1) off = Math.max(off, Math.abs(b.cars[0].pose.x - (STORM.half / 2) - (c.cars[0].pose.x - STORM.small.x))); }
    expect(off).toBeLessThan(0.05); expect(c.at).toBe(2); expect(r.met.filter((e) => e.type === 'tooth').length).toBeGreaterThan(15);
  }, 60_000);
});
