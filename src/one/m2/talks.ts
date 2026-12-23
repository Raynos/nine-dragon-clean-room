// What several of this mission's beats share: a talk with a lens of its own, a walk to somebody.
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { says } from '../cabin';
import type { Standing } from '../standing';

/** the lens at a point, looking at another */
export const shot = (eye: Vec, at: Vec, fov = 42): Lens => ({ eye, look: { yaw: Math.atan2(eye.x - at.x, eye.z - at.z), pitch: Math.atan2(at.y - eye.y, Math.hypot(at.x - eye.x, at.z - eye.z)) }, fov });
export const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
/** A talk between him and somebody who stands there: whoever has the word is in the picture, past the other's shoulder */
export function talkWith(game: Game, id: string, them: Standing, who: string, o: { high?: number; stands?: number; /** so much of the lamp's light on the other's face too, while he has the word: where the place alone leaves it dark */ face?: number } = {}): Playing {
  const talk = game.talk(id), quest = `m2/${id}`, y = o.high ?? 1.5, light = under(game);
  them.looks = () => game.hero.pos; them.speaks = () => says(quest, game.line) === who; let last = who, on = !o.face;
  return {
    hands: 'none', ...(talk.skip ? { skip: () => talk.skip!() } : {}), stop() { them.speaks = null; light.intensity = 0; talk.stop(); },
    draw(dt, k) {
      const h = game.hero.pos, d = Math.max(0.8, flat(h, them.pos)), x = (them.pos.x - h.x) / d, z = (them.pos.z - h.z) / d, his = last === 'tao' || !o.face; if (his !== on) { on = his; light.intensity = 0; }
      if (his) light.position.set(h.x + x * 0.95, h.y + 1.12, h.z + z * 0.95); else light.position.set(them.pos.x - x * 0.85 - z * 0.5, them.pos.y + y + 0.35, them.pos.z - z * 0.85 + x * 0.5);
      light.intensity += ((last === 'tao' ? 1.5 : o.face ?? 0) - light.intensity) * (1 - Math.exp(-9 * dt)); talk.draw?.(dt, k);
    },
    tick(dt) { const { hero } = game, to = Math.atan2(them.pos.x - hero.pos.x, them.pos.z - hero.pos.z), off = Math.atan2(Math.sin(to - hero.facing), Math.cos(to - hero.facing)); hero.facing += Math.sign(off) * Math.min(Math.abs(off), 5 * dt); return talk.tick(dt); },
    lens() {
      const word = says(quest, game.line); if (word) last = word; const his = last === 'tao', a = his ? game.hero.pos : them.pos, b = his ? them.pos : game.hero.pos, d = Math.max(0.8, flat(a, b)), x = (b.x - a.x) / d, z = (b.z - a.z) / d, high = his ? 1.5 : y;
      // (never so near the listener that he stands in it)
      const far = Math.min(1.9, d * 0.8);
      return shot({ x: a.x + x * far + z * 0.55, y: a.y + high + 0.06, z: a.z + z * far - x * 0.55 }, { x: a.x, y: a.y + high - 0.06, z: a.z }, 40);
    },
  };
}
/** He walks to somebody, and has to say so: the use key, or a step nearer still */
export function walkTo(game: Game, them: Standing, word: string, o: { near?: number; /** may he speak to them yet? */ ready?(): boolean; tick?(dt: number): void; draw?(dt: number): void; stop?(): void } = {}): Playing & { readonly to: Vec } {
  const near = o.near ?? 2.4, ready = (): boolean => o.ready?.() ?? true; let on = false; them.looks = () => (flat(game.hero.pos, them.pos) < 9 ? game.hero.pos : null);
  return {
    hands: 'walk', /** whoever he is to speak to, from the first moment on */ get to() { return them.pos; }, use: () => (ready() && flat(game.hero.pos, them.pos) < near + 0.8 && Math.abs(game.hero.pos.y - them.pos.y) < 1.5 ? { at: { ...them.pos, y: them.pos.y + 1.6 }, word, press() { on = true; } } : null),
    tick(dt) { o.tick?.(dt); return on || (ready() && flat(game.hero.pos, them.pos) < near * 0.7 && game.hero.grounded && Math.abs(game.hero.pos.y - them.pos.y) < 1) ? 'done' : 'on'; }, draw: (dt) => o.draw?.(dt), stop: () => o.stop?.(),
  };
}
/** the same thing once for each place: made when it is first asked for */
export function once<T>(make: (game: Game) => T): (game: Game) => T { const all = new WeakMap<Game, T>(); return (game) => { let t = all.get(game); if (!t) all.set(game, (t = make(game))); return t; }; }
/** His face lies in the shade of his hat: while he has the word a little warm light comes up from before him. A place makes it as it opens, dark, so that no
 * talk has to wait for new shaders */
export const under = once((game) => { const l = new THREE.PointLight(0xffc68e, 0, 3.2, 1.6); l.castShadow = false; l.name = 'light under his hat'; game.scene.add(l); return l; });
export type { Beat, Game, Lens, Playing };
