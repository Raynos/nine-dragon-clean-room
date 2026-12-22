// The scenes' own small game, with no picture: the grey ground, the hero, the roof that rides, a real fight, and the scene
// player over them, in the order the game has them. The page draws it and the tests run it.
import { SpringCamera } from '../actors/camera';
import { Mover } from '../actors/mover';
import { Fight } from '../combat/fight';
import type { FightControls } from '../combat/fighter';
import { Framing } from '../combat/framing';
import type { Physics } from '../core/physics';
import { Place } from '../core/place';
import { Rides } from '../core/rides';
import { GridNav } from '../foes/nav';
import { handsOf } from '../play/hands';
import type { P3, SceneData } from '../scene/data';
import { type Refusal, type SceneLens, ScenePlayer } from '../scene/player';
import { filmGround, ROOF, YARD, YARD_START } from './ground';
import { rockOf } from './rock';
import { SCENES } from './scenes';

export class FilmGame {
  readonly place: Place; readonly hero: Mover; readonly cam: SpringCamera; readonly rides: Rides; readonly scenes: ScenePlayer; readonly fight: Fight; readonly framing: Framing;
  /** the place's numbers: how far the roof tips (degrees), the helmet's own tilt, the drums */
  readonly nums: Record<string, number> = { dip: 0, helmet: 0, drums: 1, sign1: 1, sign2: 1, sign3: 1 };
  /** what the scenes did to the game, in order */
  readonly told: string[] = [];
  /** what he chose by a press */
  readonly kept: string[] = [];
  readonly heard: { id: string; at?: P3 }[] = [];
  onSound: (id: string, at?: P3) => void = () => {};
  /** which scene begins by itself, once he is where it begins */
  waits: SceneData | null = null;

  constructor(readonly phys: Physics) {
    const geo = filmGround();
    this.place = new Place(phys, geo); this.rides = new Rides(phys, geo.rides!); this.hero = new Mover(this.place, geo.spawn); this.cam = new SpringCamera(phys);
    const nav = new GridNav(phys, { min: { x: YARD.x - 7, y: YARD.y - 1, z: YARD.z + 3 }, max: { x: YARD.x + 7, y: YARD.y + 3, z: YARD.z + 23 } });
    this.fight = new Fight({ place: this.place, hero: this.hero, nav, level: 3, seed: 'film', moved: () => { this.cam.yaw += this.rides.tick(this.hero); } });
    this.framing = new Framing(this.cam, this.fight); this.fight.fighter.drawn = 'melee';
    this.scenes = new ScenePlayer({ hero: this.hero, cam: this.cam, phys, rides: this.rides, rocks: (d) => rockOf(d, this.nums.dip), stage: {
      do: (e, v) => { this.told.push(v === undefined ? e : `${e} ${v}`); if (e === 'fight') this.begin(); },
      keep: (choice, answer) => { this.kept.push(`${choice} ${answer}`); },
      get: (n) => this.nums[n] ?? 0, set: (n, v) => { this.nums[n] = v; }, sound: (id: string, at?: P3) => { this.heard.push({ id, at }); this.onSound(id, at); },
    } });
  }

  /** who of the scene on now is a foe of the fight already: he is drawn as that */
  readonly taken = new Set<string>();
  /** Everybody of the scene who fights is a foe now, where the scene leaves them. That is when he gets his stick back, not when
   *  the scene is over: so the camera the lens hands over to has the fight in it already. No blow begins before he is let go. */
  private begin(): void {
    const cast = this.scenes.main?.data.cast ?? {};
    for (const [who, c] of Object.entries(cast)) {
      const end = c.role === 'foe' ? this.scenes.ends(who) : null;
      if (end) this.taken.add(who);
      if (end) this.fight.spawn('cleaver_boy', 3, end.pos, { facing: end.facing }).wake();
    }
  }
  /** back to where a scene starts from: the roof under way with him on it, or the near side of the yard */
  ready(id: string): void {
    for (const f of [...this.fight.foes]) this.fight.remove(f);
    this.fight.fighter.hp = this.fight.fighter.maxHp;
    this.taken.clear();
    const scene = SCENES[id], ride = this.rides.get(ROOF.id);
    this.waits = null;
    if (scene.aboard) {
      ride.at = null; ride.to = 1; ride.v = ROOF.speed;
      const c = ride.cars[0].pose;
      this.hero.teleport({ x: c.x + 0.4, y: c.y + 0.03, z: c.z - 3 }, 0);
    } else this.hero.teleport(id === 'hook' ? YARD_START : { x: YARD.x, y: YARD.y + 0.03, z: YARD.z + 9 }, 0);
    this.cam.yaw = Math.PI; this.cam.pitch = -0.1;
  }
  play(id: string, again = false): Refusal { this.taken.clear(); return again ? this.scenes.rewatch(SCENES[id]) : this.scenes.play(SCENES[id], true); }

  /** one tick of the game */
  tick(pad: FightControls): void {
    const { scenes, hero, fight } = this;
    scenes.tick({ dead: !fight.fighter.alive, danger: fight.fighting, hands: handsOf(pad) });
    // (the hook's own scene takes him off the line)
    if (this.waits && hero.zip && hero.zip.t > 0.28 && scenes.play(this.waits, true) === null) this.waits = null;
    fight.shield = scenes.shield;
    if (scenes.framed && !scenes.given) { hero.tick(scenes.controls(pad), scenes.look(this.cam)); this.cam.yaw += this.rides.tick(hero); this.phys.step(); }
    else fight.tick(pad, scenes.look(this.cam));
  }
  /** the lens for one frame: the player's own camera, as a fight has it, and the scene's over it. `feet`: where he is drawn */
  view(dt: number, feet: P3, aspect: number, k = 0, push?: { x: number; y: number }): SceneLens {
    const { hero, fight } = this;
    this.framing.update(dt, feet, aspect);
    this.cam.update(dt, feet, aspect, fight.fighting ? undefined : { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, push);
    return this.scenes.lens(dt, aspect, k);
  }
  /** how much of so many seconds goes by in the game */
  pace(dt: number): number { return this.scenes.main ? dt * this.scenes.pace : this.fight.pace(dt); }
}
