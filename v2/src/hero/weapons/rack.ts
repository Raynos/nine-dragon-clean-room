// A Courier carries the selected long weapons even with both hands free.
// Instantiate only once per selected weapon; the ordinary sword and crossbow
// need no new geometry, imports of baked character heads or pose branches.
import * as T from 'three/webgpu';
import type { Move } from '../../combat/data';
import type { Fighter } from '../../combat/fighter';
import { propMaterial } from '../../look/props';
import type { Hero } from '../hero';
import type { HeroState } from '../state';
import { basis } from '../skeleton';
import { LongGun, type Gun } from './guns';
import { guandao } from './polearm';

const blades = new WeakMap<T.Mesh, T.Mesh>();
/** The edge the slash trail must follow for the current swing. */
export function drawnBlade(sword: T.Mesh) {
  return blades.get(sword) ?? sword;
}

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (v: number) => {
  const u = clamp(v);
  return u * u * (3 - 2 * u);
};
/** Halfway across at the first live tick, so a contact freeze catches steel. */
export function stroke(move: Move, t: number) {
  const lead = move.active * (move.id === 'guandao-thrust' ? 1.46 : 0.97);
  return clamp((t - move.wind + lead) / (move.active + lead));
}
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const poleMount = new T.Matrix4().compose(v(0.383, -0.656, -0.12), basis(v(-0.508, 0.86, 0.034).normalize(), v(-0.86, -0.508, 0.13)), v(1, 1, 1));
const inverse = new T.Matrix4(),
  mount = new T.Matrix4();
const hand = new T.Vector3(),
  q = new T.Quaternion(),
  scale = new T.Vector3();

export class Rack {
  private pole?: T.Mesh;
  private guns: Partial<Record<Gun, LongGun>> = {};
  private draw = 0;

  constructor(private hero: Hero) {}

  /** An attack keeps its own wind-up, hit-stop and recovery clock. */
  pose(dt: number, f: Fighter, st: HeroState, staged: boolean) {
    st.pole = undefined;
    const a = f.act,
      hooking = st.action?.name === 'hookFire' || st.action?.name === 'hookPull';
    const wield =
      f.melee === 'guandao' &&
      !staged &&
      !st.down &&
      f.drawn === 'melee' &&
      st.mode === 'move' &&
      !a?.grab &&
      !a?.kill &&
      !hooking &&
      (st.armed || a || f.parrying > 0);
    this.draw = staged || f.melee !== 'guandao' || f.drawn !== 'melee' ? 0 :
      clamp(this.draw + dt * (wield ? (a ? 10 : 6) : -4.7));
    if (!this.draw || staged || st.down || st.mode !== 'move' || st.contact || hooking || a?.grab || a?.kill) return;
    const weight = smooth(this.draw);
    if (!a) {
      const ward = f.parrying > 0;
      st.pole = { move: ward ? 'guard' : 'ready', load: ward ? 1 : 0, strike: 0, weight };
      return;
    }
    if (!a.move.id.startsWith('guandao-')) return;
    const m = a.move,
      final = m.wind + m.active;
    const move = m.id === 'guandao-thrust' ? 'thrust' : m.id === 'guandao-sweep' ? 'sweep' : 'cut';
    const load = smooth(a.t / (0.7 * m.wind)) * (1 - smooth((a.t - final) / (m.end - final)));
    st.pole = { move, load, strike: stroke(m, a.t), weight, arc: a.arc };
  }

  drawOn(f: Fighter, st: HeroState, staged: boolean) {
    const { hero } = this,
      sword = hero.sword;
    if (!sword) return;
    const pole = f.melee === 'guandao',
      gun = f.ranged;
    sword.visible = !pole || staged;
    if (pole && !this.pole) {
      this.pole = new T.Mesh(guandao(), propMaterial());
      this.pole.name = 'Guandao';
      this.pole.layers.mask = sword.layers.mask;
      hero.group.add(this.pole);
    }
    if (this.pole) {
      const blade = this.pole;
      blade.visible = pole && !staged && hero.gone.value < 0.5;
      blade.castShadow = blade.visible && sword.castShadow;
      if (blade.visible) {
        const w = st.pole?.weight ?? (hero.anim.swordInHand ? 1 : 0);
        hero.sockets.back.updateWorldMatrix(true, false);
        inverse.copy(hero.group.matrixWorld).invert();
        mount.multiplyMatrices(inverse, hero.sockets.back.matrixWorld).multiply(poleMount);
        mount.decompose(blade.position, blade.quaternion, blade.scale);
        if (w > 0) {
          const grip = hero.sockets.gripR;
          grip.updateWorldMatrix(true, false);
          mount.multiplyMatrices(inverse, grip.matrixWorld).decompose(hand, q, scale);
          blade.position.lerp(hand, w);
          blade.quaternion.slerp(q, w);
          blade.position.x -= 0.52 * Math.sin(Math.PI * w);
          blade.position.y += 0.19 * Math.sin(Math.PI * w);
        }
        blades.set(sword, blade);
      } else blades.delete(sword);
    }
    if (gun !== 'crossbow' && !this.guns[gun]) {
      const mounted = new LongGun(gun);
      this.guns[gun] = mounted;
      mounted.position.set(-0.059, -0.308, -0.211);
      mounted.quaternion.copy(basis(v(0.811, -0.584, 0), v(-0.584, -0.811, 0)));
      mounted.traverse(x => (x.layers.mask = sword.layers.mask));
      hero.sockets.back.add(mounted);
    }
    for (const id of ['firework', 'rail-rifle'] as const) {
      const mounted = this.guns[id];
      if (!mounted) continue;
      mounted.visible = gun === id && !staged && f.fp < 0.5 && hero.gone.value < 0.5;
      mounted.frame.castShadow = mounted.action.castShadow = mounted.visible && sword.castShadow;
    }
  }
}
