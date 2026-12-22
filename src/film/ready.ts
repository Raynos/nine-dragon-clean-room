// The people of the films, made once, and drawn once before anybody sees them: a body that is first drawn in a film's first picture comes
// late, by as long as its shaders take, and only its head and its hat stand there.
import * as THREE from 'three/webgpu';
import type { Game } from '../../pages/one/types';
import { RealPerson } from './cast';
import type { Kind } from './people';

const KINDS: Readonly<Record<string, Kind>> = { hero: 'tao', zhen: 'zhen', ho: 'ho' };
let made: Promise<Map<string, RealPerson>> | null = null;
/** They are made once. Call it early (it takes a second or two): a film that begins without them waits for them */
export function people(): Promise<Map<string, RealPerson>> {
  return (made ??= Promise.all(Object.entries(KINDS).map(async ([who, kind]) => [who, await RealPerson.make(kind)] as const)).then((l) => new Map(l)));
}

const drawn = new WeakMap<THREE.Scene, Promise<void>>();
/** each of them drawn in this place, too small to be seen. The second time it is done already */
export function readies(game: Game): Promise<void> {
  let is = drawn.get(game.scene); if (is) return is;
  const picture = (): Promise<void> => new Promise((r) => { if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => r()); else setTimeout(r); });
  is = (async () => {
    const at = new THREE.Vector3(), eye = game.camera;
    for (const p of (await people()).values()) {
      const { mesh } = p; if (mesh.parent) continue;
      // (the light's cold edge round a body changes its shaders: before it is drawn for the first time)
      game.light.edge?.on(mesh); const culled: THREE.Object3D[] = []; mesh.traverse((o) => { if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } });
      // (its shaders between the pictures, a few milliseconds at a time: all in one they are a jolt of a second)
      await (game as { view?: { makes?(o: THREE.Object3D): Promise<void> } }).view?.makes?.(mesh); if (mesh.parent) continue;
      mesh.visible = true; mesh.scale.setScalar(0.001); mesh.position.copy(eye.getWorldDirection(at).multiplyScalar(4).add(eye.position)); game.scene.add(mesh);
      await picture(); await picture(); await picture();
      for (const o of culled) o.frustumCulled = true; mesh.scale.setScalar(1); game.scene.remove(mesh);
    }
  })();
  drawn.set(game.scene, is); return is;
}
