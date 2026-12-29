// Baked street houses replace real walls. Their light is part of the
// drawing, so a test for a lit material alone misses them.
import type * as THREE from 'three/webgpu';

const houses = new WeakSet<THREE.Object3D>();
const drawn = new WeakMap<THREE.WebGPURenderer, WeakMap<THREE.Object3D, number>>();

export function house<T extends THREE.Object3D>(root: T): T {
  root.traverse(o => {
    const m = o as THREE.Mesh, g = m.geometry as THREE.InstancedBufferGeometry | undefined;
    if (m.isMesh && g && g.instanceCount !== 0 && g.drawRange.count !== 0 &&
        (g.index?.count ?? g.attributes.position?.count ?? 0) > 0) houses.add(o);
  });
  return root;
}

export const isHouse = (o: THREE.Object3D): boolean => houses.has(o);

interface Item { object: THREE.Object3D; material: THREE.Material; camera: THREE.Camera }
interface Info { render: { drawCalls: number } }
interface Backend { isWebGPUBackend?: boolean; draw?(item: Item, info: Info): void }

/** onAfterRender is called even with an unfinished pipeline, and a rejected
 *  shader can return from draw without sending anything. Require an actual
 *  colour submission on this camera. No scene or material is kept alive. */
export function seeHouses(renderer: THREE.WebGPURenderer): void {
  const backend = renderer.backend as unknown as Backend, draw = backend.draw;
  if (!backend.isWebGPUBackend || !draw || drawn.has(renderer)) return;
  const seen = new WeakMap<THREE.Object3D, number>();
  drawn.set(renderer, seen);
  backend.draw = function (item, info) {
    const before = info.render.drawCalls;
    draw.call(this, item, info);
    if (info.render.drawCalls > before && houses.has(item.object) && (item.object as THREE.Mesh).material === item.material)
      seen.set(item.object, item.camera.id);
  };
}

/** At the end of an entry the old walls can go. A rejected or late house
 *  still lets people enter after three seconds. Keep its ordinary walls
 *  until an actual draw, including when the pipeline succeeds much later. */
export class Facades {
  private by?: number;
  private constructor(
    private readonly seen: WeakMap<THREE.Object3D, number>,
    private readonly camera: number,
    private readonly walls: THREE.Object3D[],
  ) {}

  static waiting(renderer: THREE.WebGPURenderer, camera: THREE.Camera, objects: readonly THREE.Object3D[]): Facades | undefined {
    const seen = drawn.get(renderer);
    if (!seen) return;
    const walls: THREE.Object3D[] = [];
    for (const root of objects) root.traverseVisible(o => {
      if (!houses.has(o)) return;
      seen.delete(o); // The same district can return with the same objects.
      walls.push(o);
    });
    if (walls.length) return new Facades(seen, camera.id, walls);
  }

  ready(): boolean { return this.walls.every(o => this.seen.get(o) === this.camera); }

  holds(now: number): boolean {
    this.by ??= now + 3000;
    return now < this.by && !this.ready();
  }
}
