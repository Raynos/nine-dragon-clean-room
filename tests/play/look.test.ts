import { describe, expect, it } from 'vitest';
import { eyeOf, Floors, Look, type Eye, type Sight, type Tower } from '../../src/play/look';

const HOME = { x: 0, y: 1.6, z: 0 }, TICK = 1 / 60;
const toward = (at: { x: number; y: number; z: number }, off = 0): Eye => eyeOf(HOME, Math.atan2(-(at.x - HOME.x), -(at.z - HOME.z)) + off, Math.atan2(at.y - HOME.y, Math.hypot(at.x - HOME.x, at.z - HOME.z)));
const card: Sight = { id: 'card', at: { x: 3, y: 1.2, z: -6 }, r: 0.1 }, bowl: Sight = { id: 'bowl', at: { x: -2, y: 0.8, z: -4 }, r: 0.1 }, both = [card, bowl];
function gaze(l: Look, eye: Eye, secs: number, sights = both): string[] {
  const out: string[] = [];
  for (let n = 0; n < Math.round(secs / TICK); n++) { const id = l.tick(TICK, eye, sights); if (id) out.push(id); }
  return out;
}

describe('a full second', () => {
  it('counts what he looks at, once, and nothing else', () => {
    const l = new Look();
    expect(gaze(l, toward(card.at), 0.95)).toEqual([]);
    expect(l.share('card')).toBeCloseTo(0.95, 2); expect(l.share('bowl')).toBe(0);
    expect(gaze(l, toward(card.at), 3)).toEqual(['card']);
  });
  it('a glance away of a tenth of a second is a blink; more, and it begins again', () => {
    const l = new Look();
    gaze(l, toward(card.at), 0.6); gaze(l, toward(card.at, 1), 0.1);
    expect(gaze(l, toward(card.at), 0.5)).toEqual(['card']);
    const m = new Look();
    gaze(m, toward(card.at), 0.6); gaze(m, toward(card.at, 1), 0.3);
    expect(gaze(m, toward(card.at), 0.5)).toEqual([]);
  });
  it('not beside it, not too far away, and not through a wall', () => {
    expect(gaze(new Look(), toward(card.at, 0.2), 2)).toEqual([]);
    expect(gaze(new Look(), toward(card.at), 2, [{ ...card, far: 5 }])).toEqual([]);
    expect(gaze(new Look(() => false), toward(card.at), 2)).toEqual([]);
  });
});
describe('a tower counted down', () => {
  const tower: Tower = { x: 0, z: -400, low: -60, storey: 4, top: 61, meet: 40 };
  const at = (floor: number): Eye => toward({ x: 0, y: tower.low + (floor - 0.5) * tower.storey, z: tower.z });
  /** his eye goes from one floor to another, so many floors a second */
  function sweep(f: Floors, from: number, to: number, rate: number, on = true): number[] {
    const out: number[] = [], n = Math.round(Math.abs(to - from) / rate / TICK);
    for (let i = 0; i <= n; i++) { const t = f.tick(TICK, at(from + (to - from) * i / n), on); if (t) out.push(t); }
    return out;
  }
  it('each floor ticks as his eye passes it, and they meet at forty', () => {
    const f = new Floors(tower);
    expect(sweep(f, 61, 40, 6)).toEqual(Array.from({ length: 22 }, (_, i) => 61 - i));
    expect([f.done, f.his, f.hers, f.skipped]).toEqual([true, 40, 40, []]);
  });
  it('she is nearly twice as quick', () => {
    const f = new Floors(tower);
    sweep(f, 61, 51, 6);
    expect(f.his).toBe(51); expect(f.hers / (61 - 51)).toBeGreaterThan(1.7);
  });
  it('too fast, and it skips some; he looks up again and has them', () => {
    const f = new Floors(tower);
    sweep(f, 61, 58, 5); sweep(f, 58, 50, 30); sweep(f, 50, 49, 4);
    expect(f.skipped.length).toBeGreaterThan(3); expect(f.done).toBe(false);
    sweep(f, 50, 59, 5); expect(f.skipped).toEqual([]);
  });
  it('it begins at the highest light, only while he holds the button, and only at the tower', () => {
    const f = new Floors(tower);
    expect(sweep(f, 55, 45, 5)).toEqual([]);
    expect(sweep(f, 61, 45, 5, false)).toEqual([]);
    expect(f.at(toward({ x: 200, y: 100, z: -400 }))).toBe(null); expect(f.at(at(62.6))).toBe(null);
  });
});
