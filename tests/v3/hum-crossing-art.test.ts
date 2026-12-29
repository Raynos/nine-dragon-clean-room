import { expect, test } from 'vitest';
import { fan, needle, spool } from '../../src/districts/coil-steps/bench';
import { people } from '../../src/districts/coil-steps/people';
import { shapes } from '../../src/districts/coil-steps/shapes';
import { LOW, MID, scissor, tender, work } from '../../src/districts/coil-steps/where';

test('one keeper through day and night, beside the treadle and past the centre lane', () => {
  const keepers = people.stands!;
  expect(keepers.map(k => k.hours)).toEqual([[6, 20], [20, 6]]);
  expect(keepers.every(k => k.at === tender)).toBe(true);
  expect(Math.hypot(work.x - tender.x, work.z - tender.z)).toBeGreaterThan(1.3);
  expect(tender.y).toBe(MID);
});

for (const phone of [true, false]) test('one fixed drawing with separate turning parts, phone=' + phone, () => {
  const drawing = shapes({ phone }), fixed = drawing.look.shapes!;
  expect(Object.keys(fixed)).toEqual(['coil-steps']);
  const standing = fixed['coil-steps']!.triangles, turning = spool(phone).triangles + fan().triangles + needle().triangles;
  console.log({ phone, standing, turning });
  expect(standing).toBeLessThan(15000);
  expect(turning).toBeLessThan(1800);
  expect(drawing.ground.solids.every(s => s.y > LOW - 1)).toBe(true);
  const lamps = drawing.lamps!.filter(l => l.at[1] < LOW);
  expect(drawing.lamps!.filter(l => l.few && l.at[1] >= LOW)).toHaveLength(2);
  expect(lamps).toHaveLength(4);
  for (const [bank, lamp] of lamps.entries()) {
    expect(lamp.few && lamp.inside).toBe(true);
    expect(lamp.colour).toEqual([1, .67, .33]);
    expect(scissor.some(f => f.bank === bank && f.east &&
      Math.abs(f.after.x - lamp.at[0]) < .2 && Math.abs(f.top - .733 - lamp.at[1]) < .001 &&
      Math.abs(f.after.z - 1.395 - lamp.at[2]) < .06)).toBe(true);
  }
  const mesh = fixed['coil-steps']!.build();
  const pos = mesh.getAttribute('position');
  const old = Array.from({ length: 24 }, () => 0);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (y >= LOW - .6) continue;
    expect(x >= 60 && x < 73.7 && z >= -103 && z < -96.1, [x, y, z].join(', ')).toBe(true);
    const flight = scissor.findIndex(f => y >= f.floor && y < f.top);
    if (flight >= 0) old[flight]++;
  }
  expect(old.every(n => n > 20), old.join(', ')).toBe(true);
  mesh.dispose();
});
