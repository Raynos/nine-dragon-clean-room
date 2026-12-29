// Transfer doors use one registry for the walk driver. Their pictures should
// last no longer than their neighbouring street, including during travel.
import { Scene, type Object3D, type Mesh } from 'three/webgpu';
import { afterEach, expect, test, vi } from 'vitest';
import { indoors } from '../../src/districts/dragon-gate/indoors';
import * as loader from '../../src/zone/comes';
import { goesOut, type RoomCard } from '../../src/zone/rooms/card';
import type { Offer, Zone } from '../../src/zone/open';
import part from '../../src/zone/open/rooms';
import { SaveShelf } from './saves/shelf';

vi.mock('../../src/zone/city/district', async original => {
  const actual = await original<typeof import('../../src/zone/city/district')>();
  return { ...actual, CARDS: actual.CARDS.filter(c => c.id === 'dragon-gate') };
});
afterEach(() => vi.restoreAllMocks());
const enterable = indoors.filter(c => !c.shut && !c.street);
const at = goesOut(enterable[0]!).at;
const far = { x: -236, y: 385, z: -218 };
interface Door { of: string; card: RoomCard; sign: Object3D; front: Object3D | null }
function start(warm: () => Promise<void> = async () => {}, covered?: (work: () => Promise<void>) => Promise<void>) {
  const scene = new Scene(), p = { ...at }, visit = new SaveShelf('square').visit();
  let offers: readonly Offer[] = [];
  const game = { hero: { pos: p }, cam: { yaw: 0, pitch: 0 }, scene, view: { makes: warm }, sound() {} };
  const o = { visit, game, covered, clock: { day: () => 1 }, offers: (a: Offer[]) => { offers = a; } } as unknown as Zone;
  const run = part.begin(o)!;
  const group = scene.getObjectByName('doors of rooms')!, doors = group.userData.doors as Door[];
  const tick = (q = p): void => { Object.assign(p, q); run.tick!(.51); };
  return { scene, tick, group, doors, offers: () => offers, end: () => run.end!() };
}
function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}

test('leave, revisit and leave the same transfer doors four times with no old graphics or stale prompts', async () => {
  const { group, doors, scene, tick, end, offers } = start();
  try {
    for (let i = 0; i < 4; i++) {
      tick(at);
      await vi.dynamicImportSettled();
      tick();
      expect(doors.map(d => d.card.id)).toEqual(enterable.map(c => c.id));
      expect(doors.every(d => d.front === null || d.sign === d.front)).toBe(true);
      expect(offers().some(q => q.id === 'into dragon-gate/' + enterable[0].id)).toBe(true);
      const released = vi.fn();
      let meshes = 0;
      group.traverse(o => {
        const g = (o as Mesh).geometry;
        if (g) { g.addEventListener('dispose', released); meshes++; }
      });
      expect(meshes).toBeGreaterThan(0);
      tick(far);
      expect(released).toHaveBeenCalledTimes(meshes);
      expect(group.children).toHaveLength(0);
      expect(doors).toHaveLength(0);
      expect(offers()).toHaveLength(0);
      expect(scene.children).toEqual([group]);
    }
  } finally { end(); }
  expect(scene.children).toHaveLength(0);
});

test('an old import finishing after re-entry cannot double the door registry or recreate a closed visit', async () => {
  const first = deferred<typeof indoors>(), second = deferred<typeof indoors>(), late = deferred<typeof indoors>();
  vi.spyOn(loader, 'comes').mockImplementationOnce(() => first.promise as Promise<never>)
    .mockImplementationOnce(() => second.promise as Promise<never>).mockImplementationOnce(() => late.promise as Promise<never>);
  const { tick, doors, end, group, scene } = start();
  tick(at); tick(far); tick(at);
  second.resolve(indoors); await second.promise;
  expect(doors.length).toBe(enterable.length);
  first.resolve(indoors); await first.promise;
  expect(doors.length).toBe(enterable.length);
  expect(group.children).toHaveLength(1);
  tick(far); tick(at); end();
  late.resolve(indoors); await late.promise;
  expect(doors.length).toBe(0);
  expect(scene.children).toHaveLength(0);
});

test('a departed room finishing its shader warmup cannot replace its successor', async () => {
  const old = deferred<void>();
  const warm = vi.fn().mockImplementationOnce(() => old.promise).mockResolvedValue(undefined);
  const { tick, doors, scene, end } = start(warm);
  try {
    tick(at); await vi.dynamicImportSettled(); tick();
    await Promise.resolve();
    expect(warm).toHaveBeenCalledTimes(1);
    tick(far); tick(at); await vi.dynamicImportSettled(); tick();
    await Promise.resolve();
    const before = [...scene.children];
    old.resolve(); await old.promise; await Promise.resolve();
    expect(warm).toHaveBeenCalledTimes(2);
    expect(doors).toHaveLength(enterable.length);
    expect(scene.children).toEqual(before);
  } finally { end(); }
  expect(scene.children).toHaveLength(0);
});

test('ending during the entrance cover cannot create a room when the cover arrives', async () => {
  const cover = deferred<void>();
  const enter = vi.fn(async (work: () => Promise<void>) => { await cover.promise; await work(); });
  const { tick, scene, offers, end } = start(undefined, enter);
  tick(at); await vi.dynamicImportSettled(); tick();
  offers().find(q => q.id === 'into dragon-gate/' + enterable[0].id)!.press();
  expect(enter).toHaveBeenCalledOnce();
  end();
  cover.resolve();
  await enter.mock.results[0].value;
  expect(scene.children).toHaveLength(0);
});
