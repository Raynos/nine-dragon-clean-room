// Easy, normal or hard, changed in the middle of a fight (pages/bout/?menu): nothing jumps, and nobody dies of the change.
import { describe, expect, it } from 'vitest';
import { EASE, type EaseId } from '../../src/combat/ease';
import { M } from '../../src/metrics';
import { ring, type Ring } from './ring';

const IDS = Object.keys(EASE) as EaseId[], CHANGES = IDS.flatMap((from) => IDS.filter((to) => to !== from).map((to) => [from, to] as const));
/** one foe before him, up to the middle of the first blow that is shown */
async function shown(id: EaseId): Promise<Ring> {
  const r = await ring({ level: 5, seed: 4 }); r.fight.ease = EASE[id];
  r.face(['cleaver_boy'], 2);
  expect(r.run(8, () => r.of('tell').length > 0)).toBe(true);
  const { tell } = r.of('tell')[0]; expect(r.run(2, () => r.fight.time > (tell.t0 + tell.strikeAt) / 2)).toBe(true);
  expect(tell.struck).toBe(false);
  return r;
}
const where = (r: Ring): number[] => [r.hero.pos, r.hero.vel, r.fight.foes[0].pos, r.fight.foes[0].vel].flatMap((v) => [v.x, v.y, v.z]).concat(r.fight.foes[0].facing, r.fighter.hp, r.of('tell')[0].tell.strikeAt);
/** on until that blow has landed: what it took, and every place on the way */
function lands(r: Ring): { took: number; way: number[][] } {
  const way: number[][] = [];
  for (let t = 0; t < 3 && !r.of('hurt').length; t += M.tick) { way.push(where(r)); r.tick(); }
  expect(r.of('hurt')).toHaveLength(1);
  return { took: r.of('hurt')[0].amount, way };
}

describe('the level changed while a blow is under way', () => {
  it('moves nobody, and the blow lands when and where it was going to', async () => {
    for (const [from, to] of CHANGES) {
      const still = await shown(from), changed = await shown(from), before = where(changed);
      changed.fight.ease = EASE[to];
      expect(where(changed), `${from} to ${to}, at once`).toEqual(before);
      expect(lands(changed).way, `${from} to ${to}, until it lands`).toEqual(lands(still).way);
    }
  });
  it('takes no more than it would have, and no more than the new level takes', async () => {
    const usual = Object.fromEntries(await Promise.all(IDS.map(async (id) => [id, lands(await shown(id)).took] as const)));
    expect(usual.easy).toBeLessThan(usual.normal); expect(usual.normal).toBeLessThan(usual.hard);
    for (const [from, to] of CHANGES) { const r = await shown(from); r.fight.ease = EASE[to]; expect(lands(r).took, `${from} to ${to}`).toBe(Math.min(usual[from], usual[to])); }
  });
  it('does not kill him who would have lived', async () => {
    const [easy, hard] = [lands(await shown('easy')).took, lands(await shown('hard')).took], r = await shown('easy');
    r.fighter.hp = easy + 1; r.fight.ease = EASE.hard; lands(r);
    expect([r.fighter.hp, r.fighter.down]).toEqual([1, false]);
    // (the broken one: taken by the level there is when it lands, the same blow was his death)
    expect(hard).toBeGreaterThan(easy + 1);
  });
  it('and the next blow is one of the new level', async () => {
    const r = await shown('easy'); r.fight.ease = EASE.hard; const first = lands(r).took;
    expect(r.run(20, () => { r.fighter.hp = r.fighter.maxHp; return r.of('hurt').length > 1; })).toBe(true);
    expect(r.of('hurt')[1].amount).toBeGreaterThan(first);
  });
});

it('a fall begun on easy is still saved, and the next one is not', async () => {
  const r = await ring({ level: 5 }), hero = Object.assign(r.hero, { easy: false });
  r.fight.ease = EASE.easy; expect(hero.easy).toBe(true);
  r.hero.teleport({ x: 0, y: 56, z: 0 }); r.tick(); expect(r.hero.grounded).toBe(false);
  r.fight.ease = EASE.hard; r.tick(); expect(hero.easy).toBe(true);
  expect(r.run(5, () => r.hero.grounded)).toBe(true); r.tick(); expect(hero.easy).toBe(false);
  r.fight.ease = EASE.easy; r.fight.ease = EASE.normal; expect(hero.easy).toBe(false);
});
