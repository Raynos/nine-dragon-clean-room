// A district gives its own shapes back only when nothing draws them any more. The page has given up their corners by then, so three would send them again empty, and the chip throws away the picture
import * as THREE from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import type * as District from '../../src/zone/city/district';
import { Stale } from '../../src/zone/city/stale';

const looksOf = vi.hoisted(() => vi.fn<() => Promise<object>>());
vi.mock('../../src/zone/city/district', async (all) => ({ ...await all<typeof District>(), looksOf }));
const { Dress } = await import('../../src/zone/city/dress'), { Again } = await import('../../src/zone/city/again');

test('a district that leaves is out of the scene before its own end gives its shapes back, and it ends once', async () => {
  const scene = new THREE.Scene(), floor = new THREE.Mesh(new THREE.BoxGeometry()), drawn: boolean[] = [], inScene = (): boolean => { let o: THREE.Object3D = floor; while (o.parent) o = o.parent; return o === scene; };
  looksOf.mockResolvedValue({ things: [floor], end: () => { drawn.push(inScene()); floor.geometry.dispose(); } });
  const card = { id: 'here', box: { min: { x: -50, y: 0, z: -50 }, max: { x: 50, y: 10, z: 50 } } }, all = new Map<string, unknown>();
  const dress = Object.assign(Object.create(Dress.prototype) as object, { leaving: new Map(), lidsOf: [], lids: [], away: new Set(), asksAgain: 0, hall: null, bytes: new Map(), weighedAt: new Map(), all, cards: [card], again: new Again(), coming: new Map(), tiles: [], blown: [], took: {}, seconds: 0, busy: false, guests: false, stale: new Stale(), over: { look() {}, near: () => 0 }, holds: new THREE.Scene(), asked: new Set(), borrowed: new Set(),
    make: (l: { things: THREE.Object3D[] }) => Promise.resolve(new THREE.Group().add(...l.things)), tends() {}, to: null, till: 0, order() {}, relit() {}, nets() {}, enters() {}, key: { draw() {} }, lent: { draw() {} }, indoors: { settles() {}, draw() {} }, film: false, filmed: 0, air: { follow() {}, storm: { wet: 0 }, light: { near: { lamps: [] }, filmed() {} }, power: { leaves() {} }, hours: { sun: { shadow: {} }, hour: { sun: [0] } } },
    city: { renderer: {}, scene, camera: new THREE.PerspectiveCamera(60), covered: () => false, game: () => null, cells: () => 0, hides() {}, unready() {}, *hiding() { yield; return () => { /* nothing is drawn of a city here */ }; } } }) as unknown as InstanceType<typeof Dress>;
  const goes = async (x: number, until: () => boolean): Promise<void> => { for (let i = 0; i < 200 && !until(); i++) { dress.draw(new THREE.Vector3(x, 1, 0), .5); await new Promise((r) => { setTimeout(r, 5); }); } };
  await goes(0, () => typeof all.get('here') === 'object'); expect(inScene()).toBe(true);
  await goes(400, () => !all.has('here')); expect(all.has('here')).toBe(false); expect(drawn).toEqual([false]);
});
