import * as THREE from 'three/webgpu';
import { afterEach, expect, test, vi } from 'vitest';
import type * as District from '../../src/zone/city/district';
import { Stale } from '../../src/zone/city/stale';

const looksOf = vi.hoisted(() => vi.fn<() => Promise<object>>());
vi.mock('../../src/zone/city/district', async (all) => ({ ...await all<typeof District>(), looksOf }));
const { Dress } = await import('../../src/zone/city/dress'), { Again } = await import('../../src/zone/city/again');
afterEach(() => { vi.restoreAllMocks(); looksOf.mockReset(); });

/** the city with one district, 100 m wide, and nothing else. `goes` lets so many seconds pass with him there, and says how often its look has been asked for */
function city(): { goes(s: number, x?: number): Promise<number>; is(): unknown; dress: InstanceType<typeof Dress> } {
  const card = { id: 'here', box: { min: { x: -50, y: 0, z: -50 }, max: { x: 50, y: 10, z: 50 } } }, all = new Map<string, unknown>();
  const dress = Object.assign(Object.create(Dress.prototype) as object, { leaving: new Map(), lidsOf: [], lids: [], away: new Set(), asksAgain: 0, hall: null, bytes: new Map(), weighedAt: new Map(), all, cards: [card], again: new Again(), coming: new Map(), tiles: [], blown: [], took: {}, seconds: 0, busy: false, guests: false, stale: new Stale(), over: { look() {}, near: () => 0 }, holds: new THREE.Scene(),
    make: () => Promise.resolve(new THREE.Group()), tends() {}, to: null, till: 0, order() {}, relit() {}, nets() {}, enters() {}, key: { draw() {} }, lent: { draw() {} }, indoors: { settles() {}, draw() {} }, film: false, filmed: 0, air: { follow() {}, storm: { wet: 0 }, light: { near: { lamps: [] }, filmed() {} }, hours: { sun: { shadow: {} }, hour: { sun: [0] } } },
    city: { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(60), covered: () => false, game: () => null, cells: () => 0, hides() {}, unready() {}, *hiding() { yield; return () => { /* nothing is drawn of a city here */ }; } } }) as unknown as InstanceType<typeof Dress>;
  return { dress, is: () => all.get('here'), async goes(s, x = 0) { for (let t = 0; t < s; t += .5) { dress.draw(new THREE.Vector3(x, 1, 0), .5); await new Promise((r) => { setTimeout(r, 0); }); } return looksOf.mock.calls.length; } };
}
const lost = new TypeError('Failed to fetch dynamically imported module: https://x/look.js'), FAR = 400;

test('a district whose script does not come is asked for again after 2, 5, 15, 30, 60 and 120 s, once more when he comes back, and then no more', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {}); looksOf.mockRejectedValue(lost); const { goes, is } = city();
  expect(await goes(1.5)).toBe(1); expect(is()).toBe('broken'); expect(await goes(1.5)).toBe(2); expect(await goes(4)).toBe(2); expect(await goes(2)).toBe(3); expect(await goes(13)).toBe(3); expect(await goes(3)).toBe(4);
  expect(await goes(25)).toBe(4); expect(await goes(4)).toBe(5); expect(await goes(61)).toBe(6); expect(await goes(121)).toBe(7);
  expect(await goes(200)).toBe(7); expect(await goes(5, FAR)).toBe(7); expect(await goes(60)).toBe(8); expect(await goes(5, FAR)).toBe(8); expect(await goes(60)).toBe(8);
});

test('it stands there as soon as its script comes, and also when he travels to it', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {}); looksOf.mockRejectedValueOnce(lost).mockResolvedValue({}); const one = city(); await one.goes(4); expect(one.is()).toMatchObject({ card: { id: 'here' } }); expect(await one.goes(30)).toBe(2);
  looksOf.mockReset(); looksOf.mockRejectedValueOnce(lost).mockResolvedValue({}); const two = city(), at = { x: 0, y: 1, z: 0 }; await two.dress.round(at); expect(two.is()).toBe('broken'); await two.dress.round(at); expect(two.is()).toMatchObject({ card: { id: 'here' } });
});

test('the same when it is a picture or another file of it that was refused, but not when a file is not there', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  for (const why of ['this picture did not come: work-wire.webp', 'props: 503', "the gorge's houses answered 429", 'Failed to fetch']) { looksOf.mockReset(); looksOf.mockRejectedValueOnce(new Error(why)).mockResolvedValue({}); const one = city(); await one.goes(4); expect(one.is(), why).toMatchObject({ card: { id: 'here' } }); }
  looksOf.mockReset(); looksOf.mockRejectedValue(new Error('props: 404')); expect(await city().goes(40)).toBe(1);
});

test('a look that came and then failed is not asked for again', async () => {
  const said = vi.spyOn(console, 'warn').mockImplementation(() => {}); looksOf.mockRejectedValue(new TypeError("Cannot read properties of undefined (reading 'at')")); const { goes } = city();
  expect(await goes(40)).toBe(1); await goes(5, FAR); expect(await goes(10)).toBe(1); expect(said).toHaveBeenCalledTimes(1);
});
