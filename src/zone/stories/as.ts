// The one game, as a part of a story sees it: a few things are its own (another set of named places, the rides of a line it has hung up, a frame that
// goes along with a car), and everything else is the game itself, also when it is written to. Nothing is copied.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';

export function as<T extends object>(game: Game, own: T): Game {
  return new Proxy(game, {
    get(g, k) { const from = k in own ? own : g, v: unknown = Reflect.get(from, k, from); return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(from) : v; },
    set: (g, k, v) => { const to = k in own ? own : g; return Reflect.set(to, k, v, to); }, has: (g, k) => k in own || k in g,
  });
}

/** People and things told in the metres of a place that lies somewhere in the city, or goes through it: a hall, a cable car. What they hang into the scene
 *  hangs in `group`; they see him and the lens as from there. Once a picture, before they draw: `follow()` */
export class Frame {
  readonly group = new THREE.Group(); readonly game: Game; private readonly eye = new THREE.PerspectiveCamera(); private readonly feet: Vec = { x: 0, y: 0, z: 0 };
  constructor(private readonly of: Game, /** where its zero lies now */ private readonly at: () => Vec) {
    const { feet } = this, him = as(of.hero as unknown as Game, { get pos() { const p = of.hero.pos, o = at(); feet.x = p.x - o.x; feet.y = p.y - o.y; feet.z = p.z - o.z; return feet; }, carry: (to: Vec, turn: number) => { const o = at(); of.hero.carry({ x: to.x + o.x, y: to.y + o.y, z: to.z + o.z }, turn); } });
    // The light follows the same carriage as the lens, even inside another frame.
    const cityOf = (p: Vec): Vec => {
      const o = at(), q = { x: o.x + p.x, y: o.y + p.y, z: o.z + p.z };
      return of.cityOf?.(q) ?? q;
    };
    this.game = as(of, { scene: this.group as unknown as THREE.Scene, camera: this.eye, hero: him as unknown as Game['hero'], cityOf });
  }
  follow(): void { const o = this.at(), { eye, of: { camera } } = this; eye.copy(camera, false); eye.position.x -= o.x; eye.position.y -= o.y; eye.position.z -= o.z; eye.updateMatrixWorld(true); }
}
