// The strong men of a camp have bodies of their own, and what they lose in the fight is seen to go. No renderer.
import { Scene, type Mesh, type Object3D } from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Collector, Marshal } from '../../src/foes/elites';
import type { Foe } from '../../src/foes/foe';
import strong from '../../src/zone/open/strong';
import type { Running, Zone } from '../../src/zone/open';
import { ring } from '../combat/ring';

type Worn = { group: Object3D; draw(dt: number, him: { x: number; y: number; z: number }): void };
async function place(variant: 'toll_collector' | 'stair_marshal') {
  const r = await ring({ level: 3 }), scene = new Scene(), worn = new Map<Foe, Worn>(), heard: string[] = [], kind = variant === 'toll_collector' ? 'red_pole' as const : 'visor_blade' as const, man = { kind, variant, at: { x: 0, y: 50, z: -6 } };
  const o = { fight: r.fight, ground: { camps: [{ bands: [[man]] }] }, game: { scene, light: {}, sound: (id: string) => heard.push(id), wears: (f: Foe, b: Worn) => { worn.set(f, b); scene.add(b.group); } } } as unknown as Zone, part = strong.begin(o) as Running;
  const comes = (): Foe => { const f = r.fight.spawn(kind, 3, man.at, { variant, facing: 0 }); part.tick!(1 / 60); return f; }, draws = (f: Foe, secs: number): void => { for (let i = 0; i < secs * 60; i++) worn.get(f)!.draw(1 / 60, r.hero.pos); };
  return { r, scene, worn, heard, part, comes, draws, find: (f: Foe, name: string) => worn.get(f)!.group.getObjectByName(name) as Mesh };
}
it('the Collector\'s plate falls to the floor when it is broken, lies there and is taken away', async () => {
  const { r, scene, heard, part, comes, draws, find } = await place('toll_collector'), f = comes(); draws(f, 0.1); expect(find(f, 'plate').visible).toBe(true);
  (f.mind as Collector).cracks = 3; draws(f, 0.02); expect(find(f, 'plate').visible).toBe(false); const lies = scene.getObjectByName('plate on the floor')!, from = lies.position.y; expect(from).toBeGreaterThan(50.6); expect(from).toBeLessThan(52);
  draws(f, 1.5); expect(lies.position.y).toBeCloseTo(f.pos.y + 0.09, 2); expect(heard).toEqual(['hit_metal', 'block_fall']); draws(f, 9); expect(lies.parent).toBeNull();
  // (the next one has his plate again, in the same body)
  const group = find(f, 'plate').parent; r.fight.remove(f); part.tick!(1 / 60); const g = comes(); draws(g, 0.1); expect(find(g, 'plate').parent).toBe(group); expect(find(g, 'plate').visible).toBe(true); part.end!();
});
it('the Marshal\'s shield stands aside while he is open, and only then', async () => {
  const { part, comes, draws, find } = await place('stair_marshal'), f = comes(); draws(f, 0.3); const s = find(f, 'shield'), shut = s.quaternion.clone(); draws(f, 0.3); expect(s.quaternion.angleTo(shut)).toBeLessThan(0.1);
  (f.mind as Marshal).open = 2; draws(f, 0.6); expect(s.quaternion.angleTo(shut)).toBeGreaterThan(0.9); (f.mind as Marshal).open = 0; draws(f, 1); expect(s.quaternion.angleTo(shut)).toBeLessThan(0.1); part.end!();
});
it('does nothing where no such man stands', () => { expect(strong.begin({ ground: { camps: [] } } as unknown as Zone) as unknown).toBeUndefined(); });
