// "Hold" costs breath, and one hold stops one blow: the sign knows when it would ask for what he can't do.
import { expect, it } from 'vitest';
import type { Fight } from '../../src/combat/fight';
import type { Attack } from '../../src/foes/data';
import { breathless, holdsOnce } from '../../src/mmo/hud/target';
import { STOP } from '../../src/moves/arts/stop';
import { Moves } from '../../src/moves/moves';

const heavy = { heavy: true, strike: 'arc' } as Attack, plain = { strike: 'arc' } as Attack, has = (stamina: number): Fight => ({ hero: { stamina }, moves: null }) as unknown as Fight;
it('is short of breath just where the Stop refuses the blow, and only for a hold', () => {
  expect(breathless(has(STOP.heavy), 'hold', heavy)).toBe(false); expect(breathless(has(STOP.heavy - 1), 'hold', heavy)).toBe(true);
  expect(breathless(has(STOP.heavy - 1), 'hold', plain)).toBe(false); expect(breathless(has(0), 'parry', plain)).toBe(false);
});
it('has to press again after each blow until he can keep it up, also where he is kept on his spot', () => {
  const knows = (...ids: string[]): Moves => Object.assign(Object.create(Moves.prototype) as Moves, { knows: { does: (id: string) => ids.includes(id) } }), on = (moves: unknown): Fight => ({ moves }) as unknown as Fight;
  expect(holdsOnce(on(knows('stop')))).toBe(true); expect(holdsOnce(on(knows('stop', 'draw')))).toBe(false); expect(holdsOnce(on({ fences: knows('stop', 'draw') }))).toBe(false);
});
