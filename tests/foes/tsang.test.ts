// Tsang: air tires a man more than a block does (src/foes/bosses/tsang.ts). No renderer: a floor, his ropes, and fists.
import { describe, expect, it } from 'vitest';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import { Ropes, TSANG, tsangIn, type TsangEvent } from '../../src/foes/bosses/tsang';
import { HANDS } from '../../src/kit/less';
import { M } from '../../src/metrics';
import { PAGED, byKeys, type Keys } from './by-keys';
import { yard } from './yard';

const Y = 50;
async function ringOf(o: { tries?: number; seed?: number } = {}) {
  const r = await yard({ level: 3, seed: o.seed ?? 7 }), ropes = new Ropes(r.fight.phys, { x: 0, y: Y, z: -1.2 }), said: (TsangEvent & { t: number })[] = []; r.fighter.instead = HANDS;
  const { foe, tsang } = tsangIn(r.fight, 3, { x: 0, y: Y, z: -2.6 }, 0, { ropes, tries: o.tries, on: (e) => said.push({ ...e, t: r.fight.time }) }); foe.wake();
  return { r, ropes, foe, tsang, said, whole: () => { r.fighter.hp = r.fighter.maxHp; } };
}
async function fights(skill: Skill | Keys, seed: number, tries = 0): Promise<{ won: boolean; t: number; hp: number; round: number; sinks: number; out: number; by: Record<string, number> }> {
  const y = await ringOf({ seed, tries }), t0 = y.r.fight.time; const keys = 'miss' in skill ? byKeys(y.r, y.foe, skill, seed) : null; if ('heed' in skill) y.r.play(skill, seed, { ranged: false, hook: false, heavy: true }); let out = 0; const by: Record<string, number> = {};
  y.r.fight.on((e) => { if (e.type === 'hurt') by[e.tell.attack.id] = Math.round((by[e.tell.attack.id] ?? 0) + e.amount); });
  keys?.(); y.r.run(200, () => { keys?.(); const o = y.ropes.own(y.r.hero.pos); out = Math.max(out, Math.abs(o.x), Math.abs(o.z)); return y.foe.yielded || y.r.fighter.down; });
  return { won: y.foe.yielded, t: y.r.fight.time - t0, hp: y.r.fighter.hp / y.r.fighter.maxHp, round: y.tsang.round, sinks: y.said.filter((e) => e.type === 'sinks').length, out, by };
}

describe('Tsang', () => {
  it('three punches into the air and his gloves sink; three that are blocked cost him nothing', async () => {
    const y = await ringOf(), { r } = y; let was: object | null = null;
    // (just out of reach of each of them, towards the corner that is furthest from him)
    r.run(20, () => { y.whole(); const a = y.foe.act; if (a && a !== was && !a.tell.struck && a.tell.strikeAt - r.fight.time < 0.1) { was = a; const f = y.foe.pos, x = f.x > 0 ? -2.1 : 2.1, z = f.z > -1.2 ? -3.3 : 0.9, l = Math.hypot(x - f.x, z - f.z); r.hero.teleport({ x: f.x + (x - f.x) / l * 2.7, y: Y, z: f.z + (z - f.z) / l * 2.7 }); } return y.tsang.open > 0; });
    expect(y.tsang.open).toBeGreaterThan(1); expect(y.said.filter((e) => e.type === 'miss').length).toBe(TSANG.tires);
    const front = (): number => y.foe.hit({ amount: 40, poise: 1, knock: 0, heavy: false, dx: -Math.sin(y.foe.facing), dz: -Math.cos(y.foe.facing) }).amount, open = front(); y.tsang.open = 0; expect(open).toBeGreaterThan(front() * 3);
    const z = await ringOf(); let up = 0, did: object | null = null;
    z.r.run(12, () => { z.whole(); const a = z.foe.act, p = z.r.hero.pos, f = z.foe.pos; z.r.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); if (a && did !== a && a.tell.strikeAt - z.r.fight.time < 0.07) { did = a; up = 0.12; z.r.hand.press('parry'); } else if (up > 0 && (up -= M.tick) <= 0) z.r.hand.release('parry'); return false; });
    expect(z.r.of('parry').length).toBeGreaterThan(3); expect(z.tsang.open).toBe(0); expect(z.foe.st).not.toBe('broken');
  });
  it('goes down once, lies until nine and gets up; the second time he has had enough', async () => {
    const y = await ringOf(), { r, foe, tsang } = y, hit = (): void => { tsang.open = 1; foe.hit({ amount: foe.maxHp, poise: 1, knock: 0, heavy: false, dx: 0, dz: -1 }); };
    r.run(0.3); hit(); expect(tsang.round).toBe(2); r.run(TSANG.bell + 0.2, () => { y.whole(); return false; }); hit(); expect(tsang.round).toBe(3); r.run(TSANG.bell + 0.2, () => { y.whole(); return false; });
    hit(); expect(tsang.down).toBeGreaterThan(8); expect(foe.yielded).toBe(false); hit(); expect(foe.yielded).toBe(false);
    r.run(TSANG.count + 0.1, () => { y.whole(); return false; }); expect(y.said.filter((e) => e.type === 'count').length).toBe(8); expect(y.said.some((e) => e.type === 'up')).toBe(true); expect(foe.hp).toBeGreaterThan(1);
    hit(); expect(foe.yielded).toBe(true);
  });
  it('is fought to the end by everybody, inside the ropes', { timeout: 110_000 }, async () => {
    const out: Record<string, Awaited<ReturnType<typeof fights>>[]> = {};
    for (const [who, skill] of [['ordinary', ORDINARY], ['careless', CARELESS]] as const) for (const tries of [0, 2]) { const all = out[`${who}, try ${tries + 1}`] = [] as Awaited<ReturnType<typeof fights>>[]; for (let s = 1; s <= 4; s++) all.push(await fights(skill, s, tries)); }
    if (process.env.SAY) for (const [who, all] of Object.entries(out)) console.log('TSANG', who, all.map((x) => `${x.won ? 'won' : `lost in ${x.round}`} ${x.t.toFixed(0)}s hp ${(x.hp * 100).toFixed(0)} sinks ${x.sinks} out ${x.out.toFixed(1)}`).join(' | '));
    expect(out['ordinary, try 1'].filter((x) => x.won).length).toBeGreaterThanOrEqual(2); expect(out['ordinary, try 3'].filter((x) => x.won).length).toBeGreaterThanOrEqual(3);
    for (const x of Object.values(out).flat()) { expect(x.t).toBeLessThan(180); expect(x.out).toBeLessThan(2.6); }
  });
  // (his street is open from the first hour on. Tries follow each other, and he goes easier on whoever has lost to him)
  it('is beaten within three tries by a slow hand that misses one sign in three', { timeout: 110_000 }, async () => {
    const goes: Awaited<ReturnType<typeof fights>>[][] = [];
    for (let go = 1; go <= 9; go++) { const all: Awaited<ReturnType<typeof fights>>[] = []; for (let tries = 0; tries < 3 && !all.at(-1)?.won; tries++) all.push(await fights(PAGED, 100 * go + tries, tries)); goes.push(all); }
    if (process.env.SAY) for (const all of goes) console.log('TSANG misses one in three', all.map((x) => `${x.won ? 'won' : `lost in ${x.round}`} ${x.t.toFixed(0)}s hp ${(x.hp * 100).toFixed(0)} by ${JSON.stringify(x.by)}`).join(' | '));
    // (by keys on the page, tools/walks/by-a-slow-hand.mjs: 6 of 15 single goes, 6 of 7 times within three)
    expect(goes.filter((all) => all.at(-1)!.won).length).toBeGreaterThanOrEqual(8); expect(goes.filter((all) => all[0]!.won).length).toBeGreaterThanOrEqual(2);
  });
});
