import { expect, test } from 'vitest';
import { Breath, EVERY, onClick, swell } from '../../src/kit/breath';
import { HUSH } from '../../src/kit/hush';

test('street, ward and fight breathe by one number', () => { expect(EVERY).toBe(HUSH.every); expect(swell(0)).toBe(1); expect(swell(EVERY / 2)).toBeCloseTo(0); expect(onClick(0)).toBe(true); expect(onClick(EVERY / 2)).toBe(false); });
test('it clicks once a breath, however long a frame is', () => { for (const dt of [1 / 144, 1 / 60, 0.1]) { const b = new Breath(); let n = 0; for (let t = 0; t < EVERY * 10; t += dt) n += b.tick(dt) ? 1 : 0; expect(n).toBe(10); } });
test('nothing flashes: slower than one swell a second, and no step in it', () => { expect(EVERY).toBeGreaterThan(1); for (let t = 0; t < EVERY; t += 1 / 60) expect(Math.abs(swell(t + 1 / 60) - swell(t))).toBeLessThan(0.03); });
