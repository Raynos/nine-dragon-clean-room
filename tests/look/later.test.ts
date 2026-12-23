// Under the cover only what the first picture needs gets its shader; the rest comes after it, what he sees before the mirror, near before far.
import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { Later, type Drawing, type Item } from '../../src/look/later';

function stage() {
  const scene = new THREE.Scene(), eye = new THREE.PerspectiveCamera(), glass = new THREE.PerspectiveCamera(), sun = new THREE.OrthographicCamera(), states = new Map<Item, { nodeBuilderState?: unknown }>(), written: string[] = [], held = new Map<THREE.Object3D, number>(), seen: unknown[] = [];
  const get = (i: Item): { nodeBuilderState?: unknown } => { let s = states.get(i); if (!s) states.set(i, (s = {})); return s; };
  const drawing = {
    target: 'page' as unknown, mrt: null as unknown, contextNode: 'plain' as unknown, _currentRenderContext: null as unknown,
    getRenderTarget() { return this.target; }, setRenderTarget(t: unknown) { this.target = t; }, getMRT() { return this.mrt; }, setMRT(m: unknown) { this.mrt = m; },
    _pipelines: { updateForRender: () => {} },
    _nodes: {
      get, nodeBuilderCache: new Map<number, unknown>(), getForRender(i: Item) { seen.push(drawing.target); get(i).nodeBuilderState = {}; written.push(`${i.object.name} thrown away`); return get(i).nodeBuilderState; }, needsRefresh(i: Item) { if (!get(i).nodeBuilderState) { get(i).nodeBuilderState = {}; written.push(`${i.object.name} at once`); } return 1; },
      async getForRenderAsync(i: Item, rests: () => Promise<void>) { seen.push(drawing.target); await rests(); seen.push(drawing.target); get(i).nodeBuilderState = {}; written.push(i.object.name); },
    },
  };
  const later = new Later(drawing as unknown as Drawing, (o, yes) => held.set(o, (held.get(o) ?? 0) + (yes ? 1 : -1)), () => new Promise((r) => setTimeout(r, 1)));
  let key = 0; const thing = (name: string, z: number, camera: THREE.Camera = eye, own: Partial<Item> = {}): Item => { const object = new THREE.Mesh(); object.name = name; object.geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1); object.position.z = z; object.updateMatrixWorld(); return { object, material: new THREE.Material(), scene, camera, initialCacheKey: ++key, ...own }; };
  /** one picture of these, into the pass; what is in it */
  const picture = (...all: Item[]): string[] => { later.picture(); drawing.target = 'pass'; const out = all.filter((i) => { drawing._nodes.needsRefresh(i); return !later.leaves(i); }).map((i) => i.object.name); drawing.target = 'page'; return out; };
  return { scene, eye, glass, sun, later, thing, picture, written, held, seen, drawing, rest: () => new Promise((r) => setTimeout(r, 60)) };
}

it('writes only what is near under the cover, and the rest after it: near before far, the mirror last', async () => {
  const { later, scene, eye, glass, thing, picture, written, rest } = stage(), floor = thing('floor', 1), far = thing('far', 90), stall = thing('stall', 50), mirrored = thing('floor in the mirror', 1, glass), all = [mirrored, far, floor, stall];
  later.covers(scene, eye, (o) => o.position.z < 40);
  expect(picture(...all)).toEqual(['floor']); expect(picture(...all)).toEqual(['floor']); await rest(); expect(written).toEqual(['floor at once']); picture(...all); expect(later.left).toBe(3);
  later.lifts(); expect(picture(...all)).toEqual(['floor']); expect([later.left, later.mirrored]).toEqual([3, 1]); await rest();
  expect(written).toEqual(['floor at once', 'stall', 'far', 'floor in the mirror']); expect(picture(...all).length).toBe(4); expect(later.left).toBe(0);
});
it('leaves alone what is no part of the place he sees: shadows, whole-screen pictures, other scenes, and things three draws with another material', () => {
  const { later, scene, eye, sun, thing, picture } = stage(); later.covers(scene, eye, () => false);
  expect(picture(thing('shadow', 0, sun), thing('other', 0, eye, { scene: new THREE.Scene() }), thing('swapped', 0, eye, { _sourceMaterial: {} }), thing('wall', 0))).toEqual(['shadow', 'other', 'swapped']);
});
it('writes for the target the picture had, and gives the page its own back between two slices', async () => {
  const { later, scene, eye, thing, picture, seen, drawing, rest } = stage(); later.covers(scene, eye, () => true); later.lifts(); picture(thing('wall', 20)); expect(drawing.target).toBe('page'); await rest(); expect(new Set(seen)).toEqual(new Set(['pass'])); expect(drawing.target).toBe('page');
});
it('says of whom it still writes, and forgets it with the place he leaves', async () => {
  const { later, scene, eye, thing, picture, held, rest } = stage(), arm = thing('arm', 20), leg = thing('leg', 20); later.covers(scene, eye, () => true); later.lifts();
  picture(arm); expect(held.get(arm.object)).toBe(1); await rest(); expect(held.get(arm.object)).toBe(1); /* (not before it is drawn again: his other parts ask in the same picture) */ picture(arm); expect(held.get(arm.object)).toBe(1); picture(arm); picture(arm); expect(held.get(arm.object)).toBe(0);
  /* (he turns the corner before it is written: nothing waits for it any more) */ const gone = thing('gone', 20); picture(gone); expect(later.left).toBe(1); await rest(); expect(later.left).toBe(0); picture(); picture(); picture(); expect(held.get(gone.object)).toBe(0);
  picture(leg); later.covers(new THREE.Scene(), eye, () => true); expect(later.left).toBe(0);
});

it('never works while three is in the middle of a shader of its own, and leaves its state alone', async () => {
  const { later, scene, eye, thing, picture, seen, drawing, written, rest } = stage(), d = drawing as typeof drawing & { _precompilationState?: unknown }; later.covers(scene, eye, () => true); later.lifts();
  d._precompilationState = {}; picture(thing('wall', 20)); d.target = 'three'; await rest(); expect(written).toEqual([]); expect(d.target).toBe('three');
  d.target = 'page'; d._precompilationState = null; await rest(); expect(written).toEqual(['wall']); expect(new Set(seen)).toEqual(new Set(['pass'])); expect(d.target).toBe('page');
});

it('writes for its picture also what is thrown away while it still waits, or everything with the same key stays black', () => {
  const { later, scene, eye, thing, picture, seen, drawing, written } = stage(), wall = thing('wall', 90), other = thing('other', 90); later.covers(scene, eye, () => false); picture(wall);
  (drawing._nodes.getForRender as (i: Item) => unknown)(wall); (drawing._nodes.getForRender as (i: Item) => unknown)(other); expect(written).toEqual(['wall thrown away', 'other thrown away']); expect(seen).toEqual(['pass', 'page']); expect(drawing.target).toBe('page');
});
it('writes at once what stands right before the lens', () => {
  const { later, scene, eye, thing, picture } = stage(); later.covers(scene, eye, () => false); later.lifts(); expect(picture(thing('door', 3), thing('tower', 60))).toEqual(['door']);
});
