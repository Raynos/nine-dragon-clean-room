// Advice never lies over the button he needs (pages/one/over-advice.ts)
import { expect, it } from 'vitest';
import { overAdvice } from '../../pages/one/over-advice';

const advice = { press: 'walk', text: 'Keep behind the stone' } as const, button = { press: 'parry', text: 'Parry' } as const;
it('gives way to what he can press', () => { expect(overAdvice(advice, {})).toBeNull(); });
it('and stays where there is nothing to press', () => { expect(overAdvice(advice, null)).toBe(advice); expect(overAdvice(advice, { mute: true })).toBe(advice); });
it('a prompt that is a button itself goes first, as before', () => { expect(overAdvice(button, {})).toBe(button); expect(overAdvice(null, {})).toBeNull(); });
