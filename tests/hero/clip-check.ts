// The clip test's own ruler: it plays a move on a real body, a tick at a time, and measures what was seen. For every clip
// anybody has, the hero's, a foe's, Zhen's.
import { Object3D, Vector3 } from 'three';
import { M } from '../../src/metrics';
import { COURIER, type BodyParams } from '../../src/hero/params';
import { create, type Hero } from '../../src/hero/hero';
import type { HeroState } from '../../src/hero/state';

const DT = M.tick;
export const JOINTS = ['hips', 'chest', 'head', 'foreL', 'handL', 'foreR', 'handR', 'shinL', 'footL', 'shinR', 'footR'] as const;
export interface Frame {
  /** the blade, hilt and point, and every joint, from the body: left, up, forward */
  hilt: Vector3; tip: Vector3; joints: Record<(typeof JOINTS)[number], Vector3>;
  /** the lowest of the soles over the floor (m), and how far a planted foot went over it since the last tick (m) */
  sole: number; slide: number;
}
export const standing = (): HeroState => ({ pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true });

export class Stand {
  readonly hero: Hero; readonly st = standing(); readonly frames: Frame[] = [];
  private readonly end = new Object3D(); private readonly was: Record<'L' | 'R', Vector3 | null> = { L: null, R: null };
  constructor(params: Partial<BodyParams> = COURIER, seed = 1, length = 0.825) {
    this.hero = create(params, seed, 'npcPhone');
    this.end.position.y = length * this.hero.body.s;
    this.hero.sockets.gripR.add(this.end);
  }
  /** one tick, as `st` now says; the body goes on by its own velocity */
  tick(): Frame {
    const { hero, st } = this;
    st.pos.x += st.vel.x * DT; st.pos.z += st.vel.z * DT;
    hero.update(DT, st);
    hero.group.updateMatrixWorld(true);
    const inv = hero.group.matrixWorld.clone().invert(), at = (o: Object3D) => new Vector3().setFromMatrixPosition(o.matrixWorld), id = hero.rig.id;
    const joints = Object.fromEntries(JOINTS.map((n) => [n, at(hero.bones[id[n]]).applyMatrix4(inv)])) as Frame['joints'];
    let slide = 0, sole = Infinity;
    for (const sd of ['L', 'R'] as const) {
      const ball = at(hero.bones[id['toe' + sd]]), was = this.was[sd], down = hero.anim.feet[sd].planted;
      if (down && was) slide = Math.max(slide, Math.hypot(ball.x - was.x, ball.z - was.z));
      this.was[sd] = down ? ball : null;
      sole = Math.min(sole, ball.y - hero.rig.restPos[id['toe' + sd]].y);
    }
    const f: Frame = { hilt: at(hero.sockets.gripR).applyMatrix4(inv), tip: at(this.end).applyMatrix4(inv), joints, sole, slide };
    this.frames.push(f);
    return f;
  }
  rest(secs: number): this { for (let i = 0; i < Math.round(secs / DT); i++) this.tick(); return this; }
}

/** how far a man standing `gap` m straight ahead is from the blade, middle to steel (m), between his knees and the top of his head */
export function offMan(f: Frame, gap: number, tall = 1.75): number {
  let best = Infinity;
  for (let i = 0; i <= 40; i++) {
    const p = f.hilt.clone().lerp(f.tip, i / 40);
    best = Math.min(best, Math.hypot(p.x, p.z - gap, Math.max(0, p.y - tall, 0.4 - p.y)));
  }
  return best;
}
/** where the blade's point is, round from straight ahead (degrees, + to his left) */
export const aimOf = (f: Frame): number => (Math.atan2(f.tip.x, f.tip.z) * 180) / Math.PI;
/** the lowest the blade goes (m over the floor) */
export const lowest = (frames: readonly Frame[]): number => Math.min(...frames.map((f) => Math.min(f.tip.y, f.hilt.y)));

/**
 * A joint that jumps: it goes `far` m or more in one tick, and much further than in the tick before and the tick after.
 * A fast cut goes as far, but its neighbours do too.
 */
export function jumps(frames: readonly Frame[], far = 0.1, times = 2.6): { joint: string; tick: number; m: number }[] {
  const out: { joint: string; tick: number; m: number }[] = [];
  for (const j of JOINTS) for (let i = 2; i < frames.length - 1; i++) {
    const d = (k: number) => frames[k].joints[j].distanceTo(frames[k - 1].joints[j]), here = d(i);
    if (here > far && here > times * Math.max(d(i - 1), d(i + 1))) out.push({ joint: j, tick: i, m: here });
  }
  return out;
}
