// The two slabs over the way in (7.1). Too heavy for one: he takes one side and Yun the other, and they lift on her nod. Pressed too early or too late it
// only stirs and falls back; from the third time on it comes up all the same, for they have learnt each other's beat. Each one goes up the hill, out of the way.
import { Quaternion, Vector3 } from 'three/webgpu';
import type * as THREE from 'three/webgpu';
import type { Beat, Game } from '../../../pages/one/types';
import type { Physics } from '../../core/physics';
import { hash2 } from '../../core/rng';
import type { Paint, Shape } from '../../look/parts/shape';
import type { Goes } from '../plain';
import { atHim, Cast } from '../m4/cast';
import { FONG, YUN } from '../m4/folk';
import { HEAP, HEAP_MARKS } from './where';

/** the hill's slope there, and how big a slab is (m) */
const LEAN = 0.61, SIZE = { x: 1.16, y: 0.13, z: 0.6 } as const, X = 7.75;
/** where each lies, and where it comes to rest */
const LIES = [{ y: 6.78, z: 7.16 }, { y: 6, z: 8.32 }] as const, RESTS = [{ x: 7.6, y: 8.05, z: 4.5 }, { x: 7.95, y: 7.72, z: 5.6 }] as const;
/** her nod comes round every so often, and the moment is so far into it, give or take (s) */
export const NOD = { every: 1.6, at: 1.05, give: 0.32, tries: 3 } as const;
/** how long a slab is on its way (s) */
const UP = 1.5;

const TILT = new Vector3(1, 0, 0), TURN = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), HEAP.out);
/** how far each is out of the way, 0 to 1, and how far it stirs now (m) */
export class Slabs {
  readonly gone = [0, 0]; stirs = 0;
  /** the one that is next; 2: both are away */
  get next(): number { return this.gone[0] < 1 ? 0 : this.gone[1] < 1 ? 1 : 2; }
  put(all: boolean): void { this.gone.fill(all ? 1 : 0); this.stirs = 0; }
  private readonly q = new Quaternion(); private readonly p = new Vector3();
  /** where one is now, and how it leans */
  private pose(i: number): { p: Vector3; q: Quaternion } {
    const k = this.gone[i], e = k * k * (3 - 2 * k), lift = Math.sin(Math.PI * e) * 0.45 + (i === this.next ? this.stirs : 0), a = LIES[i], b = RESTS[i];
    return { p: this.p.set(X + (b.x - X) * e, a.y + (b.y - a.y) * e + lift, a.z + (b.z - a.z) * e), q: this.q.setFromAxisAngle(TILT, LEAN - e * 0.16 - lift * 0.3) };
  }
  /** the two as things in the heap's metres: whoever draws the heap puts each where it is now */
  shown: readonly THREE.Object3D[] = [];
  draw(): void { this.shown.forEach((o, i) => { const { p, q } = this.pose(i); o.position.copy(p); o.quaternion.copy(q); }); }
  private readonly solid = new WeakMap<Physics, ReturnType<Physics['platform']>[]>();
  /** They bear him as well, wherever they are just now */
  lay(game: Game): void {
    const { phys } = game.fight; let all = this.solid.get(phys); if (!all) this.solid.set(phys, (all = [0, 1].map(() => phys.platform([{ x: 0, y: 0, z: 0, hx: SIZE.x, hy: SIZE.y, hz: SIZE.z }]))));
    all.forEach((b, i) => { const { p, q } = this.pose(i), at = HEAP.to(p.x, p.y, p.z); q.premultiply(TURN); phys.movePlatform(b, at.x, at.y, at.z, { x: q.x, y: q.y, z: q.z, w: q.w }); });
  }
  /** nothing of them is in the city any more */
  lifts(phys: Physics): void { for (const b of this.solid.get(phys) ?? []) phys.removeBody(b); this.solid.delete(phys); }
}
/** a piece of a floor: broken edges, the tiles of a kitchen still on one of them, its iron standing out */
export function drawnSlab(s: Shape, i: number): void {
  const C: Paint = { scan: 'concrete-stained', tint: [0.95, 0.84, 0.72], grime: 0.8 }, T: Paint = i ? { scan: 'tile-worn', tint: [0.8, 0.95, 0.9], grime: 0.8 } : C, IRON: Paint = { scan: 'metal-flaking', tint: [0.6, 0.42, 0.34], grime: 0.8 };
  for (let k = 0; k < 6; k++) { const x0 = -SIZE.x + (k * SIZE.x) / 3, a = hash2(k, i * 7 + 1) * 0.14, b = hash2(k, i * 7 + 2) * 0.14; s.box([x0, -SIZE.y, -SIZE.z + a], [x0 + SIZE.x / 3, SIZE.y, SIZE.z - b], C, { top: T, bevel: 0.02 }); }
  for (let k = 0; k < 5; k++) { const x = -0.9 + k * 0.44, out = 0.15 + 0.2 * hash2(k, i + 40), z = i ? 1 : -1; s.tube([[x, 0, z * (SIZE.z - 0.2)], [x + 0.05, 0.03, z * (SIZE.z + out)], [x + 0.02, 0.12, z * (SIZE.z + out + 0.08)]], 0.012, IRON, 5); }
}
/** the hill has one hole in one game: whoever draws the place and whoever plays the beat mean the same two slabs */
export const slabs = new Slabs();

/** where they stand to it: he on the left of the hole, she on the right */
export const HIS = { x: 6.05, z: 8.2, facing: Math.PI / 2 } as const, HERS = { x: 9.45, z: 8.2, facing: -Math.PI / 2 } as const;

/** the hill under somebody's feet: it is nowhere level */
export const floorAt = (game: Game, p: { x: number; y: number; z: number }): number => { const at = HEAP.to(p.x, p.y + 1.6, p.z), d = game.fight.phys.below(at.x, at.y, at.z, 5); return d ? p.y + 1.6 - d.t : p.y; };
/** Mrs Fong and Yun, where they are at this time */
export function there(game: Game, yun: { x: number; y: number; z: number; facing: number } = { ...HEAP_MARKS.yun!.at, facing: HEAP_MARKS.yun!.facing }): Cast {
  const c = Cast.in(game), f = HEAP_MARKS.fong!; if (!c.has('fong')) c.put('fong', FONG, { ...f.at, facing: f.facing }).looks = atHim(game); if (!c.has('yun')) c.put('yun', YUN, yun).looks = atHim(game); for (const w of ['fong', 'yun']) { const p = c.has(w)!.pos; p.y = floorAt(game, p); } return c;
}

export const lifts: Beat = ({ game, fresh }) => {
  const c = there(game), her = c.has('yun')!, hold = HEAP_MARKS.slab!.at; slabs.put(false); slabs.lay(game); if (fresh) game.put('talk');
  let clock = 0, tries = 0, goes = false, hands = false, pressed = false, left = false, falls = 0; her.goes(HERS.x, HERS.z, HERS.facing, 2.4); her.looks = null;
  const near = (): boolean => { const p = game.hero.pos; return Math.hypot(p.x - hold.x, p.z - hold.z) < 1.5; };
  const playing: Goes = {
    get hands() { return hands ? 'none' : 'walk'; }, to: hold, skip() { left = true; }, stop() { slabs.put(true); slabs.lay(game); her.st.action = null; },
    use: () => (goes || falls > 0 ? null : !hands ? (near() ? { at: hold, word: 'Take hold', press() { hands = true; clock = 0; game.hero.facing = HIS.facing; } } : null) : { at: hold, word: 'Lift', press() { pressed = true; } }),
    tick(dt) {
      slabs.lay(game); if (left) return 'done'; if (!hands) { her.pos.y += (floorAt(game, her.pos) - her.pos.y) * Math.min(1, dt * 12); return 'on'; } clock += dt; falls = Math.max(0, falls - dt);
      // she walks on her own feet up the hill
      her.pos.y += (floorAt(game, her.pos) - her.pos.y) * Math.min(1, dt * 12);
      const at = clock % NOD.every, i = slabs.next; if (i > 1) return 'done';
      if (goes) { slabs.stirs = 0; slabs.gone[i] = Math.min(1, slabs.gone[i] + dt / UP); if (slabs.gone[i] >= 1) { goes = false; clock = 0; tries = 0; game.cam.shake(0.35); game.sound('thud'); if (slabs.next > 1) return 'done'; } return 'on'; }
      her.st.action = at > NOD.at - 0.35 && at < NOD.at + 0.5 ? { name: 'nod', t: at - NOD.at + 0.35 } : null; slabs.stirs = Math.max(0, slabs.stirs - dt * 0.4);
      if (pressed) { pressed = false; if (Math.abs(at - NOD.at) <= NOD.give || ++tries >= NOD.tries) { goes = true; game.sound('scrape'); } else { slabs.stirs = 0.09; falls = 0.5; game.sound('thud'); } }
      return 'on';
    },
  };
  return playing;
};
