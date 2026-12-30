// Mission 1, the first beat: inside the cable car (missions/m01-m05.md, "1. The bucket"). Ho asks for his knives, the sergeant says who
// he is, the whole car goes quiet and presses back against the walls, and one path is left, to the hatch. The passengers are crowds.ts's,
// the climb is move/m1.ts's; `leaves` keeps everybody in the car until he stands on its roof.
//
// In the car's own frame, as pages/one/README.md has it: floor y 0, his seat z 3.4, the hatch over z -4.6, side doors at x +-2.5, z 0.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import { clamp, smooth } from '../core/rng';
import { Workwear } from '../look/light/workwear';
import { CREW, HO, lidOf, SERGEANT } from '../foes/clips/crew';
import { films } from '../game/talk-view';
import { inWay, passengers } from './crowds';
import { CABLE_CAR, HATCH } from '../move/cars';
import { TALKS } from '../talk/book';
import { isLine } from '../talk/data';
import { partsOf } from '../yard/parts';
import { Standing, headed, shot } from './standing';
import { Wire } from './wire';
import { Tubes } from './tubes';
import { crooked } from './crooked';
import { pailGlance } from './pail-glance';

export const PLACES = {
  /** during the talk, and after it */
  ho: [{ x: 0, z: 1.9, facing: 0 }, { x: 1.2, z: 2.3, facing: -Math.PI / 2 }], sergeant: [{ x: -1.15, z: 0.9, facing: 0.7 }, { x: -1.3, z: 0.7, facing: Math.PI / 2 }],
  doors: [{ x: -1.95, z: 0, facing: Math.PI / 2 }, { x: 1.95, z: 0, facing: -Math.PI / 2 }],
  /** half the path they leave him (m): beyond it people stand, and he does not walk through them. Over so much of his height he is past them */
  path: 0.62, over: 0.9,
  /** m from the middle of the car: whoever is further off is not in it */ off: 11,
} as const;
/** who has the line that is on the screen */
export const says = (talk: string, line: string | null): string | null => { const s = line === null ? null : TALKS[talk].steps.find((q) => isLine(q) && q.id === line); return s && isLine(s) ? s.who : null; };

/** the two guards at the doors */
const DOORS = [CREW[0], CREW[3]];
const ROOF = { x: HATCH.x, y: CABLE_CAR.roof, z: HATCH.z };
// Fraction of the take. Both readings put these stresses within a
// few hundredths of each other (talk/coach.json). The brow leads.
const stress = (t: number, from: number, to: number) =>
  smooth(from - .055, from, t) * smooth(to + .073, to, t);

export class Cabin implements Extra {
  private readonly local = new THREE.Matrix4();
  private readonly pail?: THREE.Object3D;
  private readonly wire = new Wire();
  private readonly nudge: ReturnType<typeof crooked>;
  private readonly kit: Workwear;
  private readonly tubes = new Tubes();
  private readonly origin = new THREE.Vector3();
  private readonly hand = new THREE.Vector3();
  private glancing: Vec | null = null;
  readonly ho: Standing; readonly all: Standing[]; /** Both speakers are ready before the lens enters */ private readonly faced: Promise<void[]>; private open = false;
  private constructor(private readonly game: Game, private readonly people: Awaited<ReturnType<typeof passengers>>, actors: readonly (() => Standing)[]) {
    const him = () => game.hero.pos;
    this.all = actors.map(stand => stand()); this.ho = this.all[0]; for (const s of this.all) s.looks = him;
    // These four are separate actors. The passenger batch only shades
    // its own shoes. Contact shadows follow bones in the moving car.
    for (const person of this.all) game.light?.edge?.on(person.body.group);
    for (const [s, who] of [[this.ho, 'ho'], [this.all[1], 'sergeant']] as const) s.speaks = () => says('m1/bucket', game.line) === who;
    const young = this.ho, chief = this.all[1];
    const hat = lidOf(young.body)!;
    this.nudge = crooked(young.body, hat);
    this.kit = new Workwear(young.body, hat.children[0], 32);
    this.pail = young.body.sockets.gripL.children.find(o => o.userData.level);
    young.looks = () => this.glancing ?? (!this.open && game.line === 'other' && chief.spoken > .06 && chief.spoken < .54 ? chief.pos : him());
    young.feels = () => {
      if (this.open) return null;
      if (game.line === 'evening') {
        const t = young.spoken, v = 1 - smooth(.05, .25, t);
        const sharp = stress(t, .575, .645), please = stress(t, .88, .95);
        return { smileL: .15 * v + .06 * please, smileR: .08 * v,
          browUpL: .22 * v + .23 * please, browUpR: .08 * please,
          browDown: .19 * sharp, squint: .155 * sharp, wideEyes: .17 * please };
      }
      if (game.line === 'fit') return { browUpR: .23, squint: .12 };
      if (game.line !== 'other') return null;
      const heard = stress(chief.spoken, .11, .34), holds = smooth(.21, .5, chief.spoken);
      return { wideEyes: .36 * heard, browUpL: .32 * heard, press: .12 * heard + .33 * holds };
    };
    chief.looks = () => !this.open && ((game.line === 'evening' && young.spoken > .32) || (game.line === 'other' && chief.spoken < .24)) ? young.pos : him();
    chief.feels = () => {
      if (this.open || game.line !== 'other') return null;
      const call = stress(chief.spoken, .035, .095), other = stress(chief.spoken, .8, .92);
      return { browDown: .25 + .14 * call + .29 * other, squint: .085 + .13 * other };
    };
    this.all[2].looks = () => !this.open && game.line === 'other' && chief.spoken > .13 ? chief.pos : him();
    // The officer is framed from across the aisle. Keep the peaked cap on
    // his body and the play head under it, also in the shot over Ho's arm.
    this.faced = Promise.all([headed(young.body, 'ho'), headed(chief.body, 'officer', true, false)]);
    game.extras.add(this);
  }
  // Make each body alongside the passengers as soon as its parts arrive. Only attach the complete cast together.
  private static async build(game: Game): Promise<Cabin> {
    const { scene } = game;
    const [people, ...actors] = await Promise.all([
      passengers(game),
      partsOf(HO, 'npc', true).then(parts => Standing.making(scene, HO, PLACES.ho[0], { bucket: true, parts })),
      partsOf(SERGEANT, 'npc', true).then(parts => Standing.making(scene, SERGEANT, PLACES.sergeant[0], { parts })),
      ...DOORS.map((role, i) => partsOf(role).then(parts => Standing.making(scene, role, PLACES.doors[i], { holds: true, parts }))),
    ]);
    const cabin = new Cabin(game, people, actors);
    cabins.set(game, cabin); return cabin;
  }
  static async of(game: Game): Promise<Cabin> {
    let c = cabins.get(game);
    if (!c) {
      let job = building.get(game);
      if (!job) { job = Cabin.build(game).finally(() => building.delete(game)); building.set(game, job); }
      c = await job;
    }
    await c.faced; return c;
  }
  /** the talk is over: everybody makes room. `now`: they have already */
  room(now = false): void {
    if (this.open && !now) return; this.open = true; this.ho.bears = null; this.people.back(now); const { ho, sergeant } = PLACES;
    this.ho.gesture = null; this.ho.st.gaze = null; this.glancing = null;
    for (const [s, to] of [[this.ho, ho[1]], [this.all[1], sergeant[1]]] as const) if (now) s.put(to.x, to.z, to.facing); else s.goes(to.x, to.z, to.facing);
  }
  /** (he stands on the roof: nobody sees them any more, and they are gone) */
  tick(dt: number): void {
    if (this.open && this.game.hero.grounded && this.game.hero.pos.y > CABLE_CAR.roof - 0.3) { this.stop(); return; }
    this.people.tick(dt); for (const s of this.all) s.tick(dt); const { hero } = this.game, p = hero.pos;
    // (he does not walk through people: along the path he goes as he likes, and beside it they stand shoulder to shoulder)
    if (this.open && p.y < PLACES.over && Math.abs(p.x) > PLACES.path) hero.carry({ x: clamp(p.x, -PLACES.path, PLACES.path), y: p.y, z: p.z }, 0);
  }
  /** from him to the next of the passengers (m), for what is said round him */
  nearest(): number | null { return this.people.nearest(); }
  /** A dry answer. His eyes come back from the bucket first, then lead the turn to the officer. */
  reply(t: number) {
    const { game, people } = this, { young, chief, pail } = people.aisle;
    if (this.open || !game.line) return null;
    let eyes: Vec = young, head: Vec = young, face = null;
    if (game.line === 'evening') {
      if (this.ho.spoken > .69) eyes = pail;
    } else if (game.line === 'fit') {
      // The pause before "Tell Zhen" and his glance up on "roof".
      const target = (p: number) => p < .42 ? young : p < .74 ? chief : p < .91 ? ROOF : young;
      eyes = t < .1 ? pail : target(t);
      head = target(t - .035);
      const dry = smooth(.12, .28, t) * (1 - smooth(.38, .52, t));
      face = { smileL: .21 * dry, browUpL: .29 * dry, squint: .14 * dry };
    } else if (game.line === 'other') eyes = head = chief;
    const lookAt = game.cityOf?.(head) ?? head;
    return { lookAt, gaze: eyes === head ? lookAt : game.cityOf?.(eyes) ?? eyes, face };
  }
  /** the talk is over, and they have made room */
  get clear(): boolean { return this.open; } private readonly out = new Set<Standing>();
  /** s since they were drawn last, and pictures */ private due = 0; private turn = 0;
  draw(dt: number): void {
    const { camera, hero } = this.game; this.due += dt;
    // (the car hangs at the lookout all the time, and he may be anywhere in the square: from further off than this they move in every third picture)
    if (Math.hypot(hero.pos.x, hero.pos.y, hero.pos.z) > PLACES.off && ++this.turn % 3) return; dt = Math.min(0.1, this.due); this.due = 0;
    if (this.game.cityOf) this.tubes.follow(hero.pos, this.game.cityOf(this.origin));
    this.kit.draw(dt, this.game.scene);
    this.people.draw(dt);
    // Hold it ready before the first word. Lower it when Tao answers.
    if (!this.open) {
      const { ho, game } = this, t = ho.spoken, asks = game.line === 'evening';
      ho.bears = !game.line || asks ? 'bucket' : null;
      // The eyes lead the hand on "in the bucket", returning to Ren on
      // "please". Advance the arms by the take, preserving the body sway.
      ho.gesture = asks ? .15 * t + .78 * smooth(.65, .78, t) + .79 * smooth(.85, .99, t) : null;
      const { aisle } = this.people;
      const glance = asks ? pailGlance(t, hero.pos, aisle.young, aisle.pail) : null;
      this.glancing = glance?.head ?? null; ho.st.gaze = glance?.eyes ?? null;
    }
    // (nobody fills the picture when he turns round among them)
    if (this.open) for (const s of this.all) { const was = this.out.has(s), is = inWay(camera.position, hero.pos, s.pos, was); if (is !== was) { s.hide(is); if (is) this.out.add(s); else this.out.delete(s); } }
    for (const s of this.all) s.draw(dt);
    this.kit.peak = 32 + 8 * this.nudge(dt, !this.open && this.game.line === 'evening' ? this.ho.spoken : null);
    if (!this.open && this.game.line) {
      // Read the previous pose in the moving car, ready for the next tick.
      // Even when the hand turns, the riders can track the lip of the pail.
      const { aisle } = this.people, { ho, local } = this;
      local.copy(ho.body.group.parent!.matrixWorld).invert();
      aisle.young.setFromMatrixPosition(ho.body.sockets.head.matrixWorld).applyMatrix4(local);
      aisle.chief.setFromMatrixPosition(this.all[1]!.body.sockets.head.matrixWorld).applyMatrix4(local);
      aisle.young.y -= .115; aisle.chief.y -= .115;
      if (this.pail) {
        this.hand.setFromMatrixPosition(this.pail.matrixWorld).applyMatrix4(local);
        aisle.pail.set(0, -.175 * ho.body.body.s, 0).applyMatrix4(this.pail.matrixWorld).applyMatrix4(local);
        const id = this.wire.step(dt, this.hand, aisle.pail, this.pail.userData.strike);
        if (id) {
          const point = id === 'pail-wire' ? this.hand : aisle.pail;
          this.game.sound?.(id, this.game.cityOf?.(point) ?? point);
        }
      }
      aisle.hear(this.game.line, dt, ho.spoken, hero.pos);
    }
  }
  stop(): void { this.tubes.stop(); this.people.stop(); for (const s of this.all) s.stop(); cabins.delete(this.game); this.game.extras.delete(this); }
}
const cabins = new WeakMap<Game, Cabin>(), building = new WeakMap<Game, Promise<Cabin>>();
/** Ho, the sergeant, the guards and the passengers of this car, for the film before the talk: the same people, and they stay */
export const cabinOf = (game: Game): Promise<Cabin> => Cabin.of(game);
/** have they made room for him? Until then nothing points to the hatch */
export const cabinClear = (game: Game): boolean => cabins.get(game)?.clear ?? false;

/** the talk's first picture, in which the film before it ends (src/film/opening.ts): Ho from close by, his mouth and the hand with the bucket */
export const FIRST = { eye: { x: 0.62, y: 1.6, z: 3.05 }, at: { x: 0, y: 1.32, z: 1.9 }, fov: 44 } as const;
/** Down by the pail for the answer. The low sightline clears the woven rim even when Tao nods. */
function told(who: string | null, aspect: number) {
  if (who === 'tao') return shot({ x: .81, y: 1.342, z: 2.11 }, { x: -.073, y: 1.412, z: 3.4 }, 32, aspect);
  if (who === 'sergeant') {
    // Keep Ho on the edge of the wide shot. On a tall screen, where
    // that shoulder is out of view, bring the officer into the frame.
    const narrow = smooth(.98, .46, aspect);
    return shot({ x: -.55, y: 1.6, z: 3 }, { x: -.75 - .32 * narrow, y: 1.5 - .08 * narrow, z: .9 }, 37 - 5 * narrow, aspect);
  }
  return shot(FIRST.eye, FIRST.at, FIRST.fov, aspect);
}

/** The talk. Done when it is over or skipped; they make room for him while he already has his legs back */
export const bucket: Beat = async ({ game, fresh }) => {
  const cabin = await Cabin.of(game); if (fresh) game.put('seat'); wrap(game); const talk = game.talk('bucket');
  game.talkPose = t => cabin.reply(t);
  return {
    hands: 'none', ...(talk.skip ? { skip: () => talk.skip!() } : {}),
    tick(dt) { const is = talk.tick(dt); if (is === 'done') cabin.room(); return is; },
    draw(dt, between) { talk.draw?.(dt, between); },
    lens() {
      const who = says('m1/bucket', game.line), lens = told(who, game.camera.aspect);
      const speaker = who === 'tao' ? null : who === 'sergeant' ? cabin.all[1] : cabin.ho;
      const { x, y, z } = speaker?.pos ?? game.hero.pos;
      // Bounce from the window sits under the brim. The car moves while Ho speaks.
      const face = { x, y: y + (speaker?.eyes ?? 1.5), z };
      films({ eye: lens.eye, faces: [face], up: speaker ? .06 : -.025, much: speaker ? .68 : .9 }, game);
      return lens;
    },
    stop() { game.talkPose = undefined; films(null); talk.stop(); },
  };
};
/** the way out: all of them are still there, also when he begins here again */
export const leaves = (hatch: Beat): Beat => async (c) => { const cabin = await Cabin.of(c.game); wrap(c.game); cabin.room(c.fresh); return hatch(c); };

// ---------------------------------------------------------------- the cloth on his sword
/** Wrapped as long as he is in the car. The first cut on the roof is the draw: the cloth tears off, and is gone */
export function wrap(game: Game): void { if (![...game.extras].some((e) => e instanceof Cloth)) game.extras.add(new Cloth(game, game.him.sockets.sheath)); }
class Cloth implements Extra {
  private readonly cloth = new THREE.Group(); private t = -1; private readonly v = new THREE.Vector3();
  constructor(private readonly game: Game, on: THREE.Object3D) {
    const s = game.him.body.s, stuff = new THREE.MeshStandardNodeMaterial({ color: 0x7a6a52, roughness: 0.95, side: THREE.DoubleSide }), cord = new THREE.MeshStandardNodeMaterial({ color: 0x3a2417, roughness: 0.9 });
    // (from over the pommel to under the scabbard's foot; the socket's y runs down the scabbard. Nothing wound by hand is round)
    const g = new THREE.CylinderGeometry(0.036 * s, 0.05 * s, 1.08 * s, 14, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.1 * Math.sin(a * 3 + y * 21) + 0.07 * Math.sin(y * 47 + a); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals();
    const tube = new THREE.Mesh(g, stuff); tube.castShadow = tube.receiveShadow = true; this.cloth.add(tube); for (const y of [-0.4, -0.12, 0.2, 0.43]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.05 * s, 0.005 * s, 6, 18), cord); r.rotation.x = Math.PI / 2; r.position.y = y * s; this.cloth.add(r); }
    this.cloth.position.y = 0.3 * s; on.add(this.cloth); game.armed = false;
  }
  draw(dt: number): void {
    const { game, cloth, v } = this, { hero, fight } = game;
    if (this.t < 0) {
      if (!fight.fighter.act) return;
      // the draw
      game.armed = true; this.t = 0; game.scene.attach(cloth); game.sound('cloth', hero.pos); v.set(-Math.sin(hero.facing) * 2.6 + 1.1, 3.1, -Math.cos(hero.facing) * 2.6);
    }
    this.t += dt; v.y -= 7 * dt; v.multiplyScalar(1 - 0.9 * dt); cloth.position.addScaledVector(v, dt); cloth.rotation.x += 7 * dt; cloth.rotation.z += 4.5 * dt; cloth.scale.set(1 + this.t * 1.6, Math.max(0.3, 1 - this.t * 0.6), 1 + this.t * 0.9);
    if (this.t > 1.6) this.stop();
  }
  stop(): void { this.cloth.removeFromParent(); this.game.armed = true; this.game.extras.delete(this); }
}
