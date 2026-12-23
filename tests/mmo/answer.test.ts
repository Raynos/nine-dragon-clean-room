// The sign over the head of whoever strikes says one thing to do, and it has to be true: what is heavy cannot be parried, what is low is jumped.
import { expect, it } from 'vitest';
import type { Fight } from '../../src/combat/fight';
import type { Attack } from '../../src/foes/data';
import type { Foe } from '../../src/foes/foe';
import { answer } from '../../src/mmo/hud/target';

const man = { kind: {} } as unknown as Foe, plain = { moves: null } as unknown as Fight, stroke = (a: Partial<Attack>): Attack => ({ name: 'Third cut', strike: 'swing', ...a }) as Attack, says = (a: Partial<Attack>, fight = plain): string | undefined => answer(fight, stroke(a), man)?.[0];
it('tells parry, dodge, jump and get clear apart', () => {
  expect(says({})).toBe('parry'); expect(says({ heavy: true })).toBe('dodge'); expect(says({ low: true })).toBe('jump'); expect(says({ low: true, heavy: true })).toBe('jump');
  expect(says({ heavy: true, strike: 'ring' })).toBe('clear'); expect(says({ strike: 'shot' })).toBe('parry'); expect(says({ strike: 'shot', heavy: true })).toBe('dodge');
});
it('knows the stroke that has an answer of its own', () => { expect(answer(plain, stroke({ id: 'ram' }), man)).toEqual(['dodge', 'Slide']); });
it('gives no sign for what is no blow', () => { expect(says({ strike: 'call' })).toBeUndefined(); expect(says({ strike: 'smoke' })).toBeUndefined(); });
it("says only the stroke's name where a scene has rules of its own", () => { expect(answer({ moves: {} } as unknown as Fight, stroke({}), man)).toEqual(['watch', 'Third cut']); });
