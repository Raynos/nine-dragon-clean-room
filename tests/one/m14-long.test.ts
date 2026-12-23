// The long corridor of mission 14 (src/one/m14/long.ts): he can't catch the hound; whoever does nothing loses the trail to it; whoever shuts his hand round the
// blade has it after him, and it is beaten when it is out of the way, by his sword or over the edge.
import { describe, expect, it } from 'vitest';
import type { Fight } from '../../src/combat/fight';
import type { Foe } from '../../src/foes/foe';
import { M } from '../../src/metrics';
import { Chase, LONG, WINDOWS } from '../../src/one/m14/long';

const scene = () => {
  const hero = { pos: { x: 0, y: 0, z: 3.6 } }, foe = { alive: true, gone: false, pos: { x: 0, y: 0, z: 0 }, wake() { /* awake */ } }, spawned: number[] = [];
  return { hero, foe, spawned, fight: { hero, spawn: (_k: string, _l: number, at: { z: number }) => { foe.pos.z = at.z; spawned.push(at.z); return foe as unknown as Foe; }, remove() { foe.gone = true; } } as unknown as Fight };
};
/** he runs down the middle at `pace`, and holds the button from `cuts` seconds on */
const go = (o: { pace: number; cuts?: number; tries?: number; secs?: number }) => {
  const s = scene(), heard: string[] = [], run = new Chase(s.fight, { tries: o.tries, on: (e) => heard.push(e.type) }); let least = Infinity, t = 0;
  for (; t < (o.secs ?? 30) && (run.state === 'runs' || run.state === 'turns'); t += M.tick) { s.hero.pos.z = Math.max(LONG.far + 1, s.hero.pos.z - o.pace * M.tick); run.tick({ isHeld: () => o.cuts !== undefined && t >= o.cuts }); if (run.state === 'runs') least = Math.min(least, s.hero.pos.z - run.hound.pos.z); }
  return { ...s, run, heard, least, t };
};
describe('the long corridor', () => {
  it('has the hound ahead of him however fast he runs', () => { for (const pace of [3, 6, 9]) expect(go({ pace }).least).toBeGreaterThan(LONG.ahead - 1); });
  it('loses the trail to it if he does nothing, and gives him longer each time', () => { const a = go({ pace: 5 }), b = go({ pace: 3, tries: 2 }); expect(a.run.state).toBe('lost'); expect(a.t).toBeGreaterThan(6); expect(b.t).toBeGreaterThan(a.t); });
  it('turns for his blood, and is beaten once it is gone', () => {
    const r = go({ pace: 5, cuts: 2 }); expect(r.run.state).toBe('comes'); expect(r.heard).toEqual(['cut', 'turns', 'comes']); expect(r.spawned).toHaveLength(1);
    r.run.tick({ isHeld: () => false }); expect(r.run.state).toBe('comes'); r.foe.pos.y = -5; r.run.tick({ isHeld: () => false }); expect(r.run.state).toBe('beaten');
  });
  it('has a window near him wherever he cuts himself', () => { for (let z = 3; z > LONG.far + 3; z -= 0.5) expect(Math.min(...WINDOWS.map((w) => Math.abs(w - z)))).toBeLessThan(LONG.every); });
});
