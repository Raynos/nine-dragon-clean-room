// Mrs Yiu: the floor decides how hard a blow lands (src/foes/bosses/yiu.ts). No renderer: her platform, her lever, and a counterweight.
import { describe, expect, it } from 'vitest';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import { Rng } from '../../src/core/rng';
import { Ropes } from '../../src/foes/bosses/tsang';
import { YIU, yiuIn, type YiuEvent } from '../../src/foes/bosses/yiu';
import type { Tell } from '../../src/combat/events';
import { M } from '../../src/metrics';
import { yard } from './yard';

const Y = 50;
async function lift(o: { tries?: number; seed?: number } = {}) {
  const r = await yard({ level: 5, seed: o.seed ?? 7, at: { x: 0, y: Y, z: 1.6 } }), ropes = new Ropes(r.fight.phys, { x: 0, y: Y, z: 0 }, 0, 3.7), said: (YiuEvent & { t: number })[] = [];
  const { foe, yiu } = yiuIn(r.fight, 5, { x: 0, y: Y, z: -2.4 }, 0, { ropes, tries: o.tries, knees: () => r.hand.heldFor('parry'), on: (e) => said.push({ ...e, t: r.fight.time }) }); foe.wake();
  const whole = (): boolean => { r.fighter.hp = r.fighter.maxHp; return false; }, front = (heavy = false): number => foe.hit({ amount: 40, poise: 1, knock: 0, heavy, dx: 0, dz: -1 }).amount, says = (type: YiuEvent['type']) => said.filter((e) => e.type === type);
  const to = (round: 2 | 3): void => { while (yiu.round < round) { yiu.open = 1; foe.hit({ amount: foe.maxHp, poise: 1, knock: 0, heavy: false, dx: 0, dz: -1 }); } };
  return { r, ropes, foe, yiu, said, says, whole, front, to };
}
/** An ordinary player who reads the sign: he does what it says as often as he heeds any other blow. The bot itself knows neither the knees nor that one walks away from a side */
async function fights(skill: Skill, seed: number, tries = 0) {
  const y = await lift({ seed, tries }), { r } = y, t0 = r.fight.time, rng = new Rng(`reads ${seed}`), bot = r.play(skill, seed, { ranged: false, hook: false, heavy: true }), plans = new Map<Tell, boolean>(), met = new Map<string, number>(); let worst = 0, held = false;
  const think = bot.think.bind(bot); bot.think = () => {
    const tell = y.foe.act?.tell, does = y.foe.act?.a.does;
    if (tell && (does === 'hold' || does === 'clear') && !tell.struck) {
      if (!plans.has(tell)) { const n = met.get(does) ?? 0; met.set(does, n + 1); plans.set(tell, rng.chance(skill.heed * Math.min(1, skill.heedNew + n * (1 - skill.heedNew) / 2))); }
      const left = tell.strikeAt - r.fight.time;
      if (plans.get(tell) && (does === 'clear' ? left < 1.55 && y.ropes.own(r.hero.pos).x > 1.2 : left < 0.36)) { bot.hand.now += M.tick; bot.hand.move.x = bot.hand.move.y = 0; if (does === 'hold') { bot.hand.press('parry'); held = true; } else { const s = Math.sin(bot.look.yaw), c = Math.cos(bot.look.yaw); bot.hand.move.x = -c; bot.hand.move.y = s; } return; }
    }
    if (held) { held = false; bot.hand.release('parry'); } think();
  };
  r.fight.on((e) => { if (e.type === 'hurt') worst = Math.max(worst, e.amount / r.fighter.maxHp); });
  let out = 0; r.run(240, () => { const p = y.ropes.own(r.hero.pos); out = Math.max(out, Math.abs(p.x), Math.abs(p.z)); return y.foe.yielded || r.fighter.down; });
  return { won: y.foe.yielded, t: r.fight.time - t0, hp: r.fighter.hp / r.fighter.maxHp, round: y.yiu.round, worst, out, stood: y.said.filter((e) => e.type === 'brake' && e.stood).length, brakes: y.says('brake').length, passes: y.says('passes').length };
}

describe('Mrs Yiu', () => {
  it('a cut on a light floor bounces off her, and after her blow the same cut tells', async () => {
    const { r, yiu, whole, front, says } = await lift(); r.hero.teleport({ x: 0, y: Y, z: -0.4 }); r.run(0.5, whole); expect(yiu.phase).toBe('light'); const light = front(); expect(says('bounces').length).toBe(1);
    expect(r.run(12, () => { whole(); return yiu.open > 0.5; })).toBe(true); expect(yiu.phase).toBe('heavy'); expect(yiu.chains).toBeGreaterThan(0.5); expect(front()).toBeGreaterThan(light * 10);
    const left = yiu.open; expect(front(true)).toBeGreaterThan(40); expect(yiu.open).toBeCloseTo(left + YIU.sits, 1); front(true); expect(says('sits').length).toBe(1);
  });
  it('light, he jumps far higher than heavy', async () => {
    const { r, yiu, whole } = await lift(), high = (): number => { const y0 = r.hero.pos.y; let top = 0; r.hand.press('jump'); r.run(0.9, () => { whole(); top = Math.max(top, r.hero.pos.y - y0); return top > 0.1 && r.hero.grounded; }); r.hand.release('jump'); return top; };
    r.hero.teleport({ x: 3, y: Y, z: 3 }); r.run(0.3, whole); expect(yiu.phase).toBe('light'); const light = high(); expect(r.run(12, () => { whole(); return yiu.phase === 'heavy' && r.hero.grounded; })).toBe(true); const heavy = high(); expect(light).toBeGreaterThan(heavy * 3);
  });
  it('her hook pulls him to the open side, and the counterweight finds whoever stays there and nobody else', async () => {
    for (const stays of [true, false]) {
      const { r, yiu, ropes, whole, to, says } = await lift(); r.run(0.3, whole); to(2); let at = -9;
      expect(r.run(20, () => { whole(); if (yiu.passing < 0) return says('passes').length > 0; if (at < -5) at = ropes.own(r.hero.pos).x; r.hero.teleport({ x: stays ? 3 : -1, y: Y, z: 1 }); return false; })).toBe(true);
      expect(says('comes').length).toBe(1); expect(says('pulled').length).toBe(1); expect(at).toBeGreaterThan(1.5); expect(r.log.some((e) => e.type === 'hurt' && e.tell.attack.id === 'weight')).toBe(stays); expect(yiu.open).toBeGreaterThan(1);
    }
  });
  it('she lets go: with his knees bent he stands over her, in the air he comes down flat', async () => {
    for (const how of ['held', 'late', 'air', 'stands'] as const) {
      const { r, foe, yiu, whole, to, said } = await lift(); r.run(0.3, whole); to(3); r.hand.release('parry');
      expect(r.run(12, () => { whole(); const a = foe.act; if (a?.a.id === 'brake' && !a.tell.struck) { const left = a.tell.strikeAt - r.fight.time; if ((how === 'held' && left < 1.2) || (how === 'late' && left < 0.12)) r.hand.press('parry'); if (how === 'air' && left < 0.3) r.hand.press('jump'); } return said.some((e) => e.type === 'brake'); }), how).toBe(true);
      const e = said.find((x) => x.type === 'brake') as { stood: boolean }, stood = how === 'held' || how === 'late'; expect(e.stood, how).toBe(stood); expect(r.log.some((x) => x.type === 'hurt' && x.tell.attack.id === 'brake'), how).toBe(!stood); expect(yiu.open > 3, how).toBe(stood);
    }
  });
  it('is fought to the end by everybody, on her platform, and no blow of hers takes half of him', { timeout: 60_000 }, async () => {
    const out: Record<string, Awaited<ReturnType<typeof fights>>[]> = {};
    for (const [who, skill, tries, n] of [['ordinary', ORDINARY, 0, 4], ['ordinary', ORDINARY, 2, 2], ['careless', CARELESS, 0, 1], ['careless', CARELESS, 2, 1]] as const) { const all: Awaited<ReturnType<typeof fights>>[] = out[`${who}, try ${tries + 1}`] = []; for (let s = 1; s <= n * Number(process.env.MANY ?? 1); s++) all.push(await fights(skill, s, tries)); }
    if (process.env.SAY) for (const [who, all] of Object.entries(out)) console.log('YIU', who, `${all.filter((x) => x.won).length} of ${all.length}`, all.map((x) => `${x.won ? 'won' : `lost in ${x.round}`} ${x.t.toFixed(0)}s hp ${(x.hp * 100).toFixed(0)} stood ${x.stood}/${x.brakes} weights ${x.passes} worst ${(x.worst * 100).toFixed(0)}`).join(' | '));
    expect(out['ordinary, try 1']!.filter((x) => x.won).length).toBeGreaterThanOrEqual(2); expect(out['ordinary, try 3']!.filter((x) => x.won).length).toBeGreaterThanOrEqual(2);
    for (const x of Object.values(out).flat()) { expect(x.t).toBeLessThan(180); expect(x.out).toBeLessThan(3.8); expect(x.worst).toBeLessThan(0.45); }
  });
});
