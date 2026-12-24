// Fok: whoever leaves a light burning has him (src/foes/bosses/fok.ts). No renderer: a street 20 m long and 5 m deep, and five windows in its back wall.
import { describe, expect, it } from 'vitest';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import type { Tell } from '../../src/combat/events';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import { FOK, fokIn, type FokEvent, type Pane } from '../../src/foes/bosses/fok';
import { M } from '../../src/metrics';
import { yard } from './yard';

const Y = 50, WINDOWS: readonly Pane[] = [-8, -4, 0, 4, 8].map((x) => ({ id: `w${x}`, at: { x, y: Y, z: -2 } }));
const wall = (x: number, z: number, hx: number, hz: number) => ({ x, y: Y + 1.5, z, hx, hy: 1.5, hz });
async function street(o: { tries?: number; seed?: number } = {}) {
  const r = await yard({ level: 12, seed: o.seed ?? 7, at: { x: 0, y: Y, z: 0 }, boxes: [wall(0, -2.8, 11, 0.2), wall(0, 2.8, 11, 0.2), wall(-11, 0, 0.2, 3), wall(11, 0, 0.2, 3)] }), said: (FokEvent & { t: number })[] = [], turned = { is: false };
  const { foe, fok } = fokIn(r.fight, 12, { x: 4, y: Y, z: 0 }, -Math.PI / 2, { windows: WINDOWS, tries: o.tries, turned: () => turned.is, on: (e) => said.push({ ...e, t: r.fight.time }) }); foe.wake();
  const whole = (): boolean => { r.fighter.hp = r.fighter.maxHp; return false; }, hit = (amount = 40, heavy = false): number => foe.hit({ amount, poise: 1, knock: 0, heavy, dx: 0, dz: -1 }).amount;
  const to = (round: 2 | 3): void => { while (fok.round < round) hit(foe.maxHp * 9); }, says = <T extends FokEvent['type']>(type: T) => said.filter((e) => e.type === type) as (Extract<FokEvent, { type: T }> & { t: number })[];
  return { r, foe, fok, said, says, whole, hit, to, turned };
}
/** An ordinary player who has been told what a lamp does: he puts his down and goes away from it, holds his arm up when the shutter squeaks as often as he
 *  heeds any blow, and lights windows. The bot itself knows none of it */
async function fights(skill: Skill, seed: number, tries = 0, knows = true) {
  const y = await street({ seed, tries }), { r, fok, foe } = y, t0 = r.fight.time, rng = new Rng(`lamps ${seed}`), bot = r.play(skill, seed, { ranged: false, hook: false, heavy: true }), plans = new Map<Tell, boolean>(); let worst = 0, held = false, met = 0, at = 0;
  const think = bot.think.bind(bot), go = (to: Vec, away = false): void => {
    const p = r.hero.pos, k = away ? -1 : 1, dx = (to.x - p.x) * k, dz = (to.z - p.z) * k, l = Math.hypot(dx, dz) || 1, s = Math.sin(bot.look.yaw), c = Math.cos(bot.look.yaw); bot.hand.now += M.tick; bot.hand.move.x = (c * dx - s * dz) / l; bot.hand.move.y = (-s * dx - c * dz) / l;
  };
  bot.think = () => {
    const tell = foe.act?.tell; if (held && !(tell && foe.act?.a.id === 'glare')) { held = false; bot.hand.release('parry'); }
    if (tell && foe.act?.a.id === 'glare' && !tell.struck) {
      if (!plans.has(tell)) plans.set(tell, rng.chance(skill.heed * Math.min(1, skill.heedNew + met++ * (1 - skill.heedNew) / 2)));
      if (plans.get(tell) && tell.strikeAt - r.fight.time < 0.4) { bot.hand.now += M.tick; bot.hand.move.x = bot.hand.move.y = 0; bot.hand.press('parry'); held = true; return; }
    }
    // (a blow on its way comes first: that much the bot does by itself)
    /* (what a window does, the button beside it tells everybody) */ if ((knows || fok.round === 3) && !tell && !fok.lit) {
      const wants = fok.round === 1 ? fok.lamp : fok.round === 3 ? fok.burning : null, near = wants ? Math.hypot(wants.at.x - r.hero.pos.x, wants.at.z - r.hero.pos.z) : 0;
      if (fok.round === 1 && !fok.lamp && r.fight.time - t0 > 6) { fok.puts(); return; }
      if (fok.round === 1 && fok.lamp && !fok.lamp.burns) { go(fok.lamp.at); return; }
      if (wants && near < 3.1) { const x = wants.at.x > 0 ? wants.at.x - 5 : wants.at.x + 5; go({ x, y: Y, z: 0.6 }); return; } if (wants) { go(r.hero.pos); bot.hand.move.x = bot.hand.move.y = 0; return; }
      const next = fok.round === 3 ? [...fok.panes].filter((w) => fok.panes.length < 2 || Math.hypot(w.at.x - foe.pos.x, w.at.z - foe.pos.z) > 1.6).sort((a, b) => Math.hypot(a.at.x - r.hero.pos.x, a.at.z - r.hero.pos.z) - Math.hypot(b.at.x - r.hero.pos.x, b.at.z - r.hero.pos.z))[0] : undefined;
      if (next) { if (Math.hypot(next.at.x - r.hero.pos.x, next.at.z - r.hero.pos.z) > 0.7) { at = 0; go(next.at); } else { go(next.at); bot.hand.move.x = bot.hand.move.y = 0; if ((at += M.tick) > 0.6) { fok.lights(next); at = 0; } } return; }
    }
    think();
  };
  r.fight.on((e) => { if (e.type === 'hurt') worst = Math.max(worst, e.amount / r.fighter.maxHp); }); const marks: number[] = [];
  r.run(240, () => { if (fok.round > marks.length + 1) marks.push(r.fight.time - t0); return foe.yielded || r.fighter.down; });
  return { won: foe.yielded, t: r.fight.time - t0, marks, hp: r.fighter.hp / r.fighter.maxHp, round: fok.round, worst, stays: fok.kept.length, lit: y.says('window').filter((e) => e.how === 'lit').length, lamps: y.says('lamp').filter((e) => e.how === 'out').length, blind: y.says('blind').length, missed: y.says('missed').length };
}

describe('Fok', () => {
  it('a cut in the dark hardly finds him; at a lamp that was left alone it tells', async () => {
    const { r, fok, whole, hit, says } = await street(); r.run(0.5, whole); expect(fok.state).toBe('dark'); const dark = hit(); expect(fok.puts()).toBe(true); expect(fok.puts()).toBe(false);
    expect(r.run(10, () => { whole(); r.to(-7, 1); return fok.state === 'bends'; })).toBe(true); expect(says('there').length).toBe(1); expect(Math.hypot(r.at(fok.f))).toBeGreaterThan(2); expect(hit()).toBeGreaterThan(dark * 5);
    r.hand.move.x = r.hand.move.y = 0; expect(r.run(5, () => { whole(); return fok.state === 'dark'; })).toBe(true); expect(fok.lamp?.burns).toBe(false); expect(says('lamp').map((e) => e.how)).toEqual(['down', 'out']);
    r.hero.teleport({ ...fok.lamp!.at }); r.run(0.2, whole); expect(fok.lamp).toBeNull(); expect(fok.puts()).toBe(true);
  });
  it('he does not come while somebody waits beside the lamp', async () => { const { r, fok, whole } = await street(); r.run(0.3, whole); fok.puts(); expect(r.run(8, () => { whole(); r.hero.teleport({ ...fok.lamp!.at, x: fok.lamp!.at.x + 1 }); return fok.state !== 'dark'; })).toBe(false); });
  it('the shutter squeaks first: with an arm before his eyes, or turned away, it is Fok who stands in the light', async () => {
    for (const how of ['held', 'turned', 'stands'] as const) {
      const { r, foe, fok, whole, to, said, says, turned } = await street(); r.run(0.3, whole); to(2); turned.is = how === 'turned';
      expect(r.run(25, () => { whole(); const a = foe.act; if (a?.a.id === 'glare' && how === 'held' && a.tell.strikeAt - r.fight.time < 0.3) r.hand.press('parry'); return said.some((e) => e.type === 'blind' || e.type === 'missed'); }), how).toBe(true);
      const at = says('squeak')[0]!, end = said.find((e) => e.type === 'blind' || e.type === 'missed')!; expect(end.t - at.t, how).toBeGreaterThan(1); expect(end.type, how).toBe(how === 'stands' ? 'blind' : 'missed'); expect(fok.blind > 1, how).toBe(how === 'stands');
      const t = r.fight.time; r.run(6, () => { whole(); return fok.state !== 'glares'; }); expect(r.fight.time - t > 2.5, how).toBe(how !== 'stands'); r.run(2, whole); expect(says('tick').length, how).toBeGreaterThan(3);
    }
  });
  it('a lit window brings him; struck there he lets it burn, left alone he turns it down; and the fifth ends it', async () => {
    const { r, foe, fok, whole, hit, to, says } = await street(); r.run(0.3, whole); expect(fok.lights(WINDOWS[0]!)).toBe(false); to(3); expect(fok.panes.length).toBe(5); expect(fok.puts()).toBe(false);
    const one = (w: Pane, strikes: boolean): void => { r.hero.teleport({ ...w.at }); r.run(0.1, whole); expect(fok.lights(w)).toBe(true); expect(fok.panes.length).toBe(0); r.hero.teleport({ x: w.at.x > 0 ? w.at.x - 5 : w.at.x + 5, y: Y, z: 1 }); expect(r.run(15, () => { whole(); return fok.state === 'bends'; })).toBe(true); if (strikes) hit(foe.maxHp); expect(r.run(6, () => { whole(); return fok.state !== 'bends' || foe.yielded; })).toBe(true); };
    one(WINDOWS[2]!, false); expect(says('window').map((e) => e.how)).toEqual(['lit', 'out']); expect(fok.kept.length).toBe(0);
    for (const [i, w] of WINDOWS.entries()) { expect(foe.yielded).toBe(false); one(w, true); expect(fok.kept.length).toBe(i + 1); } expect(foe.yielded).toBe(true); expect(says('beaten').length).toBe(1);
  });
  it('says why, when he is struck in vain in the last round while every window is dark, and not again at once', async () => {
    const { r, fok, whole, hit, says, to } = await street(); r.run(0.3, whole); to(3); hit(fok.f.maxHp * 9); const { hp } = fok.f; expect(says('held').length).toBe(0); hit(); hit(); hit(); expect(fok.f.hp).toBe(hp); expect(says('held').length).toBe(1);
    for (let i = 0; i < 6; i++) hit(); expect(says('held').length).toBe(1); (/* (his clock stands still for a moment at each blow) */ r.run(FOK.says + 1, whole)); hit(); expect(says('held').length).toBe(2);
  });
  it('is fought to the end by everybody, and no blow of his takes half of him', { timeout: 60_000 }, async () => {
    const out: Record<string, Awaited<ReturnType<typeof fights>>[]> = {};
    for (const [who, skill, tries, n, knows] of [['ordinary', ORDINARY, 0, 4, true], ['ordinary', ORDINARY, 2, 2, true], ['careless', CARELESS, 0, 1, false], ['careless', CARELESS, 2, 1, false]] as const) { const all: Awaited<ReturnType<typeof fights>>[] = out[`${who}, try ${tries + 1}`] = []; for (let s = 1; s <= n * Number(process.env.MANY ?? 1); s++) all.push(await fights(skill, s, tries, knows)); }
    if (process.env.SAY) for (const [who, all] of Object.entries(out)) console.log('FOK', who, `${all.filter((x) => x.won).length} of ${all.length}`, all.map((x) => `${x.won ? 'won' : `lost in ${x.round}`} ${x.t.toFixed(0)}s (${x.marks.map((m) => m.toFixed(0))}) hp ${(x.hp * 100).toFixed(0)} lamps ${x.lamps} blind ${x.blind}/${x.blind + x.missed} windows ${x.stays}/${x.lit} worst ${(x.worst * 100).toFixed(0)}`).join(' | '));
    expect(out['ordinary, try 1']!.filter((x) => x.won).length).toBeGreaterThanOrEqual(2); expect(out['ordinary, try 3']!.filter((x) => x.won).length).toBeGreaterThanOrEqual(2);
    for (const x of Object.values(out).flat()) { expect(x.t).toBeLessThan(200); expect(x.worst).toBeLessThan(0.45); if (x.won) expect(x.stays).toBe(FOK.windows); }
  });
});
