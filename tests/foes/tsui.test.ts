// Tsui: she has the answer to what he does most (src/foes/bosses/tsui.ts). No renderer: a loft of 9 by 7 m, furniture at two of its walls.
import { describe, expect, it } from 'vitest';
import { ORDINARY, type Skill } from '../../src/combat/bot';
import type { Tell } from '../../src/combat/events';
import { called } from '../../src/combat/habits';
import { Rng } from '../../src/core/rng';
import { cardsOf, TSUI, tsuiIn, type TsuiEvent } from '../../src/foes/bosses/tsui';
import { Habits } from '../../src/zone/habits';
import { yard } from './yard';

const Y = 50, RACKS = [{ x: 4, y: Y, z: -1 }, { x: -4, y: Y, z: 1 }];
/** misses one sign in three */
const SLOW: Skill = { ...ORDINARY, react: [0.32, 0.45], heed: 0.67 };
const wall = (x: number, z: number, hx: number, hz: number) => ({ x, y: Y + 2, z, hx, hy: 2, hz });
async function loft(o: { did?: Record<string, number>; tries?: number; seed?: number; less?: ('card' | 'oak')[] } = {}) {
  const r = await yard({ level: 19, seed: o.seed ?? 5, at: { x: 0, y: Y, z: 2 }, boxes: [wall(-4.8, 0, 0.2, 4), wall(4.8, 0, 0.2, 4), wall(0, -3.8, 5, 0.2), wall(0, 3.8, 5, 0.2)] }), said: (TsuiEvent & { t: number })[] = [], habits = new Habits({ did: {} }, r.fight), ticks = r.fight.tick.bind(r.fight); r.fight.tick = (...a) => { ticks(...a); habits.tick(r.hand.heldFor('parry')); };
  const { foe, tsui } = tsuiIn(r.fight, 19, { x: 0, y: Y, z: -1.6 }, 0, { racks: RACKS, habits, did: o.did, tries: o.tries, less: o.less, on: (e) => said.push({ ...e, t: r.fight.time }) }); foe.wake();
  const whole = (): boolean => { r.fighter.hp = r.fighter.maxHp; return false; }, says = (type: TsuiEvent['type']) => said.filter((e) => e.type === type);
  const hit = (h: string, amount = 40): number => { habits.blow = h; return foe.hit({ amount, poise: 1, knock: 0, heavy: h === 'heavy', dx: 0, dz: -1, ...(h === 'drop' ? { drop: true } : {}), ...(h === 'shot' ? { bolt: true } : {}) }).amount; };
  const to = (round: 2 | 3): void => { r.run(0.1, whole); while (tsui.round < round) { tsui.debt.clear(); hit('shot', foe.maxHp * 9); } };
  const took: Record<string, number> = {}; r.fight.on((e) => { if (e.type === 'hurt') { const id = foe.act?.a.id ?? '?'; took[id] = Math.round((took[id] ?? 0) + 100 * e.amount / r.fighter.maxHp); } });
  return { r, foe, tsui, took, said, says, whole, hit, to };
}
/** An ordinary player who has read her cards and her lines: he heeds a sign as often as any, and once a blow was refused he reaches for another */
async function fights(skill: Skill, seed: number, tries = 0) {
  const y = await loft({ seed, tries, did: { cut: 150, thrust: 40, heavy: 20, parry: 30, 'dodge-back': 25 } }), { r, tsui, foe } = y, t0 = r.fight.time, rng = new Rng(`plan ${seed}`), bot = r.play(skill, seed, { ranged: false, hook: false, heavy: true }), plans = new Map<Tell, 'parry' | 'dodge' | null>(), met = new Map<string, number>(), marks: number[] = [], think = bot.think.bind(bot); let held = false;
  bot.think = () => {
    const tell = foe.act?.tell, a = foe.act?.a; if (held) { held = false; bot.hand.release('parry'); }
    if (tell && a && !a.feint && !tell.struck && skill.heed > 0) {
      if (!plans.has(tell)) { const n = met.get(a.id) ?? 0; met.set(a.id, n + 1); plans.set(tell, !rng.chance(skill.heed * Math.min(1, skill.heedNew + n * (1 - skill.heedNew) / 2)) ? null : a.id === 'balsa' ? null : a.does === 'dodge' ? 'dodge' : 'parry'); }
      const plan = plans.get(tell), left = tell.strikeAt - r.fight.time; if (left < 0.2 && plan) { bot.hand.move.x = bot.hand.move.y = 0; bot.hand.now += 1 / 60; if (plan === 'parry') { bot.hand.press('parry'); held = true; } else bot.hand.tap('dodge'); return; }
    }
    think();
  };
  r.run(240, () => { if (tsui.round > marks.length + 1) marks.push(Math.round(r.fight.time - t0)); return foe.yielded || r.fighter.down; });
  return { won: foe.yielded, t: Math.round(r.fight.time - t0), marks, took: y.took, hp: Math.round(100 * r.fighter.hp / r.fighter.maxHp), round: tsui.round, knew: y.says('knew').length };
}

describe('his habits', () => {
  it('stand on her wall in words: the three he does most, and a guess for whoever has none yet', () => {
    expect(cardsOf({ cut: 9, heavy: 12, jump: 2, hook: 1 })).toEqual(['heavy', 'cut', 'jump']); expect(cardsOf({ heavy: 1 })).toEqual(['heavy', 'cut', 'parry']); expect(cardsOf({})).toEqual(['cut', 'parry', 'dodge-back']);
    expect(['dodge-left', 'skill-rise', 'lesson-swerve', 'cut'].map(called)).toEqual(['Dash left', 'Rising Cut', 'Swerve', 'Cut']);
  });
});

describe('Tsui', () => {
  it('round one: what hangs on her wall does nothing, and anything else goes through', async () => {
    const { r, hit, tsui, says, whole } = await loft({ did: { cut: 50, heavy: 30, parry: 20 } }); r.run(0.1, whole); expect(tsui.cards).toEqual(['cut', 'heavy', 'parry']);
    const cut = hit('cut'), heavy = hit('heavy'), thrust = hit('thrust'); expect(cut).toBeLessThan(thrust / 8); expect(heavy).toBeLessThan(thrust / 8); expect(says('knew').map((e) => (e as { habit: string }).habit)).toEqual(['cut', 'heavy']);
    const fewer = await loft({ did: { cut: 50, heavy: 30, parry: 20 }, less: ['card'] }); expect(fewer.tsui.cards).toEqual(['cut', 'heavy']);
  }, 30_000);
  it('round two: what has landed won\'t land the next two times', async () => {
    const { r, hit, to, whole } = await loft({ did: { jump: 9, hook: 8, shot: 7 } }); to(2); r.run(0.1, whole); const first = hit('cut', 20), again = [hit('cut', 20), hit('cut', 20)], then = hit('cut', 20); expect(first).toBeGreaterThan(0); for (const x of again) expect(x).toBeLessThan(first / 5); expect(then).toBeCloseTo(first, 1);
  }, 30_000);
  it('round two: she throws furniture. Oak has to be dodged; balsa breaks on him, costs next to nothing and leaves her open', async () => {
    const { r, to, says, tsui, whole } = await loft(); to(2); const took: { real: boolean; cost: number; open: number }[] = [];
    r.run(60, () => { const n = says('breaks').length; if (n > took.length) { const e = says('breaks')[n - 1] as { real: boolean; on: boolean }; expect(e.on).toBe(true); took.push({ real: e.real, cost: 1 - r.fighter.hp / r.fighter.maxHp, open: tsui.open }); } whole(); return took.some((x) => x.real) && took.some((x) => !x.real); });
    const oak = took.find((x) => x.real)!, balsa = took.find((x) => !x.real)!; expect(oak.cost).toBeGreaterThan(balsa.cost * 4); expect(oak.open).toBe(0); expect(balsa.open).toBeGreaterThan(1);
  }, 60_000);
  it('round three: she plays his last five back in their order, and only a blow that never landed ends it', async () => {
    const { r, hit, to, says, foe, whole } = await loft(); to(3); r.run(3, whole);
    r.run(20, () => { whole(); return says('plays').length > 0; }); expect(says('plays').length).toBeGreaterThan(0);
    for (let i = 0; i < 40 && foe.hp > 1.5; i++) hit('cut', foe.maxHp); expect(foe.yielded).toBe(false); expect(foe.hp).toBeLessThanOrEqual(1.5);
    expect(hit('cut', 400)).toBe(0); expect(foe.yielded).toBe(false); hit('thrust', 400); expect(foe.yielded).toBe(true); expect((says('beaten')[0] as { by: string }).by).toBe('thrust');
  }, 60_000);
  it('she never keeps him for ever: when he finds nothing new, after a while anything will do', async () => {
    const { r, hit, to, foe, whole } = await loft(); to(3); r.run(2, whole); for (let i = 0; i < 40 && foe.hp > 1.5; i++) hit('cut', foe.maxHp); r.run(TSUI.waits + 1, whole); hit('cut', 400); expect(foe.yielded).toBe(true);
  }, 60_000);
  it('counted: an ordinary hand and a slower one', async () => {
    const rows: string[] = []; for (const [name, skill] of [['ordinary', ORDINARY], ['slow', SLOW]] as const) for (const tries of [0, 2]) for (let seed = 1; seed <= 6; seed++) rows.push(`${name} ${seed} try ${tries + 1} ${JSON.stringify(await fights(skill, seed, tries))}`);
    console.log(rows.join('\n')); expect(rows.filter((x) => x.includes('"won":true')).length).toBeGreaterThan(5);
  }, 120_000);
});
