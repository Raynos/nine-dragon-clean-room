import { Group, PerspectiveCamera } from 'three/webgpu';
import { expect, test } from 'vitest';
import { counter } from '../../src/zone/neighbourhood/new-tower/counter';
import { CHUTE, HINGE, MAP, RUN } from '../../src/zone/neighbourhood/new-tower/fitter';
import lane from '../../src/zone/neighbourhood/new-tower/orders';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import type { Offer, Zone } from '../../src/zone/open';
import hook from '../../src/zone/open/hinge';
import { guestsIn } from '../../src/zone/people';
import { streetLife } from '../../src/zone/street-life';
import hours from '../../story/city-hours.json';
import { SaveShelf } from './saves/shelf';

test('one book, one active counter and five guests leave with the outer street', async () => {
  expect(lane.work.map(w => w.id)).toEqual([HINGE, CHUTE, RUN, MAP]);
  expect(lane.work.every(w => Object.values(w.turns).every(t => t.manual))).toBe(true);
  const scene = new Group(), { bench } = lane.stops;
  const visit = new SaveShelf('red-door').visit(), life = streetLife(visit);
  const { clock } = visit.city;
  clock.tick(clock.until(12.01));
  const hero = { pos: { ...bench }, grounded: true };
  const game = { scene, hero, camera: new PerspectiveCamera(), sound() {} };
  let active: readonly Offer[] = [];
  const zone = {
    game, visit, calm: true,
    offers: (list: Offer[]) => active = list,
    near: (p: typeof bench, r: number) => Math.hypot(p.x - bench.x, p.y - bench.y, p.z - bench.z) < r,
  } as unknown as Zone;
  expect(hook.begin({ ...zone, inside: true })).toBeUndefined();
  expect(counter(visit)).toBeUndefined();
  const handler = hook.begin(zone)!;
  const { show } = await lane.scene();
  const people = () => [...guestsIn(scene)].flatMap(g => g.now(0));
  for (let k = 0; k < 3; k++) {
    const street = new Scenery(zone, life);
    show(street); clock.tick(.2); street.draw();
    const next = active[0];
    expect(next.word).toContain('Yuen');
    expect(new Set(people().map(p => p.who.id)).size).toBe(5);
    expect(people()).toHaveLength(5);
    street.draw();
    expect(active).toHaveLength(1);
    expect(active[0]).toBe(next);
    visit.quests.save.on[hours.quiet] = 'first';
    clock.tick(.2); street.draw();
    expect(people()).toHaveLength(0);
    expect(active).toHaveLength(0);
    expect(scene.children[0].children.some(p => p.visible)).toBe(false);
    delete visit.quests.save.on[hours.quiet];
    clock.tick(.2); street.draw(); expect(active).toHaveLength(1);
    street.end(); next.press();
    expect([...guestsIn(scene)]).toHaveLength(0);
    expect(scene.children).toHaveLength(0);
    expect(active).toHaveLength(0);
    expect(life.read(HINGE)).toBeUndefined();
  }
  handler.end();
  expect(counter(visit)).toBeUndefined();
});
