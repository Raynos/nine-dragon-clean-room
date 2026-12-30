// Two districts come in one after the other, and the light of the first is still being worked out when the second one's lamps are there. The
// late answer is about another list of lamps: taken for this one, it left the last lamps without a number, and all that is lit went black and blue.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { CityLight, type Source } from '../../../src/look/light/light';
import { upright } from '../../../src/look/light/boxes';
import { readWalls } from '../../../src/look/light/wall-changes';
import { stepAt } from '../../../src/look/light/near';
import { TEXELS } from '../../../src/look/light/round';

interface Ask { do: string; aside?: boolean; which?: 'fine' | 'coarse'; burns?: Float32Array; lamps?: Float32Array; age?: number; boxes?: Float32Array; reuse?: Int32Array }
class Still { static all: Still[] = []; asked: Ask[] = []; onmessage: ((e: { data: unknown }) => void) | null = null; constructor() { Still.all.push(this); } /** (on a phone one thread does both: what is marked as an aside is put down as the second one's, which is what it is there) */ postMessage(q: Ask): void { const { aside, ...plain } = structuredClone(q); if (!aside) { this.asked.push(plain); return; } const second = Still.all[1] ?? new Still(); second.onmessage = this.onmessage; second.asked.push(plain); } terminate(): void { /* nothing runs */ } }
beforeEach(() => { Still.all = []; vi.stubGlobal('Worker', Still); }); afterEach(() => { vi.unstubAllGlobals(); });

const lamps = (n: number): Source[] => Array.from({ length: n }, (_, i) => ({ at: [i, 2, 0], colour: [1, .8, .6], power: 20, reach: 8 }));
const block = { fine: { cell: 2, nx: 48, ny: 32, nz: 48 }, coarse: { cell: 8, nx: 64, ny: 64, nz: 64 } };
/** the answer to a bake, as worker.ts gives it: with the openness of each lamp in the list it was asked about */
const answer = (q: Ask, count: number, age: number | undefined): unknown => { const { nx, ny, nz } = block[q.which!], n = nx * ny * nz * 4; return { did: 'bake', age, which: q.which, low: [0, 0, 0], ms: 1, lamps: new Uint16Array(n), bounce: new Uint16Array(n), way: new Uint8Array(n), open: new Float32Array(count).fill(.9), airy: null }; };

test('a late answer about the lamps before does not touch the lamps of now', () => {
  const renderer = { initTexture() {}, backend: { isWebGPUBackend: true, get: () => ({ texture: {} }), device: { queue: { writeTexture() {} } } } } as unknown as THREE.WebGPURenderer;
  const light = new CityLight(renderer, [], lamps(3), { phone: true }), [slow] = Still.all as [Still], eye = new THREE.Vector3(), bakes = (): Ask[] => slow.asked.filter((q) => q.do === 'bake'), opens = (): Ask[] => slow.asked.filter((q) => q.do === 'open');
  light.daylight(5); light.follow(eye, .016); const first = bakes()[0]!; expect(first.which).toBe('coarse');
  light.relit([], lamps(8)); slow.onmessage!({ data: answer(first, 3, opens()[0]!.age) });
  expect(light.burns.length, 'one number for each lamp of now').toBe(8);
  // and the light goes on: it asks for the new lamps, and takes what comes
  for (let i = 0; i < 40 && bakes().length < 2; i++) light.follow(eye, .016);
  const second = bakes()[1]!; expect(second.burns!.length).toBe(8); expect([...second.burns!].every(Number.isFinite)).toBe(true);
  slow.onmessage!({ data: answer(second, 8, opens()[1]!.age) }); expect(light.burns.length).toBe(8); expect([...light.burns].every(Number.isFinite)).toBe(true); expect(Math.max(...light.burns), 'under the open noon sky they go out').toBeLessThan(.5);
});

test('after other lamps the wide grid is made first: the fine one takes its sky from it, and was black without', () => {
  const renderer = { initTexture() {}, backend: { isWebGPUBackend: true, get: () => ({ texture: {} }), device: { queue: { writeTexture() {} } } } } as unknown as THREE.WebGPURenderer;
  for (const before of [2, 3]) {
    Still.all = []; const light = new CityLight(renderer, [], lamps(3), { phone: true }), [slow] = Still.all as [Still], eye = new THREE.Vector3(), bakes = (): Ask[] => slow.asked.filter((q) => q.do === 'bake');
    const on = (n: number): void => { for (let i = 0; i < 200 && bakes().length < n; i++) light.follow(eye, .016); expect(bakes()).toHaveLength(n); }, age = (): number | undefined => slow.asked.filter((q) => q.do === 'open').at(-1)!.age;
    on(1); for (let n = 1; n <= before; n++) { slow.onmessage!({ data: answer(bakes()[n - 1]!, 3, age()) }); light.again(); on(n + 1); }
    const old = bakes()[before]!, of = age(); light.relit([], lamps(8)); slow.onmessage!({ data: answer(old, 3, of) }); on(before + 2); expect(bakes()[before + 1]!.which, `after ${before} bakes`).toBe('coarse');
  }
});

describe('a lamp in somebody\'s hand', () => {
  const renderer = { initTexture() {}, backend: { isWebGPUBackend: true, get: () => ({ texture: {} }), device: { queue: { writeTexture() {} } } } } as unknown as THREE.WebGPURenderer, eye = new THREE.Vector3();
  const made = () => { const light = new CityLight(renderer, [], lamps(3), { phone: true }), [slow, quick] = Still.all as [Still, Still]; light.follow(eye, .016);
    const rounds = (): { lamps: number[]; at: number[] }[] => quick.asked.filter((q) => q.do === 'round') as never, bakes = (): Ask[] => slow.asked.filter((q) => q.do === 'bake'), age = (slow.asked[0] as Ask).age, saw = (lamp: number): void => { quick.onmessage!({ data: { did: 'round', age, lamp, map: new Float32Array(TEXELS) } }); };
    /** the bake that is out comes in, and the next one is asked for */ const next = (): Ask => { const was = bakes().length; slow.onmessage!({ data: answer(bakes()[was - 1]!, 3, age) }); for (let i = 0; i < 200 && bakes().length === was; i++) light.follow(eye, .016); return bakes().at(-1)!; };
    return { light, slow, quick, rounds, bakes, saw, next }; };
  test('picked up, the grids are made again once without it', () => {
    const { light, next } = made(), again = vi.spyOn(light, 'again'); light.carry(1, 3, 1.5, 4); light.carry(1, 3.1, 1.5, 4); light.carry(1, 3.2, 1.5, 4); expect(again).toHaveBeenCalledTimes(1); expect([...next().burns!]).toEqual([1, 0, 1]);
  });
  test('a moving light keeps its shadow and intensity while neighbouring streets stream, even if its number changes', () => {
    const { light, saw, rounds } = made();
    const intensity = (n: number): number => {
      const { data, place } = light.near as unknown as { data: THREE.Vector4[]; place: Map<number, number> };
      return data[data.length / 2 + place.get(n)!]!.x;
    };
    const fish = light.lamps[1]!;
    light.carry(1, 3.1, 1.5, 4);
    saw(1);
    for (let i = 0; i < 40; i++) light.follow(eye, .016);
    const before = intensity(1);
    expect(before).toBeGreaterThan(5);
    const k = rounds().length;
    // Same nominal starting point for two different carriers.
    light.relit([], [fish, ...lamps(3)]);
    light.carry(0, 3.18, 1.5, 4);
    light.follow(eye, .016);
    expect(intensity(0)).toBeCloseTo(before, 5);
    expect(intensity(2)).toBe(0);
    expect(rounds().slice(k).flatMap(r => r.lamps).filter(n => n === 0)).toHaveLength(1);
    // A different source has no right to the old lamp's shadow.
    light.relit([], lamps(3));
    light.carry(1, 3.19, 1.5, 4);
    light.follow(eye, .016);
    expect(intensity(1)).toBe(0);
    light.dispose();
  });
  test('put down, both workers hear where before the next bake, and it is in the grids again', () => {
    const { light, slow, quick, next } = made(); light.carry(1, 3, 1.5, 4); light.putDown(1); const set = { do: 'set', lamp: 1, at: [3, 1.5, 4] }; expect(quick.asked).toContainEqual(set); const at = slow.asked.findIndex((q) => q.do === 'set'); expect(slow.asked[at]).toEqual(set);
    const bake = next(); expect(slow.asked.indexOf(bake)).toBeGreaterThan(at); expect([...bake.burns!]).toEqual([1, 1, 1]); expect(quick.asked.at(-1), 'and its shade is that of the place').toMatchObject({ do: 'round', lamps: [1], at: [3, 1.5, 4] });
  });
  test('one open question at a time, then with its newest place; none for a hand\'s breadth', () => {
    const { light, rounds, saw } = made(); for (const l of [0, 1, 2]) saw(l); light.carry(1, 3, 1.5, 4); expect(rounds().at(-1)).toMatchObject({ lamps: [1], at: [3, 1.5, 4] }); const n = rounds().length;
    light.carry(1, 4, 1.5, 4); light.carry(1, 5, 1.5, 4); expect(rounds()).toHaveLength(n); saw(1); light.carry(1, 5.5, 1.5, 4); expect(rounds()).toHaveLength(n + 1); expect(rounds().at(-1)!.at).toEqual([5.5, 1.5, 4]); saw(1); light.carry(1, 5.6, 1.5, 4); expect(rounds()).toHaveLength(n + 1);
    expect([stepAt(3), stepAt(20), stepAt(40)]).toEqual([.2, .5, 1]);
  });
});

test('while he plays the near grid comes first after other lamps, then the wide one, and the near one once more; and the slow thread is told that it may rest', () => {
  let covered = false;
  vi.stubGlobal('document', { documentElement: { dataset: { shown: 'yes' } }, body: { classList: { contains: (key: string) => covered && key === 'loading' } } });
  const renderer = { initTexture() {}, backend: { isWebGPUBackend: true, get: () => ({ texture: {} }), device: { queue: { writeTexture() {} } } } } as unknown as THREE.WebGPURenderer;
  const after = (kept: boolean, journey = false): string[] => {
    covered = false;
    Still.all = []; const light = new CityLight(renderer, [], lamps(3), { phone: true }), [slow] = Still.all as [Still], eye = new THREE.Vector3(), bakes = (): Ask[] => slow.asked.filter((q) => q.do === 'bake'), age = (): number | undefined => slow.asked.filter((q) => q.do === 'open').at(-1)!.age;
    const next = (n: number): void => { const was = bakes().length; slow.onmessage!({ data: { ...answer(bakes().at(-1)!, n, age()) as object, kept } }); for (let i = 0; i < 200 && bakes().length === was; i++) light.follow(eye, .016); };
    light.follow(eye, .016); expect(slow.asked).toContainEqual({ do: 'rests', on: true }); next(3); next(3);
    if (journey) {
      covered = true; light.follow(eye, .016); expect(slow.asked).toContainEqual({ do: 'rests', on: false });
      eye.x += 160;
    }
    const n = bakes().length; light.relit([], lamps(8)); for (let i = 0; i < 40; i++) light.follow(eye, .016); while (bakes().length < n + 3) { const was = bakes().length; next(bakes().at(-1)!.burns!.length); if (bakes().length === was) break; }
    return bakes().slice(n).map((q) => q.which!);
  };
  { /* (a list with every answer: the wide one is not put off for ever) */
    Still.all = []; const light = new CityLight(renderer, [], lamps(3), { phone: true }), [slow] = Still.all as [Still], eye = new THREE.Vector3(), bakes = (): Ask[] => slow.asked.filter((q) => q.do === 'bake'), age = (): number | undefined => slow.asked.filter((q) => q.do === 'open').at(-1)!.age;
    light.follow(eye, .016); let n = 3; const step = (): void => { const was = bakes().length, of = age(), had = n; light.relit([], lamps(++n)); slow.onmessage!({ data: answer(bakes().at(-1)!, had, of) }); for (let i = 0; i < 200 && bakes().length === was; i++) light.follow(eye, .016); }; for (let i = 0; i < 9; i++) step();
    expect(bakes().map((q) => q.which)).toEqual(['coarse', 'fine', 'fine', 'fine', 'coarse', 'fine', 'fine', 'fine', 'coarse', 'fine']);
  }
  expect(after(false)).toEqual(['fine', 'coarse', 'fine']); expect(after(true), 'its own wide grid is empty: that one first').toEqual(['coarse', 'fine']);
  expect(after(false, true), 'the cover lifts long before the new wide grid arrives').toEqual(['fine', 'coarse', 'fine']);
  expect(after(true, true), 'a cached answer still has no sky in the worker').toEqual(['coarse', 'fine']);
});

test('the shade list advances twice during a bake and the grid uses its own offsets', () => {
  const renderer = { initTexture() {}, backend: { isWebGPUBackend: true, get: () => ({ texture: {} }), device: { queue: { writeTexture() {} } } } } as unknown as THREE.WebGPURenderer;
  const wall = (x: number) => ({ x, y: 1, z: 0, hx: .4, hy: 1, hz: .4 });
  const base = [wall(1), wall(2)], more = [wall(3), ...base], last = [base[1]!, more[0]!];
  const light = new CityLight(renderer, base, lamps(3)), [slow, quick] = Still.all as [Still, Still];
  const opens = (w: Still) => w.asked.filter((q) => q.do === 'open');
  const tick = () => light.follow(new THREE.Vector3(), .016);
  light.daylight(5); tick();
  light.relit(more, lamps(4)); tick();
  light.relit(last, lamps(5)); tick();
  expect(opens(slow)).toHaveLength(1);
  slow.onmessage!({ data: answer(slow.asked.find((q) => q.do === 'bake')!, 3, opens(slow)[0]!.age) });
  tick();
  const read = (w: Still) => opens(w).reduce((old, q) => readWalls(q.boxes!, q.reuse, old), new Float32Array(0) as Float32Array);
  expect(opens(quick).map((q) => q.boxes!.length)).toEqual([12, 6, 0]);
  expect(opens(slow).map((q) => q.boxes!.length)).toEqual([12, 6]);
  expect(read(quick)).toEqual(upright(last));
  expect(read(slow)).toEqual(upright(last));
  light.rebuilt(base, [-4, -4, -4, 4, 4, 4]);
  light.relit(more, lamps(4)); tick();
  expect(opens(quick).at(-1)!.boxes).toEqual(upright(more));
});

test('lists that come while the slow thread works wait for its answer, and only the last of them is sent', () => {
  const renderer = { initTexture() {}, backend: { isWebGPUBackend: true, get: () => ({ texture: {} }), device: { queue: { writeTexture() {} } } } } as unknown as THREE.WebGPURenderer;
  const light = new CityLight(renderer, [], lamps(3), { phone: true }), [slow, quick] = Still.all as [Still, Still], eye = new THREE.Vector3(), of = (w: Still, what: string): Ask[] => w.asked.filter((q) => q.do === what);
  light.daylight(5); light.follow(eye, .016); const first = of(slow, 'bake')[0]!; for (const n of [5, 6, 7]) light.relit([], lamps(n)); light.relit([], lamps(8)); light.follow(eye, .016);
  expect(of(slow, 'open').length, 'it is at work').toBe(1); expect(of(quick, 'open').map((q) => q.lamps!.length / 8), 'one list a picture').toEqual([3, 8]);
  slow.onmessage!({ data: answer(first, 3, of(slow, 'open')[0]!.age) }); for (let i = 0; i < 60 && of(slow, 'bake').length < 2; i++) light.follow(eye, .016);
  expect(of(slow, 'open').map((q) => q.lamps!.length / 8)).toEqual([3, 8]); expect(slow.asked.map((q) => q.do + (q.which ?? '')).slice(-2)).toEqual(['open', 'bakecoarse']);
});

test('a lamp that is out by day stays out when a district comes in, and a new one there is not lit first', () => {
  const renderer = { initTexture() {}, backend: { isWebGPUBackend: true, get: () => ({ texture: {} }), device: { queue: { writeTexture() {} } } } } as unknown as THREE.WebGPURenderer;
  const light = new CityLight(renderer, [], lamps(3), { phone: true }), [slow] = Still.all as [Still], eye = new THREE.Vector3(); light.daylight(5); light.follow(eye, .016);
  const { nx, ny, nz } = light.grids.coarse.block; slow.onmessage!({ data: { ...(answer(slow.asked.find((q) => q.do === 'bake')!, 3, slow.asked[0]!.age) as object), airy: new Uint8Array(nx * ny * nz).fill(230), low: [-nx / 2, -ny / 2, -nz / 2] } }); expect(Math.max(...light.burns)).toBeLessThan(.5);
  light.relit([], [...lamps(5), { ...lamps(1)[0]!, at: [9, 2, 0], inside: true }]); expect(Math.max(...light.burns.slice(0, 5))).toBeLessThan(.5); expect(light.burns[5], 'in a room no daylight reaches').toBe(1);
});

test('the fine grid stays where it is while he goes to and fro over the line between two places, and follows whoever goes on', () => {
  const renderer = { initTexture() {}, backend: { isWebGPUBackend: true, get: () => ({ texture: {} }), device: { queue: { writeTexture() {} } } } } as unknown as THREE.WebGPURenderer;
  const light = new CityLight(renderer, [], lamps(3), { phone: true }), [slow] = Still.all as [Still], eye = new THREE.Vector3(), fine = (): [number, number, number][] => slow.asked.filter((q) => q.which === 'fine').map((q) => (q as unknown as { low: [number, number, number] }).low);
  const goes = (z: number): void => { eye.z = z; for (let i = 0, had = -1; i < 60; i++) { light.follow(eye, .016); const asked = slow.asked.filter((q) => q.do === 'bake'), last = asked.at(-1)!; if (asked.length !== had && (light as unknown as { busy: boolean }).busy) slow.onmessage!({ data: answer(last, 3, slow.asked.find((q) => q.do === 'open')!.age) }); had = asked.length; } };
  // (cells of 2 m: the middles lie 12 m apart, the line between them at 6)
  goes(5); const made = fine().length; for (const z of [7, 5, 8, 4]) goes(z); expect(fine().length, 'to and fro').toBe(made);
  goes(11); expect(fine().length, 'and on').toBe(made + 1); expect(fine().at(-1)![2]).toBe(fine()[made - 1]![2] + 6);
});

test('a new list goes to the two threads in two pictures, and nothing is worked out for its lamps before the slow one has it', () => {
  const renderer = { initTexture() {}, backend: { isWebGPUBackend: true, get: () => ({ texture: {} }), device: { queue: { writeTexture() {} } } } } as unknown as THREE.WebGPURenderer;
  const light = new CityLight(renderer, [], lamps(3), { phone: true }), [slow, quick] = Still.all as [Still, Still], eye = new THREE.Vector3(), opens = (w: Still): Ask[] => w.asked.filter((q) => q.do === 'open');
  light.follow(eye, .016); slow.onmessage!({ data: answer(slow.asked.find((q) => q.do === 'bake')!, 3, opens(slow)[0]!.age) }); for (let i = 0; i < 200; i++) light.follow(eye, .016);
  for (let i = 0; i < 9 && !light.still; i++) { const q = slow.asked.filter((x) => x.do === 'bake').at(-1)!; slow.onmessage!({ data: answer(q, 3, opens(slow)[0]!.age) }); for (let n = 0; n < 200; n++) light.follow(eye, .016); }
  expect(light.still).toBe(true); const had = slow.asked.length; light.relit([], lamps(8));
  light.follow(eye, .016); expect(opens(quick)).toHaveLength(2); expect(slow.asked.slice(had), 'the slow one has not heard of it, and is asked nothing').toEqual([]);
  light.follow(eye, .016); expect(slow.asked.slice(had).map((q) => q.do)).toEqual(['open', 'bake']); expect(slow.asked.at(-1)!.burns).toHaveLength(8);
});
