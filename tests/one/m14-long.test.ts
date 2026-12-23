// The long corridor of mission 14 (src/one/m14/long.ts): he can't catch the hound; whoever does nothing loses the trail to it; whoever shuts his hand round the
// blade has it after him, and it is beaten when it is out of the way, by his sword or over the edge.
import { describe, expect, it } from 'vitest';
import type { Fight } from '../../src/combat/fight';
import type { Foe } from '../../src/foes/foe';
import { M } from '../../src/metrics';
import { Hand } from '../../src/combat/bot';
import { open, type Bout } from '../../src/kit/bout';
import { Chase, long, LONG, WINDOWS } from '../../src/one/m14/long';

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
  it('comes after him through a window, on the real floor, and jumps at him there', async () => {
    const parts = await long({ gone: 0, speed: 0, to: 0 }), s = await open({ id: 'long', level: 14, yard: () => ({ solids: parts.ground.solids, spawn: { x: 0, y: 0.02, z: -6 }, facing: Math.PI }) } as unknown as Bout, 3), hand = new Hand(), look = { yaw: 0, pitch: 0 };
    const run = new Chase(s.fight); run.state = 'turns'; run.hound.pos.z = -17; let t = 0, out = false, leaps = 0, was: object | null = null; s.fight.shield = true;
    for (; t < 14 && leaps < 1; t += M.tick) {
      // (to the window at -8, out, and along the ledge)
      const p = s.hero.pos, to = p.x < 2.3 ? (Math.abs(p.z + 8) > 0.3 && p.x < 1.5 ? { x: 0, z: -8 } : { x: 4.5, z: -8 }) : { x: 4.6, z: Math.max(-40, p.z - 2) }, x = to.x - p.x, z = to.z - p.z, l = Math.hypot(x, z) || 1; hand.move.x = x / l; hand.move.y = -z / l;
      hand.now += M.tick; s.fight.tick(hand, look); run.tick({ isHeld: () => false }); if (run.out) s.fight.shield = false; const f = run.foe; if (f && f.pos.x > LONG.ledge[0]) out = true; if (f?.act && f.act !== was) { was = f.act; leaps++; }
    }
    expect(run.out).toBe(true); expect(out || leaps > 0).toBe(true); expect(leaps).toBeGreaterThan(0); run.stop(); expect(s.fight.foes).toHaveLength(0);
  }, 60_000);
  it('has a window near him wherever he cuts himself', () => { for (let z = 3; z > LONG.far + 3; z -= 0.5) expect(Math.min(...WINDOWS.map((w) => Math.abs(w - z)))).toBeLessThan(LONG.every); });
});
