import { Matrix4, Vector3 } from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import type { Game } from '../../pages/one/types';
import { load } from '../../src/districts/tile-post/look';
import { levers } from '../../src/districts/tile-post/potters-shade-balance';
import { attend, Balance, here, hourAt, plate, potter, yaw } from '../../src/districts/tile-post/potters-shade-hours';
import { shapes } from '../../src/districts/tile-post/shapes';
import { street } from '../../src/districts/tile-post/site';
import { Beside } from '../../src/zone/city/beside';
import { DAY } from '../../src/zone/clock';
import type { Zone } from '../../src/zone/open';
import post from '../../src/zone/open/potters-shade';
import { guestsIn } from '../../src/zone/people';
import { lowerStreet } from '../../src/zone/rooms/street/waterline';

const home = here(0, .03, plate.z), past = here(1, .03, plate.z);

test('a late release during a second visit leaves just its own hour', () => {
  const hero = {}, other = {}, city = { hour: 9 };
  const gone = attend(hero, { hour: 6 }), next = attend(hero, city), old = attend(other, { hour: 21 });
  gone();
  expect(hourAt(hero)).toBe(9);
  expect(hourAt(other)).toBe(21);
  city.hour = 22;
  expect(hourAt(hero)).toBe(22);
  next();
  expect(hourAt(hero)).toBeUndefined();
  expect(hourAt(other)).toBe(21);
  old();
  expect(hourAt(other)).toBeUndefined();
});

for (const fps of [15, 30, 60, 120]) test('the lever and the return at ' + fps + ' Hz', () => {
  const b = new Balance(), dt = 1 / fps;
  const run = (p: typeof home, seconds: number, hour = 7, standing = true) => {
    let knocks = 0;
    for (let i = 0; i < Math.round(seconds * fps); i++) {
      knocks += +b.step(dt, p, standing, hour);
      if (Math.abs(b.angle) > .405 || b.drop > .008) throw Error('travel ' + b.angle + ' ' + b.drop);
    }
    return knocks;
  };
  expect(run(home, 1, 6.99)).toBe(0);
  expect(b.shut).toBe(1);
  expect(b.angle).toBe(0);
  expect(run(past, 1)).toBe(0);
  expect(b.shut).toBe(0);
  expect(run(home, 1, 7, false)).toBe(0);
  expect(run({ ...home, y: 67.01 }, 1)).toBe(0);
  expect(run(here(0, .03, 1.32), 1)).toBe(0);
  expect(b.angle).toBeCloseTo(-.27, 3);
  expect(run(home, dt)).toBe(1);
  expect(run(past, .4)).toBe(0);
  expect(b.angle).toBeCloseTo(.30, 1);
  expect(run(home, 1)).toBe(0);
  expect(b.drop).toBeCloseTo(.008, 5);
  for (let i = 0; i < 60; i++) {
    expect(run(here(plate.half + (i % 2 ? .04 : -.01), .03, plate.z), dt)).toBe(0);
  }
  expect(run(past, 2)).toBe(0);
  expect(b.angle).toBeCloseTo(-.27, 3);
  expect(run(home, .75, 18.99)).toBe(1);
  expect(run(home, 1, 19)).toBe(0);
  expect(b.shut).toBe(1);
  expect(b.angle).toBeCloseTo(0, 3);
  b.reset();
  expect(run(home, 1, 10)).toBe(0);
});

test('the beam and both leaves stay inside the existing counter, even at the ends of their swing', () => {
  const b = new Balance(), parts = levers(b);
  const into = new Matrix4(), v = new Vector3();
  let cost = 0;
  for (const [i, part] of parts.entries()) {
    cost += part.shape.triangles;
    const g = part.shape.build(), p = g.getAttribute('position');
    for (const angle of [-.405, 0, .405]) for (const shut of [0, .5, 1]) {
      b.angle = angle; b.shut = shut; b.drop = .008 * shut;
      part.at(0, into);
      for (let j = 0; j < p.count; j++) {
        v.fromBufferAttribute(p, j).applyMatrix4(into);
        const dx = v.x - potter.x, dz = v.z - potter.z;
        const x = dx * Math.cos(yaw) - dz * Math.sin(yaw);
        const z = dx * Math.sin(yaw) + dz * Math.cos(yaw);
        const y = v.y - potter.y;
        if (i === 1) {
          if (Math.abs(x) > plate.half + .0001 || Math.abs(z - plate.z) > plate.deep + .0001 || y > .02)
            throw Error('outside shoe ' + v.toArray());
        } else if (Math.abs(x) > .75 || Math.abs(z) > 1.2 || y < .8 || y > 2.45)
          throw Error('outside balance ' + v.toArray());
      }
    }
    g.dispose();
  }
  console.log('scale', cost);
  expect(cost).toBeLessThan(1600);
});

for (const phone of [true, false]) test('the loaded picture alone weighs a real step, phone=' + phone, async () => {
  const original = lowerStreet(street, 'mail').shapes({ phone });
  const now = shapes({ phone }), id = street.card.id;
  expect(now.solids).toEqual(original.solids);
  expect(now.ground).toEqual(original.ground);
  expect(now.lamps).toEqual(original.lamps);
  const cost = now.look.shapes[id]!.triangles - original.look.shapes[id]!.triangles;
  console.log('fixed', phone, cost);
  expect(cost).toBeGreaterThan(0);
  expect(cost).toBeLessThan(8500);
  const picture = await load({ phone }), zone = picture.zone!;
  expect(new Beside().at(home, [{ card: street.card, zone }])).toEqual([]);
  const visit = { hour: 10 }, sound = vi.fn(), scene = {};
  const hero = { pos: past, grounded: true, dead: false };
  const fight = { time: 0, seesAt: vi.fn(() => false) };
  const game = { hero, sound, scene, fight } as unknown as Game;
  const play = { game, visit } as unknown as Zone;
  expect(post.begin({ ...play, inside: true })).toBeUndefined();
  const open = post.begin(play)!;
  const owner = await picture.begin!(game);
  expect([...guestsIn(scene)]).toHaveLength(1);
  const child = [...guestsIn(scene)][0]!;
  expect(child.on).toBe('tile-post');
  const waitingChild = () => child.now(1 / 60)[0];
  const at = (part: number) => {
    const m = new Matrix4();
    picture.look!.movers![part]!.at(0, m);
    return m.elements;
  };
  const stand = (pos: typeof home) => {
    hero.pos = pos;
    for (let j = 0; j < 60; j++) owner.tick!(1 / 60);
    return at(0)[1]!;
  };
  try {
    expect(waitingChild()?.who.kind).toBe('child');
    expect(waitingChild()?.job).toBeNull();
    expect(stand(past)).toBeLessThan(-.24);
    const top = at(1)[13]!, door = at(3)[13]!;
    hero.grounded = false;
    expect(stand(home)).toBeLessThan(-.24);
    hero.grounded = true;
    expect(stand(home)).toBeGreaterThan(.28);
    expect(at(1)[13]).toBeCloseTo(top - .008, 5);
    expect(sound).toHaveBeenCalledTimes(1);
    // Whether the signal came while waiting or on the one-metre walk,
    // there is time to finish the walk and answer the letter.
    let waved = false;
    for (let i = 0; i < 90; i++) {
      fight.time += 1 / 60;
      visit.hour += 24 / (60 * DAY);
      const person = waitingChild()!;
      if (person.job === 'wave') {
        expect(person.idle).toBe(true);
        waved = true;
      }
    }
    expect(waved).toBe(true);
    fight.time = 13;
    expect(waitingChild()?.job).toBeNull();
    fight.seesAt.mockReturnValue(true);
    visit.hour = 20;
    expect(waitingChild()).toBeDefined();
    fight.seesAt.mockReturnValue(false);
    expect(waitingChild()).toBeUndefined();
    expect(stand(home)).toBeCloseTo(0, 3);
    expect(at(3)[13]).toBeCloseTo(door - .889, 4);
    expect(at(1)[13]).toBeCloseTo(top, 5);
    expect(sound).toHaveBeenCalledTimes(1);
    const high = { x: 14.5, y: 99.15, z: -155 };
    expect(stand(high)).toBe(0);
    expect(at(3)[13]).toBeCloseTo(door - .889, 4);
    visit.hour = 8;
    expect(stand(high)).toBeLessThan(-.24);
    expect(at(3)[13]).toBeCloseTo(door, 4);
    visit.hour = 1;
    expect(stand(high)).toBe(0);
    expect(at(3)[13]).toBeCloseTo(door - .889, 4);
    visit.hour = 8;
    expect(waitingChild()?.who.kind).toBe('child');
    expect(stand(past)).toBeLessThan(-.24);
    expect(stand(home)).toBeGreaterThan(.28);
    expect(sound).toHaveBeenCalledTimes(2);
    open.end();
    expect(waitingChild()).toBeUndefined();
    expect(stand(home)).toBeLessThan(-.24);
    const after = post.begin(play)!;
    try {
      owner.stop();
      expect([...guestsIn(scene)]).toEqual([]);
      stand(past);
      expect(stand(home)).toBeLessThan(-.24);
      expect(sound).toHaveBeenCalledTimes(2);
    } finally { after.end(); }
  } finally { open.end(); owner.stop(); picture.end?.(); }
}, 15000);
