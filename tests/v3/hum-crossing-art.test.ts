import { Matrix4, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Game } from '../../pages/one/types';
import { fan, gauge, needle, spool } from '../../src/districts/coil-steps/bench';
import { load } from '../../src/districts/coil-steps/look';
import { people } from '../../src/districts/coil-steps/people';
import { shapes } from '../../src/districts/coil-steps/shapes';
import { bench, FORK, LOW, MID, scissor, shaftOf, tender, work } from '../../src/districts/coil-steps/where';
import { Turns } from '../../src/zone/open/coil-steps';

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

for (const phone of [true, false]) test('the high dial and the stripe show the same live pin window, phone=' + phone, async () => {
  const street = await load({ phone });
  const game = { hero: { pos: { ...work } } } as unknown as Game;
  const near = new Vector3(work.x, work.y + 1.6, work.z);
  const parts = street.look!.movers!;
  const pose = (i: number) => {
    const m = new Matrix4();
    parts[i]!.at(0, m);
    return m.elements;
  };
  const owner = await street.begin!(game);
  try {
    const shaft = shaftOf(game.hero)!;
    const winding = new Turns(shaft);
    shaft.running = true;
    expect(pose(1).slice(12, 15)).toEqual([bench.x + gauge[0], bench.y + gauge[1], bench.z + gauge[2]]);
    const fanAtRest = pose(2);
    for (let frame = 0; frame < 240 && !winding.done; frame++) {
      winding.tick(1 / 30);
      street.draw!(1 / 30, near);
      const stripe = pose(0), pointer = pose(1);
      expect(pointer.slice(0, 12)).toEqual(stripe.slice(0, 12));
      // The up vector of the dial passes through the brass arc exactly
      // once per revolution. A previous pin consumes that revolution.
      if (winding.ready) {
        expect(pointer[5]).toBeGreaterThan(Math.cos(2 * Math.PI * FORK));
        expect(winding.pin()).toBe('caught');
      }
    }
    expect(winding.caught).toBe(3);
    expect(pose(2)).toEqual(fanAtRest);
    shaft.running = false;
    street.draw!(.1, new Vector3(work.x, 64, work.z));
    expect(pose(2)).toEqual(fanAtRest);
    street.draw!(.1, near);
    expect(pose(2)).not.toEqual(fanAtRest);
  } finally { owner.stop(); }
  expect(shaftOf(game.hero)).toBeUndefined();
});
