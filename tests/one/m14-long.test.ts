// The long corridor of mission 14 (src/one/m14/long.ts), bent round the clinic tower: he can't catch the hound; whoever does nothing loses the trail to it; whoever shuts his
// hand round the blade has it after him, and it is beaten when it is out of the way, by his sword or over the edge.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import type { Fight } from '../../src/combat/fight';
import type { Foe } from '../../src/foes/foe';
import { open, type Bout } from '../../src/kit/bout';
import { Set4 } from '../../src/look/hall/build';
import { M } from '../../src/metrics';
import { Chase, LONG, MARKS, still, ways, WINDOWS } from '../../src/one/m14/long';
import { LEVEL, ofBend, onBend, PIECE, WHOLE } from '../../src/one/m14/where';

const scene = () => {
  const hero = { pos: onBend(LONG.start, 0) }, foe = { alive: true, gone: false, pos: { x: 0, y: 0, z: 0 }, wake() { /* awake */ } }, spawned: number[] = [];
  return { hero, foe, spawned, fight: { hero, spawn: (_k: string, _l: number, at: { x: number; y: number; z: number }) => { Object.assign(foe.pos, at); spawned.push(ofBend(at).s); return foe as unknown as Foe; }, remove() { foe.gone = true; } } as unknown as Fight };
};
/** he runs down the middle at `pace`, and holds the button from `cuts` seconds on */
const go = (o: { pace: number; cuts?: number; tries?: number; secs?: number }) => {
  const s = scene(), heard: string[] = [], run = new Chase(s.fight, { tries: o.tries, on: (e) => heard.push(e.type) }); let least = Infinity, t = 0, on: number = LONG.start;
  for (; t < (o.secs ?? 40) && (run.state === 'runs' || run.state === 'turns'); t += M.tick) { on = Math.min(WHOLE - 1, on + o.pace * M.tick); Object.assign(s.hero.pos, onBend(on, 0)); run.tick({ isHeld: () => o.cuts !== undefined && t >= o.cuts }); if (run.state === 'runs' && run.on < WHOLE - 2) least = Math.min(least, run.on - on); }
  return { ...s, run, heard, least, t };
};
describe('the long corridor', () => {
  it('is told along its bend and back', () => { for (let s = 0.5; s < WHOLE; s += 1.3) for (const x of [-1.5, 0, 4]) { const q = ofBend(onBend(s, x)); /* (out on the ledge two pieces lie apart at their corner, inside they overlap) */ expect(Math.abs(q.s - s)).toBeLessThan(x ? 1.1 : 1e-4); expect(Math.abs(q.x - x)).toBeLessThan(x ? 0.35 : 1e-4); } expect(WHOLE).toBeGreaterThan(74); });
  it('has the hound ahead of him however fast he runs', () => { for (const pace of [3, 6, 9]) expect(go({ pace }).least).toBeGreaterThan(LONG.ahead - 1); });
  it('loses the trail to it if he does nothing, and gives him longer each time', () => { const a = go({ pace: 5 }), b = go({ pace: 3, tries: 2 }); expect(a.run.state).toBe('lost'); expect(a.t).toBeGreaterThan(6); expect(b.t).toBeGreaterThan(a.t); });
  it('turns for his blood, and is beaten once it is gone', () => {
    const r = go({ pace: 5, cuts: 2 }); expect(r.run.state).toBe('comes'); expect(r.heard).toEqual(['cut', 'turns', 'comes']); expect(r.spawned).toHaveLength(1);
    r.run.tick({ isHeld: () => false }); expect(r.run.state).toBe('comes'); r.foe.pos.y = LEVEL - 5; r.run.tick({ isHeld: () => false }); expect(r.run.state).toBe('beaten');
  });
  it('comes after him through a window, on the real floor, and jumps at him there', async () => {
    const m = MARKS.start!, s = await open({ id: 'long', level: 14, yard: () => ({ solids: still(new Set4()), spawn: m.at, facing: m.facing }) } as unknown as Bout, 3), hand = new Hand(), look = { yaw: 0, pitch: 0 }, w = WINDOWS[2]!;
    const nav = ways(s.fight), run = new Chase(s.fight, { nav }); run.state = 'turns'; run.on = w + 9; Object.assign(run.hound.pos, onBend(run.on, 0)); let t = 0, out = false, leaps = 0, was: object | null = null; s.fight.shield = true; expect(nav.path(onBend(w + 9, 0), onBend(w, 4.5)), 'it finds a way out through a window').toBeTruthy();
    for (; t < 20 && leaps < 1; t += M.tick) {
      // (to the window, out, and along the ledge)
      const p = s.hero.pos, q = ofBend(p), to = q.x < 2.3 ? (Math.abs(q.s - w) > 0.3 && q.x < 1.5 ? onBend(w, 0) : onBend(w, 4.5)) : onBend(Math.max(3, q.s - 2), 4.6), x = to.x - p.x, z = to.z - p.z, l = Math.hypot(x, z) || 1; hand.move.x = x / l; hand.move.y = -z / l;
      hand.now += M.tick; s.fight.tick(hand, look); run.tick({ isHeld: () => false }); if (run.out) s.fight.shield = false; const f = run.foe; if (f && ofBend(f.pos).x > LONG.ledge[0]) out = true; if (f?.act && f.act !== was) { was = f.act; leaps++; }
    }
    expect(run.out).toBe(true); expect(out || leaps > 0).toBe(true); expect(leaps).toBeGreaterThan(0); run.stop(); expect(s.fight.foes).toHaveLength(0);
  }, 60_000);
  it('has a window near him wherever he cuts himself', () => { for (let s = 3; s < WHOLE - 3; s += 0.5) expect(Math.min(...WINDOWS.map((w) => Math.abs(w - s)))).toBeLessThan(PIECE / 2); });
});
