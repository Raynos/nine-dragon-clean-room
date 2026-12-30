// Whoever walks past a stall sees its goods and its light: its front has floor before it, and no cloth hangs into a wall or a narrow way behind it (src/things/turned.ts)
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import now from '../../pages/city/now.json';
import { FLOOR, KIOSKS } from '../../src/districts/dragon-gate/plan';
import { middle } from '../../src/districts/dragon-gate/square';
import { Block } from '../../src/look/kit/block';
import type { Packed } from '../../src/page/city-file';
import { kindAt, sortDrawn } from '../../src/page/kinds';
import { sellsAt } from '../../src/things/lamps';
import type { Placed } from '../../src/things/ring';
import { OPEN_BACK, TURNED } from '../../src/things/turned';
import { Ways } from '../../src/ways/bundle';
import { Floors } from '../../src/zone/folk/floors';
import { DrawnThings, FILE } from './drawn-things';

/** m from the middle to the counter's long side, and down to the floor */ const HALF: Record<string, number> = { 'street stall': 0.36, 'market stall': 0.71, tent: 1.15 }, FOOT: Record<string, number> = { 'street stall': 0.625, 'market stall': 0.55 };
/** Open stalls that have less than .8 m of floor on either side (or none in the net of ways): by number, until somebody moves or shuts them */
const TIGHT = new Set([
  3477, 22455, 22502, 22620, 22666, 22719, 22754, 22830, 22926, 23017, 23022, 23074, 23143, 23148, 23206, 23211, 23248, 23315, 23364, 23403, 23524, 23558, 23563, 23604, 23609, 23614, 23655, 23701,
  23732, 23796, 23857, 23862, 38060, 38970, 62845, 62918, 62972, 63116, 63176, 63200, 63373, 73940, 118064, 118069, 118505, 118510, 118515, 118520, 163433, 163455,
]);

/** some of those that turn, and all their x, y and z added up (m) */ const PLACES: readonly (readonly [number, string, number, number, number])[] = [
  [3471, 'tent', -6, 251.3, 101.6],
  [13001, 'street stall', 189.23, 114.62, 191.57],
  [23100, 'street stall', 72.2, 64.62, 218.28],
  [29059, 'street stall', -192.43, 78.62, 219.54],
  [36131, 'street stall', -71.19, 112.62, 190.23],
  [45064, 'street stall', -154.08, 119.62, 55.85],
  [47577, 'street stall', -179.14, 211.62, 64.01],
  [58109, 'street stall', -135.81, 140.62, 25.76],
  [63098, 'market stall', 9.08, 196.55, 96.1],
  [163413, 'tent', 5.39, 101.3, -17.42],
  [181120, 'street stall', 21.27, 120.62, -23.81],
  [182756, 'street stall', 35.47, 160.62, -0.18],
], SUM = 118933.2;

// Dragon Gate uses two counters under pitched canvas at each of these
// places. Keep checking the numbers in the original city and require
// both painted counters, without the old solid tent occupying them.
const PAIRED = [3459, 3461, 3463, 3465, 3467, 3469, 3471, 3473, 3479];
type Counter = Pick<Placed, 'no' | 'x' | 'y' | 'z' | 'yaw' | 'kind' | 'l' | 'h' | 'rot'>;

describe.skipIf(!existsSync(FILE))('the stalls of the city', () => {
  let stalls: Placed[], floors: Floors, old: Counter[];
  beforeAll(async () => {
    const all = await DrawnThings.of(), b = gunzipSync(readFileSync(`src/zone/city/ways/${now.city}.ways`)); floors = new Floors(new Ways(new Uint8Array(b).buffer));
    stalls = [...(all as unknown as { squares: Map<string, Placed[]> }).squares.values()].flat().filter((p) => p.kind in HALF);
    const { drawn } = JSON.parse(gunzipSync(readFileSync(FILE)).toString()) as Packed, kinds = sortDrawn(drawn);
    old = PAIRED.map(no => {
      const [x, y, z, l, h, , degrees] = drawn.rows[no]! as [number, number, number, number, number, number, number];
      return { no, x, y, z, l, h, yaw: degrees * Math.PI / 180, kind: kindAt(kinds, no) };
    });
  }, 120_000);
  /** m of floor without a gap before a side (1: the front, -1: the back), the middle one of three rows; 4 at most */
  const floor = (p: Counter, s: 1 | -1, half = HALF[p.kind]!): number => {
    const y = p.y - (FOOT[p.kind] ?? p.h / 2), n = { x: -Math.sin(p.yaw) * s, z: -Math.cos(p.yaw) * s }, u = { x: Math.cos(p.yaw), z: -Math.sin(p.yaw) };
    return [-0.3, 0, 0.3].map((o) => { let far = 0; for (let d = 0.5; d <= 4; d += 0.25) { const k = half + d; if (floors.under({ x: p.x + u.x * o * p.l + n.x * k, y, z: p.z + u.z * o * p.l + n.z * k }, 0.45) >= 0) far = d; else if (d > 0.8) break; } return far; }).sort((a, b) => a - b)[1]!;
  };
  it('are all there, and none of those that turn leans', () => { const by = new Map([...stalls, ...old].map((p) => [p.no, p])); expect(by.size).toBe(753); for (const no of TURNED) { expect(by.has(no), `${no}`).toBe(true); expect(by.get(no)!.rot).toBeUndefined(); } for (const no of OPEN_BACK) expect(by.get(no)?.kind, `${no}`).toBe('street stall'); });
  it('fit both counters where each single tent stood in Dragon Gate', () => {
    const block = new Block({ ground: FLOOR }), draw = vi.spyOn(block, 'draw');
    middle(block);
    const counters = draw.mock.calls.filter(([part]) => part === 'stall');
    expect(counters.length).toBe(KIOSKS.length * 2);
    for (const p of old) {
      expect(p.kind).toBe('tent');
      expect(stalls.some(s => s.no === p.no)).toBe(false);
      const turns = counters.filter(([, [x, y, z]]) => x === p.x && y === p.y - p.h / 2 && z === p.z).map(([, , turn]) => turn);
      expect(turns, String(p.no)).toEqual([Math.round(p.yaw * 180 / Math.PI), Math.round(p.yaw * 180 / Math.PI) + 180]);
    }
    // The stall kit leaves .1 m in front of the .95 m table.
    for (const [, [x, y, z], turn, ask] of counters) {
      expect(ask.out).toBe(1.05);
      const far = floor({ kind: 'tent', no: 0, x, y, z, l: ask.wide!, h: 0, yaw: turn * Math.PI / 180 }, -1, .95);
      expect(far, `${x},${z} ${turn}°`).toBeGreaterThanOrEqual(.8);
    }
  });
  // (the lists go by number: a city file with a row more or less would turn the wrong ones)
  it('are the ones the lists mean, by their place', () => {
    const by = new Map([...stalls, ...old].map((p) => [p.no, p])); for (const [no, kind, x, y, z] of PLACES) { const p = by.get(no)!; expect(p.kind).toBe(kind); expect(Math.hypot(p.x - x, p.y - y, p.z - z), `${no}`).toBeLessThan(0.02); }
    let sum = 0; for (const no of TURNED) { const p = by.get(no)!; sum += p.x + p.y + p.z; } expect(Math.abs(sum - SUM)).toBeLessThan(2);
  });
  it('have at least .8 m of floor before the counter of each that is open', () => { expect(stalls.filter((p) => sellsAt(p.no, p.kind) && floor(p, 1) < 0.8).map((p) => p.no).sort((a, b) => a - b)).toEqual([...TIGHT]); });
  it('look to the side with more room, where one side has less than a way', () => { expect(stalls.filter((p) => floor(p, 1) < 1 && floor(p, -1) >= 1 && floor(p, -1) >= floor(p, 1) + 0.75).map((p) => p.no)).toEqual([]); });
  it('leave 1.2 m free behind a cloth at their back', () => { expect(stalls.filter((p) => p.kind === 'street stall' && !OPEN_BACK.has(p.no) && floor(p, -1) < 1.8).map((p) => p.no)).toEqual([]); });
});
