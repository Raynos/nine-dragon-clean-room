// The light grids (row L5), without a renderer. Each check has a broken twin that must fail it.
import { describe, expect, it } from 'vitest';
import { Baker, LAMP, type Baked, type Block, type Sun } from '../../../src/look/light/bake';
import { Boxes, upright } from '../../../src/look/light/boxes';

const NIGHT: Sun = { dir: [0, -1, 0], colour: [0, 0, 0] }, ON = new Float32Array([1, 1, 1, 1]);
const block: Block = { cell: 1.5, nx: 24, ny: 24, nz: 24 };
const lamp = (x: number, y: number, z: number, power = 20, reach = 10, circuit = 0): number[] => [x, y, z, reach, power, power, power, circuit];
const baker = (solids: Parameters<typeof upright>[0], b = block, outer?: Baker): Baker => new Baker(b, new Boxes(upright(solids)), new Map(), outer);
const at = (b: Baker, x: number, y: number, z: number): number => { const { cell: c, nx, ny } = b.block; return ((Math.floor(z / c) - b.low[2]) * ny + Math.floor(y / c) - b.low[1]) * nx + Math.floor(x / c) - b.low[0]; };
const floor = (y: number, half = 0.15) => ({ x: 0, y, z: 0, hx: 40, hy: half, hz: 40 });

describe('a box turned in the plan', () => {
  // a house 20 m long and 2 m deep, turned by a quarter: it stands along z, so (0.3, 8.3) is in it and (8.3, 0.3) is open street
  const house = { x: 0, y: 0, z: 0, hx: 10, hy: 5, hz: 1, yaw: Math.PI / 2 };
  it('stands turned for the light, whether it says so by yaw or by rot', () => {
    const hit = (list: Parameters<typeof upright>[0], x: number, z: number): boolean => { const b = upright(list); for (let i = 0; i < b.length; i += 6) if (x > b[i]! && x < b[i + 3]! && z > b[i + 2]! && z < b[i + 5]!) return true; return false; };
    const { yaw, ...plain } = house, rot = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
    for (const h of [house, { ...plain, rot }]) { expect(hit([h], 0.3, 8.3)).toBe(true); expect(hit([h], 8.3, 0.3)).toBe(false); }
    // (the broken twin: the same house with its turn forgotten, as it was until 22 December)
    expect(hit([plain], 8.3, 0.3)).toBe(true);
  });
  it('has no gaps at a quarter turn', () => {
    const b = upright([house]); expect(b.length).toBe(6); let gaps = 0; for (let z = -9.95; z < 10; z += 0.1) { let on = false; for (let i = 0; i < b.length; i += 6) if (z >= b[i + 2]! - 1e-6 && z <= b[i + 5]! + 1e-6 && 0.31 > b[i]! && 0.31 < b[i + 3]!) on = true; if (!on) gaps++; }
    expect(gaps).toBe(0);
  });
  it('leans the way three.js turns it', () => {
    const at = 0.6, far = [9.5 * Math.cos(at) + 0.5 * Math.sin(at), 0.5 * Math.cos(at) - 9.5 * Math.sin(at)], hit = (b: Float32Array | number[], x: number, z: number): boolean => { for (let i = 0; i < b.length; i += 6) if (x > b[i]! && x < b[i + 3]! && z > b[i + 2]! && z < b[i + 5]!) return true; return false; };
    const b = upright([{ ...house, yaw: at }]); expect(hit(b, far[0]!, far[1]!)).toBe(true); expect(hit(b, far[0]!, -far[1]!)).toBe(false);
  });
});

describe('lamp light', () => {
  const lit = (thick: number | null): number => {
    // (the floor sits in the middle of a cell, where a coarse grid leaks most)
    const b = baker(thick === null ? [] : [floor(0.75, thick)]); b.bake([-12, -12, -12], Float32Array.from(lamp(0, 0.2, 0)), ON, NIGHT);
    return b.lit[at(b, 0.7, 3, 0.7) * 3];
  };
  it('does not come through a floor 0.3 m thick', () => {
    expect(lit(null)).toBeGreaterThan(1);
    expect(lit(0.15)).toBeLessThan(0.02 * lit(null));
  });
  it('goes out with its circuit', () => {
    const b = baker([]), l = Float32Array.from([...lamp(0, 0.2, 0, 20, 10, 2)]), v = (p: number[]) => { b.bake([-12, -12, -12], l, Float32Array.from(p), NIGHT); return b.lit[at(b, 0.7, 3, 0.7) * 3]; };
    expect(v([1, 1, 1])).toBeGreaterThan(1); expect(v([1, 1, 0])).toBe(0);
  });
  it('comes back off a wall that faces it, and not off one behind a wall', () => {
    const wall = { x: 6, y: 0, z: 0, hx: 0.3, hy: 20, hz: 20 }, near = baker([wall]), none = baker([]), l = Float32Array.from(lamp(2, 0.3, 0.3));
    near.bake([-12, -12, -12], l, ON, NIGHT); none.bake([-12, -12, -12], l, ON, NIGHT);
    expect(near.back[at(near, 1, 1, 1) * 3]).toBeGreaterThan(0.01); expect(none.back[at(none, 1, 1, 1) * 3]).toBe(0);
    expect(near.back[at(near, 10, 1, 1) * 3]).toBeLessThan(0.1 * near.back[at(near, 1, 1, 1) * 3]);
  });
});

describe('the sky', () => {
  const canyon = (deep: number) => [{ x: -14, y: 0, z: 0, hx: 10, hy: deep, hz: 60 }, { x: 14, y: 0, z: 0, hx: 10, hy: deep, hz: 60 }];
  it('falls with depth between two walls', () => {
    const b = baker(canyon(30)); b.bake([-12, 4, -12], new Float32Array(0), ON, NIGHT);
    const s = [39, 24, 18, 8].map((y) => b.sky[at(b, 0, y, 0)]);
    expect(s[0]).toBeGreaterThan(0.75); expect(s[1]).toBeLessThan(0.7); expect(s[2]).toBeLessThan(s[1]); expect(s[3]).toBeLessThan(0.3);
  });
  it('is not seen under a roof, and rain does not fall there', () => {
    const b = baker([floor(12)]), none = baker([]); for (const q of [b, none]) q.bake([-12, -4, -12], new Float32Array(0), ON, NIGHT);
    expect(b.zenith[at(b, 0, 5, 0)]).toBeLessThan(0.02); expect(none.zenith[at(none, 0, 5, 0)]).toBeGreaterThan(0.95);
    expect(b.sky[at(b, 0, 5, 0)]).toBeLessThan(0.4 * none.sky[at(none, 0, 5, 0)]);
  });
  it('is sunny in the sun and not behind a wall', () => {
    const b = baker([{ x: 0, y: 0, z: 0, hx: 0.5, hy: 40, hz: 40 }]); b.bake([-12, -4, -12], new Float32Array(0), ON, { dir: [0.8, 0.6, 0], colour: [3, 3, 3] });
    expect(b.sun[at(b, 8, 5, 0)]).toBeGreaterThan(0.95); expect(b.sun[at(b, -5, 5, 0)]).toBeLessThan(0.05);
    expect(b.back[at(b, 5, 5, 0) * 3]).toBeGreaterThan(0.02);
  });
});

describe('moving', () => {
  const same = (a: Baked, b: Baked, [x, y, z]: number[]): number => { const { nx, ny, nz } = block, m = (v: number, n: number) => ((v % n) + n) % n, o = ((m(z, nz) * ny + m(y, ny)) * nx + m(x, nx)) * 4; let d = 0; for (let q = 0; q < 3; q++) d = Math.max(d, Math.abs(a.lamps[o + q] - b.lamps[o + q])); return d; };
  it('leaves what stays inside exactly as it was', () => {
    const b = baker([floor(0.75)]), l = Float32Array.from([...lamp(3, 4, 2), ...lamp(-6, 3, -5)]), one = b.bake([-12, -12, -12], l, ON, NIGHT), two = b.bake([-6, -12, -9], l, ON, NIGHT);
    let worst = 0; for (let x = -6; x < 12; x++) for (let y = -12; y < 12; y++) for (let z = -9; z < 12; z++) worst = Math.max(worst, same(one, two, [x, y, z]));
    expect(worst).toBe(0);
    // broken on purpose: read as if the block had not moved with the world
    expect(same(one, { ...two, lamps: two.lamps.map((_, i) => two.lamps[(i + 4) % two.lamps.length]) as Baked['lamps'] }, [2, 2, 1])).toBeGreaterThan(0);
  });
  it('starts a small block from the large one round it', () => {
    const walls = [{ x: -40, y: 0, z: 0, hx: 30, hy: 60, hz: 90 }, { x: 40, y: 0, z: 0, hx: 30, hy: 60, hz: 90 }], big = baker(walls, { cell: 5.4, nx: 40, ny: 30, nz: 40 });
    big.bake([-20, -15, -20], new Float32Array(0), ON, NIGHT);
    const inner = baker(walls, block, big), alone = baker(walls); for (const q of [inner, alone]) q.bake([-12, -12, -12], new Float32Array(0), ON, NIGHT);
    const deep = inner.sky[at(inner, 0, 0, 0)], coarse = big.sky[at(big, 0, 0, 0)];
    expect(Math.abs(deep - coarse)).toBeLessThan(0.08); expect(alone.sky[at(alone, 0, 0, 0)]).toBeGreaterThan(deep + 0.1);
  });
});

it('says what a full block costs', () => {
  const solids = Array.from({ length: 6000 }, (_, i) => ({ x: ((i * 37) % 120) - 60, y: ((i * 53) % 90) - 45, z: ((i * 71) % 120) - 60, hx: 0.5 + (i % 5), hy: 0.2 + (i % 3), hz: 0.5 + (i % 7) }));
  const l = Float32Array.from(Array.from({ length: 1200 }, (_, i) => lamp(((i * 29) % 120) - 60, ((i * 31) % 80) - 40, ((i * 17) % 120) - 60)).flat()), b = baker(solids, { cell: 1.5, nx: 84, ny: 56, nz: 84 });
  const first = b.bake([-42, -28, -42], l, ON, NIGHT).ms, again = b.bake([-36, -28, -42], l, ON, NIGHT).ms;
  console.log(`395,000 cells, 1,200 lamps: ${first.toFixed(0)} ms the first time, ${again.toFixed(0)} ms after a move`);
  expect(LAMP).toBe(8); expect(again).toBeLessThan(5000);
});
