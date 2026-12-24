// The Stoker at the slag heap (src/foes/bosses/stoker.ts): his hose, his tank and what goes on burning. No renderer: a floor, his tank and him.
import { describe, expect, it } from 'vitest';
import { ORDINARY, type Skill } from '../../src/combat/bot';
import { STOKER, stokerIn, type StokerEvent } from '../../src/foes/bosses/stoker';
import { PAGED, byKeys, type Keys } from './by-keys';
import { yard } from './yard';

const Y = 50, L = 11, at = (x: number, z: number) => ({ x, y: Y, z }), TANK = at(0, 3.7), PUMP = at(0.8, 2.6);
async function heap(o: { seed?: number; tries?: number } = {}) {
  const r = await yard({ level: L, seed: o.seed ?? 7, at: at(0, -4) }), said: (StokerEvent & { t: number })[] = [], { foe, stoker } = stokerIn(r.fight, L, at(0, 0), Math.PI, { tank: TANK, pump: PUMP, tries: o.tries, on: (e) => said.push({ ...e, t: r.fight.time }) }); foe.wake();
  // (dz: which way the cut goes; he looks along -z at first)
  const hit = (dx: number, dz: number, much = 40): number => foe.hit({ amount: much, poise: 1, knock: 0, heavy: false, dx, dz }).amount;
  return { r, foe, stoker, said, hit, whole: (): void => { r.fighter.hp = r.fighter.maxHp; }, of: (type: StokerEvent['type']) => said.filter((e) => e.type === type) };
}
const far = (p: { x: number; z: number }): number => Math.hypot(p.x - TANK.x, p.z - TANK.z);
async function fights(skill: Skill | Keys, seed: number, tries = 0) {
  const { r, foe, stoker, of } = await heap({ seed, tries }), t0 = r.fight.time, keys = 'miss' in skill ? byKeys(r, foe, skill, seed) : null; if ('heed' in skill) r.play(skill, seed, { ranged: false, hook: false, heavy: true });
  const by: Record<string, number> = {}; r.fight.on((e) => { if (e.type === 'hurt') by[e.tell.attack.id] = Math.round((by[e.tell.attack.id] ?? 0) + e.amount); if (e.type === 'scathed') by[e.what] = Math.round((by[e.what] ?? 0) + e.amount); });
  let off = 0; r.run(240, () => { keys?.(); off = Math.max(off, far(foe.pos)); return foe.yielded || r.fighter.down; });
  return { won: foe.yielded, t: Math.round(r.fight.time - t0), hp: Math.round((100 * r.fighter.hp) / r.fighter.maxHp), left: Math.round((100 * foe.hp) / foe.maxHp), pumps: of('pumps').length, half: stoker.half, off, by };
}
type Went = Awaited<ReturnType<typeof fights>>;
const says = (x: Went): string => `${x.won ? 'won' : `lost, ${x.left}% left`} ${x.t}s hp ${x.hp} pumped ${x.pumps} off ${x.off.toFixed(1)} by ${JSON.stringify(x.by)}`;

describe('The Stoker', () => {
  it('goes no further than his hose, and throws red slag at whoever stands off', async () => {
    const y = await heap(), { r, foe } = y; r.hero.teleport(at(0, -9)); let off = 0; r.run(20, () => { y.whole(); if (Math.hypot(r.hero.pos.x, r.hero.pos.z + 9) > 1) r.hero.teleport(at(0, -9)); off = Math.max(off, far(foe.pos)); return false; }); expect(off).toBeGreaterThan(STOKER.hose - 1); expect(off).toBeLessThan(STOKER.hose + 0.5); expect(y.of('lump').length).toBeGreaterThan(2);
  });
  it('has three flames in the tank, then walks back and pumps, and is open meanwhile', async () => {
    const y = await heap(), { r, foe, stoker } = y; let burnt = 0, was = false; r.run(60, () => { y.whole(); if (Math.hypot(r.hero.pos.x, r.hero.pos.z) > 5) r.hero.teleport(at(0, -2.6)); const now = !!stoker.look.k; if (now && !was) burnt++; was = now; return stoker.state === 'pumps'; });
    expect(burnt).toBe(STOKER.flames); expect(stoker.look.spent).toBe(true); expect(Math.hypot(foe.pos.x - PUMP.x, foe.pos.z - PUMP.z)).toBeLessThan(0.6); const open = y.hit(0, 1); const t0 = r.fight.time; r.run(9, () => { y.whole(); return stoker.state === 'burns'; }); expect(r.fight.time - t0).toBeGreaterThan(4); expect(stoker.gas).toBe(1);
    const s = Math.sin(foe.facing), c = Math.cos(foe.facing), front = y.hit(-s, -c), behind = y.hit(s, c); expect(front).toBeLessThan(behind * 0.5); expect(open).toBeGreaterThan(behind);
  });
  it('below half, what he burnt burns on, and hurts who stands in it, and nobody dies of it', async () => {
    const y = await heap(), { r, foe, stoker } = y; r.run(1); stoker.state = 'pumps'; y.hit(0, 1, foe.maxHp * 0.42); expect(stoker.half).toBe(true); stoker.state = 'burns'; r.run(40, () => { y.whole(); if (Math.hypot(r.hero.pos.x, r.hero.pos.z) > 4) r.hero.teleport(at(0, -2.6)); return stoker.embers.length > 0; }); expect(stoker.embers.length).toBeGreaterThan(0);
    stoker.state = 'pumps'; r.fighter.hp = 30; const e = { ...stoker.embers[0]!.at }; let burnt = 0; r.fight.on((x) => { if (x.type === 'scathed' && x.what === 'embers') burnt++; }); r.run(3, () => { stoker.state = 'pumps'; r.hero.teleport(e); return false; }); expect(burnt).toBeGreaterThan(2); expect(r.fighter.hp).toBeLessThan(30); expect(r.fighter.hp).toBeGreaterThan(0); r.run(6, () => { y.whole(); stoker.state = 'pumps'; return false; }); expect(stoker.embers.length).toBe(0);
  });
  it('is fought to the end, and by a slow hand within three tries', { timeout: 170_000 }, async () => {
    const plain: Went[] = []; for (let s = 1; s <= 4; s++) plain.push(await fights(ORDINARY, s)); const goes: Went[][] = []; for (let go = 1; go <= 8; go++) { const all: Went[] = []; for (let tries = 0; tries < 3 && !all.at(-1)?.won; tries++) all.push(await fights(PAGED, 100 * go + tries, tries)); goes.push(all); }
    if (process.env.SAY) { for (const x of plain) console.log('STOKER ordinary', says(x)); for (const all of goes) console.log('STOKER slow hand', all.map(says).join(' | ')); }
    for (const x of [...plain, ...goes.flat()]) { expect(x.t).toBeLessThan(230); expect(x.off).toBeLessThan(STOKER.hose + 0.6); } expect(goes.filter((all) => all.at(-1)!.won).length).toBeGreaterThanOrEqual(7);
  });
});
