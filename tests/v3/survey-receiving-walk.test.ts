import { shapes } from '../../src/districts/receiving-floors/building';
import { floors } from '../../src/districts/receiving-floors/floors';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { StreetFrame } from '../../src/zone/rooms/street/build';
import { place } from '../../src/zone/rooms/street/plan';
import { faults } from '../../src/zone/rooms/open/room';
import { pivot, tangent, turn, work, levels } from '../../src/districts/receiving-floors/plan';
import { skeleton } from '../../src/districts/receiving-floors/walk';
import { step } from './survey-walk';
import { Bot } from '../bot';
import { test, expect } from 'vitest';
import { houses } from '../../src/districts/receiving-floors/homes';

function point(i: number, face: number, x: number, r: number, h = 0): Vec {
  const a = place(pivot(i), turn(face), [x, h + .05, -r]);
  return { x: a[0], y: a[1], z: a[2] };
}
function build(phone: boolean) {
  const street = new StreetFrame(phone);
  skeleton(street);
  for (const h of houses()) street.house(h);
  return street;
}

test('both tiers carry the same floors, 200 individual steps, service desks, handrails and steelwork', () => {
  const desktop = build(false), mobile = build(true);
  expect(mobile.bodies).toEqual(desktop.bodies);
  expect(floors()).toEqual(desktop.bodies.filter(q => !q.edge));
  for (const phone of [true, false]) {
    const complete = shapes({ phone });
    expect(complete.ground.solids).toEqual(desktop.bodies);
    expect(complete.lamps).toEqual(desktop.s.lamps);
    expect(complete.floors).toEqual(levels);
  }
  expect(mobile.shade).toEqual(desktop.shade);
  expect(mobile.s.lamps).toEqual(desktop.s.lamps);
  expect(mobile.s.triangles).toBeLessThanOrEqual(desktop.s.triangles);
  expect(mobile.bodies.filter(q => q.tone === 'floor' && Math.abs(q.hx - .81) < .0001 &&
    Math.abs(q.hz - .155) < .0001)).toHaveLength(200);
  // faults() also checks staffed shop occupancy. Empty model flats must
  // have zero standing places as well as zero people. Keep all its tests
  // for the doorway, furniture, counter and access to the inspection.
  for (const { site, made } of houses()) if (made.uses.length)
    expect(faults(made), site.id).toEqual(site.purpose === 'home' ?
      ['nobody keeps it', 'places for 0 and not for 3'] : []);
});

test('a round trip on foot along both faces of all six floors, both stair banks and inside every room', async () => {
  const physics = await Physics.create(), here = new Place(physics), bad: string[] = [];
  try {
    physics.addStatic(build(true).bodies);
    physics.refreshQueries();
    const walk = (name: string, path: Vec[]) => {
      const bot = new Bot(here, { ...path[0]! });
      try {
        bot.run(.25);
        if (!bot.hero.grounded || Math.abs(bot.hero.pos.y - path[0]!.y) > .22) throw Error('No start ' + JSON.stringify(bot.hero.pos));
        for (const to of [...path.slice(1), ...path.slice(0, -1).reverse()]) step(bot, to);
      } catch (e) { bad.push(name + ' ' + String(e)); }
      finally { bot.remove(); }
    };
    for (const q of work) walk(q.id, [q.door, q.at, ...(q.back ? [q.back] : [])]);
    for (let i = 0; i < levels.length; i++) {
      for (const r of [10.942, 17.858]) {
        const circuit: Vec[] = [];
        for (let face = 0; face < 8; face++)
          circuit.push(point(i, face, 0, r), point(i, face, r * tangent, r));
        walk('deck ' + i + ', radius ' + r, [...circuit, circuit[0]!]);
      }
    }
    for (const face of [0, 4]) {
      const up: Vec[] = [];
      for (let i = 0; i + 1 < levels.length; i++)
        up.push(point(i, face, -.84, 11.08), point(i, face, -.84, 16.09, 1.7),
          point(i, face, .84, 16.09, 1.7), point(i + 1, face, .84, 11.08));
      walk('stairs ' + face, up);
    }
    walk('entry to western stair', [point(0, 4, -3.44, 22.6), point(0, 4, -3.44, 10.91), point(0, 4, -.84, 10.91)]);
    expect(bad).toEqual([]);
  } finally { physics.world.free(); }
}, 60000);
