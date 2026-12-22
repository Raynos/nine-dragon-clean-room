// People light hand lamps when their street loses its power (row L7): at least ten along it, one after another, and only then.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { FIRST, HANDS, Hands, USED, lightsAt } from '../../../src/look/light/hands';
import { Power } from '../../../src/look/light/power';
import { gorgeGround } from '../../../pages/light/grounds';

const at = gorgeGround().hands!, n = Math.min(HANDS, at.length), dt = 1 / 30;
/** burning lamps after each step of a time in the dark, then of a time with power again */
function run(dark: number, back: number): { burning: number[]; after: number[]; power: Power } {
  const power = new Power(null, []), hands = new Hands(new THREE.Scene(), at), count = (): number => power.now.slice(FIRST, FIRST + n).filter((v) => v > 0.3).length, burning = [count()], after: number[] = [];
  for (let t = dt; t <= dark; t += dt) { hands.tick(t, dt, power.now); burning.push(count()); }
  for (let t = 0; t <= back; t += dt) { hands.tick(0, dt, power.now); after.push(count()); }
  return { burning, after, power };
}

describe('hand lamps in a power cut', () => {
  it('stand at least ten along the street', () => { expect(n).toBeGreaterThanOrEqual(10); expect(Math.min(...at.map((p) => p[2]))).toBeLessThan(-40); });
  it('are out while there is power', () => { const power = new Power(null, []); expect([...power.now.slice(FIRST)].every((v) => v === 0)).toBe(true); new Hands(new THREE.Scene(), at).tick(0, dt, power.now); expect([...power.now.slice(FIRST)].every((v) => v === 0)).toBe(true); });
  it('are lit one after another, none at first and all when the eye is used to the dark', () => {
    const { burning } = run(USED + 1.5, 0); expect(burning[0]).toBe(0); expect(burning[Math.round(0.2 / dt)]).toBeLessThanOrEqual(1); expect(burning.at(-1)).toBe(n);
    const steps = burning.slice(1).map((v, i) => v - burning[i]); expect(Math.max(...steps)).toBeLessThanOrEqual(2);
    const when = Array.from({ length: n }, (_, i) => lightsAt(i, n)).sort((a, b) => a - b); for (let i = 1; i < n; i++) expect(when[i] - when[i - 1]).toBeLessThan(2);
  });
  it('are put out again when the power is back', () => { const { after } = run(USED + 1.5, 7); expect(after[0]).toBeGreaterThan(8); expect(after.at(-1)).toBe(0); });
});
