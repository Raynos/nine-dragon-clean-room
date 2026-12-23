// Chow: one learns to fight small (src/foes/bosses/chow.ts). No renderer: her hall, her bunks and a sword that is too long for them.
import { describe, expect, it } from 'vitest';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import { AISLES, CHOW, chowIn, Hall, type ChowEvent } from '../../src/foes/bosses/chow';
import { M } from '../../src/metrics';
import { yard } from './yard';

const Y = 50;
async function hallOf(o: { tries?: number; seed?: number; home?: boolean } = {}) {
  const hall = new Hall({ x: 0, y: Y, z: 0 }), said: (ChowEvent & { t: number })[] = [], desk = hall.desk, r = await yard({ level: 8, seed: o.seed ?? 7, boxes: [...hall.boxes(), hall.gate], at: { x: AISLES[2]!, y: Y, z: -3.6 } });
  const { foe, chow } = chowIn(r.fight, 8, { x: AISLES[2]!, y: Y, z: 1 }, Math.PI, { hall, tries: o.tries, home: o.home, on: (e) => said.push({ ...e, t: r.fight.time }) }); foe.wake(); void desk;
  return { r, hall, foe, chow, said, whole: () => { r.fighter.hp = r.fighter.maxHp; return false; } };
}
async function fights(skill: Skill, seed: number, tries = 0) {
  const y = await hallOf({ seed, tries }), t0 = y.r.fight.time; y.r.play(skill, seed, { ranged: false, hook: false, heavy: true });
  y.r.run(200, () => y.foe.yielded || y.r.fighter.down); const n = (type: ChowEvent['type']): number => y.said.filter((e) => e.type === type).length;
  return { won: y.foe.yielded, t: y.r.fight.time - t0, hp: y.r.fighter.hp / y.r.fighter.maxHp, round: y.chow.round, breaks: n('breaks'), sticks: n('sticks'), ups: n('up'), pommels: n('pommel'), sleeves: n('sleeve') };
}
const front = (foe: { facing: number; hit(b: object): { amount: number } }, heavy = false): number => foe.hit({ amount: 40, poise: 1, knock: 0, heavy, dx: -Math.sin(foe.facing), dz: -Math.cos(foe.facing) }).amount;

describe('Chow', () => {
  it('ticks on the post, and whoever meets the first iron of the row does not get the other seven', async () => {
    const y = await hallOf(), { r } = y; let did: object | null = null, up = 0, broke = 0;
    r.run(20, () => { y.whole(); const a = y.foe.act, p = r.hero.pos, f = y.foe.pos; r.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); if (a && (a.a.id === 'left' || a.a.id === 'right') && did !== a && a.tell.strikeAt - r.fight.time < 0.07) { did = a; up = 0.12; r.hand.press('parry'); } else if (up > 0 && (up -= M.tick) <= 0) r.hand.release('parry'); if (y.chow.open > 0) broke = Math.max(broke, y.chow.open); return false; });
    expect(y.said.filter((e) => e.type === 'tick').length).toBeGreaterThan(2); expect(y.said.filter((e) => e.type === 'breaks').length).toBeGreaterThan(0); expect(broke).toBeGreaterThan(CHOW.breaks - 0.1);
  });
  it('a wide cut bites a bedpost and sticks, the point goes through', async () => {
    const y = await hallOf(), { r, foe } = y; r.run(1.5, y.whole); r.look.yaw = 0; const before = foe.hp; r.hand.tap('attack' as never); r.run(0.3, y.whole);
    expect(r.of('clang').length).toBe(1); expect(y.said.some((e) => e.type === 'sticks')).toBe(true); expect(before - foe.hp).toBeLessThan(foe.maxHp * 0.01);
    r.run(0.4, y.whole); expect(front(foe)).toBeGreaterThan(10);
  });
  it('goes over the top and comes down behind one curtain; who stood aside has her open', async () => {
    const y = await hallOf(), { r, foe, chow } = y; r.run(0.3); chow.open = 1; foe.hit({ amount: foe.maxHp, poise: 1, knock: 0, heavy: false, dx: 0, dz: 1 }); expect(chow.round).toBe(2);
    let high = 0; const done = r.run(12, () => { y.whole(); high = Math.max(high, foe.pos.y - Y); if (chow.look.spot) r.hero.teleport({ x: AISLES[0]!, y: Y, z: 0 }); return y.said.some((e) => e.type === 'lands'); });
    expect(done).toBe(true); expect(high).toBeGreaterThan(1.6); expect(foe.pos.y - Y).toBeLessThan(0.3); expect(chow.open).toBeGreaterThan(1); expect(y.hall.aisle(foe.pos)).toBeGreaterThanOrEqual(0);
  });
  it('in the washroom nothing long finds her inside his arm, and the pommel makes room', async () => {
    const y = await hallOf(), { r, foe, chow } = y, down = (): void => { chow.open = 1; chow.over = 0; foe.hit({ amount: foe.maxHp, poise: 1, knock: 0, heavy: false, dx: 0, dz: 1 }); }; r.run(0.3); down(); down(); expect(chow.round).toBe(3);
    expect(r.run(12, () => { y.whole(); return Math.hypot(foe.pos.x - y.hall.tiles.x, foe.pos.z - y.hall.tiles.z) < 0.6; }), 'she walks there by herself').toBe(true);
    r.hero.teleport({ x: y.hall.tiles.x, y: Y, z: y.hall.tiles.z - 2 }); r.run(CHOW.enjoys + 0.2, y.whole); r.run(4, () => { y.whole(); return y.said.some((e) => e.type === 'inside') && r.at(foe) < CHOW.inside - 0.1; }); expect(y.said.some((e) => e.type === 'inside')).toBe(true);
    expect(front(foe)).toBeLessThanOrEqual(1); expect(front(foe, true)).toBeGreaterThan(10); expect(chow.open).toBeGreaterThan(1.5); r.run(0.4, y.whole); expect(r.at !== undefined && y.r.at(foe)).toBeGreaterThan(CHOW.inside); expect(front(foe)).toBeGreaterThan(30);
  });
  it('comes out of the washroom to whoever does not follow her in', async () => {
    const y = await hallOf(), { r, foe, chow } = y, down = (): void => { chow.open = 1; chow.over = 0; foe.hit({ amount: foe.maxHp, poise: 1, knock: 0, heavy: false, dx: 0, dz: 1 }); }; r.run(0.3); down(); down();
    expect(r.run(CHOW.waits + 14, () => { y.whole(); return y.said.some((e) => e.type === 'tick' && e.t > 6) && r.at(foe) < 2; })).toBe(true);
  });
  it('walks on round the corner of a bunk that keeps her from striking', async () => {
    const y = await hallOf(), { r, foe } = y; r.run(0.3); r.hero.teleport({ x: AISLES[0]! + 1.11, y: Y, z: 5.35 }); foe.pos.x = AISLES[0]! + 0.11; foe.pos.z = 4.48; foe.pos.y = Y;
    expect(r.run(12, () => { y.whole(); return y.said.some((e) => e.type === 'tick' && e.t > 1); })).toBe(true);
  });
  it('is fought to the end by everybody', { timeout: 110_000 }, async () => {
    const out: Record<string, Awaited<ReturnType<typeof fights>>[]> = {};
    for (const [who, skill] of [['ordinary', ORDINARY], ['careless', CARELESS]] as const) for (const tries of [0, 2]) { const all: Awaited<ReturnType<typeof fights>>[] = out[`${who}, try ${tries + 1}`] = []; for (let s = 1; s <= (skill === ORDINARY ? 8 : 2); s++) all.push(await fights(skill, s, tries)); }
    if (process.env.SAY) for (const [who, all] of Object.entries(out)) console.log('CHOW', who, all.map((x) => `${x.won ? 'won' : `lost in ${x.round}`} ${x.t.toFixed(0)}s hp ${(x.hp * 100).toFixed(0)} breaks ${x.breaks} sticks ${x.sticks} ups ${x.ups} pommels ${x.pommels} sleeves ${x.sleeves}`).join(' | '));
    // (the slow hand on the page is the measure of a first go, tools/walks/chow.mjs: this one meets a third as many ticks)
    expect(out['ordinary, try 3']!.filter((x) => x.won).length).toBeGreaterThanOrEqual(6);
    for (const x of Object.values(out).flat()) expect(x.t).toBeLessThan(180);
  });
});
