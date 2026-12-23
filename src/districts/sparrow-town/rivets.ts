// The thrown rivets, which are Sparrow Town's lamps: she heats one, throws it up through the dark to a tin cone fifteen metres on, it is set and hammered.
// Outside the rail, over the drop: none ever crosses the street. Weak lamps along the way flare as one goes by (`live`), so nothing is lit anew.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Lamp, V3 } from '../../look/parts/shape';
import { CATCH, FORGE, GANTRY } from './dressing';
import { FIRE } from './steel';
import { spot } from './where';

export type Live = Lamp & { live(): number };
interface Line { from: V3; to: V3; /** s in the air, from one to the next, and how late the first one comes */ air: number; every: number; late: number; /** can one hear it from the street? */ heard: boolean }
/** hers, and the other gang's on the roofs of the two towers across the drop */
const LINES: readonly Line[] = [{ from: spot(FORGE.x + .5, FORGE.z, FORGE.y + 1.3), to: spot(CATCH.x - .55, CATCH.z, CATCH.y + 1.15), air: 1.5, every: 6.6, late: 1, heard: true }, { from: [171.4, 118.4, 224.6], to: [161, 118.6, 233.4], air: 1.45, every: 8.3, late: 4.2, heard: false }];
const G = 9.8, /** pieces of glow behind the head, and s between two of them */ TAIL = 9, STEP = .022, SIZE = .05, /** s: how long a set rivet still glows */ COOLS = 4;
/** the hammer: s after it was caught */
const STROKES = [1, 1.42, 1.84, 2.26, 2.68] as const;
/** where it is, t s after it was thrown */
export function flight({ from, to, air }: Line, t: number): V3 { const k = t / air; return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + G / 2 * t * (air - t), from[2] + (to[2] - from[2]) * k]; }
/** the five lamps on her line, as shares of the way */
const FLARES = [.06, .28, .5, .72, .94] as const;

/** Somebody goes along the new steel with a small hammer: every rivet rings, now and then one doesn't, and is changed */
class Tapper {
  private t = 0; private x = GANTRY.from; private n = 0; private bad = 7;
  tick(dt: number, says: (id: string, at: V3) => void): void {
    if ((this.t -= dt) > 0) return; const at = spot(this.x, GANTRY.z, GANTRY.high + .1); this.n++;
    if (this.n < this.bad) { says('hit_metal', at); this.t = .62; this.x += .45; } else if (this.n === this.bad) { says('table_tap', at); this.t = 1.9; } else if (this.n < this.bad + 4) { says('bucket', at); this.t = .5; } else { this.n = 0; this.bad = 6 + (this.bad * 5) % 7; this.t = 2.2; }
    if (this.x > GANTRY.to - 9) this.x = GANTRY.from;
  }
}
export class Rivets {
  readonly mesh: THREE.InstancedMesh; private t = 0; private readonly m = new THREE.Matrix4(); private readonly tapper = new Tapper(); private says: ((id: string, at: V3) => void) | null = null;
  constructor() {
    const mat = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(9, 2.6, .5), fog: false }); this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(SIZE, 1), mat, LINES.length * (TAIL + 1)); this.mesh.name = 'rivets'; this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.draw(0);
  }
  /** s since the last one was thrown on that line */
  private since(l: Line, t = this.t): number { return t < l.late ? l.every : (t - l.late) % l.every; }
  private scaled(i: number, at: V3, size: number): void { this.mesh.setMatrixAt(i, this.m.makeScale(size, size, size).setPosition(...(at as [number, number, number]))); }
  /** once a picture */
  draw(dt: number): void {
    const was = this.t; this.t += dt;
    LINES.forEach((l, k) => {
      const s = this.since(l), before = this.since(l, was), i = k * (TAIL + 1);
      for (let j = 0; j < TAIL; j++) { const q = s - j * STEP, on = q >= 0 && q <= l.air; this.scaled(i + j, flight(l, Math.min(l.air, Math.max(0, q))), on ? (1 - j / TAIL) * (j ? .75 : 1) : 0); }
      const set = s - l.air; this.scaled(i + TAIL, l.to, set > 0 && set < COOLS ? .8 * (1 - set / COOLS) : 0);
      if (!l.heard || !this.says || !dt) return; const past = (at: number): boolean => before < at && s >= at;
      if (s < before) this.says('enemy_swing', l.from); if (past(l.air)) this.says('bucket', l.to); for (const h of STROKES) if (past(l.air + h)) this.says('hit_metal', l.to);
    });
    this.mesh.instanceMatrix.needsUpdate = true; if (this.says && dt) this.tapper.tick(dt, this.says);
  }
  /** her line's lamps: dark until one goes by. And the glow of the one that is being set */
  lamps(): Live[] {
    const [l] = LINES as readonly [Line, ...Line[]], lamp = (at: V3, reach: number, live: () => number): Live => ({ at, colour: FIRE, power: 1, reach, kind: 'lamp', live });
    return [...FLARES.map((f) => lamp(flight(l, f * l.air), 15, () => { const s = this.since(l); return s > l.air + .3 ? 0 : 120 * Math.exp(-(((s / l.air - f) / .15) ** 2)); })), lamp([l.to[0], l.to[1] + .2, l.to[2]], 11, () => { const q = this.since(l) - l.air; return q < 0 || q > COOLS ? 0 : 55 * (1 - q / COOLS) ** 2; })];
  }
  /** heard within 45 m, while there is a game */
  begin(game: Game): Extra { this.says = (id, [x, y, z]) => { const h = game.hero.pos; if (Math.hypot(h.x - x, h.y - y, h.z - z) < 45) game.sound(id, { x, y, z }); }; return { stop: () => { this.says = null; } }; }
}
