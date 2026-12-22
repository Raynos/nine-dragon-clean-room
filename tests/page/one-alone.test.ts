// The second net under a fight of mission 1 (pages/one/alone.ts)
import { describe, expect, it } from 'vitest';
import { alone, ALONE } from '../../pages/one/alone';

const man = (x: number, y: number, z: number, alive = true) => ({ pos: { x, y, z }, alive }), ROOF = [man(0, 2.9, -3), man(1, 2.9, 4)];
/** s until it says so, or null after a minute */
const after = (level: boolean, him: { x: number; y: number; z: number }, men: Parameters<ReturnType<typeof alone>>[2]): number | null => { const net = alone(level); for (let t = 0.1; t < 60; t += 0.1) if (net(0.1, him, men)) return t; return null; };

describe('nobody is left for him to fight', () => {
  // (the checker's play of 22 December: he fell off in `five`, and stood in the empty cabin for three minutes)
  it('in the cabin under the fight: the beat begins again', () => { expect(after(true, { x: 0, y: 0, z: 0 }, ROOF)).toBeCloseTo(ALONE, 0); });
  it('30 m away from it too', () => { expect(after(false, { x: 0, y: 0, z: 40 }, [man(0, 0, 0)])).toBeCloseTo(ALONE, 0); });
  it('not while a man is with him, nor when none is left', () => { expect(after(true, { x: 0, y: 2.9, z: 0 }, ROOF)).toBeNull(); expect(after(true, { x: 0, y: 0, z: 0 }, [man(0, 2.9, 0, false)])).toBeNull(); expect(after(true, { x: 0, y: 0, z: 0 }, [])).toBeNull(); });
  it('counts anew when somebody was near', () => { const net = alone(true), roof = { x: 0, y: 2.9, z: 0 }, cabin = { x: 0, y: 0, z: 0 }; for (let t = 0; t < ALONE - 1; t += 0.1) expect(net(0.1, cabin, ROOF)).toBe(false); net(0.1, roof, ROOF); for (let t = 0; t < ALONE - 1; t += 0.1) expect(net(0.1, cabin, ROOF)).toBe(false); });
});
