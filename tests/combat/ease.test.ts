// P18: easy, normal, hard. How foes behave on each, that no two blows kill from full health on any, and that an ordinary
// player wins least on hard.
import { describe, expect, it } from 'vitest';
import { foeHit, heroHp } from '../../src/combat/balance';
import { Pace } from '../../src/combat/pace';
import { EASE, eased, fullFor, LEAST, MOST, outranks, type EaseId } from '../../src/combat/ease';
import { KINDS, type KindId } from '../../src/foes/data';
import type { Foe } from '../../src/foes/foe';
import { IDLE } from '../../src/foes/idle';
import { OWN, send } from '../../src/foes/kinds';
import { Crowd } from '../../src/foes/plain/crowd';
import { open, play } from '../../src/kit/bout';
import { bouts } from '../../src/kit/bouts/ease';
import { M } from '../../src/metrics';
import { yard } from '../foes/yard';
import { ring } from './ring';

const IDS = Object.keys(EASE) as EaseId[];
/** four men round a hero who only stands there, his health made good each tick; `turned`: his back to them */
async function stands(id: EaseId, level: number, o: { turned?: boolean } = {}) {
  const r = await ring({ level, seed: 3 }); r.fight.ease = EASE[id];
  r.face(['cleaver_boy', 'cleaver_boy', 'cleaver_boy', 'cleaver_boy'], 2.5);
  if (o.turned) r.look.yaw = Math.PI;
  let most = 0, behind = 0;
  r.fight.on((e) => { if (e.type === 'tell' && !r.fight.inView(e.tell.foe)) behind++; });
  for (let t = 0; t < 25; t += M.tick) { r.fighter.hp = r.fighter.maxHp; r.tick(); most = Math.max(most, r.fight.director.attackers); }
  return { r, most, behind, hurts: r.of('hurt') };
}

describe('how they come at him', () => {
  it('one at a time on easy at any level; two at once on hard from the first', { timeout: 60_000 }, async () => {
    expect((await stands('easy', 9)).most).toBe(1); expect((await stands('normal', 9)).most).toBe(2);
    expect((await stands('normal', 1)).most).toBe(1); expect((await stands('hard', 1)).most).toBe(2);
  });
  it('a blow is shown longest on easy and shortest on hard, and never for less than half a second', { timeout: 60_000 }, async () => {
    // one man at a time, looked at all the while: each blow of his against itself
    const winds = async (id: EaseId, kind: KindId): Promise<Map<string, number>> => {
      const r = await ring({ level: 6, seed: 3 }), [f] = r.face([kind], 3), out = new Map<string, number>(); r.fight.ease = EASE[id];
      r.fight.on((e) => { if (e.type === 'tell') out.set(e.tell.attack.id, Math.min(out.get(e.tell.attack.id) ?? 9, e.tell.strikeAt - e.tell.t0)); });
      for (let t = 0; t < 25; t += M.tick) { r.fighter.hp = r.fighter.maxHp; r.look.yaw = Math.atan2(r.hero.pos.x - f.pos.x, r.hero.pos.z - f.pos.z); r.tick(); }
      return out;
    };
    let both = 0;
    for (const kind of ['cleaver_boy', 'painted_knife', 'red_pole'] as const) {
      const [easy, normal, hard] = await Promise.all(IDS.map((id) => winds(id, kind)));
      for (const [blow, wind] of normal) if (easy.has(blow) && hard.has(blow)) { both++; expect(easy.get(blow), blow).toBeGreaterThan(wind * 1.2); expect(hard.get(blow), blow).toBeLessThan(wind * 0.9); expect(hard.get(blow), blow).toBeGreaterThanOrEqual(LEAST - 1e-6); }
    }
    expect(both).toBeGreaterThan(3);
  });
  it('with his back to them: on easy nobody strikes, on hard they strike most', { timeout: 60_000 }, async () => {
    const [easy, normal, hard] = await Promise.all(IDS.map((id) => stands(id, 6, { turned: true })));
    expect(easy.behind).toBe(0); expect(normal.behind).toBeGreaterThan(0); expect(hard.behind).toBeGreaterThan(normal.behind);
  });
  it('one who cannot get into the picture is warned of for as long on hard as on normal, and on easy does not strike', () => {
    const blow = KINDS.cleaver_boy.attacks[0], warning = (id: EaseId, bound: boolean): number | null => {
      const pace = new Pace(() => EASE[id], () => false), foe = { id: 1, bound, open: true, gone: false, den: null, fight: { time: 0, fighter: { hp: 100, maxHp: 100, level: 6 } }, level: 6 } as unknown as Foe;
      let at: number | null = null; pace.ask(foe, blow, IDLE.warn, 0); pace.grant(0, 6, (_f, _a, strikeAt) => { at = strikeAt; }, () => false); return at;
    };
    expect([warning('easy', true), warning('normal', true), warning('hard', true)]).toEqual([null, IDLE.warn, IDLE.warn]);
    // (the broken one: shortened like any other on hard, which is what still happens to a foe who could have come round)
    expect(warning('hard', false)).toBeCloseTo(IDLE.warn * EASE.hard.warns, 5);
  });
  it('on easy they let him be for a moment after a blow has landed', { timeout: 60_000 }, async () => {
    const { r, hurts } = await stands('easy', 6);
    expect(hurts.length).toBeGreaterThan(2);
    for (const h of hurts) expect(r.of('tell').some((t) => t.t > h.t + 1e-6 && t.t < h.t + EASE.easy.lets - 1e-6)).toBe(false);
  });
});

describe('the same fight on all three', () => {
  it('an ordinary player wins least on hard and most on easy', { timeout: 300_000 }, async () => {
    const won: Record<string, number> = {}, left: Record<string, number> = {};
    for (const b of bouts) for (let seed = 1; seed <= 12; seed++) {
      const { game, fight } = await play(b, { seed, secs: 120 });
      won[b.id] = (won[b.id] ?? 0) + (game.ended === 'done' ? 1 : 0); left[b.id] = (left[b.id] ?? 0) + fight.fighter.hp / fight.fighter.maxHp / 12;
    }
    console.info('wins of 12', JSON.stringify(won), 'health left', JSON.stringify(left));
    expect(won['ease-easy']).toBeGreaterThan(won['ease-normal']); expect(won['ease-normal']).toBeGreaterThan(won['ease-hard']);
  });
});

describe('every kind of foe', () => {
  it('still has its turn on easy, beside another, and on hard', { timeout: 300_000 }, async () => {
    // (it turns to whoever is nearest, as a player does: on easy nobody strikes from behind)
    const blows = async (id: string, ease: EaseId): Promise<number> => {
      const kind = OWN[id], level = Math.max(4, kind.levels[0]), y = await yard({ level, seed: 5 }); y.fight.ease = EASE[ease];
      const f = y.add(id, 0, -7, kind.family === 'machine' && kind.height < 0.7 ? 53 : 50); y.add('baton', 2, -5);
      let n = 0; y.fight.on((e) => { if (e.type === 'tell' && e.tell.foe === f) n++; if (e.type === 'marked' && e.foe === f) n++; });
      for (let t = 0; t < 40 && !n; t += M.tick) { y.fighter.hp = y.fighter.maxHp; if (f.alive) y.look.yaw = Math.atan2(y.hero.pos.x - f.pos.x, y.hero.pos.z - f.pos.z); y.tick(); }
      return n;
    };
    const still: string[] = [];
    for (const id of Object.keys(OWN)) { const was = await blows(id, 'normal'); if (!was) continue; for (const e of ['easy', 'hard'] as const) if (!await blows(id, e)) still.push(`${id} on ${e}`); }
    expect(still).toEqual([]);
  });
});

describe('what a blow takes', () => {
  /** every blow anybody has, by how much of a plain one it is */
  const muls = [...Object.values(KINDS), ...Object.values(OWN)].flatMap((k) => k.attacks.map((a) => a.mul));
  it('no two kill him from full health, of a foe of his own level or up to two above, on any of the three', () => {
    let made = 0;
    for (const id of IDS) for (let level = 1; level <= 20; level++) for (const above of [0, 1, 2]) for (const mul of muls) {
      const full = heroHp(level), hit = foeHit(level + above, level, mul);
      made = Math.max(made, (2 * hit * EASE[id].hurts) / full);
      expect(2 * eased(EASE[id], hit, fullFor(full, level + above, level)), `${id}, level ${level}, ${above} above, ${mul}`).toBeLessThan(full);
    }
    expect(made).toBeGreaterThan(1); // (as they were made, two of the hardest did)
  });
  it('and the cap has to hold from the first level above him on, not only among equals', () => {
    // (the broken one: the cap grew with anybody who outranked him at all, so two slams of a foe one level above killed)
    const full = heroHp(6), slam = foeHit(7, 6, Math.max(...muls));
    expect(2 * eased(EASE.normal, slam, Math.max(full, heroHp(7)))).toBeGreaterThanOrEqual(full);
    expect(2 * eased(EASE.normal, slam, fullFor(full, 7, 6))).toBeLessThan(full);
    expect([fullFor(full, 8, 6), fullFor(full, 9, 6) > full]).toEqual([full, true]);
  });
  it('whoever may kill him in two wears the mark for it, and nobody else', async () => {
    for (let hero = 1; hero <= 17; hero++) for (let foe = 1; foe <= 20; foe++) expect(outranks(foe, hero), `${foe} on ${hero}`).toBe(foe - hero >= 3);
    const pieces = async (level: number): Promise<number> => {
      const y = await yard({ level: 4, seed: 3 }), f = send(y.fight, 'baton', level, { x: 0, y: 50, z: -7 }), crowd = new Crowd(y.fight);
      expect(f.awake).toBe(false); // (seen before he has seen anybody)
      crowd.draw(M.tick, y.hero.pos, { x: 0, y: 52, z: 6 }); return crowd.light.pieces;
    };
    const [same, two, three] = [await pieces(4), await pieces(6), await pieces(7)];
    expect([two - same, three - same]).toEqual([0, 8]);
  });
  it('but whoever outranks him by far hits as hard on normal as they were made to', () => {
    // (the broken one: held to a share of his own health, a level 6 took no more of a level 1 than a hard blow of his equals)
    const hit = foeHit(6, 1, 1.1), full = heroHp(1);
    expect(eased(EASE.normal, hit, full)).toBeLessThan(hit);
    expect(eased(EASE.normal, hit, fullFor(full, 6, 1))).toBe(hit);
    expect(fullFor(full, 1, 6)).toBe(full);
  });
  it('he takes less on easy and more on hard, but falls or staggers at the same blows', async () => {
    for (const mul of [0.4, 1, 2]) {
      const out = await Promise.all(IDS.map(async (id) => {
        const r = await ring({ level: 5 }), [f] = r.face(['cleaver_boy'], 2); r.fight.ease = EASE[id]; expect(r.run(6, () => r.of('tell').length > 0)).toBe(true);
        const { tell } = r.of('tell')[0]; r.fighter.hp = r.fighter.maxHp; const n = r.of('hurt').length;
        r.fighter.take(tell, mul, { x: 0, y: 0, z: 1 }, 3); void f; return r.of('hurt')[n];
      }));
      expect(out[0].amount).toBeLessThan(out[1].amount); expect(out[2].amount).toBeGreaterThan(out[1].amount);
      expect(new Set(out.map((h) => h.how)).size).toBe(1);
    }
  });
  it('what is meant to be the end of him is that on easy too', async () => {
    const r = await ring({ level: 5 }); r.fight.ease = EASE.easy;
    expect(r.fighter.scathe('test', 1, { x: 0, y: 0, z: 1 }, 0)).toBe(true); expect(r.fighter.alive).toBe(false);
    const q = await ring({ level: 5 }); q.fight.ease = EASE.hard; q.fighter.scathe('test', 0.9, { x: 0, y: 0, z: 1 }, 0);
    expect(q.fighter.hp / q.fighter.maxHp).toBeGreaterThanOrEqual(1 - MOST);
  });
  it('it can be changed in the middle of a fight, and a deadly fall is his own affair again', async () => {
    const { fight, hero } = await open(bouts[1]);
    expect(hero.easy).toBe(false); fight.ease = EASE.easy; expect(hero.easy).toBe(true); fight.ease = EASE.hard; expect(hero.easy).toBe(false);
  });
});
