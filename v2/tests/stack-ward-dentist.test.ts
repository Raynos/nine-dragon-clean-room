import { expect, it } from 'vitest';
import { belongings, clinician, examination, examinationRoom, WAIST } from '../src/cityscape/ward-dentist';
import { dentistry } from '../src/cityscape/ward-street';
import { TREATMENT } from '../src/places/stack/ward';
import { Geo, S } from '../src/look/geo';

it('pauses for a look at the mirror, returns, and withdraws behind the curtain', () => {
  const open = .036;
  expect(examination(0, open)).toBe(0);
  expect(examination(2.5, open)).toBeGreaterThan(.2);
  expect(examination(4.5, open)).toBe(0);
  expect(examination(5.28, open)).toBeGreaterThan(.05);
  expect(examination(5.9, open)).toBe(0);
  for (let t = 0; t < 6; t += .05) {
    expect(examination(t, 1)).toBeCloseTo(examination(2.5, open));
    expect(examination(t, open)).toBeGreaterThanOrEqual(0);
    expect(examination(t, open)).toBeLessThanOrEqual(examination(t, 1));
  }
});

for (const phone of [true, false]) {
  const tier = phone ? 'phone' : 'desktop';
  it('keeps both cabinets and their worktops against the tiles in every surgery on ' + tier, () => {
    const rooms = new Geo();
    dentistry(rooms, new Geo(), new Geo(), phone);
    const corner = (x: number, y: number, z: number) => [x, y, z].map(v => Math.round(v * 10000)).join(',');
    const actual = new Set<string>();
    for (let j = 0; j < rooms.pos.length; j += 3)
      actual.add(corner(rooms.pos[j], rooms.pos[j+1], rooms.pos[j+2]));
    // Both sides of Dentist Row face the aisle. The drawer pulls and
    // surgical tools rely on these depths, whichever way the bay faces.
    for (const [x, z, d] of TREATMENT) for (const side of [-1, 1]) {
      const centre = z - d * side * 2.124;
      for (const edge of [-1, 1]) for (const front of [-1, 1]) {
        const foot = corner(x + front * .943 / 2, -30 + .347, centre + edge * 1.561 / 2);
        const top = corner(x + front * .994 / 2, -30 + .948 + .089 / 2, centre + edge * 1.621 / 2);
        expect(actual.has(foot), 'cabinet at ' + foot).toBe(true);
        expect(actual.has(top), 'worktop at ' + top).toBe(true);
      }
    }
  });

  it('places the bag and tools on the existing counters on ' + tier, () => {
    const g = new Geo();
    belongings(g, phone);
    for (let j = 0; j < g.pos.length; j += 3) {
      const x = g.pos[j], y = g.pos[j+1], z = g.pos[j+2];
      if (!(Math.abs(Math.abs(x) - 2.124) < .811 && y >= .992 && z > -.4575 && z < .448))
        throw new Error('Tool or bag outside the counter at ' + [x, y, z]);
    }
  });

  it('fits the occupied bay into the previous triangle count for Dentist Row on ' + tier, () => {
    const rooms = new Geo(), lights = new Geo(), shades = new Geo(), upper = new Geo();
    dentistry(rooms, lights, shades, phone);
    clinician(upper, phone);
    const count = rooms.triangleCount + lights.triangleCount + shades.triangleCount + upper.triangleCount;
    expect(count).toBeLessThanOrEqual(phone ? 15660 : 28748);
  });

  it('keeps the whole examination between the tiled wall and the moving curtain on ' + tier, () => {
    const fittings = new Geo(), lights = new Geo(), upper = new Geo();
    examinationRoom(fittings, lights, phone);
    clinician(upper, phone);
    // The tile front is at -.4575. The deepest curtain fold is at .448.
    // The two adjacent cabinets start at +/-1.3435.
    function check(x: number, y: number, z: number) {
      if (!(Math.abs(x) < 1.344 && y >= .326 && y <= 2.69 && z > -.4575 && z < .448))
        throw new Error('Fitting outside the bay at ' + [x, y, z]);
    }
    for (const g of [fittings, lights]) {
      for (let j = 0; j < g.pos.length; j += 3) check(g.pos[j], g.pos[j+1], g.pos[j+2]);
    }
    for (let step = 0; step <= 8; step++) {
      const a = examination(0, 1) * step / 8, c = Math.cos(a), s = Math.sin(a);
      for (let j = 0; j < upper.pos.length; j += 3) {
        const x = upper.pos[j], y = upper.pos[j+1], z = upper.pos[j+2];
        check(WAIST.x + x*c - y*s, WAIST.y + x*s + y*c, WAIST.z + z);
      }
    }
    const surfaces = (g: Geo) => new Set(g.col.filter((_, i) => i % 4 === 3));
    expect(surfaces(lights)).toEqual(new Set([S.gold]));
    for (const g of [fittings, upper]) expect(surfaces(g).has(S.emissive)).toBe(false);
  });
}
