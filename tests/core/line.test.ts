import { expect, it } from 'vitest';
import { mbit } from '../../src/core/line';
const f = (responseStart: number, responseEnd: number, transferSize?: number) => ({ responseStart, responseEnd, transferSize });
it('goes by all the bytes that came between the first and the last of them, side by side or not', () => { expect(mbit([f(100, 500, 500_000), f(120, 500, 500_000)])).toBeCloseTo(20); });
it('says nothing against the line if a file was here already, or the browser does not tell', () => { expect(mbit([f(100, 500, 9000), f(1, 2, 0)])).toBe(Infinity); expect(mbit([f(100, 500), undefined])).toBe(Infinity); expect(mbit([])).toBe(Infinity); });
