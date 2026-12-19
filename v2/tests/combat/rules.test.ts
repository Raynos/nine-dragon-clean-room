// The numbers: telegraphs, growth by level, and what one blow is worth.
import { describe, expect, it } from 'vitest';
import { expectedTier, foeDamage, foeHit, foeHp, heroHit, heroHp, overLevelHits, overLevelTakes } from '../../src/combat/balance';
import { RULES, WEAPONS } from '../../src/combat/data';
import { Director } from '../../src/foes/director';
import { DISTRICTS, FOES, KIND_IDS, KINDS, LEAST_DROP_WIND, LEAST_WIND } from '../../src/foes/data';
import { M } from '../../src/metrics';
import { ring } from './ring';

describe('the foe table', () => {
  it('no blow has less than half a second of warning, no drop less than 0.7', () => {
    for (const k of Object.values(KINDS)) for (const a of k.attacks) {
      expect(a.wind, `${k.id} ${a.id}`).toBeGreaterThanOrEqual(a.strike === 'leap' ? LEAST_DROP_WIND : LEAST_WIND);
      expect(a.recover, `${k.id} ${a.id}: the player's turn`).toBeGreaterThan(0.1);
    }
  });
  it('every chain leads somewhere, and every District has foes of its levels', () => {
    for (const k of Object.values(KINDS)) for (const a of k.attacks) if (a.then) expect(k.attacks.map((x) => x.id)).toContain(a.then);
    for (const d of DISTRICTS) { expect(d.level[0]).toBeGreaterThanOrEqual(1); expect(d.level[1]).toBeLessThanOrEqual(6); for (const k of d.kinds) expect(KIND_IDS).toContain(k); }
  });
  it('no plain foe outruns a sprint, so a fight can always be left', () => {
    for (const k of Object.values(KINDS)) expect(k.speed * FOES.homeSpeed, k.id).toBeLessThan(M.sprintSpeed);
  });
});

describe('growth', () => {
  it('a plain foe takes eight jian cuts at every level; seven of its blows fell a level 1 and under six a level 6', () => {
    for (let lv = 1; lv <= 6; lv++) {
      const cut = heroHit({ heroLevel: lv, foeLevel: lv, tier: expectedTier(lv), base: WEAPONS.jian.base, mul: 1, roll: 0.5 });
      expect(foeHp(lv) / cut).toBeCloseTo(8, 0);
    }
    expect(heroHp(1) / foeHit(1, 1, 1)).toBeCloseTo(7, 0);
    expect(heroHp(6) / foeHit(6, 6, 1)).toBeLessThan(6);
    expect(heroHp(6) / foeHit(6, 6, 1)).toBeGreaterThan(5);
  });
  it('grows by 13% a level, blows a little faster', () => {
    for (let lv = 1; lv < 6; lv++) { expect(foeDamage(lv + 1)).toBeGreaterThan(foeDamage(lv) * 1.13); expect(heroHp(lv + 1) / heroHp(lv)).toBeCloseTo(1.13, 1); }
  });
  it('three levels up and more a foe hits harder and takes less; two levels up it does not', () => {
    expect([overLevelHits(3, 1), overLevelTakes(3, 1)]).toEqual([1, 1]);
    expect(overLevelHits(6, 1)).toBeCloseTo(1.45, 5);
    expect(overLevelTakes(6, 1)).toBeCloseTo(0.7, 5);
    expect(overLevelTakes(20, 1)).toBe(0.4);
  });
  it('a Red Pole can kill a careless level 2 in four blows or fewer', () => {
    const worst = Math.max(...KINDS.red_pole.attacks.map((a) => a.mul));
    expect(Math.ceil(heroHp(2) / foeHit(2, 2, worst))).toBeLessThanOrEqual(4);
  });
  it('what really lands in a fight is what the table says, at every level', async () => {
    for (let lv = 1; lv <= 6; lv++) {
      const r = await ring({ level: lv });
      r.face(['cleaver_boy'], 2.2);
      r.run(8, () => r.of('hurt').length > 0);
      const h = r.of('hurt')[0];
      expect(h.amount).toBe(foeHit(lv, lv, h.tell.attack.mul));
      expect(r.fighter.hp).toBe(heroHp(lv) - h.amount);
    }
  });
});

describe('the director', () => {
  it('hands out two places, the longest wait first, and never two blows at one moment', async () => {
    const r = await ring(), fs = r.face(['cleaver_boy', 'toll_shooter', 'runner', 'painted_knife'], 6), d = new Director();
    const a = KINDS.cleaver_boy.attacks[0], began: [number, number][] = [];
    const go = (now: number) => d.grant(now, 4, (f, at, strikeAt) => {
      began.push([fs.indexOf(f), strikeAt]);
      d.tells.push({ id: began.length, foe: f, attack: at, t0: now, strikeAt, at: f.pos, yaw: 0, spot: null, to: null, locked: false, struck: false, cancelled: false, done: false, flying: 0 });
    });
    for (let t = 0; t < 4; t += M.tick) { for (const f of fs) if (!d.tells.some((x) => x.foe === f)) d.ask(f, a, a.wind, t); go(t); }
    expect(d.attackers).toBe(2);
    expect(began.length).toBe(2);
    expect(Math.abs(began[0][1] - began[1][1])).toBeGreaterThanOrEqual(FOES.apart - 1e-9);
    d.tells[0].done = true; // its blow is over, but a bullet of it still flies
    d.tells[0].flying = 1;
    for (const f of fs) d.ask(f, a, a.wind, 5);
    go(5);
    expect(began.length).toBe(2);
    d.tells[0].flying = 0;
    for (const f of fs.slice(2)) d.ask(f, a, a.wind, 6);
    go(6);
    expect(began.length).toBe(3);
  });
  it('gives levels 1 to 3 one attacker at a time', async () => {
    const r = await ring(), fs = r.face(['cleaver_boy', 'toll_shooter', 'runner'], 6), a = KINDS.cleaver_boy.attacks[0];
    for (const [level, most] of [[1, 1], [3, 1], [4, 2]]) {
      const d = new Director();
      for (let t = 0; t < 4; t += M.tick) {
        for (const f of fs) if (!d.tells.some((x) => x.foe === f)) d.ask(f, a, a.wind, t);
        d.grant(t, level, (f, at, strikeAt) => { d.tells.push({ id: 1, foe: f, attack: at, t0: t, strikeAt, at: f.pos, yaw: 0, spot: null, to: null, locked: false, struck: false, cancelled: false, done: false, flying: 0 }); });
      }
      expect(d.attackers, `level ${level}`).toBe(most);
    }
  });
});

it('a fight leaves time to act: the mercy after a hit is longer than the gap between two blows', () => {
  expect(RULES.mercy).toBeGreaterThan(FOES.apart);
  expect(RULES.dodgeSafe).toBeLessThanOrEqual(M.dodgeTime);
});
