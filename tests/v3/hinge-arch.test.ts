import { Box3, Group, Mesh, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { OUT } from '../../src/districts/hanging-galleries/plan';
import { POSTS } from '../../src/districts/letter-walk/plan';
import { foot, head, sorting } from '../../src/zone/neighbourhood/new-tower/arch';
import { CHUTE, MAP, canRub, linesUp, opening } from '../../src/zone/neighbourhood/new-tower/fitter';
import { arch, hoist, stops } from '../../src/zone/neighbourhood/new-tower/stops';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import type { Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

function setup() {
  const scene = new Group(), visit = new SaveShelf('red-door').visit(), life = streetLife(visit);
  const clock = visit.city.clock;
  clock.tick(clock.until(10));
  const o = { visit, game: { scene }, near: () => true } as unknown as Zone;
  const street = new Scenery(o, life);
  sorting(street);
  street.draw();
  const [posts, slide, letter, works, left, right, map] = scene.children[0].children;
  return { clock, life, street, posts, slide, letter, works, left, right, map };
}

test('one set of feet, in front of the planks, outside the lamp and below the witness plate', () => {
  const { posts, street, works } = setup();
  const place = new Box3().setFromObject(posts, true);
  expect(place.min.y).toBeCloseTo(foot.y + .012, 2);
  expect(place.max.y).toBeGreaterThan(head.y + 2.3);
  expect(head.y - foot.y).toBeCloseTo(9.46);
  expect(Math.hypot(head.x - stops.wash.x, head.z - stops.wash.z)).toBeCloseTo(2.171);
  const angle = arch.turn * Math.PI / 180;
  const dx = foot.x - arch.x, dz = foot.z - arch.z;
  const local = Math.sin(angle) * dx + Math.cos(angle) * dz;
  expect(local - .13).toBeGreaterThan(OUT);
  expect(Math.hypot(hoist, local - POSTS)).toBeGreaterThan(2);
  expect(works.position.x).toBeCloseTo(foot.x);
  expect(works.position.z).toBeCloseTo(foot.z);
  street.end();
});

test('the visible moving tongue, wet hems and release windows agree', () => {
  const { clock, life, street, posts, slide, letter, left, right, map } = setup();
  const points = (posts.children[0] as Mesh).geometry.getAttribute('position');
  const stops = Array.from({ length: points.count }, (_, i) => i)
    .filter(i => Math.abs(points.getZ(i) + .142) < .0001 && Math.abs(points.getY(i) - 1.94) < .09)
    .map(i => points.getX(i));
  const rightStop = Math.max(...stops) - .012;
  expect(rightStop).toBeCloseTo(.1, 4);
  expect(Math.min(...stops) + .012).toBeCloseTo(-rightStop, 5);
  expect(new Box3().setFromObject(slide, true).max.y - foot.y).toBeCloseTo(1.997, 4);
  life.start(CHUTE, { occurrence: 1, step: 'slide' });
  const start = clock.now, centre = new Vector3(foot.x, foot.y, foot.z);
  for (let i = 0; i < 220; i++) {
    clock.tick(.095); street.draw();
    const d = slide.position.distanceTo(centre);
    expect(d <= rightStop).toBe(linesUp(clock.now, start, false));
    expect(letter.position.equals(slide.position)).toBe(true);
    expect(left.position.distanceTo(right.position)).toBeCloseTo(.014 + 1.558 * opening(clock.now, false));
  }
  expect(map.visible).toBe(false);
  life.finish(CHUTE, 1, { result: 'won', choice: 'posted' });
  life.start(MAP, { occurrence: 1, step: 'wash' });
  life.finish(MAP, 1, { result: 'won', choice: 'fold' });
  street.draw();
  expect(map.visible && !letter.visible).toBe(true);
  clock.tick(clock.until(20.97)); street.draw();
  expect(left.scale.y).toBeLessThan(.1);
  expect(canRub(0, clock.hour(), true)).toBe(true);
  clock.tick(clock.until(21.02)); street.draw();
  expect(left.scale.y).toBeCloseTo(.06);
  expect(canRub(3, clock.hour(), false)).toBe(false);
  street.end();
});
