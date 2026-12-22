// Luk: the blow is on the second beat (src/foes/bosses/luk.ts). No renderer: a floor, his rice, and players of several kinds.
import { describe, expect, it } from 'vitest';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import { BLOWS, dip, LUK, lukIn, Rice, type LukEvent } from '../../src/foes/bosses/luk';
import { M } from '../../src/metrics';
import { yard } from './yard';

const Y = 50;
async function yardOf(o: { tries?: number; rope?: number; rice?: boolean; seed?: number } = {}) {
  const r = await yard({ level: 2, seed: o.seed ?? 7 }), rice = o.rice === false ? undefined : new Rice(r.fight.phys, { x: 0, y: Y, z: -5 }), said: LukEvent[] = [];
  const setup = { rice, tries: o.tries, rope: o.rope, on: (e: LukEvent) => { said.push(e); } }, { foe, luk } = lukIn(r.fight, 2, { x: 0, y: Y, z: -6 }, 0, setup); foe.wake();
  return { r, setup, foe, luk, said, whole: () => { r.fighter.hp = r.fighter.maxHp; } };
}
/** to the end: won or lost, after how long, and how much of him was left */
async function fights(skill: Skill, seed: number, tries = 0): Promise<{ won: boolean; t: number; hp: number; part: number; idle: number }> {
  const y = await yardOf({ seed, tries }), t0 = y.r.fight.time; y.r.play(skill, seed, { ranged: false, hook: false, heavy: true }); let still = 0, idle = 0;
  y.r.run(240, () => { still = y.foe.act || y.luk.spent > 0 || y.luk.shift > 0 || y.r.at(y.foe) > 3.4 ? 0 : still + M.tick; idle = Math.max(idle, still); return y.foe.yielded || y.r.fighter.down; });
  return { won: y.foe.yielded, t: y.r.fight.time - t0, hp: y.r.fighter.hp / y.r.fighter.maxHp, part: y.luk.part, idle };
}
/** stands before him and blocks at that share of each warning */
async function blocks(share: number, secs = 30): Promise<{ stopped: number; hurt: number; blows: number }> {
  const y = await yardOf({ rice: false }), out = { stopped: 0, hurt: 0, blows: 0 }, { r } = y; let up = 0, did: object | null = null;
  r.fight.on((e) => { if (e.type === 'parry') out.stopped++; if (e.type === 'hurt') out.hurt++; if (e.type === 'strike') out.blows++; });
  r.run(secs, () => {
    y.whole(); const p = r.hero.pos, f = y.foe.pos, a = y.foe.act; r.look.yaw = Math.atan2(p.x - f.x, p.z - f.z);
    if (a && did !== a && r.fight.time >= a.tell.t0 + (a.tell.strikeAt - a.tell.t0) * share) { did = a; up = 0.12; r.hand.press('parry'); } else if (up > 0 && (up -= M.tick) <= 0) r.hand.release('parry');
    return false;
  });
  return out;
}

describe('Luk', () => {
  it('dips twice, and the second one is the blow', () => {
    expect(dip(0)).toBe(0); expect(dip(LUK.dips.first)).toBeCloseTo(1); expect(dip(LUK.dips.up)).toBeCloseTo(0); expect(dip(1)).toBeCloseTo(1);
    for (const a of Object.values(BLOWS)) expect((1 - LUK.dips.first) * a.wind, a.id).toBeGreaterThan(0.4);
  });
  it('whoever blocks on the first dip is hit, on the second he is not', { timeout: 60_000 }, async () => {
    const first = await blocks(LUK.dips.first), second = await blocks(0.93);
    if (process.env.SAY) console.log('BEATS', JSON.stringify({ first, second }));
    expect(first.blows).toBeGreaterThan(5); expect(first.stopped).toBeLessThanOrEqual(1); expect(first.hurt).toBeGreaterThan(4);
    expect(second.stopped).toBeGreaterThan(4); expect(second.hurt).toBeLessThanOrEqual(1);
  });
  it('a stack of rice takes one blow for whoever is behind it, and is gone', async () => {
    const y = await yardOf({ rice: false }), rice = new Rice(y.r.fight.phys, { x: 0, y: Y, z: 0 }, 0, [[0, -1]]); y.setup.rice = rice; y.foe.pos.z = -2.3; let hurt = 0; y.r.fight.on((e) => { if (e.type === 'hurt') hurt++; });
    y.r.run(5, () => !rice.stacks[0].up); expect(rice.stacks[0].up).toBe(false); expect(hurt).toBe(0); expect(y.r.fight.time).toBeLessThan(5);
    y.r.run(8, () => hurt > 0); expect(hurt).toBeGreaterThan(0);
  });
  it('cuts from the side take his can, and with it a third of him', async () => {
    const y = await yardOf({ rice: false }), { r, foe } = y, cut = (left: 1 | -1) => { const s = Math.sin(foe.facing) * left, c = Math.cos(foe.facing) * left; return foe.hit({ amount: 1, poise: 1, knock: 0, heavy: false, dx: -c, dz: s }); };
    r.run(0.2); cut(1); expect(y.luk.ropes[1]).toBe(LUK.rope); r.run(12, () => !!foe.act); expect(y.luk.part).toBe(1); for (let i = 0; i < LUK.rope; i++) cut(1);
    expect(y.luk.part).toBe(2); expect(foe.hp / foe.maxHp).toBeLessThan(0.68); expect(y.said.some((e) => e.type === 'can')).toBe(true); expect(y.luk.spent).toBeGreaterThan(2);
    r.run(12, () => !!foe.act); for (let i = 0; i < LUK.rope; i++) cut(-1); expect(y.luk.part).toBe(3); expect(foe.hp / foe.maxHp).toBeLessThan(0.35);
  });
  it('is fought to the end by everybody, and beaten by most', { timeout: 110_000 }, async () => {
    const out: Record<string, Awaited<ReturnType<typeof fights>>[]> = {};
    for (const [who, skill] of [['ordinary', ORDINARY], ['careless', CARELESS]] as const) for (const tries of [0, 2]) { const all = out[`${who}, try ${tries + 1}`] = [] as Awaited<ReturnType<typeof fights>>[]; for (let s = 1; s <= 4; s++) all.push(await fights(skill, s, tries)); }
    if (process.env.SAY) for (const [who, all] of Object.entries(out)) console.log('LUK', who, all.map((x) => `${x.won ? 'won' : `lost in ${x.part}`} ${x.t.toFixed(0)}s hp ${(x.hp * 100).toFixed(0)} idle ${x.idle.toFixed(1)}`).join(' | '));
    expect(out['ordinary, try 1'].filter((x) => x.won).length).toBeGreaterThanOrEqual(2); expect(out['ordinary, try 3'].filter((x) => x.won).length).toBeGreaterThanOrEqual(3); for (const x of Object.values(out).flat()) { expect(x.t).toBeLessThan(200); expect(x.idle).toBeLessThan(6); }
  });
});
