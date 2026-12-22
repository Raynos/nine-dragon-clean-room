import { describe, expect, it } from 'vitest';
import { Shape } from '../../src/look/parts/shape';
import { DARK_ROCK, DARK_STREET as D, darkGround, inDark } from '../../src/look/street/dark';
import { dress } from '../../src/look/street/dress';
import { streetLook } from '../../src/look/street/look';
import { faults, longOf, onSteps, onWay, turnOf } from '../../src/look/street/plan';

describe('the dark street behind the first gate', () => {
  it('goes down 16 m over 80, and a plan can be dressed from it', () => {
    expect(faults(D)).toEqual([]); expect(D.way[0]!.at[1]).toBe(84); expect(D.way.at(-1)!.at[1]).toBeCloseTo(68, 3); expect(darkGround(84)).toBeCloseTo(-16, 3);
    // every wall looks at the middle of the way
    for (const f of D.fronts) { const t = turnOf(f) * Math.PI / 180, m = [(f.left[0] + f.right[0]) / 2, (f.left[1] + f.right[1]) / 2] as const, near = Math.min(...Array.from({ length: 85 }, (_, d) => { const [x, , z] = inDark(0, d); return Math.hypot(m[0] + Math.sin(t) - x, m[1] + Math.cos(t) - z); })); expect(longOf(f)).toBeGreaterThan(2.9); expect(near, f.id).toBeLessThan(2.3); }
  });
  it('is dark: five lamps, and no window lit', () => { const { lamps, look, none } = streetLook(D); expect(lamps).toHaveLength(5); const panes = Object.values(look.shapes).flatMap((s) => s.panes); expect(panes.length).toBeGreaterThan(10); expect(panes.filter((p) => p.lit > 0)).toEqual([]); expect(none).toBeLessThan(6); });
  it('is closed all round: no way from its air to the open but through rock', () => {
    const inside = (x: number, y: number, z: number): boolean => DARK_ROCK.some((b) => { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw); return Math.abs(dx * c - dz * s) <= b.hx && Math.abs(dx * s + dz * c) <= b.hz && Math.abs(y - b.y) <= b.hy; });
    for (let d = 1.5; d < 83.5; d += .5) { const y = 84 + darkGround(d); for (const [u, up] of [[0, 10], [3, 10], [7, 2], [-7, 2], [7, 6], [-7, 6]] as const) { const [x, , z] = inDark(u, d); expect(inside(x, y + up, z), `${u} ${up} at ${d}`).toBe(true); } const [x, , z] = inDark(0, d); expect(inside(x, y + 2, z), `the way at ${d}`).toBe(false); }
  });
  it('hangs nothing low over steps', () => {
    const { pieces } = dress(D); let seen = 0;
    for (const q of pieces.flatMap((p) => p.hung)) if (q.ask.to) { seen++; if (onSteps(D.way, q.at[0], q.at[2])) expect(q.at[1] - onWay(D.way, q.at[0], q.at[2]).y).toBeGreaterThan(5.2); } expect(seen).toBeGreaterThan(2);
  });
  it('puts light out only where a street is dead', () => { const s = new Shape(), l = { at: [0, 0, 0], colour: [1, 1, 1], power: 1, reach: 1, kind: 'lamp' } as const; s.dead = true; s.lamp(l); expect(s.lamps).toHaveLength(0); s.dead = false; s.lamp(l); expect(s.lamps).toHaveLength(1); });
});
