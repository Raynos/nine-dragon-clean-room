// Siu on the ridge (src/one/m16/siu.ts), with no renderer: six posts in a row on a bare floor, seven metres apart.
import { describe, expect, it } from 'vitest';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import { Rng } from '../../src/core/rng';
import { M } from '../../src/metrics';
import { Moves } from '../../src/moves/moves';
import { SIU, SIU_BLOWS, siuIn, type SiuEvent } from '../../src/one/m16/siu';
import { yard } from '../foes/yard';

const Y = 50, POSTS = Array.from({ length: 6 }, (_, i) => ({ x: 0, y: Y, z: 16 - i * 7 })), KNOWS = ['false-cut', 'drop', 'wrap', 'stop'];
async function ridge(o: { seed?: number; tries?: number } = {}) {
  const r = await yard({ level: 16, seed: o.seed ?? 7, at: { x: 0, y: Y, z: -22 } }), said: (SiuEvent & { t: number })[] = []; r.fight.moves = new Moves(r.fight, { does: (id) => KNOWS.includes(id) });
  const { foe, siu } = siuIn(r.fight, 16, { x: 0, y: Y, z: -14 }, Math.PI, { posts: POSTS, high: 3.5, across: () => ({ x: 1, z: 0 }), tries: o.tries, on: (e) => said.push({ ...e, t: r.fight.time }) }); foe.wake();
  const whole = (): boolean => { r.fighter.hp = r.fighter.maxHp; return false; }, says = (type: SiuEvent['type']) => said.filter((e) => e.type === type), cut = (more = {}) => foe.hit({ amount: 40, poise: 1, knock: 0, heavy: false, dx: 0, dz: 1, ...more });
  const until = (yes: () => boolean, secs = 30): boolean => r.run(secs, () => { whole(); return yes(); });
  return { r, foe, siu, said, says, whole, cut, until };
}
/** He reads hooks and shadow as often as he heeds any blow, `skill.late` after they change; at the last post he comes from above. How he gets up there, the mission's own run plays */
async function fights(skill: Skill, seed: number, tries = 0) {
  const s = await ridge({ seed, tries }), { r, foe, siu } = s, { hand, look, hero, fight } = r, rng = new Rng(`siu ${seed}`), t0 = fight.time, seen = new Map<object, boolean>(); let next = 0, worst = 0, lied = -9, tried = 0;
  fight.on((e) => { if (e.type === 'hurt') worst = Math.max(worst, e.amount / r.fighter.maxHp); });
  const think = (): boolean => {
    const { act } = foe, t = fight.time, d = Math.hypot(hero.pos.x - foe.pos.x, hero.pos.z - foe.pos.z); look.yaw = Math.atan2(hero.pos.x - foe.pos.x, hero.pos.z - foe.pos.z); hand.move.x = hand.move.y = 0;
    if (act && !act.tell.struck && act.a.does) { if (!seen.has(act)) seen.set(act, rng.chance(skill.heed)); const left = act.tell.strikeAt - t; if (seen.get(act) && left < 0.2 && left > 0.1 && t > next) { next = t + 0.3; if (act.a.does === 'dodge') hand.move.y = -1; hand.tap(act.a.does as 'parry'); } return false; }
    if (t < next) return false; if (siu.last_ && siu.mood === 'crossed') { if (t - tried > 6) { tried = t; hero.teleport({ x: foe.pos.x, y: Y + 3.8, z: foe.pos.z - 1.4 }); next = t + 0.12; hand.tap('attack'); } return false; }
    if (d > 2) { hand.move.y = 1; return false; } if (siu.open > 0) { hand.tap('attack'); next = t + 0.3; return false; }
    if (siu.mood === 'open') { if (lied > 0 && t > lied) { hand.tap('attack'); lied = -9; next = t + 0.5; } else if (lied < 0) { if (rng.chance(skill.heed)) { hand.tap('heavy'); lied = t + 0.1; } else { hand.tap('attack'); next = t + 1; } } return false; } lied = -9; return false;
  };
  r.run(240, () => { think(); return foe.yielded || r.fighter.down; }); return { won: foe.yielded, t: fight.time - t0, hp: r.fighter.hp / r.fighter.maxHp, post: siu.post, worst, caught: s.says('caught').length, fooled: s.says('fooled').length, driven: s.says('driven').length, strings: s.says('string').length };
}

describe('Siu', () => {
  it('is driven one post by a parry, and by a cut when he is open; and by nothing else', async () => {
    const { r, foe, siu, until, says, cut } = await ridge(); expect(until(() => siu.mood === 'waits')).toBe(true); expect(cut().blocked).toBe(true); expect(siu.post).toBe(5);
    r.hero.teleport({ x: 0, y: Y, z: foe.pos.z - 1.8 }); expect(until(() => foe.act?.a.id === 'snap' && foe.act.tell.strikeAt - r.fight.time < 0.12)).toBe(true); r.hand.tap('parry'); expect(until(() => says('driven').length === 1, 1)).toBe(true); expect(siu.post).toBe(4);
    expect(until(() => { r.hero.teleport({ x: 0, y: Y, z: foe.pos.z - 1.8 }); return siu.open > 0; })).toBe(true); expect(cut().amount).toBeGreaterThan(0); expect(until(() => siu.post === 3, 1)).toBe(true); expect(cut().blocked).toBe(true); expect(until(() => siu.mood !== 'leaps', 2)).toBe(true); expect(Math.abs(foe.pos.z - POSTS[3]!.z)).toBeLessThan(0.1);
  });
  it('a plain cut into open hooks is caught, the False Cut fools him', async () => {
    const { r, foe, siu, until, says, cut } = await ridge(), comes = (): boolean => until(() => { if (siu.mood !== 'open') r.hero.teleport({ x: 0, y: Y, z: foe.pos.z - 1.6 }); return siu.mood === 'open'; });
    expect(comes()).toBe(true); const x = r.hero.pos.x; expect(cut().blocked).toBe(true); expect(says('caught').length).toBe(1); until(() => false, 0.4); expect(r.hero.pos.x - x).toBeGreaterThan(0.8);
    expect(comes()).toBe(true); r.look.yaw = Math.atan2(r.hero.pos.x - foe.pos.x, r.hero.pos.z - foe.pos.z); r.hand.tap('heavy'); r.run(0.1); r.hand.tap('attack'); const { post } = siu; expect(until(() => says('fooled').length === 1, 1)).toBe(true); expect(until(() => siu.post === post - 1, 2)).toBe(true);
  });
  it('after a caught cut the sign comes when his hands are free again, and the parry it asks for holds', async () => {
    const { r, foe, siu, until, says, cut } = await ridge(); expect(until(() => { if (siu.mood !== 'open') r.hero.teleport({ x: 0, y: Y, z: foe.pos.z - 1.6 }); return siu.mood === 'open'; })).toBe(true); cut(); const { post } = siu, at = r.fight.time; expect(says('caught').length).toBe(1);
    expect(until(() => { r.hero.teleport({ x: 0, y: Y, z: foe.pos.z - 1.8 }); return foe.act?.a.id === 'snap' && foe.act.tell.strikeAt - r.fight.time < 0.42; }, 5)).toBe(true); expect(r.fight.time - at).toBeGreaterThan(SIU.caught); until(() => foe.act!.tell.strikeAt - r.fight.time < 0.14, 1); r.hand.tap('parry'); expect(until(() => siu.post === post - 1, 1)).toBe(true);
  });
  it('out of his reach he does not stand there: he comes off the post', async () => { const { r, foe, siu, until } = await ridge(); expect(until(() => { r.hero.teleport({ x: 0, y: Y, z: foe.pos.z - 6 }); return siu.mood === 'closed'; })).toBe(true); expect(until(() => foe.act?.a.id === 'fall', 5)).toBe(true); });
  it('a string comes about every ten seconds, and a dodge lets it by', async () => {
    for (const dodges of [false, true]) { const { r, foe, said, whole } = await ridge(); let at = 0; r.run(45, () => { whole(); const a = foe.act; if (!a) r.hero.teleport({ x: 0, y: Y, z: foe.pos.z + (foe.pos.z < -10 ? 6 : -6) }); if (a?.a.id === 'string' && dodges && a.tell.strikeAt - r.fight.time < 0.18 && r.fight.time > at) { at = r.fight.time + 1; r.hand.move.y = 1; r.hand.tap('dodge'); } else r.hand.move.y = 0; return false; }); const n = said.filter((e) => e.type === 'string').length; expect(n).toBeGreaterThanOrEqual(3); expect(n).toBeLessThan(6); const hurt = r.log.filter((e) => e.type === 'hurt' && e.tell.attack.id === 'string').length; if (dodges) expect(hurt).toBe(0); else expect(hurt).toBeGreaterThan(1);}
  });
  it('at the last post nothing gets through from the front, somebody shows it after half a minute, and from above it takes one', async () => {
    const { r, foe, siu, until, says, cut } = await ridge(); while (siu.post > 0) { expect(until(() => siu.mood !== 'leaps')).toBe(true); siu.open = 1; cut(); until(() => false, 0.1); } expect(until(() => says('crossed').length === 1)).toBe(true); expect(cut({ heavy: true }).blocked).toBe(true); expect(says('bounces').length).toBeGreaterThan(0);
    expect(until(() => says('shows').length === 1, SIU.shows + 5)).toBe(true); r.hero.teleport({ x: 0, y: Y + 3.8, z: foe.pos.z - 1.2 }); r.run(0.05); r.hand.tap('attack'); expect(until(() => foe.yielded, 3)).toBe(true); expect(says('beaten').length).toBe(1);
  });
  it('is fought to the end by everybody, and none of his blows takes half of him', { timeout: 60_000 }, async () => {
    const all: (Awaited<ReturnType<typeof fights>> & { who: string })[] = []; for (const [who, skill, tries, n] of [['ordinary', ORDINARY, 0, 4], ['ordinary again', ORDINARY, 2, 2], ['careless', CARELESS, 0, 2]] as const) for (let s = 1; s <= n; s++) all.push({ who, ...(await fights(skill, s, tries)) });
    if (process.env.SAY) for (const x of all) console.log('SIU', x.who, x.won ? 'won' : `lost at post ${x.post}`, `${x.t.toFixed(0)} s hp ${(x.hp * 100).toFixed(0)} worst ${(x.worst * 100).toFixed(0)} caught ${x.caught} fooled ${x.fooled} driven ${x.driven} strings ${x.strings}`);
    expect(all.filter((x) => x.who.startsWith('ordinary') && x.won).length).toBeGreaterThanOrEqual(5); for (const x of all) { expect(x.t).toBeLessThan(200); expect(x.worst).toBeLessThan(0.45); }
  });
  it('every blow of his says what to do', () => { for (const a of Object.values(SIU_BLOWS)) expect(['parry', 'dodge']).toContain(a.does); expect(M.tick).toBeGreaterThan(0); });
});
