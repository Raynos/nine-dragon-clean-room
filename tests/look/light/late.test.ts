// Two districts come in one after the other, and the light of the first is still being worked out when the second one's lamps are there. The
// late answer is about another list of lamps: taken for this one, it left the last lamps without a number, and all that is lit went black and blue.
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { CityLight, type Source } from '../../../src/look/light/light';

interface Ask { do: string; which?: 'fine' | 'coarse'; burns?: Float32Array; lamps?: Float32Array; age?: number }
class Still { static all: Still[] = []; asked: Ask[] = []; onmessage: ((e: { data: unknown }) => void) | null = null; constructor() { Still.all.push(this); } postMessage(q: Ask): void { this.asked.push(structuredClone(q)); } terminate(): void { /* nothing runs */ } }
beforeEach(() => { Still.all = []; vi.stubGlobal('Worker', Still); }); afterEach(() => { vi.unstubAllGlobals(); });

const lamps = (n: number): Source[] => Array.from({ length: n }, (_, i) => ({ at: [i, 2, 0], colour: [1, .8, .6], power: 20, reach: 8 }));
const block = { fine: { cell: 2, nx: 48, ny: 32, nz: 48 }, coarse: { cell: 8, nx: 64, ny: 64, nz: 64 } };
/** the answer to a bake, as worker.ts gives it: with the openness of each lamp in the list it was asked about */
const answer = (q: Ask, count: number, age: number | undefined): unknown => { const { nx, ny, nz } = block[q.which!], n = nx * ny * nz * 4; return { did: 'bake', age, which: q.which, low: [0, 0, 0], ms: 1, lamps: new Uint16Array(n), bounce: new Uint16Array(n), way: new Uint8Array(n), open: new Float32Array(count).fill(.9), airy: null }; };

test('a late answer about the lamps before does not touch the lamps of now', () => {
  const renderer = { initTexture() {}, backend: { isWebGPUBackend: true, get: () => ({ texture: {} }), device: { queue: { writeTexture() {} } } } } as unknown as THREE.WebGPURenderer;
  const light = new CityLight(renderer, [], lamps(3), { phone: true }), [slow] = Still.all as [Still], eye = new THREE.Vector3(), bakes = (): Ask[] => slow.asked.filter((q) => q.do === 'bake'), opens = (): Ask[] => slow.asked.filter((q) => q.do === 'open');
  light.daylight(1); light.follow(eye, .016); const first = bakes()[0]!; expect(first.which).toBe('coarse');
  light.relit([], lamps(8)); slow.onmessage!({ data: answer(first, 3, opens()[0]!.age) });
  expect(light.burns.length, 'one number for each lamp of now').toBe(8);
  // and the light goes on: it asks for the new lamps, and takes what comes
  for (let i = 0; i < 40 && bakes().length < 2; i++) light.follow(eye, .016);
  const second = bakes()[1]!; expect(second.burns!.length).toBe(8); expect([...second.burns!].every(Number.isFinite)).toBe(true);
  slow.onmessage!({ data: answer(second, 8, opens()[1]!.age) }); expect(light.burns.length).toBe(8); expect([...light.burns].every(Number.isFinite)).toBe(true); expect(Math.max(...light.burns), 'under the open noon sky they go out').toBeLessThan(.5);
});

test('a carried lamp is where its hand is, asks for its shade there, and is in no grid; a lit one is', () => {
  const renderer = { initTexture() {}, backend: { isWebGPUBackend: true, get: () => ({ texture: {} }), device: { queue: { writeTexture() {} } } } } as unknown as THREE.WebGPURenderer;
  const light = new CityLight(renderer, [], lamps(3), { phone: true }), [slow, quick] = Still.all as [Still, Still], eye = new THREE.Vector3(), rounds = (): { lamps: number[]; at: number[] }[] => quick.asked.filter((q) => q.do === 'round') as never;
  light.follow(eye, .016); expect(rounds()).toHaveLength(1); expect(rounds()[0]!.at).toHaveLength(9);
  light.carry(1, 3, 1.5, 4); expect(rounds().at(-1)).toMatchObject({ lamps: [1], at: [3, 1.5, 4] }); const asked = rounds().length; light.carry(1, 3.1, 1.5, 4); expect(rounds(), 'not for every centimetre').toHaveLength(asked);
  light.level(2, .5, true); light.level(0, 0); light.again(); light.carry(1, 3, 1.5, 4); const first = slow.asked.find((q) => q.do === 'bake')!; expect(first).toBeDefined();
  (light as unknown as { busy: boolean }).busy = false; light.follow(eye, .016); const bake = slow.asked.filter((q) => q.do === 'bake').at(-1)!; expect([...bake.burns!]).toEqual([0, 0, .5]);
});
