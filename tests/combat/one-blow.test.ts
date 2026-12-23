// Whoever is well does not die of one blow, however far above him the other stands (src/combat/ease.ts, `spared`). A level 7 who strayed
// into a district of level 19 was dead one second after its men woke: 423 of his 235.
import { describe, expect, it } from 'vitest';
import { heroHp } from '../../src/combat/balance';
import { EASE, LEAVES, spared, WHOLE } from '../../src/combat/ease';
import type { Tell } from '../../src/combat/events';
import type { Ground } from '../../src/zone/grounds';
import { zone as engineRow } from '../../src/districts/engine-row/zone';
import { zone as fourTowers } from '../../src/districts/four-towers/zone';
import { zone as goodnight } from '../../src/districts/goodnight-bridge/zone';
import { ring, type Ring } from './ring';

/** one blow of `tell`'s, from this share of his health: what is left of it (a share, 0: dead) */
const after = (r: Ring, tell: Tell, mul: number, share: number): number => {
  const { fighter } = r; fighter.alive = true; fighter.hp = fighter.maxHp * share; fighter.take(tell, mul, { x: 0, y: 0, z: 1 }, 0, 'flinch'); return fighter.hp / fighter.maxHp;
};
const tellOf = async (level: number, foe: number): Promise<{ r: Ring; tell: Tell }> => { const r = await ring({ level }), [f] = r.face(['cleaver_boy'], 2, foe); expect(r.run(8, () => r.of('tell').length > 0)).toBe(true); return { r, tell: { ...r.of('tell')[0]!.tell, foe: f! } }; };

describe('one blow', () => {
  it.each([['Engine Row', engineRow], ['Four Towers', fourTowers], ['Goodnight Bridge', goodnight]] as readonly (readonly [string, Ground])[])('no blow of a level 19 in %s kills a level 7 who is well, and the second does', async (_, zone) => {
    const { r, tell } = await tellOf(7, 19), blows = zone.camps.flatMap((c) => c.bands.flat()).flatMap((d) => (d.own?.attacks ?? []).filter((a) => a.mul > 0)); expect(blows.length).toBeGreaterThan(5); let would = 0;
    for (const a of blows) for (const ease of Object.values(EASE)) {
      r.fight.ease = ease; const t = { ...tell, attack: a } as Tell;
      for (const share of [1, 0.8, WHOLE + 0.01]) expect(after(r, t, a.mul, share), `${a.id}, ${ease.id}, from ${share}`).toBeGreaterThanOrEqual(LEAVES);
      if (r.fight.costs(t, 1e6, 1e6) > 0 && after(r, t, a.mul, 0.5) === 0) would++;
    }
    expect(would, 'and half dead already he falls').toBeGreaterThan(0); const worst = blows.reduce((x, y) => (y.mul > x.mul ? y : x)); r.fight.ease = EASE.normal;
    const left = after(r, { ...tell, attack: worst } as Tell, worst.mul, 1); expect(after(r, { ...tell, attack: worst } as Tell, worst.mul, left)).toBe(0);
  });
  it('but one that is meant to kill, and says so, does', async () => {
    const { r, tell } = await tellOf(7, 19); expect(after(r, { ...tell, attack: { ...tell.attack, kills: true } } as Tell, 3, 1)).toBe(0); expect(after(r, tell, 3, 1)).toBeGreaterThanOrEqual(LEAVES);
  });
  it('and among equals nothing is different', () => {
    // (there a blow takes 49 % of him at the most, and from above 60 % that has always left him a tenth)
    for (let level = 1; level <= 20; level++) { const full = heroHp(level), most = Math.floor(full * 0.49); for (let hp = 1; hp <= full; hp++) expect(spared(most, hp, full), `level ${level}, ${hp}`).toBe(most); }
  });
});
