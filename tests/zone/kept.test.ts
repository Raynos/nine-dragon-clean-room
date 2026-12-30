// What stays in memory while he walks through six districts: the ones that stand and the one before, and never more. Before this every district he had been near stayed until the page was closed
import * as THREE from 'three/webgpu';
import { afterEach, expect, test, vi } from 'vitest';
import type * as District from '../../src/zone/city/district';
import { Stale } from '../../src/zone/city/stale';
import type * as ShapesFile from '../../src/zone/city/shapes';

const here = vi.hoisted(() => ({ looks: new Map<string, { things: unknown[]; look: { shapes: object }; lamps: never[]; solids: never[]; end?(): void }>(), shapes: new Set<string>(), ended: [] as string[], made: 0 }));
const SIX = ['a', 'b', 'c', 'd', 'e', 'f'], WIDE = 100, cards = SIX.map((id, i) => ({ id, number: i + 1, name: id, spots: {}, box: { min: { x: i * 2 * WIDE, y: 0, z: 0 }, max: { x: i * 2 * WIDE + WIDE, y: 10, z: WIDE } } }));
vi.mock('../../src/zone/city/district', async (all) => { const was = await all<typeof District>(); return { ...was, CARDS: cards, codeOf: async () => {}, whose: (p: { x: number }) => cards.find((c) => p.x >= c.box.min.x && p.x <= c.box.max.x) ?? null,
  looksNow: () => [...here.looks.keys()].filter((id) => !here.looks.get(id)!.end), forgetsLook: (id: string) => { const l = here.looks.get(id); if (!l?.end) here.looks.delete(id); return l?.end ? undefined : l; },
  looksOf: async (id: string) => { const was2 = here.looks.get(id); if (was2) return was2; here.shapes.add(id); here.made++; const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardNodeMaterial()); mesh.name = id;
    /* (every second one frees its own pictures) */ const l = { things: [mesh], look: { shapes: {} }, lamps: [] as never[], solids: [] as never[], ...(SIX.indexOf(id) % 2 && { end: () => { here.ended.push(id); here.looks.delete(id); } }) }; here.looks.set(id, l); return l; } }; });
vi.mock('../../src/zone/city/shapes', async (all) => ({ ...await all<typeof ShapesFile>(), hasShapes: () => true, shapesOf: async (id: string) => { here.shapes.add(id); }, drawnNow: () => [...here.shapes], forgetsShapes: (id: string) => { here.shapes.delete(id); } }));
const { Dress } = await import('../../src/zone/city/dress'), { Again } = await import('../../src/zone/city/again');
afterEach(() => { vi.restoreAllMocks(); });

test('through six districts and back: what stands and the one before, nothing else, and the renderer forgets what has gone', async () => {
  const scene = new THREE.Scene(), objects = new Set<{ object: THREE.Object3D; scene: unknown; dispose(): void }>(), given: string[] = [];
  const draws = (): void => { scene.traverse((o) => { if ((o as THREE.Mesh).isMesh && ![...objects].some((k) => k.object === o)) { const k = { object: o, scene, dispose: () => { objects.delete(k); } }; objects.add(k); (o as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material.addEventListener('dispose', () => { given.push(o.name); }); } }); };
  const dress = Object.assign(Object.create(Dress.prototype) as object, { all: new Map(), cards, again: new Again(), coming: new Map(), leaving: new Map(), lidsOf: [], lids: [], away: new Set(), asksAgain: 0, hall: null, bytes: new Map(), weighedAt: new Map(), tiles: [], blown: [], took: {}, seconds: 0, tended: 0, to: null, till: 0, on: null, before: null, asks: false, asked: new Set(), sent: { tick() {}, add() {} }, busy: false, guests: false, borrowed: new Set(), hung: new Map(), key: { draw() {} }, lent: { draw() {} }, indoors: { settles() {}, draw() {} }, made: new Map(), looked: new WeakSet(), stale: new Stale(), loose: { due: () => false }, over: { look() {}, near: () => 0 }, holds: new THREE.Scene(),
    make: async (l: { things: THREE.Object3D[] }) => { const g = new THREE.Group(); g.add(...l.things); return g; }, order() {}, relit() {}, nets() {}, enters: (q: { entering: unknown }) => { q.entering = null; }, film: false, filmed: 0, air: { dispose() {}, follow() {}, storm: { wet: 0 }, light: { near: { lamps: [] }, filmed() {} }, power: { leaves() {} }, hours: { sun: { shadow: {} }, hour: { sun: [0] } } },
    city: { renderer: { _objects: { _renderObjects: objects } }, scene, phone: false, camera: new THREE.PerspectiveCamera(60), covered: () => false, game: () => null, cells: () => 0, hides() {}, unready() {}, *hiding() { yield; return () => { /* nothing is drawn of a city here */ }; } } }) as unknown as InstanceType<typeof Dress>;
  const walks = async (from: number, to: number): Promise<{ looks: number; shapes: number; drawn: number }> => { const most = { looks: 0, shapes: 0, drawn: 0 }; for (let i = 0; i <= 200; i++) { dress.draw(new THREE.Vector3(from + (to - from) * i / 200, 1, 50), 1); await new Promise((r) => { setTimeout(r, 0); }); draws(); most.looks = Math.max(most.looks, here.looks.size); most.shapes = Math.max(most.shapes, here.shapes.size); most.drawn = Math.max(most.drawn, objects.size); } return most; };
  const end = 11 * WIDE, out = await walks(50, end); expect(here.made).toBeGreaterThanOrEqual(6); for (const m of [out, await walks(end, 50)]) { expect(m.drawn).toBeLessThanOrEqual(3); expect(m.looks).toBeLessThanOrEqual(4); expect(m.shapes).toBeLessThanOrEqual(4); }
  // (b, d and f free their own; a, c and e were given back here. At the end only a stands: b lies 150 m off)
  expect(new Set(given)).toEqual(new Set(SIX)); expect([...here.looks.keys()]).toEqual(['a']);
  // he travels: what he comes to stands there before he does, and stays though he still looks out from the other end
  const far = new THREE.Vector3(10 * WIDE + 50, 1, 50), was = here.made; await dress.round(far); expect(dress.stands('f')).toBe(true); for (let i = 0; i < 5; i++) { dress.draw(new THREE.Vector3(50, 1, 50), 1); await new Promise((r) => { setTimeout(r, 0); }); }
  expect(dress.stands('f')).toBe(true); expect(dress.stands('a')).toBe(true); for (let i = 0; i < 5; i++) { dress.draw(far, 1); await new Promise((r) => { setTimeout(r, 0); }); } expect(dress.stands('f')).toBe(true); expect(dress.stands('a')).toBe(false); expect(here.made).toBe(was + 1);
  dress.dispose(); expect([...here.looks.keys()].filter((id) => !here.looks.get(id)!.end)).toEqual([]); expect([...here.shapes]).toEqual([]);
}, 20_000);

test('what was drawn in a scene and hangs there no more is let go, but for what is named', async () => {
  const { forgetsLoose } = await import('../../src/zone/city/forgets'), scene = new THREE.Scene(), other = new THREE.Scene(), body = new THREE.Group(), of = (name: string, up: THREE.Object3D | null, at: THREE.Scene = scene): { object: THREE.Object3D; scene: THREE.Scene; dispose(): void } => { const object = new THREE.Object3D(); object.name = name; up?.add(object); const k = { object, scene: at, dispose: () => { all.delete(k); } }; return k; };
  const all = new Set<ReturnType<typeof of>>(); for (const k of [of('wall', scene), of('hoop', null), of('arm', body), of('elsewhere', null, other)]) all.add(k);
  forgetsLoose({ _objects: { _renderObjects: all } }, scene, [body]); expect([...all].map((k) => k.object.name)).toEqual(['wall', 'arm', 'elsewhere']);
});

test('whoever is taken out of the city and hangs nowhere is let go after half a minute; a fighter who waits, and who came back in time, are not', async () => {
  const { LOOSE, Loose } = await import('../../src/zone/city/forgets'), scene = new THREE.Scene(), wall = new THREE.Object3D(), guest = new THREE.Group(), hand = new THREE.Object3D(), spare = new THREE.Group(), arm = new THREE.Object3D(), back = new THREE.Group(); guest.add(hand); spare.add(arm); scene.add(wall);
  const all = new Set<{ object: THREE.Object3D; scene: THREE.Scene; dispose(): void }>(), loose = new Loose(), left = (): THREE.Object3D[] => [...all].map((k) => k.object), at = (s: number): void => { loose.tick({ _objects: { _renderObjects: all } }, scene, s, [spare]); };
  for (const object of [wall, hand, arm, back]) { const k = { object, scene, dispose: () => { all.delete(k); } }; all.add(k); }
  at(0); at(LOOSE - 5); expect(left()).toHaveLength(4); scene.add(back); at(LOOSE - 1); scene.remove(back); at(LOOSE); expect(left()).toEqual([wall, arm, back]); at(2 * LOOSE); expect(left()).toEqual([wall, arm]);
});

test('on a phone the shape of whoever is let go leaves the chip too; not one that somebody still wears, nor one that could not be sent again; and on a computer none', async () => {
  const { LOOSE, Loose } = await import('../../src/zone/city/forgets'), left = (phone: boolean): string[] => {
    const scene = new THREE.Scene(), gone: string[] = [], shape = (name: string): THREE.BufferGeometry => { const g = new THREE.BoxGeometry(); g.addEventListener('dispose', () => { gone.push(name); }); return g; }, own = shape('own'), shared = shape('shared'), given = shape('given up'), waits = shape('waits');
    (given.attributes.position as { array: Float32Array }).array = new Float32Array(0); const all = new Set<{ object: THREE.Object3D; scene: THREE.Scene; dispose(): void }>(), loose = new Loose(), spare = new THREE.Mesh(waits), wall = new THREE.Mesh(shared); scene.add(wall);
    for (const object of [wall, spare, new THREE.Mesh(own), new THREE.Mesh(shared), new THREE.Mesh(given)]) { const k = { object, scene, dispose: () => { all.delete(k); } }; all.add(k); }
    for (const s of [0, LOOSE, 2 * LOOSE]) loose.tick({ _objects: { _renderObjects: all } }, scene, s, [spare], phone); expect(all.size).toBe(2); return gone;
  };
  expect(left(true)).toEqual(['own']); expect(left(false)).toEqual([]);
});

test('when the list is crowded, nobody waits half a minute: but whoever has only just gone, or waits for his turn, still stays', async () => {
  const { CROWD, HASTE, LOOSE, Loose } = await import('../../src/zone/city/forgets'), scene = new THREE.Scene(), wall = new THREE.Object3D(), man = new THREE.Object3D(), spare = new THREE.Object3D(), loose = new Loose(); scene.add(wall);
  const all = new Set<{ object: THREE.Object3D; scene: THREE.Scene; dispose(): void }>(), list = (o: THREE.Object3D): void => { const k = { object: o, scene, dispose: () => { all.delete(k); } }; all.add(k); }, at = (s: number): void => loose.tick({ _objects: { _renderObjects: all } }, scene, s, [spare]), has = (o: THREE.Object3D): boolean => [...all].some((k) => k.object === o);
  for (let i = 0; i <= CROWD; i++) list(wall); list(man); list(spare); expect(HASTE).toBeLessThan(LOOSE); at(0); at(HASTE - 1); expect(has(man)).toBe(true); at(HASTE); expect([has(man), has(spare), has(wall)]).toEqual([false, true, true]);
});
test('of the bodies that wait for their turn only the last few stay on a crowded list, and all of them on a short one', async () => {
  const { CROWD, HASTE, LOOSE, Loose, READY } = await import('../../src/zone/city/forgets'), scene = new THREE.Scene(), wall = new THREE.Object3D(), spare = Array.from({ length: 24 }, () => new THREE.Object3D()); scene.add(wall);
  const left = (walls: number): number[] => { const all = new Set<{ object: THREE.Object3D; scene: THREE.Scene; dispose(): void }>(), loose = new Loose(); for (const o of [...Array.from({ length: walls }, () => wall), ...spare]) { const k = { object: o, scene, dispose: () => { all.delete(k); } }; all.add(k); } for (let s = 0; s <= LOOSE * 2; s += HASTE) loose.tick({ _objects: { _renderObjects: all } }, scene, s, spare); return spare.flatMap((o, i) => ([...all].some((k) => k.object === o) ? [i] : [])); };
  expect(left(10)).toHaveLength(24); expect(left(CROWD)).toEqual(Array.from({ length: READY }, (_, i) => 24 - READY + i));
});
test('whoever has waited long already goes at the first look at a crowded list, and a crowded list is looked at more often', async () => {
  const { CROWD, HASTE, Loose, OFTEN, READY, SELDOM } = await import('../../src/zone/city/forgets'), scene = new THREE.Scene(), wall = new THREE.Object3D(), spare = Array.from({ length: 24 }, () => new THREE.Object3D()), loose = new Loose(); scene.add(wall);
  const all = new Set<{ object: THREE.Object3D; scene: THREE.Scene; dispose(): void }>(), list = (o: THREE.Object3D): void => { const k = { object: o, scene, dispose: () => { all.delete(k); } }; all.add(k); }, by = { _objects: { _renderObjects: all } }, waiting = (): number => [...all].filter((k) => spare.includes(k.object)).length;
  spare.forEach(list); loose.tick(by, scene, 0, spare); loose.tick(by, scene, HASTE, spare); expect(waiting()).toBe(24);
  expect([loose.due(by, 100), loose.due(by, 100 + OFTEN), loose.due(by, 100 + SELDOM)]).toEqual([true, false, true]);
  for (let i = 0; i <= CROWD; i++) list(wall); expect(loose.due(by, 100 + SELDOM + OFTEN)).toBe(true); loose.tick(by, scene, HASTE + 1, spare); expect(waiting()).toBe(READY);
});

test("the sky hangs nowhere, since three draws it by itself, and it's never let go: it was black for two pictures", async () => {
  const { LOOSE, Loose } = await import('../../src/zone/city/forgets'), scene = new THREE.Scene(), sky = new THREE.Object3D(), loose = new Loose(); let gone = 0; const renderer = { _objects: { _renderObjects: new Set([{ object: sky, scene, dispose: () => { gone++; } }]) }, _background: { get: (of: THREE.Scene) => (of === scene ? { backgroundMesh: sky } : {}) } };
  for (let s = 0; s <= LOOSE * 3; s += 5) loose.tick(renderer, scene, s); expect(gone).toBe(0); renderer._background.get = () => ({}); for (let s = 0; s <= LOOSE * 3; s += 5) loose.tick(renderer, scene, LOOSE * 4 + s); expect(gone).toBeGreaterThan(0);
});

test('who has left for good says so himself: his shape is given back and three takes him off its list; a shape whose corners were given up stays', async () => {
  const { ends } = await import('../../src/draw/ends'), body = new THREE.Group(), coat = new THREE.Mesh(new THREE.BoxGeometry()), stone = new THREE.Mesh(new THREE.BufferGeometry()), said: string[] = []; stone.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3)); body.add(coat); coat.add(stone);
  for (const [name, o] of Object.entries({ coat, stone })) { o.geometry.addEventListener('dispose', () => { said.push(`${name}'s shape`); }); (o as unknown as THREE.EventDispatcher<{ dispose: object }>).addEventListener('dispose', () => { said.push(name); }); }
  ends(body); expect(said).toEqual(["coat's shape", 'coat', 'stone']);
});
test('a district that leaves takes its own pictures with it, but none that somebody still wears, nor one that could not be sent again', async () => {
  const { undresses } = await import('../../src/zone/city/forgets'), gone: string[] = [], pic = (name: string, width: number): THREE.Texture => { const t = new THREE.Texture({ width, height: width } as unknown as HTMLImageElement); t.name = name; t.addEventListener('dispose', () => { gone.push(name); }); return t; };
  const wears = (map: THREE.Texture, emissiveMap: THREE.Texture | null = null): THREE.Mesh => new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardNodeMaterial({ map, emissiveMap })), scene = new THREE.Scene(), shared = pic('shared', 64), own = pic('own', 2048), sheet = pic('its canvas was given up', 0), small = new THREE.CompressedTexture([], 64, 64); small.addEventListener('dispose', () => { gone.push('compressed'); });
  scene.add(wears(shared)); const all = [wears(own, own), wears(shared), wears(sheet), wears(small)]; expect(undresses(all, scene)).toHaveLength(4); expect([...new Set(gone)]).toEqual(['own']);
});
