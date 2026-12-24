// Who is long gone from the scene leaves three's list, and only then.
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { EVERY, FEW, LONG, Left, SHORT } from '../../src/draw/left';

type List = Set<{ object: THREE.Object3D }>;
/** two entries on a list as three's: they leave it when their thing says 'dispose' */
const enters = (all: List, object: THREE.Object3D): void => { for (let i = 0; i < 2; i++) { const e = { object }; all.add(e); (object as unknown as THREE.EventDispatcher<{ dispose: object }>).addEventListener('dispose', () => { all.delete(e); }); } };
const listOf = (things: readonly THREE.Object3D[], stay: number): List => { const all: List = new Set(), scene = new THREE.Scene(); for (let i = 0; i < stay; i++) { const m = new THREE.Mesh(); scene.add(m); all.add({ object: m }); } for (const o of things) enters(all, o); return all; };
const body = (): THREE.Mesh => { const g = new THREE.Group(), m = new THREE.Mesh(); g.add(m); return m; }, draws = (l: Left, n: number): void => { for (let i = 0; i < n; i++) l.draw(); }, has = (all: List, o: THREE.Object3D): boolean => [...all].some((e) => e.object === o);

test('whoever was away when his mission ended leaves a long list, a few in each picture', () => {
  let over = 0; const gone = Array.from({ length: 10 }, body), all = listOf(gone, LONG), l = new Left(() => all, () => over); draws(l, EVERY * 9); expect(all.size).toBe(LONG + 20);
  over = 1; draws(l, EVERY); expect(all.size).toBe(LONG + 20); draws(l, 1); expect(all.size).toBe(LONG + 20 - FEW * 2); draws(l, 1); expect(all.size).toBe(LONG);
});
test('whoever stands ready for the mission he plays now stays, however long that takes, and no more go than have to', () => {
  let over = 0; const old = Array.from({ length: 140 }, body), ready = Array.from({ length: 60 }, body), all = listOf(old, SHORT - 160), l = new Left(() => all, () => over);
  draws(l, EVERY); over = 1; draws(l, EVERY); for (const o of ready) enters(all, o); expect(all.size).toBeGreaterThan(LONG); draws(l, EVERY * 20); expect(all.size).toBeLessThanOrEqual(SHORT); expect(all.size).toBeGreaterThan(SHORT - 4); expect(ready.every((o) => has(all, o))).toBe(true);
});
test("nobody leaves a short list, nor a long one while he is in the scene, or is one of three's own that hangs on nothing", () => {
  let over = 0; const gone = body(), short = listOf([gone], 10), a = new Left(() => short, () => over), back = body(), own = new THREE.Mesh(), long = listOf([back, own], LONG), b = new Left(() => long, () => over);
  draws(a, EVERY); draws(b, EVERY); over = 1; new THREE.Scene().add(back.parent!); draws(a, EVERY * 5); draws(b, EVERY * 5); expect(short.size).toBe(12); expect(long.size).toBe(LONG + 4);
});
