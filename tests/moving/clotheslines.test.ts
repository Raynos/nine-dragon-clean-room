import { describe, expect, it } from 'vitest';
import { Air, type Stone } from '../../src/moving/air';
import { tieAcross, wallFixings, type WallFace } from '../../src/moving/clotheslines';
import { movers } from '../../src/moving/movers';
import rows from '../../src/moving/878defec.json';

const panel = (z: number): Stone => ({ x: 0, y: 8, z, hx: 2, hy: 3, hz: .5 });
const face: WallFace = { at: [0, 5, 0], yaw: 0, high: 6, top: 11 };
function court() {
  const air = new Air(new Uint8Array(12 * 500 * 500).fill(1));
  const pair = [panel(-.5), panel(8.5)];
  air.fill(pair);
  return { air, pair };
}

describe('city washing', () => {
  it('buries each end of a packed cord just inside its wall', () => {
    const { air, pair } = court(), span = tieAcross(air, wallFixings(pair), face, 8.02);
    expect(span?.row).toEqual([0, 80, -1, 0, 80, 81]);
    expect(span).toEqual(tieAcross(air, wallFixings(pair), face, 8.02));
  });

  it('does not treat a filled cell, travel clearance or low railing as a fixing', () => {
    const { air, pair } = court();
    for (const target of [[], [{ ...panel(8.5), hy: 1 }], [{ ...panel(8.5), y: 5.2 }]]) {
      expect(tieAcross(air, wallFixings([pair[0]!, ...target]), face, 8)).toBeUndefined();
    }
  });

  it('refuses a ledge between the middle and the attaching point', () => {
    const { air, pair } = court();
    air.fill([{ ...panel(2.5), hz: .1, hy: .1, y: 4.5 }]);
    expect(tieAcross(air, wallFixings(pair), face, 8)).toBeUndefined();
  });

  it('uses the rotated face and the packed position at a cell boundary', () => {
    const holds = wallFixings([{ ...panel(-12), x: 12, rot: { x: 0, y: Math.sin(Math.PI / 8), z: 0, w: Math.cos(Math.PI / 8) } }]);
    expect(holds([11.7, 8, -12.3])).toBe(true);
    expect(holds([12.3, 8, -11.7])).toBe(true);
    expect(holds([11.6, 8, -12.4])).toBe(false);
    expect(holds([12, 8, -12])).toBe(false);
  });

  it('does not attach to the missing wall beyond Kite Makers', () => {
    const holds = wallFixings([{ ...panel(-251.4), x: 220.1, y: 401.7 }, panel(248.5)]);
    expect(holds([220.1, 401.7, -251])).toBe(false);
    expect(holds([0, 8, 248.1])).toBe(false);
  });

  for (const phone of [true, false]) it(`keeps both ends and the wind-blown hems inside the city on ${phone ? 'phone' : 'desktop'}`, () => {
    const all = rows.washing.filter((_, i) => !phone || i % 2 === 0);
    expect(all.length).toBe(phone ? 240 : 480);
    expect(new Set(all.map((line) => line.join())).size).toBe(all.length);
    expect(movers(rows, phone).filter((m) => m.name.startsWith('washing'))).toHaveLength(all.length);
    for (const r of all) {
      expect(r).toHaveLength(6);
      const [x, y, z, u, v, w] = r.map((d) => d / 10);
      expect(v).toBe(y);
      expect(y).toBeGreaterThanOrEqual(4.6);
      expect(y).toBeLessThan(500);
      expect(Math.max(...[x!, z!, u!, w!].map(Math.abs)) + 2.1).toBeLessThanOrEqual(250);
      const span = Math.hypot(x! - u!, z! - w!);
      expect(span).toBeGreaterThanOrEqual(4.45);
      expect(span).toBeLessThanOrEqual(13.25);
    }
  });
});
