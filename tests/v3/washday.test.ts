import { Scene } from 'three/webgpu';
import { expect, test } from 'vitest';
import { people as high } from '../../src/districts/night-market/people';
import { people as middle } from '../../src/districts/dyers-hall/people';
import { people as low } from '../../src/districts/gorge-lift/people';
import { settle as finishStory } from '../../src/zone/city/district';
import type { Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { settle, take, turn, type Work } from '../../src/zone/neighbourhood/work';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import wash, { CASE, FACES, RINSE, SLEEVE } from '../../src/zone/neighbourhood/night-market/orders';
import { show } from '../../src/zone/neighbourhood/night-market/scene';
import { SaveShelf } from './saves/shelf';

const job = (id: string) => wash.work.find((w) => w.id === id)!;
const shift = (shelf = new SaveShelf()) => {
  const visit = shelf.visit(), life = streetLife(visit), now = () => visit.city.clock.now;
  function t(w: Work) { return turn(life, w, now())!; }
  return { visit, life, t, act(id: string, step: string, i = 0) {
    const w = job(id), ticket = t(w);
    expect(ticket.step).toBe(step);
    expect(ticket.at in wash.stops).toBe(true);
    return take(life, w, ticket, i, now());
  } };
};

test.each(['credit', 'seconds'])('sleeve testing survives the stair and the saved sorting mistake, then %s', (answer) => {
  const shelf = new SaveShelf('red-door'), h = shift(shelf);
  h.act(SLEEVE, 'pin'); h.act(SLEEVE, 'air'); h.act(SLEEVE, 'trail');
  expect(h.act(SLEEVE, 'tag', 0)?.changed).toBe(false);
  h.visit.keep();
  const later = shift(shelf);
  later.act(SLEEVE, 'tag', 1);
  expect(later.t(job(SLEEVE)).tool?.aim).toBe(2);
  later.act(SLEEVE, 'drum'); later.act(SLEEVE, 'dry'); later.act(SLEEVE, 'settle', answer === 'credit' ? 0 : 1);
  const grants: string[] = [];
  expect(settle(later.life, job(SLEEVE), (k) => grants.push(k))).toBe(true);
  later.visit.keep();
  const next = shift(shelf);
  expect(next.life.read(SLEEVE)?.choice).toBe(answer);
  expect(wash.clues[0].read(next.life, 17)).toContain(answer === 'credit' ? 'refunded' : 'seconds');
  expect(settle(next.life, job(SLEEVE), (k) => grants.push(k))).toBe(false);
  expect(grants).toEqual(['side']);
});

test('a new delivery changes weight, destination and payment occurrence after the cooldown', () => {
  const q = shift();
  for (const [end, weight] of [['string', 3], ['broth', 1]] as const) {
    q.act(RINSE, 'cart'); q.act(RINSE, 'lock');
    expect(q.t(job(RINSE)).tool?.aim).toBe(weight);
    q.act(RINSE, 'weigh'); expect(q.t(job(RINSE)).at).toBe(end);
    q.act(RINSE, 'hand'); expect(settle(q.life, job(RINSE), () => {})).toBe(true);
    expect(q.t(job(RINSE))).toBeNull();
    q.visit.city.tick(421);
  }
  expect(q.life.read(RINSE)?.occurrence).toBe(2);
});

test('a wrong grip is corrigible and the portraits never pay out an original find', () => {
  const q = shift();
  q.act(CASE, 'claim'); q.act(CASE, 'sole');
  for (const n of [0, 2]) expect(q.act(CASE, 'packer', n)?.changed).toBe(false);
  q.act(CASE, 'packer', 1); q.act(CASE, 'tie'); q.act(CASE, 'home');
  q.act(FACES, 'ratchet'); q.act(FACES, 'hold'); q.act(FACES, 'step');
  expect(q.life.read(CASE)?.choice).toBe('matched');
  expect(q.life.read(FACES)?.pending).toBeUndefined();
});

test('the handoff waits for M2 and actor identities never overlap across three storeys', () => {
  finishStory(() => false); expect(wash.open()).toBe(false);
  finishStory((m) => m === 'm2'); expect(wash.open()).toBe(true);
  finishStory(() => false);
  const people = [high, middle, low].flatMap((p) => [...p.stands, ...p.rounds]);
  for (const name of ['wai-ling', 'kit-ling', 'kin-on']) {
    const cast = people.filter((p) => p.is === name);
    expect(cast.length).toBeGreaterThanOrEqual(3);
    expect(new Set(cast.map((p) => JSON.stringify([p.name, p.voice, p.dye]))).size).toBe(1);
    for (let h = 0; h < 24; h++) expect(cast.filter((p) => p.hours![0] <= h && p.hours![1] > h).length).toBeLessThanOrEqual(1);
  }
});

test('cloth, lever and local case are real geometry and leave no scene children behind', async () => {
  const { visit, life } = shift(), scene = new Scene();
  const stage = new Scenery({ visit, game: { scene }, near: () => true } as unknown as Zone, life);
  show(stage); await stage.ready();
  expect(scene.children[0]!.children.filter((c) => c.visible).length).toBeGreaterThan(5);
  stage.end(); expect(scene.children).toHaveLength(0);
});

test('the bell follows the actual last metres of the cage and never swings on first load', async () => {
  const q = shift(), scene = new Scene(), pose = { y: 64.04 };
  const car = { at: 0 as number | null, cars: [{ pose }] };
  const rides = { get: (id: string) => id === 'gorge-lift' ? car : undefined };
  const stage = new Scenery({ visit: q.visit, game: { scene, rides }, near: () => true } as unknown as Zone, q.life);
  show(stage); await stage.ready();
  const bell = scene.getObjectByName('arrival bell')!;
  const weight = scene.getObjectByName('lift weight')!, high = weight.position.y;
  q.visit.city.tick(.12); stage.draw();
  expect(bell.rotation.x).toBe(0);
  car.at = null; pose.y += 1.11; stage.draw();
  expect(high - weight.position.y).toBeCloseTo(1.223 / 2);
  pose.y = 211; car.at = 1; stage.draw();
  expect(high - weight.position.y).toBeCloseTo(1.223);
  pose.y = 64.04; car.at = 0; stage.draw();
  expect(weight.position.y).toBeCloseTo(high);
  q.visit.city.tick(.12); stage.draw();
  expect(bell.rotation.x).toBeGreaterThan(.2);
  q.visit.city.tick(2); stage.draw(); expect(bell.rotation.x).toBe(0);
  stage.end();
});

test('packing takes only the right case and the locked portrait line stays up across a save', async () => {
  const shelf = new SaveShelf(), q = shift(shelf), scene = new Scene();
  const make = async (state: typeof q) => {
    const stage = new Scenery({ visit: state.visit, game: { scene }, near: () => true } as unknown as Zone, state.life);
    show(stage); await stage.ready(); return stage;
  };
  const curtain = () => scene.getObjectByName('portrait curtain')!.scale.y;
  const packed = () => scene.getObjectByName('case with a leather foot')!.visible;
  const stage = await make(q);
  expect(packed()).toBe(true); expect(curtain()).toBeGreaterThan(.95);
  q.act(CASE, 'claim'); q.act(CASE, 'sole'); q.act(CASE, 'packer', 2); stage.draw();
  expect(packed()).toBe(true);
  q.act(CASE, 'packer', 1); stage.draw(); expect(packed()).toBe(false);
  q.act(FACES, 'ratchet'); q.act(FACES, 'hold'); stage.draw();
  expect(curtain()).toBeLessThan(.1);
  q.act(FACES, 'step'); q.visit.keep(); stage.end();
  const back = await make(shift(shelf));
  expect(packed()).toBe(false); expect(curtain()).toBeLessThan(.1);
  expect(scene.getObjectByName('foreman wheel')!.rotation.z).toBeCloseTo(Math.PI);
  back.end(); expect(scene.children).toHaveLength(0);
});
