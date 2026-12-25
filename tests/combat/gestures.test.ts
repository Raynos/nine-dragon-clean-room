import { expect, it } from 'vitest';
import { Kit } from '../../src/combat/kit';
import { MOST, TechniqueGesture, thumbLayout } from '../../src/ui/thumbs';
import { ring } from './ring';

it('keeps four slide targets in reach and within the safe area for either hand', () => {
  for (const [w, h, top, side, bottom] of [[320, 568, 0, 0, 0], [402, 874, 59, 0, 34], [874, 402, 0, 59, 21], [667, 331, 0, 59, 0]]) {
    for (const left of [true, false]) {
      const l = thumbLayout(w, h, { top, bottom, left: side, right: side }, left), b = l.buttons.holster;
      const hand = new TechniqueGesture(4, l, b.x, b.y, 0);
      expect(hand.open(110)).toBe(false);
      expect(hand.open(230)).toBe(true);
      expect(hand.selected).toBe(-1);
      for (const [i, d] of hand.discs.entries()) {
        expect(d.x - d.r).toBeGreaterThanOrEqual(side);
        expect(d.x + d.r).toBeLessThanOrEqual(w - side);
        expect(d.y - d.r).toBeGreaterThanOrEqual(top);
        expect(d.y + d.r).toBeLessThanOrEqual(h - bottom);
        for (const c of hand.discs) if (c !== d) expect(Math.hypot(c.x - d.x, c.y - d.y)).toBeGreaterThan(c.r + d.r);
        hand.move(d.x, d.y);
        expect(hand.open(60)).toBe(true);
        expect(hand.selected).toBe(i);
        hand.move(b.x, b.y);
        expect(hand.selected).toBe(-1);
      }
    }
  }
});

it('offers the same techniques from either weapon with no more than seven controls', async () => {
  const r = await ring(), kit = new Kit(r.fight);
  for (let level = 1; level <= 6; level++) {
    r.fighter.grow(level, 1);
    const melee = kit.now();
    expect(melee.shown.length).toBeLessThanOrEqual(MOST);
    expect(melee.skills).toHaveLength(Math.min(level - 1, 4));
    if (level === 1) continue;
    r.hand.tap('holster'); r.tick();
    const ranged = kit.now();
    expect(ranged.shown.length).toBeLessThanOrEqual(MOST);
    expect(ranged.skills).toEqual(melee.skills);
    r.hand.tap('holster'); r.tick();
  }
});

it('has a disc for his skills where he draws no bow, too: in the city nobody could use one by thumb', async () => {
  const r = await ring(), kit = new Kit(r.fight, true); r.fighter.grow(1, 1); expect(kit.now().shown).not.toContain('holster'); expect(kit.now().arts).toBeUndefined();
  for (let level = 2; level <= 6; level++) { r.fighter.grow(level, 1); const now = kit.now(); expect(now.shown).toContain('holster'); expect(now.arts).toBe(true); expect(now.skills).toHaveLength(Math.min(level - 1, 4)); expect(now.shown.length).toBeLessThanOrEqual(MOST); }
});
