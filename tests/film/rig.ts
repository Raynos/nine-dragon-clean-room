// The film page's own game, headless, with a hand on its buttons and the picture it would show.
import { Hand } from '../../src/combat/bot';
import { Physics } from '../../src/core/physics';
import { FilmGame } from '../../src/film/game';
import { ROOF } from '../../src/film/ground';
import { M } from '../../src/metrics';
import type { SceneData } from '../../src/scene/data';
import type { SceneLens } from '../../src/scene/player';
import type { Live } from '../../src/scene/score';

export const WIDE = 16 / 9, TALL = 402 / 874;
export class FilmRig extends FilmGame {
  readonly hand = new Hand();
  lens!: SceneLens;
  constructor(phys: Physics, readonly aspect = WIDE) { super(phys); }
  static async make(id = 'c02', aspect = WIDE): Promise<FilmRig> { const r = new FilmRig(await Physics.create(), aspect); r.ready(id); r.run(0.6); return r; }
  step(): void {
    this.hand.now += M.tick;
    this.tick(this.hand);
    this.cam.update(M.tick, this.hero.pos, this.aspect, { facing: this.hero.facing, speed: Math.hypot(this.hero.vel.x, this.hero.vel.z) });
    this.lens = this.scenes.lens(M.tick, this.aspect);
  }
  run(s: number, each?: () => void): void { for (let i = 0; i < Math.round(s / M.tick); i++) { this.step(); each?.(); } }
  /** until the scene is over; how long that took in its own time (s) */
  finish(each?: () => void): number { let n = 0; while (this.scenes.main && n < 60 * 90) { this.step(); n++; each?.(); } return n * M.tick; }
  /** the hero on the roof, in its own frame */
  get onRoof() { const c = this.rides.get(ROOF.id).cars[0].pose, p = this.hero.pos; return { x: p.x - c.x, y: p.y - c.y, z: p.z - c.z }; }
}
/** a scene where it stands, with nobody playing: for the checks */
export const stillAt = (r: FilmGame, d: SceneData, aspect: number): Live => {
  const c = r.rides.get(ROOF.id).cars[0].pose, o = d.origin ?? { x: 0, y: 0, z: 0 };
  return { aspect, base: d.aboard ? { x: c.x + o.x, y: c.y + o.y, z: c.z + o.z, yaw: 0 } : { ...o, yaw: o.yaw ?? 0 }, grade: { x: 0, z: 0 }, hero: { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 } } };
};
