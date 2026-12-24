// A tile whose order comes out of the browser's store is number for number the one the worker found, and anything else that goes into it asks the worker again.
import { expect, test } from 'vitest';
import type * as THREE from 'three/webgpu';
import { plain } from '../../src/look/far/cells';
import { inOrder, ready, type Ordered } from '../../src/look/far/hand-over';
import { Kept } from '../../src/look/far/kept';
import type { Row, Shelf } from '../../src/look/light/first';
import { Shape } from '../../src/look/parts/shape';

const row = (many: number): THREE.BufferGeometry => { const s = new Shape(); for (let x = 0; x < many; x++) { s.box([x * 6, 0, 0], [x * 6 + 3, 3, 3], { scan: 'plain', tint: [1, 1, 1] }); s.tube([[x * 6, 0, 5], [x * 6, 2, 5.4], [x * 6, 4, 5]], .02, { scan: 'plain', tint: [1, 1, 1] }, 8); } return s.build(); };
const store = (): Shelf & { rows: Map<string, Row> } => { const rows = new Map<string, Row>(); return { rows, get: async (k) => rows.get(k), put: async (r) => { rows.set(r.key, r); } }; };
const told = ({ geometry: g, levels }: Ordered): unknown => ({ index: [g.index!.array.constructor.name, ...g.index!.array], box: [...g.boundingBox!.min, ...g.boundingBox!.max], attrs: Object.entries(g.attributes).map(([n, a]) => [n, a.itemSize, a.normalized, a.array.constructor.name, ...a.array]), levels: levels.map((l) => [l.from, l.start, ...l.counts]) });

// (more than 65,535 corners: then the numbers of the lists are twice as long)
test.each([12, 800])('a row of %i things comes back as it was', async (many) => {
  await ready(); const g = row(many), s = store(), kept = new Kept(s, 'a'), key = await kept.key(plain(g)); expect(await kept.had(key, g)).toBeNull();
  const made = inOrder(g); await kept.keep(key, made); const had = await kept.had(await kept.key(plain(g)), g); expect(JSON.stringify(told(had!)) === JSON.stringify(told(made))).toBe(true); if (many > 100) expect(g.attributes.position!.count).toBeGreaterThan(65_535);
});
test('one corner more, other leaves or a new build is another tile', async () => {
  const s = store(), g = row(4), moved = row(4); moved.attributes.position!.setX(0, 9); const a = new Kept(s, 'a'); const keys = [await a.key(plain(g)), await a.key(plain(moved)), await a.key(plain(g), { from: 9, size: 1 }), await new Kept(s, 'b').key(plain(g))]; expect(new Set(keys).size).toBe(4);
});
test('without a store, with a broken row or a full disk, it is worked out as ever', async () => {
  await ready(); const g = row(4), made = inOrder(g); expect(await new Kept(null, 'a').key(plain(g))).toBeNull(); expect(await new Kept(null, 'a').had('x', g)).toBeNull();
  const s = store(), kept = new Kept(s, 'a'), key = await kept.key(plain(g)); await kept.keep(key, made); s.rows.get(key!)!.all = new ArrayBuffer(8); expect(await kept.had(key, g)).toBeNull();
  await expect(new Kept({ get: async () => { throw new Error('shut'); }, put: async () => { throw new Error('full'); } }, 'a').keep(key, made)).resolves.toBeUndefined();
});
