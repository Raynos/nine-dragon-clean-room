import { Scene } from 'three/webgpu';
import { expect, it } from 'vitest';
import { card } from '../../src/districts/ring-above/card';
import { STREET } from '../../src/kit/breath';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { steadyLight, switches } from '../../src/zone/neighbourhood/white-wards/breath';
import lane from '../../src/zone/neighbourhood/white-wards/orders';
import { stops } from '../../src/zone/neighbourhood/white-wards/places';
import { show } from '../../src/zone/neighbourhood/white-wards/scene';
import { chair } from '../../src/zone/neighbourhood/white-wards/work';
import { take, turn } from '../../src/zone/neighbourhood/work';
import type { Zone } from '../../src/zone/open';
import wards from '../../src/zone/open/wards';
import jobs from '../../src/zone/parts/jobs';
import { guestsIn } from '../../src/zone/people';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

async function set(shelf: SaveShelf) {
  const scene = new Scene(), visit = shelf.visit(), life = streetLife(visit);
  const o = { game: { scene }, visit, near: () => true } as unknown as Zone;
  const display = new Scenery(o, life);
  show(display);
  await display.ready();
  const prop = (label: string) => scene.getObjectByName(label)!;
  const current = () => [8,9,10].map(i => prop('Rest at door ' + i).visible);
  const act = (n = 0) => {
    const t = visit.city.clock.now;
    expect(take(life, chair, turn(life, chair, t)!, n, t)?.changed).toBe(true);
    display.draw();
  };
  const quit = () => {
    display.end();
    expect([...guestsIn(scene)]).toEqual([]);
    expect(scene.children).toHaveLength(0);
  };
  return { scene, display, prop, current, act, quit, life, visit };
}

it('keeps the existing noticeboard usable with no second offer at the same spot', () => {
  const p = card.spots.board!.at;
  expect(Math.hypot(p.x - stops.frame.x, p.z - stops.frame.z)).toBeGreaterThan(1.56);
  expect(wards.places).toEqual(['white-wards', 'ring-above']);
  expect(lane.work).toHaveLength(5);
  for (const work of lane.work) for (const t of Object.values(work.turns)) expect(stops).toHaveProperty(t.at);
});

it('moves the duplicate on sixty-one, then climbs one turn and shows each saved seat on return', async () => {
  const shelf = new SaveShelf('red-door');
  const a = await set(shelf);
  const chair = a.prop('Empty duplicate').position;
  const first = chair.clone(), work = a.visit.file.hero.get(jobs);
  work.on['white-wards'] = { id: 'white-wards.number', have: 1 };
  a.display.draw();
  expect(first.distanceTo(chair)).toBeCloseTo(.599);
  expect(a.prop('Lower return').visible).toBe(false);
  a.act(); a.act();
  expect(chair.y - first.y).toBeCloseTo(stops.arch.y - stops.patient.y);
  a.act(); a.act(); a.act(1);
  expect(a.current()).toEqual([false,false,false]);
  for (let i = 0; i < 3; i++) {
    a.act();
    expect(a.current()).toEqual([0,1,2].map(j => j <= i));
    expect(work.on['white-wards'].have).toBe(1);
  }
  a.visit.keep();
  a.quit();
  const b = await set(shelf);
  expect(b.current()).toEqual([true,true,true]);
  expect(b.prop('Lower return').visible).toBe(false);
  b.quit();
});

it('draws the moving return line after reload and lets the real switches overrule the valves', async () => {
  const shelf = new SaveShelf('red-door'), a = await set(shelf);
  for (let i = 0; i < 6; i++) a.act();
  a.visit.keep();
  a.quit();
  const b = await set(shelf), label = b.prop('Returning slip'), valve = b.prop('Breathing valve 7');
  expect(label.visible).toBe(true);
  expect(b.prop('Lower return').visible).toBe(true);
  expect(b.current()).toEqual([false,false,false]);
  const before = label.position.clone(), t = STREET.t, angle = valve.rotation.z;
  try {
    steadyLight(true);
    b.visit.city.tick(2);
    STREET.tick(.36);
    b.display.draw();
    expect(before.distanceTo(label.position)).toBeGreaterThan(1);
    expect(valve.rotation.z).not.toBeCloseTo(angle);
    const clear = switches(b.scene, new Set(['wards-eye']));
    b.display.draw();
    expect(valve.rotation.z).toBe(0);
    expect(label.visible).toBe(false);
    expect([...guestsIn(b.scene)].flatMap(g => g.now(0))).toHaveLength(0);
    clear();
    b.display.draw();
    expect(label.visible).toBe(true);
  } finally { steadyLight(); STREET.t = t; b.quit(); }
});
