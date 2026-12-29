import { Box3, Group } from 'three/webgpu';
import { expect, test } from 'vitest';
import { GATE } from '../../src/districts/new-tower/plan';
import { HINGE, RUN } from '../../src/zone/neighbourhood/new-tower/fitter';
import { rail, tracing } from '../../src/zone/neighbourhood/new-tower/folds';
import { circuit, rounds } from '../../src/zone/neighbourhood/new-tower/post';
import { stops } from '../../src/zone/neighbourhood/new-tower/stops';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import type { Zone } from '../../src/zone/open';
import jobs from '../../src/zone/parts/jobs';
import { guestsIn } from '../../src/zone/people';
import { streetLife } from '../../src/zone/street-life';
import hours from '../../story/city-hours.json';
import { SaveShelf } from './saves/shelf';

function room() {
  const scene = new Group(), visit = new SaveShelf('red-door').visit();
  const { clock } = visit.city;
  clock.tick(clock.until(8));
  const life = streetLife(visit);
  const o = { visit, game: { scene }, near: () => true } as unknown as Zone;
  const street = new Scenery(o, life);
  tracing(street); rounds(street); street.draw();
  const [child, runner] = guestsIn(scene);
  const [fan, beak, step, shelf, ...rest] = scene.children[0].children;
  return { scene, street, life, visit, clock, fan, beak, step, shelf, child, runner, labels: rest.slice(0, 3) };
}

test('the new shelf saves a crossing, every delivery stays on the public side of the gate', () => {
  const long = circuit(false, false), short = circuit(true, false);
  expect(short.loop).toBeLessThan(long.loop - 12);
  for (const q of [long, short, circuit(true, true), circuit(false, true)]) {
    let dx = Infinity;
    for (let i = 0; i < q.loop; i += .03) {
      const p = q.visit(i, 17)!.pos;
      if (p.z > GATE.z[0] - .4) {
        dx = Math.min(dx, p.x);
        if (p.x > GATE.x - .5) throw Error('Inside at ' + JSON.stringify(p));
      }
    }
    if (q === short) expect(dx).toBeCloseTo(stops.shelf.x);
    else expect(dx).toBeLessThan(stops.stair.x - .5);
  }
});

test('a posted letter comes past the sample even after the parcel shelf goes up', () => {
  const q = room();
  q.life.start(HINGE, { occurrence: 1, step: 'fit' });
  q.life.finish(HINGE, 1, { choice: 'shelf', result: 'won' });
  q.visit.file.hero.get(jobs).paid['letter-walk.letter'] = 0;
  let past = false, tags = false, returned = false;
  for (let i = 0; i < 390; i++) {
    const p = q.runner.now(0)[0];
    if (p.pos.x < stops.stair.x && p.pos.z > 145 && p.inHands) past = true;
    if (past && p.pos.z < 133 && p.inHands) tags = true;
    if (tags && p.pos.z < stops.chute.z + 1) returned = true;
    q.clock.tick(1);
  }
  expect([past, tags, returned]).toEqual([true, true, true]);
  q.street.end();
  expect([...guestsIn(q.scene)]).toEqual([]);
});

test('each folded sample matches one public address, changes at the next round and retires at nine', () => {
  const q = room(), marks = [q.fan, q.beak, q.step];
  expect(q.child.now(0)[0].who.kind).toBe('child');
  expect(typeof q.child.now(0)[0].pose).toBe('function');
  expect(q.labels.map(p => p.visible)).toEqual([true, false, false]);
  for (const [i, { at }] of Object.values(rail).entries()) {
    const box = new Box3().setFromObject(marks[i], true);
    expect(box.min.y).toBeLessThan(at.y);
    expect(box.max.y).toBeGreaterThan(at.y + .6);
    expect(marks[i].children[0].type).toBe('Mesh');
    q.life.start(RUN, { occurrence: i + 1, step: 'carry' });
    q.street.draw(); expect(q.labels[i].visible).toBe(true);
    q.life.finish(RUN, i + 1, { choice: 'posted', result: 'won' });
    q.clock.tick(419.8); q.street.draw(); expect(q.labels[i].visible).toBe(true);
    q.clock.tick(.4); q.street.draw(); expect(q.labels[(i + 1) % 3].visible).toBe(true);
  }
  q.clock.tick(q.clock.until(21));
  q.street.draw();
  expect(q.labels.some(p => p.visible)).toBe(false);
  expect([...q.child.now(0), ...q.runner.now(0)]).toHaveLength(0);
  q.clock.tick(q.clock.until(13)); q.visit.quests.save.on[hours.quiet] = 'first';
  q.street.draw();
  expect([...q.labels, ...marks, q.shelf].some(p => p.visible)).toBe(false);
  expect([...q.child.now(0), ...q.runner.now(0)]).toHaveLength(0);
  q.street.end();
});
