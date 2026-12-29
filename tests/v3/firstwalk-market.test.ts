// The original edge sweep found sixteen ordinary jumps from the square that killed a player.
// Drop through those lines with the actual opening, load the same soft floors as the game, then walk out.
import { expect, test } from 'vitest';
import { load } from '../../src/districts/dragon-gate/look';
import { openingStops } from '../../src/districts/dragon-gate/opening';
import { Catches } from '../../src/move/catches';
import { box, Hands, yard } from '../move/hands';

test('a fall from all four sides is caught without damage, and the iron stair is open from the net', async () => {
  const { ground } = await load(), place = await yard([box(1, 225.5, 114, 32, .5, 32), ...openingStops()]);
  const catches = new Catches(place.phys, { softs: ground?.softs });
  for (const [x, z] of [[6.5, 116.1], [-1.1, 112.5], [3.1, 109], [3.1, 117], [-1.5, 116.1], [-1.1, 118.5], [-4.5, 114.2], [8.8, 109.2]] as const) {
    const hand = new Hands(place, { x, y: 251.45, z }, catches);
    hand.run(2.4);
    const p = hand.hero.pos;
    expect([hand.hero.vital.hp, hand.hero.grounded, hand.seen.some(e => e.type === 'land' && e.on === 'net')], JSON.stringify({ x, z, p })).toEqual([100, true, true]);
    // Through the open end of the right-hand landing, and up the stair to the first gallery.
    for (const [a, b] of [[7.35, 119.15], [7.35, 121.45], [-6.65, 121.45]] as const) {
      expect(hand.run(4, () => {
        const d = Math.hypot(a - p.x, b - p.z);
        if (d < .22) return true;
        hand.stick((a - p.x) / d, (b - p.z) / d);
        return false;
      }), JSON.stringify({ x, z, a, b, p })).toBe(true);
    }
    expect(p.y).toBeCloseTo(237.1, 0);
    hand.remove();
  }
});
