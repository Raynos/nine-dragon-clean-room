// The three calls the fight makes to whatever the bosses taught him, and that without it nothing is different.
import { expect, it } from 'vitest';
import type { MoveLayer } from '../../src/moves/layer';
import { ring } from '../combat/ring';

const layer = (o: Partial<MoveLayer> = {}): MoveLayer => ({ hands: (c) => c, after: () => {}, meets: () => false, may: () => true, ...o });
const struck = async (l: MoveLayer | null) => {
  const r = await ring({ level: 6 }); r.fight.moves = l;
  r.face(['cleaver_boy'], 2);
  r.run(8, () => r.of('hurt').length > 0);
  return r;
};
it('a blow asks it first, and one that it deals with does nothing', async () => {
  const asked: boolean[] = [];
  expect((await struck(layer())).of('hurt')).toHaveLength(1);
  expect((await struck(layer({ meets: (t, _m, _d, heavy) => { asked.push(heavy === !!t.attack.heavy); return true; } }))).of('hurt')).toHaveLength(0);
  expect(asked.length).toBeGreaterThan(0); expect(asked).not.toContain(false);
});
it('it has the buttons before the fighter does, and is told when he has moved', async () => {
  for (const [take, swings] of [[true, 0], [false, 1]] as const) {
    const r = await ring({ level: 6 }); let after = 0;
    r.fight.moves = layer({ hands: (c) => { if (take) c.consume('attack', 1); return c; }, after: () => { after++; } });
    r.hand.tap('attack'); r.run(0.2);
    expect(r.of('swing')).toHaveLength(swings);
    expect(after).toBe(12);
  }
});
it('no blow falls out of the air until it says so', async () => {
  for (const [l, falls] of [[null, true], [layer(), true], [layer({ may: () => false }), false]] as const) {
    const r = await ring({ level: 6 }); r.fight.moves = l;
    r.hero.teleport({ x: 0, y: 56, z: 0 }); r.run(0.1); r.hand.tap('attack'); r.run(0.1);
    expect(r.fighter.plunge !== null).toBe(falls);
  }
});
