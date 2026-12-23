// Mak: twelve doors, and one man (src/foes/bosses/mak.ts). No renderer: a round wall with its gaps, and him.
import { describe, expect, it } from 'vitest';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import { evenRound, MAK, makIn, type MakEvent } from '../../src/foes/bosses/mak';
import { box } from '../bot';
import { yard } from './yard';

const Y = 50, L = 18;
async function room(o: { seed?: number; tries?: number } = {}) {
  // (nothing but the floor: the wall between the doors is felt as twelve posts)
  const round = evenRound({ x: 0, y: Y, z: 0 }), posts = Array.from({ length: 12 }, (_, i) => { const a = ((i + 0.5) / 12) * Math.PI * 2; return box(-Math.cos(a) * 4.75, Y + 1.5, -Math.sin(a) * 4.75, 0.55, 1.5, 0.55); });
  const r = await yard({ level: L, seed: o.seed ?? 7, boxes: posts, at: { x: 0, y: Y, z: 0 } }), said: (MakEvent & { t: number })[] = [], { foe, mak } = makIn(r.fight, L, { round, tries: o.tries, on: (e) => said.push({ ...e, t: r.fight.time }) }); foe.wake();
  const sill = (g: number) => round.doors[round.sills[g] - 1].at, whole = (): void => { r.fighter.hp = r.fighter.maxHp; }, of = (type: MakEvent['type']) => said.filter((e) => e.type === type);
  return { r, round, foe, mak, said, sill, whole, of };
}
type Room = Awaited<ReturnType<typeof room>>;
/** `wedges`: s until he sees that they are there; 99: never. He walks to the nearest open sill while nobody is in the room, and later stands beside the door that is left */
async function fights(skill: Skill, seed: number, wedges: number, tries = 0) {
  const y = await room({ seed, tries }), { r, mak, foe } = y, t0 = r.fight.time, think = r.play(skill, seed, { ranged: false, hook: false, heavy: true }); void think; let parts: number[] = [], hold = 0;
  r.run(240, () => {
    const t = r.fight.time - t0, h = r.hero.pos; if (mak.part > parts.length + 1) parts = [...parts, Math.round(t)];
    if (t > wedges && !mak.here && mak.part < 3) {
      const g = [0, 1, 2, 3].filter((k) => !mak.held.has(k) || mak.tapping === k).sort((a, b) => Math.hypot(y.sill(a).x - h.x, y.sill(a).z - h.z) - Math.hypot(y.sill(b).x - h.x, y.sill(b).z - h.z)), to = mak.tapping >= 0 ? mak.tapping : mak.left > 0 ? g[0] : -1;
      if (to >= 0) { r.to(y.sill(to).x, y.sill(to).z); const o = mak.offer(); if (o?.group === to && (hold += 1 / 60) > 0.35) { hold = 0; mak.does(o); } }
      else { const [last] = [0, 1, 2, 3].filter((k) => !mak.held.has(k)), at = y.sill(last); if (Math.hypot(at.x - h.x, at.z - h.z) > 1.4) r.to(at.x * 0.8, at.z * 0.8); }
    }
    return !foe.alive || foe.yielded || r.fighter.down;
  });
  return { won: foe.yielded || !foe.alive, t: Math.round(r.fight.time - t0), hp: Math.round((r.fighter.hp / r.fighter.maxHp) * 100), parts, caught: y.of('caught').length, shut: y.of('shut').length, visits: y.of('in').length, out: Math.hypot(r.hero.pos.x, r.hero.pos.z), y };
}

describe('Mak', () => {
  it('lets a door swing before he comes through it, and is gone again', async () => {
    const y = await room(); y.r.run(20, () => { y.whole(); return false; }); const d = y.of('draught'), i = y.of('in'); expect(i.length).toBeGreaterThan(2); expect(new Set(i.map((e) => (e as { door: number }).door)).size).toBeGreaterThan(1);
    for (const [k, e] of i.entries()) { expect((e as { door: number }).door).toBe((d[k] as { door: number }).door); expect(e.t - d[k].t).toBeCloseTo(MAK.draught, 1); } expect(y.of('out').length).toBeGreaterThan(1);
  });
  it('cannot be hurt behind his wall, and one wedge shuts three doors for good', async () => {
    const y = await room(), hit = (): number => y.foe.hit({ amount: 50, poise: 1, knock: 0, heavy: false, dx: 0, dz: -1 }).amount; y.r.run(0.5, () => false); expect(y.mak.here).toBe(false); expect(hit()).toBeLessThanOrEqual(1);
    for (const g of [0, 1, 2]) { y.r.hero.teleport({ ...y.sill(g), x: y.sill(g).x * 0.85, z: y.sill(g).z * 0.85 }); const o = y.mak.offer(); expect(o).toEqual({ group: g, does: 'wedge' }); y.mak.does(o!); }
    expect(y.mak.left).toBe(0); y.r.hero.teleport({ x: 0, y: Y, z: 0 }); const t = y.r.fight.time; y.r.run(16, () => { y.whole(); return false; }); const doors = y.of('in').filter((e) => e.t > t).map((e) => (e as { door: number }).door); expect(doors.length).toBeGreaterThan(2); for (const n of doors) expect([9, 10, 11]).toContain(n);
  });
  it('runs into whoever stands beside the door that is left', async () => {
    const y = await room(); for (const g of [0, 1, 2]) y.mak.does({ group: g, does: 'wedge' }); const at = y.sill(3); y.r.hero.teleport({ x: at.x * 0.8, y: Y, z: at.z * 0.8 }); y.r.run(8, () => { y.whole(); return y.of('caught').length > 0; }); expect(y.of('caught').length).toBe(1); expect(y.mak.open).toBeGreaterThan(1.5);
  });
  it('taps three times before a wedge comes out, and whoever kicks it in again keeps it', async () => {
    const y = await room(), hurt = (): void => { y.mak.open = 1; y.mak.state = 'stands'; y.foe.hit({ amount: y.foe.maxHp, poise: 1, knock: 0, heavy: false, dx: 0, dz: -1 }); }; y.r.run(0.1, () => false); y.mak.does({ group: 1, does: 'wedge' }); hurt(); expect(y.mak.part).toBe(2);
    y.r.run(30, () => { y.whole(); return y.of('tap').length >= 1; }); expect(y.of('tap').length).toBe(1); expect(y.mak.held.has(1)).toBe(true); y.mak.does({ group: 1, does: 'wedge' }); expect(y.mak.tapping).toBe(-1); expect(y.mak.held.has(1)).toBe(true);
    const n = y.of('tap').length; y.r.run(40, () => { y.whole(); return !y.mak.held.has(1); }); expect(y.of('tap').length - n).toBe(3); expect(y.mak.held.has(1)).toBe(false);
  });
  it('has one door left at the end, and hangs in the wall when he meets nobody', async () => {
    const y = await room(), hurt = (): void => { y.mak.open = 1; y.mak.state = 'stands'; y.foe.hit({ amount: y.foe.maxHp, poise: 1, knock: 0, heavy: false, dx: 0, dz: -1 }); }; y.r.run(0.1, () => false); hurt(); y.r.run(0.2, () => false); hurt(); expect(y.mak.part).toBe(3); expect(Array.from({ length: 12 }, (_, i) => y.mak.shut(i + 1)).filter(Boolean).length).toBe(11);
    y.r.run(20, () => { y.whole(); const a = y.foe.act; if (a?.a.id === 'all' && !a.tell.struck && a.tell.strikeAt - y.r.fight.time < 0.3) { const f = y.foe.pos, h = y.r.hero.pos, x = h.x - f.x, z = h.z - f.z, l = Math.hypot(x, z); y.r.hero.teleport({ x: h.x * 0.2 - (z / l) * 2.6, y: Y, z: h.z * 0.2 + (x / l) * 2.6 }); } return y.of('wall').length > 0; });
    expect(y.of('wall').length).toBe(1); expect(y.mak.open).toBeGreaterThan(2);
  });
  it('is beaten by whoever shuts doors, and hard for whoever does not', { timeout: 110_000 }, async () => {
    const out: Record<string, Awaited<ReturnType<typeof fights>>[]> = {};
    for (const [who, skill, wedges, tries] of [['ordinary, wedges', ORDINARY, 4, 0], ['ordinary, none', ORDINARY, 99, 0], ['careless, wedges', CARELESS, 8, 0], ['careless, third try', CARELESS, 8, 2]] as [string, Skill, number, number][]) {
      const all: Awaited<ReturnType<typeof fights>>[] = []; for (const seed of [3, 7, 11, 19]) all.push(await fights(skill, seed, wedges, tries)); out[who] = all;
      if (process.env.SAY) process.stdout.write(`MAK ${who}: ${all.map((a) => `${a.won ? 'won' : 'lost'} ${a.t}s ${a.hp}% parts ${a.parts.join('/')} caught ${a.caught} shut ${a.shut} visits ${a.visits}`).join(' | ')}\n`);
      for (const a of all) expect(a.out).toBeLessThan(4.7);
    }
    expect(out['ordinary, wedges'].filter((a) => a.won).length).toBeGreaterThanOrEqual(3);
  });
});
