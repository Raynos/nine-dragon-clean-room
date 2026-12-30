// A district comes or goes, and all lamps and walls are listed anew (src/zone/city/dress.ts `relit`, src/look/light/light.ts `relisted`): piece by piece while he plays, and he never sees half a list.
import * as THREE from 'three/webgpu';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { upright, uprights, type Turned } from '../../src/look/light/boxes';
import { CityLight, type Source } from '../../src/look/light/light';
import { Power } from '../../src/look/light/power';
import { Dress } from '../../src/zone/city/dress';

interface Ask { do: string; boxes?: Float32Array }
class Still { static all: Still[] = []; asked: Ask[] = []; onmessage: unknown = null; constructor() { Still.all.push(this); } postMessage(q: Ask): void { this.asked.push(structuredClone(q)); } terminate(): void { /* nothing runs */ } }
let waits: (() => void)[] = []; const page = { documentElement: { dataset: { shown: 'yes' as string | undefined } }, body: { classList: { contains: () => false } } };
beforeEach(() => { waits = []; Still.all = []; page.documentElement.dataset.shown = 'yes'; vi.stubGlobal('Worker', Still); vi.stubGlobal('document', page); vi.stubGlobal('requestAnimationFrame', (f: () => void) => waits.push(f)); }); afterEach(() => { vi.unstubAllGlobals(); });
const picture = async (): Promise<void> => { for (const f of waits.splice(0)) f(); for (let i = 0; i < 8; i++) await new Promise((r) => { setImmediate(r); }); };
const walls = (n: number, x = 0): Turned[] => Array.from({ length: n }, (_, i) => ({ x: x + i, y: 1, z: 0, hx: .4, hy: 1, hz: .4 })), lamps = (n: number, z = 0): Source[] => Array.from({ length: n }, (_, i) => ({ at: [i, 2, z], colour: [1, .8, .6], power: 20, reach: 8 }));
const all = <T>(work: Generator<undefined, T>): { is: T; steps: number } => { let r = work.next(), steps = 1; while (!r.done) { r = work.next(); steps++; } return { is: r.value, steps }; };

it('sixty thousand walls take many steps, and give the same boxes as in one go', () => {
  const some = walls(60_000), { is, steps } = all(uprights(some)); expect(steps).toBeGreaterThan(20); expect(is.length).toBe(360_000); expect(is).toEqual(upright(some)); const more = [...some.slice(0, 30_000), ...walls(700, 1e5), ...some.slice(31_000)]; expect(all(uprights(more)).is).toEqual(upright(more.map((q) => ({ ...q }))));
});
it('until the new list is whole every lamp stays as it was, and then all of it changes at once', () => {
  const renderer = { initTexture() {}, backend: { isWebGPUBackend: true, get: () => ({ texture: {} }), device: { queue: { writeTexture() {} } } } } as unknown as THREE.WebGPURenderer;
  const light = new CityLight(renderer, walls(3), lamps(3), { phone: true }), burns = light.burns, near = vi.spyOn(light.near, 'set'), work = light.relisted(walls(20_000), lamps(8)); burns.set([.25, .5, .75]); let r = work.next(), n = 1; while (!r.done) { expect(light.burns).toBe(burns); expect(near).not.toHaveBeenCalled(); r = work.next(); n++; }
  expect(n).toBeGreaterThan(5); expect(light.burns).toBe(burns); r.value(); expect(light.burns).toHaveLength(8); expect([...light.burns.slice(0, 3)]).toEqual([.25, .5, .75]); expect(near).toHaveBeenCalledTimes(1);
  /* (on a phone one thread works both lists, and gets the walls once) */ light.follow(new THREE.Vector3(), .016); expect(Still.all).toHaveLength(1); expect(Still.all.flatMap((w) => w.asked).filter((q) => q.do === 'open' && q.boxes?.length).at(-1)!.boxes).toEqual(upright(walls(20_000)));
});
it('reads the latest light levels by address if a neighbour arrived while the list was waiting', () => {
  const renderer = { initTexture() {}, backend: { isWebGPUBackend: true, get: () => ({ texture: {} }), device: { queue: { writeTexture() {} } } } } as unknown as THREE.WebGPURenderer;
  const [a, b] = lamps(2), light = new CityLight(renderer, [], [a!, b!], { phone: true });
  const apply = all(light.relisted([], [{ ...b!, few: true }, lamps(1, 4)[0]!, a!])).is;
  light.relit([], [b!, a!, { ...b! }]);
  light.burns.set([.25, .5, .75]);
  light.level(1, .125);
  light.level(2, .625);
  apply();
  expect([...light.burns]).toEqual([.75, 1, .5]);
  expect([...(light as unknown as { levels: Float32Array }).levels]).toEqual([.625, 1, .125]);
  expect(light.near.few).toEqual([0]);
  expect([...light.near.lamps.slice(0, 8)]).toEqual([1, 2, 0, 8, 20, 16, 12, 0]);
});
/** as much of the dress as listing needs */
const dressed = (): { dress: { relit(): void }; all: Map<string, { first: number }>; listed: number[]; comes(id: string, n: number): void; goes(id: string): void } => {
  // A circuit can still be occupied while the old district leaves the scene.
  const power = new Power(null, []);
  const listed: number[] = [], on = new Map<string, { first: number }>(), stands = walls(30_000), dress = Object.assign(Object.create(Dress.prototype) as object, { all: on, bare: new Map(), beside: [], spare: 0, relisting: null, ended: false, stale: { now() {} }, city: { stands, there: () => true }, air: { power, light: { *relisted(solids: Turned[], l: Source[]) { yield; const n = l.length; expect(solids.length).toBeGreaterThan(29_000); return () => { listed.push(n); }; } } } }) as unknown as { relit(): void };
  const card = (id: string): object => ({ id, box: { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } } }); return { dress, all: on, listed, comes(id, n) { on.set(id, { first: -1, card: card(id), looks: { lamps: lamps(n).map((l) => ({ ...l, kind: 'lamp' })), solids: walls(5) } } as never); dress.relit(); }, goes(id) { on.delete(id); dress.relit(); } };
};
it('redraws the sun when the walls appear or change, never for the lamp list alone', () => {
  const { all: on, comes, dress } = dressed(), now = vi.fn(), hides = vi.fn();
  const stage = dress as unknown as { stale: { now(): void }; city: { hides(): void }; covers(q: object): void };
  stage.stale.now = now; stage.city.hides = hides;
  page.documentElement.dataset.shown = undefined;
  comes('a', 3);
  const block = on.get('a')!;
  expect(block.first).toBe(0);
  expect(now).not.toHaveBeenCalled();
  stage.covers(Object.assign(block, { facades: { ready: () => false } }));
  expect(now).toHaveBeenCalledTimes(1);
  stage.covers(Object.assign(block, { facades: { ready: () => true } }));
  expect(now).toHaveBeenCalledTimes(2);
  dress.relit();
  expect(now).toHaveBeenCalledTimes(2);
});
it('while he plays nothing of it falls into the picture in which the district came, and its own lamps have their numbers only with the list', async () => {
  const { all: on, listed, comes, goes } = dressed(); comes('a', 3); comes('b', 4); expect(listed).toEqual([]); expect(on.get('a')!.first).toBe(-1); for (let i = 0; i < 60 && listed.length < 1; i++) { expect(on.get('a')!.first).toBe(-1); await picture(); }
  expect(on.get('a')!.first).toBe(0); expect(on.get('b')!.first).toBe(3); for (let i = 0; i < 60 && waits.length; i++) await picture(); const n = listed.length, last = listed.at(-1)!; goes('a'); expect(listed).toHaveLength(n); for (let i = 0; i < 60 && listed.length === n; i++) await picture(); expect(listed.at(-1)).toBe(last - 3); expect(on.get('b')!.first).toBe(0);
});
it('behind a cover it is done at once, also when he had it in the works', async () => {
  const { all: on, listed, comes } = dressed(); page.documentElement.dataset.shown = undefined; comes('a', 3); expect(listed).toHaveLength(1); expect(on.get('a')!.first).toBe(0); page.documentElement.dataset.shown = 'yes'; comes('b', 4); await picture(); page.documentElement.dataset.shown = undefined; comes('c', 5); expect(on.get('c')!.first).toBe(7); const most = listed.at(-1);
  for (let i = 0; i < 60; i++) await picture(); expect(listed.at(-1)).toBe(most); expect(on.get('c')!.first).toBe(7);
});
it('a district shows nothing of itself before its lamps are listed, however soon it is asked to, and comes in without them if that fails', async () => {
  const { all: on, comes, dress } = dressed(), next = vi.fn(() => false), enters = (q: object): void => { (dress as unknown as { enters(q: object, e: object): void }).enters(q, { next }); }; const early = { first: -1, dark: true, card: { id: 'x' } }; enters(early); expect(next, 'nobody has begun with the list yet').not.toHaveBeenCalled();
  comes('a', 3); const q = Object.assign(on.get('a')!, { dark: true }); for (let i = 0; i < 60 && q.first < 0; i++) { enters(q); expect(next).not.toHaveBeenCalled(); await picture(); } enters(q); expect(next).toHaveBeenCalledTimes(1);
  const said = vi.spyOn(console, 'warn').mockImplementation(() => undefined), b = { first: -1, dark: true, card: null, looks: null, streets: {} }; on.set('b', b as never); dress.relit(); for (let i = 0; i < 60 && b.dark; i++) await picture(); expect(said).toHaveBeenCalled(); expect(b.dark).toBe(false); said.mockRestore();
});
it('a district that comes just as the list begins does not break it off: it stays dark until a list of its own has its lamps', async () => {
  const { all: on, listed, comes, dress } = dressed(), said = vi.spyOn(console, 'warn').mockImplementation(() => undefined); comes('a', 3); const a = Object.assign(on.get('a')!, { dark: true });
  // (b is there and has not asked yet: src/zone/city/dress.ts waits a picture between the two)
  const like = (id: string, n: number): never => ({ first: -1, dark: true, card: { id, box: { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } } }, looks: { lamps: lamps(n).map((l) => ({ ...l, kind: 'lamp' })), solids: walls(5) } }) as never;
  on.set('b', like('b', 4)); const b = on.get('b')! as { first: number; dark?: boolean }; let n = 0; while (a.dark && n < 60) { await picture(); n++; }
  expect(said).not.toHaveBeenCalled(); expect(listed).toHaveLength(1); expect(a.first, 'its lamps are there when it shows itself').toBe(0); expect([b.first, b.dark]).toEqual([-1, true]);
  dress.relit(); for (n = 0; b.dark && n < 60; n++) await picture(); expect([a.first, b.first, b.dark]).toEqual([0, 3, false]); expect(said).not.toHaveBeenCalled(); said.mockRestore();
});
