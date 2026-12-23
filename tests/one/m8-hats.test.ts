// Mission 8, "hats": two shields, a marksman, two batons, and two doors that lead round them.
import { describe, expect, it } from 'vitest';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import type { Foe } from '../../src/foes/foe';
import { send } from '../../src/foes/kinds';
import { ALL, groundOf, LEVEL, plain, Street } from '../../src/one/m8/hats';
import { box } from '../bot';
import { ring } from '../combat/ring';

const Y = 50;
/** the plain street: a wall on the left, houses on the right, and the marksman's roof at their far end */
async function street(seed: number) {
  const r = await ring({ level: LEVEL, seed, boxes: [box(-5, Y + 3, -15, 0.5, 3, 16), box(9, Y + 1.5, -9, 4.5, 1.5, 11), box(9, Y + 3, -25, 4.5, 3, 5), box(0, Y + 3, 1.5, 9, 3, 0.5), box(0, Y + 3, -30.5, 9, 3, 0.5)] }), g = plain(Y), { fight } = r;
  r.hero.teleport(g.start.at, g.start.facing); const s = new Street({ fight, sends: (kind, m) => { const f = send(fight, kind, LEVEL, m.at, { facing: m.facing, committed: true }); f.wake(); return f; }, puts: (m) => { r.hero.teleport(m.at, m.facing); r.look.yaw = m.facing + Math.PI; } }, g);
  return { r, g, s };
}
const kind = (f: Foe): string => f.kind.id;
/** which: the doors he goes through, in this order, as soon as there is something behind them */
async function plays(skill: Skill, seed: number, doors: ('barber' | 'stair')[]) {
  const { r, g, s } = await street(seed), { fight } = r, t0 = fight.time, todo = [...doors]; r.play(skill, seed, { ranged: false, hook: true, heavy: true }); let went = 0, wait = 3.5;
  r.run(150, () => {
    s.tick(1 / 60); wait -= 1 / 60; const next = todo[0] && g.doors.find((d) => d.id === todo[0])!;
    // (he walks to it through whatever is there: the bot has no legs for that, so it takes him as long as the way is)
    if (next && wait <= 0 && !r.fighter.down) { const h = r.hero.pos, way = Math.hypot(next.at.x - h.x, next.at.z - h.z); todo.shift(); wait = 9; if (way < 14) { r.hero.teleport(next.at); const d = s.door(); expect(d?.door.id).toBe(next.id); s.goes(d!); went++; } }
    // (down from the roof again once the marksman is out of it)
    if (r.hero.pos.y > Y + 4 && s.men.some((f) => kind(f) === 'marksman' && (!f.alive || f.yielded))) { r.hero.teleport(g.doors[1].out.at); const d = s.door(); if (d?.back) s.goes(d); }
    return s.over || r.fighter.down;
  });
  return { won: s.over && !r.fighter.down, t: fight.time - t0, hp: r.fighter.hp / r.fighter.maxHp, went, left: s.men.filter((f) => f.alive && !f.yielded).map(kind) };
}

describe('the street that will not take its hats off', () => {
  it('sends five: the shields first, then the marksman, then the batons one after the other', async () => {
    const { r, s } = await street(1), seen: string[] = []; expect(s.left).toBe(ALL); r.run(29, () => { s.tick(1 / 60); r.fighter.hp = r.fighter.maxHp; for (const f of s.men.slice(seen.length)) seen.push(kind(f)); return false; });
    expect(seen).toEqual(['shield', 'shield', 'marksman', 'baton', 'baton']); expect(s.over).toBe(false);
  });
  it('the barber lets him out behind the shields, and a cut from there finds a back; the door is shut after him', async () => {
    const { r, g, s } = await street(2); r.run(2, () => { s.tick(1 / 60); return false; }); r.hero.teleport(g.doors[0].at); const d = s.door()!; expect(d.door.id).toBe('barber'); s.goes(d);
    const shield = s.men[0], h = r.hero.pos, x = h.x - shield.pos.x, z = h.z - shield.pos.z, l = Math.hypot(x, z); expect(l).toBeGreaterThan(2); expect((Math.sin(shield.facing) * x + Math.cos(shield.facing) * z) / l).toBeLessThan(-0.3);
    expect(shield.hit({ amount: 20, poise: 1, knock: 0, heavy: false, dx: -x / l, dz: -z / l }).blocked).toBe(false); r.hero.teleport(g.doors[0].at); expect(s.door()).toBeNull();
  });
  it('the stair leads to the marksman, who gives up beside him, and down again', async () => {
    const { r, g, s } = await street(3); r.run(3, () => { s.tick(1 / 60); return false; }); r.hero.teleport(g.doors[1].at); s.goes(s.door()!); expect(r.hero.pos.y).toBeGreaterThan(Y + 5);
    const m = s.men.find((f) => kind(f) === 'marksman')!; expect(r.run(6, () => { r.fighter.hp = r.fighter.maxHp; return m.yielded || !m.alive; })).toBe(true); r.hero.teleport(g.doors[1].out.at); const d = s.door()!; expect(d.back).toBe(true); s.goes(d); expect(r.hero.pos.y).toBeLessThan(Y + 1);
  });
  it('takes its ground from the marks of the place, or none at all', () => { expect(groundOf({})).toBeNull(); });
  it('is about a minute, and the doors are worth it', { timeout: 100_000 }, async () => {
    const sum: Record<string, Awaited<ReturnType<typeof plays>>[]> = {};
    for (const [who, skill] of [['ordinary', ORDINARY], ['careless', CARELESS]] as [string, Skill][]) for (const doors of [[], ['stair', 'barber'], ['barber']] as ('barber' | 'stair')[][]) {
      const all: Awaited<ReturnType<typeof plays>>[] = []; for (let i = 1; i <= 4; i++) all.push(await plays(skill, i, doors)); sum[`${who} ${doors.join(' then ') || 'no door'}`] = all;
      if (process.env.SAY) process.stdout.write(`HATS ${who}, ${doors.join(' then ') || 'no door'}: ${all.map((x) => `${x.won ? 'won' : 'lost'} ${x.t.toFixed(0)}s hp ${(x.hp * 100).toFixed(0)} doors ${x.went}${x.left.length ? ` left ${x.left.join('+')}` : ''}`).join(' | ')}\n`);
    }
    expect(sum['ordinary stair then barber'].filter((x) => x.won).length).toBeGreaterThanOrEqual(3);
  });
});
