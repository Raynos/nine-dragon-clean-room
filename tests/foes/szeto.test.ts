// Szeto: what she throws is his to aim (src/foes/bosses/szeto.ts). No renderer: a deck 24 m long with two gaps, her forge at the end, and beams over it.
import { describe, expect, it } from 'vitest';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import type { Tell } from '../../src/combat/events';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import { SZETO, szetoIn, type SzetoEvent } from '../../src/foes/bosses/szeto';
import { M } from '../../src/metrics';
import { yard } from './yard';

const Y = 50, FORGE = { x: 0, y: Y, z: -9 }, BEAMS: readonly Vec[] = [-9, -5, -1, 3].flatMap((z, i) => [{ x: i % 2 ? 1.6 : -1.6, y: Y + 3.8, z }]);
const wall = (x: number, z: number, hx: number, hz: number) => ({ x, y: Y + 1.5, z, hx, hy: 1.5, hz });
async function gantry(o: { tries?: number; seed?: number; at?: Vec } = {}) {
  const r = await yard({ level: 14, seed: o.seed ?? 7, at: o.at ?? { x: 0, y: Y, z: 9 }, boxes: [wall(-2.7, 0, 0.2, 12), wall(2.7, 0, 0.2, 12), wall(0, -12, 3, 0.2), wall(0, 12, 3, 0.2)] }), said: (SzetoEvent & { t: number })[] = [], lean: { way: number | null } = { way: null };
  const { foe, szeto } = szetoIn(r.fight, 14, { x: 0, y: Y, z: -7.6 }, 0, { forge: FORGE, beams: BEAMS, tries: o.tries, lean: () => lean.way, on: (e) => said.push({ ...e, t: r.fight.time }) }); foe.wake();
  const whole = (): boolean => { r.fighter.hp = r.fighter.maxHp; return false; }, hit = (amount = 40): number => foe.hit({ amount, poise: 1, knock: 0, heavy: false, dx: 0, dz: -1 }).amount, says = <T extends SzetoEvent['type']>(type: T) => said.filter((e) => e.type === type) as (Extract<SzetoEvent, { type: T }> & { t: number })[];
  const to = (round: 2 | 3): void => { r.hero.teleport({ x: 0, y: Y, z: -5.5 }); r.run(3, () => { whole(); return szeto.round > 1; }); if (round === 3) { hit(foe.maxHp * 9); } }, her = (): number => Math.atan2(foe.pos.x - r.hero.pos.x, foe.pos.z - r.hero.pos.z);
  return { r, foe, szeto, said, says, whole, hit, to, lean, her };
}
/** an ordinary player: he crosses, and once he has seen that a parried rivet can be sent he leans to her as often as he heeds any blow; in the dark he hears her boots, and errs a little */
async function fights(skill: Skill, seed: number, tries = 0) {
  const y = await gantry({ seed, tries }), { r, szeto, foe, lean } = y, t0 = r.fight.time, rng = new Rng(`rivets ${seed}`), bot = r.play(skill, seed, { ranged: false, hook: false, heavy: true }), plans = new Map<Tell, boolean>(), met = new Map<string, number>(); let worst = 0, held = false; const marks: number[] = [];
  const think = bot.think.bind(bot), move = (yaw: number | null): void => { const s = Math.sin(bot.look.yaw), c = Math.cos(bot.look.yaw), dx = yaw === null ? 0 : Math.sin(yaw), dz = yaw === null ? 0 : Math.cos(yaw); bot.hand.now += M.tick; bot.hand.move.x = c * dx - s * dz; bot.hand.move.y = -s * dx - c * dz; };
  bot.think = () => {
    const act = foe.act, tell = act?.tell, id = act?.a.id; if (held) { held = false; bot.hand.release('parry'); }
    if (tell && id !== 'tongs' && !tell.struck) {
      if (!plans.has(tell)) { const n = met.get(id!) ?? 0; met.set(id!, n + 1); lean.way = null; plans.set(tell, rng.chance(skill.heed * Math.min(1, skill.heedNew + n * (1 - skill.heedNew) / 2))); }
      const left = tell.strikeAt - r.fight.time, good = plans.get(tell)!;
      if (good && id === 'rivet') { if (left < 0.5) { move(y.her() + (r.hero.pos.x > 0 ? 1 : -1) * 1.2); return; } }
      else if (good && id === 'low') { if (left < 0.24) { move(null); bot.hand.press('jump'); return; } bot.hand.release('jump'); }
      else if (good && left < 0.2) { move(null); bot.hand.press('parry'); held = true; lean.way = y.her() + rng.range(-1, 1) * (szeto.round === 3 ? 0.75 : 0.45); return; }
    }
    if (szeto.round === 1) { move(y.her()); return; } think();
  };
  r.fight.on((e) => { if (e.type === 'hurt') worst = Math.max(worst, e.amount / r.fighter.maxHp); });
  r.run(240, () => { if (szeto.round > marks.length + 1) marks.push(r.fight.time - t0); return foe.yielded || r.fighter.down; }); const sent = y.says('sent');
  return { won: foe.yielded, t: r.fight.time - t0, marks, hp: r.fighter.hp / r.fighter.maxHp, round: szeto.round, worst, sent: sent.length, found: sent.filter((e) => e.found).length };
}

describe('Szeto', () => {
  it('one dot goes up and stops, and where the rivet falls it lies for four seconds; he crosses, and the second round begins', async () => {
    const { r, szeto, says, said, whole, hit, foe } = await gantry(); expect(r.run(6, () => { whole(); return says('falls').length > 0; })).toBe(true); const [dot, thrown, fell] = ['dot', 'throws', 'falls'].map((k) => said.find((e) => e.type === k)!.t); expect(thrown! - dot!).toBeGreaterThan(0.6); expect(fell! - thrown!).toBeGreaterThan(0.4);
    const lies = szeto.rivets.find((q) => q.how === 'lies')!; r.run(SZETO.glows - 0.3, whole); expect(szeto.rivets).toContain(lies); r.run(0.6, whole); expect(szeto.rivets).not.toContain(lies); expect(hit()).toBeLessThan(8); expect(szeto.round).toBe(1);
    r.hero.teleport({ x: 0, y: Y, z: -5.4 }); r.run(3, () => { whole(); return szeto.round === 2; }); expect(szeto.round).toBe(2); expect(foe.hp / foe.maxHp).toBeCloseTo(1 - SZETO.crossing, 1);
  });
  it('who has gone aside is not found by a rivet, and who jumps not by the one at his feet', async () => {
    for (const goes of [true, false]) { const { r, foe, whole } = await gantry(); let gone: Tell | null = null; r.run(12, () => { whole(); const a = foe.act; if (goes && a && a.tell.strikeAt - r.fight.time < 0.3 && gone !== a.tell) if ((gone = a.tell)) r.hero.teleport({ x: r.hero.pos.x > 0 ? -1.6 : 1.6, y: Y, z: 9 }); return false; }); expect(r.log.some((e) => e.type === 'hurt')).toBe(!goes); }
    for (const jumps of [true, false]) { const { r, foe, whole, to, says } = await gantry(); to(2); r.run(16, () => { whole(); const a = foe.act; if (a?.a.id === 'low' && jumps && a.tell.strikeAt - r.fight.time < 0.22) r.hand.press('jump'); else r.hand.release('jump'); if (a && a.a.id !== 'low' && a.tell.strikeAt - r.fight.time < 0.2) r.hand.press('parry'); else r.hand.release('parry'); return says('falls').length > 5; }); expect(r.log.some((e) => e.type === 'hurt' && e.tell.attack.id === 'low'), `${jumps}`).toBe(!jumps); }
  });
  it('a parried rivet goes where he leans: at her, and she is open; aside, and it lies in the empty steel', async () => {
    for (const round of [2, 3] as const) for (const how of ['her', 'aside', 'none'] as const) {
      const { r, foe, szeto, whole, to, says, lean, her } = await gantry(), name = `${round} ${how}`; to(round); r.run(15, () => { whole(); const a = foe.act; if (a && (a.a.id === 'high' || a.a.id === 'dark') && a.tell.strikeAt - r.fight.time < 0.2) { r.hand.press('parry'); lean.way = how === 'none' ? null : her() + (how === 'her' ? 0.2 : 1.5); } else r.hand.release('parry'); return says('sent').length > 0 || r.log.some((e) => e.type === 'parry'); }); r.run(1, whole);
      expect(says('sent').map((e) => e.found), name).toEqual(how === 'none' ? [] : [how === 'her']); expect(szeto.open > 1.5, name).toBe(how === 'her'); if (how === 'her') expect(foe.pos.y, name).toBeLessThan(Y + 0.2); expect(r.log.some((e) => e.type === 'hurt'), name).toBe(false);
    }
  });
  it('is fought to the end by everybody, and no blow of hers takes half of him', { timeout: 60_000 }, async () => {
    const out: Record<string, Awaited<ReturnType<typeof fights>>[]> = {};
    for (const [who, skill, tries, n] of [['ordinary', ORDINARY, 0, 4], ['ordinary', ORDINARY, 2, 2], ['careless', CARELESS, 0, 1], ['careless', CARELESS, 2, 1]] as const) { const all: Awaited<ReturnType<typeof fights>>[] = out[`${who}, try ${tries + 1}`] = []; for (let s = 1; s <= n * Number(process.env.MANY ?? 1); s++) all.push(await fights(skill, s, tries)); }
    if (process.env.SAY) for (const [who, all] of Object.entries(out)) console.log('SZETO', who, `${all.filter((x) => x.won).length} of ${all.length}`, all.map((x) => `${x.won ? 'won' : `lost in ${x.round}`} ${x.t.toFixed(0)}s (${x.marks.map((m) => m.toFixed(0))}) hp ${(x.hp * 100).toFixed(0)} found ${x.found}/${x.sent} worst ${(x.worst * 100).toFixed(0)}`).join(' | '));
    expect(out['ordinary, try 1']!.filter((x) => x.won).length).toBeGreaterThanOrEqual(2); expect(out['ordinary, try 3']!.filter((x) => x.won).length).toBeGreaterThanOrEqual(2);
    for (const x of Object.values(out).flat()) { expect(x.t).toBeLessThan(200); expect(x.worst).toBeLessThan(0.45); }
  });
});
