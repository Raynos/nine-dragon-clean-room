import { walksSeen } from '../../src/draw/walks';
import * as THREE from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import { Power } from '../../src/look/light/power';
import { Dress } from '../../src/zone/city/dress';

test('whoever comes into the city has the districts\' lamps while he is there and gives them back, and the plain city keeps its own', () => {
  type Lit = THREE.MeshStandardNodeMaterial & { lightsNode: unknown }; const m = (): Lit => new THREE.MeshPhysicalNodeMaterial() as unknown as Lit, own = {} as Lit['lightsNode'], scene = new THREE.Scene(), wall = m(), sword = m(), late = m(), face = m(), sky = new THREE.MeshBasicNodeMaterial();
  const mesh = (by: THREE.Material): THREE.Mesh => new THREE.Mesh(new THREE.BufferGeometry(), by), his = {} as Lit['lightsNode']; face.lightsNode = his; scene.add(mesh(wall));
  // (only what this is about: the lamps themselves need a graphics card)
  const dress = Object.assign(Object.create(Dress.prototype) as object, { leaving: new Map(), lidsOf: [], lids: [], away: new Set(), asksAgain: 0, hall: null, bytes: new Map(), weighedAt: new Map(), city: { scene }, own, plain: new WeakSet(), looked: new WeakSet(), borrowed: new Set(), hung: new Map(), key: { draw() {} }, lent: { draw() {} }, indoors: { settles() {}, draw() {} }, tiles: [], all: new Map(), made: new Map(), holds: new THREE.Scene(), air: { dispose() {} } }) as unknown as Dress, look = (): void => { scene.updateMatrixWorld(); }; walksSeen(scene, (o) => { dress.greets(o); });
  dress.settled(); const hero = new THREE.Group(), hand = new THREE.Bone(); hero.add(hand); hand.add(mesh(sword), mesh(face), mesh(sky)); scene.add(hero, mesh(wall)); look();
  expect([wall.lightsNode, sword.lightsNode, face.lightsNode]).toEqual([null, own, his]); expect(sword.lightsNode).toBe(own);
  hero.add(mesh(late)); look(); expect(late.lightsNode).toBe(own);
  dress.dispose(); expect([sword.lightsNode, late.lightsNode, face.lightsNode]).toEqual([null, null, his]);
});

test('a district whose lamps change colours its own among all of them, wherever its neighbours put them, and none before it is lit', () => {
  const lamp = { at: [0, 0, 0] as const, colour: [1, 1, 1] as const, power: 1, reach: 5, kind: 'lamp' as const }, tinted: number[] = [], card = (id: string) => ({ id, box: { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } } });
  const district = (id: string, lamps: number, burns?: (tint: (l: number, r: number, g: number, b: number) => void) => void): object => ({ first: -1, card: card(id), looks: { lamps: Array.from({ length: lamps }, () => lamp), solids: [], burns }, thin: [], lots: [], moves: [], entering: null });
  const all = new Map<string, object>([['quiet', district('quiet', 3)], ['melt', district('melt', 2, (tint) => { tint(0, 1, 0, 0); tint(1, 1, 0, 0); })]]);
  const dress = Object.assign(Object.create(Dress.prototype) as object, { leaving: new Map(), lidsOf: [], lids: [], away: new Set(), asksAgain: 0, hall: null, bytes: new Map(), weighedAt: new Map(), key: { draw() {} }, lent: { draw() {} }, indoors: { settles() {}, draw() {} }, city: { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(60), stands: [], covered: () => true, game: () => null, cells: () => 0 }, cards: [...all.values()].map((q) => (q as { card: unknown }).card), all, bare: new Map(), blown: [], beside: [], seconds: 0, guests: false, over: { look() {} }, holds: new THREE.Scene(), stale: { now() {}, tick: () => false }, air: { power: new Power(null, []), storm: 0, follow() {}, hours: { sun: { shadow: { needsUpdate: false } }, hour: { sun: [0] } }, light: { *relisted() { return () => { /* it needs a graphics card */ }; }, filmed() {}, near: { lamps: new Float32Array(), tint: (l: number) => { tinted.push(l); } } } } }) as unknown as Dress;
  dress.draw(new THREE.Vector3(), .02); expect(tinted).toEqual([]);
  (dress as unknown as { relit(): void }).relit(); dress.draw(new THREE.Vector3(), .02); expect(tinted).toEqual([3, 4]);
  dress.air.power.picture.dispose();
});

test('a tile that can\'t be put in order stays whole by itself, and those after it still get thinner', async () => {
  class Broken { onmessage: ((e: { data: unknown }) => void) | null = null; terminate(): void {} postMessage({ id, attrs, index }: { id: number; attrs: unknown[]; index: unknown }): void { setTimeout(() => this.onmessage?.({ data: id === 1 ? { id, wrong: 'Assertion failed' } : { id, made: { attrs, index, levels: [], low: [0, 0, 0], high: [1, 1, 1] } } })); } }
  vi.stubGlobal('Worker', Broken); const said = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const q = { card: { id: 'here' }, looks: {}, thin: [] as unknown[], whole: [] }, geometry = new THREE.BoxGeometry(), tiles = [0, 1, 2].map(() => ({ q, tile: { geometry, puts: () => () => {} }, low: [0, 0, 0], high: [1, 1, 1], triangles: 12 }));
  const dress = Object.assign(Object.create(Dress.prototype) as object, { leaving: new Map(), lidsOf: [], lids: [], away: new Set(), asksAgain: 0, hall: null, bytes: new Map(), weighedAt: new Map(), key: { draw() {} }, lent: { draw() {} }, indoors: { settles() {}, draw() {} }, city: { phone: false }, all: new Map([['here', q]]), tiles, over: { near: () => 0 }, orders: false, ended: false }) as unknown as { order(): Promise<void>; orders: boolean };
  await dress.order(); expect(q.thin).toHaveLength(2); expect(dress.orders).toBe(false); expect(said).toHaveBeenCalledTimes(1); expect(String(said.mock.calls[0]![0])).toContain('here'); vi.unstubAllGlobals(); said.mockRestore();
});

test('a district that is still coming in when he leaves the city lends its dead light to nobody, and the next city lights what everybody wears', async () => {
  type Lit = THREE.MeshStandardNodeMaterial & { lightsNode: unknown }; const prop = new THREE.MeshStandardNodeMaterial() as unknown as Lit, given: string[] = [], scene = new THREE.Scene();
  const city = (own: object): Dress => Object.assign(Object.create(Dress.prototype) as object, { leaving: new Map(), lidsOf: [], lids: [], away: new Set(), asksAgain: 0, hall: null, bytes: new Map(), weighedAt: new Map(), city: { scene, wear: {}, renderer: {} }, own, borrowed: new Set(), hung: new Map(), key: { draw() {} }, lent: { draw() {} }, indoors: { settles() {}, draw() {} }, tiles: [], all: new Map(), made: new Map(), holds: new THREE.Scene(), air: { dispose() {} }, ended: false }) as unknown as Dress;
  const first = city({ first: true }), next = { next: true }, second = city(next), lends = (d: Dress): void => { (d as unknown as { borrows(m: Lit): void }).borrows(prop); };
  let comes = (): void => {}; const waits = new Promise<void>((r) => { comes = r; });
  Object.assign(first, { make: async (_: object, __: boolean, own: { dispose(): void }[]) => { own.push({ dispose: () => { given.push('its buffers'); } }); await waits; lends(first); return new THREE.Group(); } });
  const brings = (first as unknown as { brings(card: object, slowly: boolean): Promise<void> }).brings.call(Object.assign(first, { ways: [], again: { over() {}, missed() {} } }), { id: 'gates' }, true);
  await Promise.resolve(); first.dispose(); comes(); await brings;
  expect(prop.lightsNode ?? null).toBe(null); expect(scene.children).toHaveLength(0); expect(first.all.size).toBe(0); expect(given).toEqual(['its buffers']);
  lends(second); expect(prop.lightsNode).toBe(next);
});
