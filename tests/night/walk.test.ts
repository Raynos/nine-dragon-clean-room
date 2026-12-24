import { describe, expect, it } from 'vitest';
import { PILLARS, ROOM } from '../../src/look/market/hall';
import { HALL } from '../../src/kit/wreck-hall';
import { GAP, HERE } from '../../src/night/dress';
import { COUNTER, WARES } from '../../src/night/hall';
import { GROUND } from '../../src/night/ground';
import { HEARTHS } from '../../src/night/loud';
import { WAYS } from '../../src/night/people';
import { SPOTS } from '../../src/night/spots';
import { Walker } from '../../src/night/walk';

/** what stands on the floor, as boxes: middle and half sizes */
const THINGS = [
  ...HALL.stalls.filter((_, i) => i + 1 !== GAP).map((s) => ({ id: s.id, x: s.at.x, z: s.at.z, hx: s.hx, hz: s.hz })), ...PILLARS.map(([x, z], i) => ({ id: `pillar ${i}`, x, z, hx: 0.63, hz: 0.63 })),
  { id: 'fruit counter', ...COUNTER }, { id: 'crates', ...WARES }, { id: 'shops west', x: 0.25, z: 10, hx: 2.35, hz: 3.1 }, { id: 'shops east', x: 9.5, z: 10, hx: 3.1, hz: 3.1 }, ...HERE.filter((s) => !s.small && s.at[1] === 0).map((s) => ({ id: s.name as string, x: s.at[0], z: s.at[2], hx: 0.4, hz: 0.3 })),
];
const inside = (x: number, z: number, by = 0): string | null => THINGS.find((b) => Math.abs(x - b.x) < b.hx + by && Math.abs(z - b.z) < b.hz + by)?.id ?? null;
const hall = (x: number, z: number): boolean => (x > ROOM.x0 && x < ROOM.x1 && z > ROOM.z0 && z < ROOM.z1) || (Math.abs(z) < 1.7 && x < 0 && x > -15.9) || (Math.abs(z - 10) < 1.7 && x > -13.9 && x < 22.9);

describe('the people who go through the night market', () => {
  it('has every spot with a name on free floor', () => { for (const [name, { at }] of Object.entries(SPOTS)) { expect(inside(at.x, at.z, 0.3), name).toBeNull(); /* (the five kitchens stand on the great floor outside: loud.test.ts looks at theirs) */ if (!HEARTHS.some(({ id }) => name === id || name === `${id}-keeper`)) expect(hall(at.x, at.z), name).toBe(true); } });
  it('has a spot for each thing that is hidden here, and for each view', () => { const { finds } = GROUND; for (const { id } of finds!.hidden) expect(SPOTS[`find ${id}`], id).toBeDefined(); for (const { id } of finds!.views) expect(SPOTS[`view ${id}`], id).toBeDefined(); });
  it('has no way that leads through a stall, a pillar or a wall', () => {
    const faults: string[] = []; for (const [i, { stops, ring }] of WAYS.entries()) for (let k = 0; k < stops.length - (ring ? 0 : 1); k++) { const a = stops[k], b = stops[(k + 1) % stops.length]; for (let t = 0; t <= 1; t += 0.02) { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, hit = inside(x, z, 0.15) ?? (hall(x, z) ? null : 'wall'); if (hit) { faults.push(`way ${i}, leg ${k}: ${hit} at ${x.toFixed(1)} ${z.toFixed(1)}`); break; } } }
    expect(faults).toEqual([]);
  });
  it('leaves no gap beside the way back through the market that looks like one and holds him', () => {
    // (mission 19, "lights out": from where he comes in to the switch he ran at 0.65 m between two stalls and stood there for 200 s)
    const row = THINGS.filter((b) => Math.abs(b.z - 2.3) < 0.1 && b.x > -2 && b.x < 9).sort((a, b) => a.x - b.x), gaps = row.slice(1).map((b, i) => b.x - b.hx - row[i]!.x - row[i]!.hx); expect(row.length).toBeGreaterThan(3);
    for (const g of gaps) expect(g < 0.3 || g > 1.4, gaps.map((x) => x.toFixed(2)).join()).toBe(true);
  });
  it('leaves the way to the errand free, for him and for the lens behind him', () => {
    const { x, z } = SPOTS.errand.at, near = (a: number, b: number): boolean => Math.abs(a - x) < 0.8 && b < z && b > z - 2.5, faults: string[] = [];
    for (const [i, { stops }] of WAYS.entries()) for (let k = 0; k < stops.length - 1; k++) for (let t = 0; t <= 1; t += 0.02) if (near(stops[k][0] + (stops[k + 1][0] - stops[k][0]) * t, stops[k][1] + (stops[k + 1][1] - stops[k][1]) * t)) { faults.push(`${i}.${k}`); break; }
    expect(faults).toEqual([]);
  });
  it('keeps whoever goes there out of the picture between the lens and him', () => {
    const all = WAYS.map((w, i) => new Walker(w, 1210 + i * 17)), him = { x: 4, z: -0.6 }, lens = [1.2, 2.1, 3].map((d) => ({ x: him.x + d, z: him.z })); let near = 0, plain = 0; const other = WAYS.map((w, i) => new Walker(w, 1210 + i * 17));
    const stands = (w: Walker): boolean => Math.abs(w.z - him.z) < 0.6 && w.x > him.x + 0.9 && w.x < him.x + 3.2;
    for (let t = 0; t < 180 * 60; t++) { for (const w of all) { w.tick(1 / 60, all, him, lens); if (stands(w)) near++; } for (const w of other) { w.tick(1 / 60, other, him); if (stands(w)) plain++; } }
    expect(plain).toBeGreaterThan(0); expect(near).toBeLessThan(plain * 0.35);
  });
  it('lets them all come round in five minutes, past each other and past him in the aisle', () => {
    const all = WAYS.map((w, i) => new Walker(w, 1210 + i * 17)), him = { x: 1, z: -0.6 }, gone = all.map(() => 0); let worst = 0;
    for (let t = 0; t < 300 * 60; t++) { all.forEach((w, i) => { w.tick(1 / 60, all, him); gone[i] += Math.hypot(w.vx, w.vz) / 60; if (inside(w.x, w.z)) worst++; expect(Number.isFinite(w.x + w.z)).toBe(true); }); }
    expect(Math.min(...gone)).toBeGreaterThan(60); expect(worst / (300 * 60 * all.length)).toBeLessThan(0.01);
  });
});
