// Yeung: a full cup in each left hand (src/foes/bosses/yeung.ts). No renderer: a gallery 22 m long, a table at its long wall, three ways across for those with trays.
import { describe, expect, it } from 'vitest';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import type { Tell } from '../../src/combat/events';
import { Rng } from '../../src/core/rng';
import { YEUNG, yeungIn, type YeungEvent } from '../../src/foes/bosses/yeung';
import { yard } from './yard';

const Y = 50, TABLE = { x: 3.2, y: Y, z: 0 }, WAYS = [-7, -2.6, 6].map((z) => ({ from: { x: 3.4, y: Y, z }, to: { x: -3.4, y: Y, z } }));
const wall = (x: number, z: number, hx: number, hz: number) => ({ x, y: Y + 1.5, z, hx, hy: 1.5, hz });
async function gallery(o: { tries?: number; seed?: number } = {}) {
  const r = await yard({ level: 16, seed: o.seed ?? 7, at: { x: 0, y: Y, z: 5 }, boxes: [wall(-4, 0, 0.2, 11), wall(4, 0, 0.2, 11), wall(0, -11.2, 4, 0.2), wall(0, 11.2, 4, 0.2)] }), said: (YeungEvent & { t: number })[] = [];
  const { foe, yeung } = yeungIn(r.fight, 16, { x: 0, y: Y, z: -3 }, 0, { table: TABLE, ways: WAYS, tries: o.tries, on: (e) => said.push({ ...e, t: r.fight.time }) }); foe.wake();
  const whole = (): boolean => { r.fighter.hp = r.fighter.maxHp; return false; }, says = (type: YeungEvent['type']) => said.filter((e) => e.type === type), hit = (amount = 40): number => foe.hit({ amount, poise: 1, knock: 0, heavy: false, dx: 0, dz: -1 }).amount;
  const to = (round: 2 | 3): void => { r.run(0.1, whole); while (yeung.round < round) hit(foe.maxHp * 9); };
  /** turns every blow aside, just before it lands */
  const turns = (): void => { const a = foe.act; if (a && !a.tell.struck && a.tell.strikeAt - r.fight.time < 0.2) r.hand.press('parry'); else r.hand.release('parry'); };
  return { r, foe, yeung, said, says, whole, hit, to, turns };
}
/** An ordinary player: he has understood that a dash spills, but now and then his thumb is quicker; he parries as often as he heeds any blow, and cuts when Yeung is open */
async function fights(skill: Skill, seed: number, tries = 0) {
  const y = await gallery({ seed, tries }), { r, yeung, foe } = y, t0 = r.fight.time, rng = new Rng(`cup ${seed}`), bot = r.play(skill, seed, { ranged: false, hook: false, heavy: skill === CARELESS }), plans = new Map<Tell, 'parry' | 'dodge' | null>(), met = new Map<string, number>(); let worst = 0, held = false; const marks: number[] = [], think = bot.think.bind(bot);
  bot.think = () => {
    const tell = foe.act?.tell, id = foe.act?.a.id; if (held) { held = false; bot.hand.release('parry'); }
    if (tell && !tell.struck && skill.heed > 0) {
      if (!plans.has(tell)) { const n = met.get(id!) ?? 0; met.set(id!, n + 1); plans.set(tell, !rng.chance(skill.heed * Math.min(1, skill.heedNew + n * (1 - skill.heedNew) / 2)) ? null : rng.chance(tries ? 0.04 : 0.12) ? 'dodge' : 'parry'); }
      const plan = plans.get(tell), left = tell.strikeAt - r.fight.time; if (left < 0.2 && plan) { bot.hand.move.x = bot.hand.move.y = 0; bot.hand.now += 1 / 60; if (plan === 'parry') { bot.hand.press('parry'); held = true; } else bot.hand.tap('dodge'); return; }
    }
    think();
  };
  r.fight.on((e) => { if (e.type === 'hurt') worst = Math.max(worst, e.amount / r.fighter.maxHp); });
  r.run(240, () => { if (yeung.round > marks.length + 1) marks.push(r.fight.time - t0); return foe.yielded || r.fighter.down; });
  return { won: foe.yielded, t: r.fight.time - t0, marks, hp: r.fighter.hp / r.fighter.maxHp, round: yeung.round, worst, spilt: y.says('spilt').map((e) => (e as { by: string }).by) };
}

describe('Yeung', () => {
  it('a dash, a jump and a heavy cut spill, and he takes a free cut for it; walking and a light cut do not', async () => {
    for (const [what, by] of [['dodge', 'dash'], ['jump', 'jump'], ['heavy', 'heavy']] as const) {
      const { r, yeung, says, foe, whole } = await gallery(); r.run(0.3, whole); if (what === 'heavy') { r.hand.press('attack'); r.run(0.9, whole); r.hand.release('attack'); } else r.hand.tap(what); r.run(0.8, whole); expect(says('spilt').map((e) => (e as { by: string }).by), what).toEqual([by]); expect(yeung.cup).toBe('dry');
      let free = false; r.run(5, () => { whole(); free ||= foe.act?.a.id === 'free'; return free; }); expect(free, what).toBe(true); r.run(YEUNG.dry, whole); expect(says('filled').length, what).toBeGreaterThan(0);
    }
    const { r, yeung, whole, turns } = await gallery(); r.hand.move.y = 1; r.run(0.5, () => { turns(); return whole(); }); r.hand.move.y = 0; r.hand.tap('attack'); r.run(1, () => { turns(); return whole(); }); expect(yeung.spilt).toBe(0); expect(yeung.cup).toBe('full');
    // and the answer that follows a turned blow by itself is no heavy one
    r.hero.teleport({ x: 0, y: Y, z: yeung.f.pos.z + 2 }); r.run(12, () => { whole(); turns(); if (r.log.some((e) => e.type === 'parry')) r.hand.tap('attack'); return r.log.some((e) => e.type === 'swing' && e.move === 'counter'); }); expect(r.log.some((e) => e.type === 'swing' && e.move === 'counter')).toBe(true); expect(yeung.spilt).toBe(0);
  });
  it('three cuts turned aside, and he has to steady his own cup: then he can be hurt', async () => {
    const { r, foe, yeung, says, whole, turns, hit } = await gallery(); r.hero.teleport({ x: 0, y: Y, z: -0.8 }); r.run(0.1, whole); const shut = hit(); r.run(25, () => { whole(); turns(); return yeung.open > 0; }); expect(says('steadies')).toHaveLength(1); expect(r.log.filter((e) => e.type === 'hurt')).toHaveLength(0); expect(hit()).toBeGreaterThan(shut * 3); expect(foe.act).toBeNull();
  });
  it('those with trays stop for him; who walks into one has spilt', async () => {
    const { r, yeung, says, whole, to, turns } = await gallery(); to(2); r.run(0.1, whole); r.hero.teleport({ x: 0, y: Y, z: WAYS[0]!.from.z }); let near = 9; r.run(9, () => { whole(); turns(); r.hero.vel.x = r.hero.vel.z = 0; for (const t of yeung.trays) if (t.door === 0) near = Math.min(near, Math.hypot(t.at.x - r.hero.pos.x, t.at.z - r.hero.pos.z)); return false; });
    expect(says('door').length).toBeGreaterThan(1); expect(near).toBeGreaterThan(YEUNG.staff.knocks); expect(says('spilt').some((e) => (e as { by: string }).by === 'tray')).toBe(false);
    r.run(20, () => { whole(); const t = yeung.trays.find((x) => x.opens <= 0); if (t) r.to(t.at.x, t.at.z); return says('spilt').some((e) => (e as { by: string }).by === 'tray'); }); expect(says('spilt').some((e) => (e as { by: string }).by === 'tray')).toBe(true);
  });
  it('in the last round he may put his cup down at the table, and then a dash costs nothing', async () => {
    const { r, yeung, says, whole, to } = await gallery(); expect(yeung.puts()).toBe(false); to(3); r.run(4, () => { whole(); return says('puts').length > 0; }); expect(says('puts')).toHaveLength(1); r.hero.teleport({ x: TABLE.x - 1.2, y: Y, z: TABLE.z }); expect(yeung.puts()).toBe(true); const n = yeung.spilt; r.hand.tap('dodge'); r.run(0.6, whole); expect(yeung.spilt).toBe(n); expect(yeung.cup).toBe('down');
  });
  it('is fought to the end by everybody, and no blow of his takes half of him', { timeout: 60_000 }, async () => {
    const out: Record<string, Awaited<ReturnType<typeof fights>>[]> = {};
    for (const [who, skill, tries, n] of [['ordinary', ORDINARY, 0, 4], ['ordinary', ORDINARY, 2, 2], ['careless', CARELESS, 0, 1], ['careless', CARELESS, 2, 1]] as const) { const all: Awaited<ReturnType<typeof fights>>[] = out[`${who}, try ${tries + 1}`] = []; for (let s = 1; s <= n * Number(process.env.MANY ?? 1); s++) all.push(await fights(skill, s, tries)); }
    if (process.env.SAY) for (const [who, all] of Object.entries(out)) console.log('YEUNG', who, `${all.filter((x) => x.won).length} of ${all.length}`, all.map((x) => `${x.won ? 'won' : `lost in ${x.round}`} ${x.t.toFixed(0)}s (${x.marks.map((m) => m.toFixed(0))}) hp ${(x.hp * 100).toFixed(0)} spilt ${x.spilt.join('+') || 'nothing'} worst ${(x.worst * 100).toFixed(0)}`).join(' | '));
    expect(out['ordinary, try 1']!.filter((x) => x.won).length).toBeGreaterThanOrEqual(2); expect(out['ordinary, try 3']!.filter((x) => x.won).length).toBeGreaterThanOrEqual(2);
    for (const x of Object.values(out).flat()) { expect(x.t).toBeLessThan(200); expect(x.worst).toBeLessThan(0.45); }
  });
});
