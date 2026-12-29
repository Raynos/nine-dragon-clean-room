import { Group, Mesh, PerspectiveCamera } from 'three/webgpu';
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

test.each(['table', 'shelf'])('%s work fits the historical part allowance including hands and a second pass', async choice => {
  const { show } = await lane.scene();
  const scene = new Group(), game = { scene, camera: new PerspectiveCamera(), sound() {} };
  const visit = new SaveShelf('red-door').visit(), life = streetLife(visit);
  const { clock } = visit.city;
  clock.tick(clock.until(12.1));
  visit.quests.save.over.push({ id: hours.quiet, how: 'done' });
  let at = lane.stops.bench;
  const zone = { visit, game, calm: true, near(p: typeof at, r: number) {
    return Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z) < r;
  } } as unknown as Zone;
  const street = new Scenery(zone, life);
  show(street);
  // Bound hand props independent of the crowd budget. Even if the
  // camera could see every carrier, each supports at most one piece.
  const tools = [['Six bowls'], ['Gauge mallet', 'Wood plane', 'Pan of shavings'],
    ['Tied parcel', 'Red letter', 'Returned tags'], ['White bar', 'Bluing']];
  let resident = 0, triangles = 0, draws = 0;
  function count(m: Mesh) {
    return (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
  }
  const held = tools.reduce((n, set) => n + Math.max(...set.map(name => {
    const g = scene.getObjectByName(name)!;
    expect(g.children).toHaveLength(1);
    return count(g.children[0] as Mesh);
  })), 0);
  scene.traverse(m => { if (m instanceof Mesh) resident += count(m); });
  function measure() {
    for (at of Object.values(lane.stops)) {
      street.draw();
      let active = tools.length, cost = held;
      scene.traverseVisible(m => { if (m instanceof Mesh) { cost += count(m); active++; } });
      triangles = Math.max(triangles, cost);
      draws = Math.max(draws, active);
    }
  }
  measure();
  life.start(HINGE, { occurrence: 1, step: 'pin' });
  measure();
  life.finish(HINGE, 1, { result: 'won', choice });
  life.start(MAP, { occurrence: 1, step: 'wash' }); life.finish(MAP, 1, { result: 'won', choice: 'fold' });
  measure();
  expect(draws * 2).toBeLessThanOrEqual(60);
  expect(triangles * 2).toBeLessThanOrEqual(400_000);
  expect(resident).toBeGreaterThan(triangles);
  if (process.env.HINGE_COSTS) console.log({ choice, resident, held, draws, triangles });
  street.end();
});
