import { describe, expect, it } from 'vitest';
import * as B from '../src/game/balance';
import { WEAPONS } from '../src/game/data/weapons';
import type { EnemyTypeDef } from '../src/game/types';
import { seeded } from './fixtures';

const mob = (extra: Partial<EnemyTypeDef> = {}): EnemyTypeDef => ({
  id: 'mob', archetype: 'thug', name: 'Mob', zh: '', minLevel: 1, maxLevel: 20, hpMul: 1, dmgMul: 1, poise: 0.2, xpMul: 1, lootTable: 'x', ...extra,
});
const half = () => 0.5; // variance 1.0, never crits (0.5 > crit chance)

describe('xp curve', () => {
  it('rises every level and stops at 20', () => {
    for (let l = 2; l < B.MAX_LEVEL; l++) expect(B.xpToNext(l)).toBeGreaterThan(B.xpToNext(l - 1));
    expect(B.xpToNext(20)).toBe(0);
    expect(B.totalXpTo(20)).toBeGreaterThan(30000);
  });

  it('needs ~7 same-level kills early and ~16 late, with quests paying 45%', () => {
    const kills = (l: number) => (B.xpToNext(l) * B.KILL_XP_SHARE) / B.enemyXp(l);
    expect(kills(1)).toBeGreaterThan(6.5);
    expect(kills(1)).toBeLessThan(7.5);
    expect(kills(19)).toBeGreaterThan(15.5);
    expect(kills(19)).toBeLessThan(16.5);
  });

  it('simulated kill-by-kill playthrough lands each band where the main quest expects', () => {
    // bands of the main quest path with the kills the curve budgets for them
    const bands = [[1, 3], [4, 6], [7, 9], [10, 12], [13, 15], [16, 18]] as const;
    const rng = seeded(42);
    const s = { level: 1, xp: 0 };
    const killsAt: number[] = Array(21).fill(0);
    let totalKills = 0;
    for (const [lo, hi] of bands) {
      let budget = 0;
      for (let l = lo; l <= hi; l++) budget += B.killsPerLevel(l);
      for (let k = 0; k < Math.round(budget); k++) {
        const spec = B.rollEnemy(mob(), Math.max(lo, Math.min(hi, s.level + Math.floor(rng() * 3) - 1)), rng);
        const kill = Math.round(spec.xp * B.xpLevelMul(spec.level, s.level));
        const quest = (kill * (1 - B.KILL_XP_SHARE)) / B.KILL_XP_SHARE; // quests along the way
        killsAt[s.level]++;
        totalKills++;
        s.xp += kill + quest;
        while (s.level < B.MAX_LEVEL && s.xp >= B.xpToNext(s.level)) s.xp -= B.xpToNext(s.level++);
      }
      expect(s.level, `after band ${lo}-${hi}`).toBeGreaterThanOrEqual(hi);
      expect(s.level, `after band ${lo}-${hi}`).toBeLessThanOrEqual(hi + 1);
    }
    expect(s.level).toBeGreaterThanOrEqual(18);
    for (let l = 1; l <= 3; l++) expect(killsAt[l]).toBeGreaterThanOrEqual(5), expect(killsAt[l]).toBeLessThanOrEqual(9);
    for (let l = 15; l <= 17; l++) expect(killsAt[l]).toBeGreaterThanOrEqual(11), expect(killsAt[l]).toBeLessThanOrEqual(19);
    // ~10 s per fight (4 hits + approach) -> ~35-45 min of fighting in a 75-100 min run
    expect((totalKills * 10) / 60).toBeGreaterThan(30);
    expect((totalKills * 10) / 60).toBeLessThan(50);
  });

  it('grey enemies give a tenth of the xp; higher ones give more', () => {
    expect(B.isGrey(5, 10)).toBe(true);
    expect(B.xpLevelMul(5, 10)).toBe(0.1);
    expect(B.xpLevelMul(9, 10)).toBe(1);
    expect(B.xpLevelMul(12, 10)).toBeCloseTo(1.2);
  });
});

describe('damage', () => {
  const jian = WEAPONS.jian;

  it('a same-level normal dies in 3-5 jian light hits at the expected tier', () => {
    for (let l = 1; l <= 20; l++) {
      const target = B.rollEnemy(mob(), l, half);
      const hit = B.playerHit({ state: { level: l }, stats: B.playerStats(l), weapon: jian, tier: Math.round(B.expectedTier(l)), moveMul: 1, target, rng: half });
      const hits = Math.ceil(target.maxHp / hit.amount);
      expect(hits, `level ${l}`).toBeGreaterThanOrEqual(3);
      expect(hits, `level ${l}`).toBeLessThanOrEqual(5);
    }
  });

  it('a same-level normal kills the player in 8-10 hits', () => {
    for (let l = 1; l <= 20; l++) {
      const spec = B.rollEnemy(mob(), l, half);
      const stats = B.playerStats(l);
      const hits = Math.ceil(stats.maxHp / B.enemyHit(spec, 1, stats, l));
      expect(hits, `level ${l}`).toBeGreaterThanOrEqual(8);
      expect(hits, `level ${l}`).toBeLessThanOrEqual(10);
    }
  });

  it('promoted elites have 4x hp; elite/boss types and rares use their own multipliers', () => {
    const base = B.rollEnemy(mob(), 10, half).maxHp;
    expect(B.rollEnemy(mob(), 10, half, { elite: true }).maxHp / base).toBeCloseTo(4, 1);
    expect(B.rollEnemy(mob({ elite: true, hpMul: 4 }), 10, half, { elite: true }).maxHp / base).toBeCloseTo(4, 1);
    expect(B.rollEnemy(mob({ boss: true, hpMul: 25 }), 10, half).maxHp / base).toBeCloseTo(25, 1);
    const rare = B.rollEnemy(mob({ rare: { name: 'R', zh: '', hpMul: 2, dmgMul: 1.5, tint: '#f00', chance: 0 } }), 10, half, { forceRare: true });
    expect(rare.rare).toBe(true);
    expect(rare.name).toBe('R');
    expect(rare.maxHp / base).toBeCloseTo(2, 1);
    expect(rare.xp).toBe(B.enemyXp(10) * 2);
  });

  it('rolls a level inside the type band when none is given', () => {
    const rng = seeded(3);
    for (let i = 0; i < 50; i++) {
      const e = B.rollEnemy(mob({ minLevel: 4, maxLevel: 6 }), undefined, rng);
      expect(e.level).toBeGreaterThanOrEqual(4);
      expect(e.level).toBeLessThanOrEqual(6);
    }
  });

  it('applies tier, crit, backstab, charge and level difference', () => {
    const target = B.rollEnemy(mob(), 15, half);
    const args = { state: { level: 15 }, stats: B.playerStats(15), weapon: jian, tier: 1, moveMul: 1, target, rng: half };
    const base = B.playerHit(args).amount;
    expect(B.playerHit({ ...args, tier: 5 }).amount / base).toBeCloseTo(1.88, 1);
    const back = B.playerHit({ ...args, backstab: true });
    expect(back.crit).toBe(true);
    expect(back.amount / base).toBeCloseTo(1.5 * 1.75, 1);
    expect(B.playerHit({ ...args, charged: true }).amount / base).toBeCloseTo(2, 1);
    expect(B.playerHit({ ...args, rng: () => 0.01 }).crit).toBe(true);
    // a target 5 levels up takes 30% less and hits 45% harder
    const high = B.rollEnemy(mob(), 20, half);
    const vsHigh = B.playerHit({ ...args, target: high }).amount;
    expect(vsHigh / base).toBeCloseTo(0.7, 1);
    const stats = B.playerStats(15);
    expect(B.enemyHit(high, 1, stats, 15) / B.enemyHit(high, 1, stats)).toBeCloseTo(1.45, 1);
  });

  it('defense from charms and buffs reduces damage taken', () => {
    const spec = B.rollEnemy(mob(), 10, half);
    const plain = B.enemyHit(spec, 1, B.playerStats(10));
    const tough = B.enemyHit(spec, 1, B.playerStats(10, { charms: { defense: 0.2 }, buffs: { defense: 1.25 } }));
    expect(tough / plain).toBeCloseTo(0.64, 1);
  });
});

describe('loot and upgrades', () => {
  it('scales cash by level and boosts chances for elites', () => {
    const table = { id: 't', cash: [10, 10] as [number, number], rolls: [{ item: 'a', chance: 0.4 }] };
    const lv1 = B.rollLoot(table, 1, () => 0.99);
    expect(lv1).toEqual([{ cash: 10, count: 1 }]);
    expect(B.rollLoot(table, 11, () => 0.99)[0].cash).toBe(30);
    expect(B.rollLoot(table, 1, () => 0.7, { elite: true }).some((d) => d.itemId === 'a')).toBe(true);
  });

  it('costs more per tier and stops at 5', () => {
    const mats = ['p1', 'p2', 'p3', 'p4'];
    expect(B.upgradeCost(1, mats)).toEqual({ cash: 200, materials: [{ id: 'p1', count: 3 }] });
    expect(B.upgradeCost(4, mats)?.materials[0]).toEqual({ id: 'p4', count: 6 });
    expect(B.upgradeCost(5, mats)).toBeNull();
    expect(B.upgradeCost(0, mats)).toBeNull();
  });
});
