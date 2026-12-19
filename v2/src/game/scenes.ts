// The story's cutscenes in the city: the scene lane's data and player, stood on the real stairs, with the quests asking
// for them and hearing how they ended. Its people are real bodies, and stay where the scene leaves them.
import * as THREE from 'three/webgpu';
import { CAST } from '../../hero/cast';
import type { SpringCamera } from '../actors/camera';
import type { Mover } from '../actors/mover';
import type { PageSound } from '../audio/page';
import { lengthOf, wordsOf } from '../audio/voices/files';
import type { Vec } from '../core/hook';
import type { Place } from '../core/place';
import type { Rides } from '../core/rides';
import { G_PLATFORM, G_WORLD } from '../core/physics';
import { create } from '../hero/hero';
import { headFor } from '../heads/heads';
import { handCity } from './where';
import type { CityDress } from '../look/city';
import { STAIRS } from '../look/stairs';
import type { PersonId } from '../quests/people';
import { Bodies } from '../scene/bodies';
import type { SceneData, Target } from '../scene/data';
import { scenePage, type ScenePage } from '../scene/page';
import { floorUnder, ScenePlayer, type SceneLens } from '../scene/player';
import { DONT_GO_SCENE } from '../scene/proof';
import { Score, type ActorPose } from '../scene/score';
import { crownOf, type Crown } from '../town/view';
import type { Town } from '../town/town';
import type { Game } from './game';

const OLD = { x: STAIRS.origin[0], y: STAIRS.origin[1], z: STAIRS.origin[2], yaw: STAIRS.yaw };
/** the foot of the stairs in the scene's own frame (v2/hero/stage.ts STAIRS): its middle, and up along +z */
const FOOT = { x: -7.5, z: -2 };
/** where the place has the scene's stairs: their foot, and the bearing they go up on */
function stage(id: string): typeof OLD {
  const hand = handCity();
  if (!hand) return OLD;
  const st = hand.stage(id);
  if (!st) throw new Error(`no stage in the hand-built city for ${id}`);
  const yaw = Math.PI - (st.up * Math.PI) / 180, s = Math.sin(yaw), k = Math.cos(yaw), [x, y, z] = st.foot;
  return { x: x - (FOOT.x * k + FOOT.z * s), y, z: z - (-FOOT.x * s + FOOT.z * k), yaw };
}
/** the scene's names for the quests' people */
const WHO: Record<string, PersonId> = { grandpa: 'yeung', girl: 'ling' };
const LIT: [number, number, number] = [1, 0.84, 0.66], RIM: [number, number, number] = [0.45, 0.8, 1];

/**
 * "Don't go up there" as Dragon Gate Square has it. In the scene's own frame the stairs climb toward +z from z = -0.6,
 * between x = -9.4 and -5.6; the square's north wall is at x = -5.5, the gate of Train Street opens in it from z = -17 to
 * -7, and the square lies to -x and -z. South of the stairs (-x) nothing stands for 90 m: that is the open side, the far
 * city and the sky; to the south-west are the clock tower (some 18 m off, and as wide as a wall in a long lens) and the
 * red hall. The sun is over the south-west, at a bearing of -135 degrees, 60 up.
 *
 * So whoever speaks stands out in the square and looks north, at whoever listens by the wall, and the lens is on the wall's
 * side of them: the Courier walks in to the foot of the stairs, the old man calls from the square on his left, Siu Ling
 * runs out of Train Street to the old man's side. Every line shows who says it or whom it is said to, on a tall screen and
 * on a wide one (tests/game/scene-faces.test.ts).
 */
const TOP: Target = [-7.4, 4.9, 9], STEPS: Target = [-7.6, 0.3, -0.4], AT = { courier: [-8.0, -3.0], yeung: [-11.7, -3.2], ling: [-12.9, -4.0], perch: [-8.6, 1.4], foot: [-6.6, -0.2] } as const;
const SQUARE: Pick<SceneData, 'moves' | 'turns' | 'looks' | 'gestures' | 'shots'> & { at: Record<string, { at: [number, number]; facing: number }> } = {
  at: { courier: { at: [-10.9, -7.0], facing: 0.63 }, grandpa: { at: [-12.2, -3.5], facing: 0.4 }, girl: { at: [-1.2, -9.4], facing: -1.5 } },
  moves: {
    // (while the old man is on the screen he goes a few steps up, out from under the wall: so that his look back has the stairs behind it)
    courier: [{ t: 0, to: [...AT.courier], speed: 2.3 }, { t: 14.05, to: [...AT.foot], speed: 1.8 }, { t: 18.6, to: [-8.0, 1.6], speed: 1.4 }, { t: 24.0, to: [-7.4, 6.4], speed: 2.3 }],
    grandpa: [{ t: 2.5, to: [...AT.yeung], speed: 0.7 }],
    // out of the gate and across the stones to the old man's far side; then between the two of them, and four steps up
    // (a walk takes a moment to get going and to stop, and whoever stops turns to face only then: so she is there early;
    // a subtitle stays a quarter second after its words, so she does not run until hers has gone;
    // and she takes a corner by setting off for the next mark before she has reached this one)
    girl: [{ t: 5.6, to: [-6.6, -9.2], speed: 5.2 }, { t: 6.64, to: [...AT.ling], speed: 5.2 },
      { t: 13.55, to: [-10.2, -4.4], speed: 6.6 }, { t: 13.93, to: [-8.2, -1.7], speed: 6.6 }, { t: 14.35, to: [...AT.perch], speed: 6.6 }, { t: 17.95, to: [-8.2, 7.6], speed: 4.2 }],
  },
  turns: {
    // he turns to the cough on his left, back to the stairs he was told of, round to whoever comes running; and from the foot of the stairs, back to the old man
    courier: [{ t: 1.8, to: 'grandpa:feet' }, { t: 6.7, to: TOP }, { t: 8.4, to: 'girl:feet' }, { t: 13.6, to: 'girl:feet' }, { t: 22.0, to: 'grandpa:feet' }, { t: 23.8, to: null }],
    grandpa: [{ t: 0, to: 'courier:feet' }, { t: 13.4, to: STEPS }],
    // she stands square to the stranger, and turns only her head to the old man
    girl: [{ t: 7.0, to: 'courier:feet' }, { t: 13.2, to: 'courier:feet' }, { t: 19.3, to: 'courier:feet' }],
  },
  looks: {
    courier: [{ t: 0, at: null }, { t: 1.5, at: 'grandpa:eyes' }, { t: 6.9, at: TOP }, { t: 8.4, at: 'girl:eyes' }, { t: 9.9, at: 'grandpa:eyes' }, { t: 11.1, at: 'girl:eyes' },
      { t: 13.9, at: 'girl:eyes' }, { t: 22.2, at: 'grandpa:eyes' }, { t: 23.7, at: 'girl:eyes' }, { t: 24.6, at: null }],
    grandpa: [{ t: 0, at: 'courier:eyes' }, { t: 1.1, at: [-7.6, 1.5, 1.0] }, { t: 2.7, at: 'courier:eyes' }, { t: 5.25, at: TOP, eyes: TOP }, { t: 6.2, at: 'courier:eyes' },
      { t: 8.6, at: 'girl:eyes' }, { t: 11.3, at: 'courier:eyes' }, { t: 12.2, at: 'girl:eyes' }, { t: 18.0, at: 'courier:head' }, { t: 19.5, at: STEPS }, { t: 21.6, at: 'courier:head' }],
    girl: [{ t: 7.7, at: 'courier:eyes' }, { t: 8.9, at: 'grandpa:eyes' }, { t: 9.75, at: 'courier:eyes' }, { t: 10.6, at: 'grandpa:eyes' }, { t: 11.35, at: 'courier:eyes' }, { t: 13.75, at: null },
      { t: 15.3, at: 'courier:eyes' }, { t: 17.95, at: null }, { t: 19.3, at: 'courier:eyes' }],
  },
  gestures: {
    ...DONT_GO_SCENE.gestures,
    // (she is not by the Courier's arm to pat it now)
    girl: [{ t: 9.25, name: 'bounce' }, { t: 10.35, name: 'tilt' }, { t: 11.35, name: 'shrug' }, { t: 12.4, name: 'beckon' }, { t: 15.9, name: 'shrug' }, { t: 22.9, name: 'beckon' }],
  },
  shots: [
    // from the mouth of Train Street: he crosses toward the stairs, the old man out on the stones beyond him, the far city behind
    { t: 0, name: 'arrive', frame: ['courier:top', 'courier:hips', 'grandpa:top', 'grandpa:hips'], from: [-7.6, 1.6, -9.7], to: [-7.6, 1.6, -9.2], az: 0, el: 0, fov: 40, track: 3, lead: [0, 0.02], key: -60,
      tall: { frame: ['courier:top', 'courier:hips'], fov: 50 } },
    { t: 2.7, name: 'the warning', frame: ['grandpa:top', 'grandpa:chest'], az: 78, el: -2, fov: 21, fill: 0.8, push: 0.9, lead: [0.1, 0.06], key: -50,
      tall: { fov: 27, fill: 0.5, lead: [0, 0.14] } },
    // the Courier turns from him to the stairs and looks up them: low enough to see under the brim
    { t: 7.2, name: 'the look up', frame: ['courier:top', 'courier:chest'], az: 28, el: -9, fov: 26, fill: 0.7, orbit: -5, lead: [-0.1, 0.02], key: -35,
      tall: { fov: 34, fill: 0.6, lead: [0, 0.08] } },
    { t: 8.9, name: 'she drops in', frame: ['girl:top', 'girl:chest'], az: 95, el: -2, fov: 22, fill: 0.8, track: 7, lead: [0.1, 0.05], key: -55,
      tall: { fov: 30, fill: 0.5, lead: [0, 0.14] } },
    // she is gone out of that frame: from low on the first steps, the Courier turns after her as she goes by, and comes up to the lens
    { t: 13.87, name: 'keep up', frame: ['courier:top', 'courier:chest'], from: [-6.3, 1.25, 0.7], to: [-6.2, 1.3, 0.9], az: 0, el: 0, fov: 30, track: 4, lead: [0.08, 0.04], key: -50,
      tall: { fov: 38, lead: [0, 0.12] } },
    // from the foot, up at her
    { t: 15.45, name: 'the tease', frame: ['girl:top', 'girl:chest'], az: 160, el: -17, fov: 27, fill: 0.85, track: 3, lead: [-0.12, 0.05], key: 60,
      tall: { frame: ['girl:top', 'girl:hips'], fov: 34, fill: 0.7, lead: [0, 0.12] } },
    { t: 17.9, name: 'left behind', frame: ['grandpa:top', 'grandpa:chest'], az: 84, el: -1, fov: 19, fill: 0.8, push: 0.86, orbit: 5, lead: [0.14, 0.06], key: -60,
      tall: { fov: 28, fill: 0.62, lead: [0, 0.12] } },
    // from the square, as the old man sees it: the Courier on the steps looks back at him, nods, and goes on up to where she waits
    { t: 22.4, name: 'the look back', frame: ['courier:top', 'courier:hips'], az: -160, el: -14, fov: 34, fill: 0.66, track: 3, lead: [0.1, 0], key: 60,
      tall: { fov: 50, fill: 0.6, lead: [0, 0] } },
    // and from behind him as he sets off, where the player's own camera is: it has little way to go to take over
    { t: 24.05, name: 'hand back', frame: ['courier:top', 'courier:hips'], az: 172, el: 10, fov: 40, fill: 0.6, track: 3, follow: { who: 'courier', into: [0.5, 1.9] }, key: 60,
      tall: { fov: 55 } },
  ],
};
/** the first scene as the city it is played in has it */
export function dontGo(): SceneData {
  const origin = stage('dont-go-up-there');
  if (!handCity()) return { ...DONT_GO_SCENE, origin, climbs: 0 };
  const { at, ...staged } = SQUARE;
  return { ...DONT_GO_SCENE, origin, climbs: 4.5, ...staged, cast: Object.fromEntries(Object.entries(DONT_GO_SCENE.cast).map(([who, c]) => [who, { ...c, ...at[who] }])) };
}

export class CityScenes {
  readonly player: ScenePlayer;
  private readonly page: ScenePage;
  private readonly bodies: Bodies;
  private readonly data = dontGo();
  private readonly at = this.data.origin as typeof OLD;
  private readonly score = new Score(this.data, { take: () => 1, length: lengthOf, words: wordsOf });
  private on = false;
  private shot = -1;
  private bearing = 0;

  constructor(private readonly s: { game: Game; scene: THREE.Scene; place: Place; hero: Mover; cam: SpringCamera; rides: Rides; sound: PageSound; dress: CityDress | null; phone: boolean; /** the game itself has words on the screen */ busy: () => boolean; town: Town | null }) {
    const { game, place: { phys }, hero, cam, rides, sound } = s;
    this.player = new ScenePlayer({
      hero, cam, phys, rides, shelf: sound.shelf,
      stage: {
        do: () => {}, get: () => 0, set: () => {}, // (the quest keeps what a scene leaves behind)
        sound: (id, p) => sound.audio.play(id, p && { pos: p }), mood: () => sound.audio.currentMood,
        music: (mood, n) => { sound.audio.setMood(mood); if (n !== undefined) sound.audio.setIntensity(n); },
      },
    });
    this.page = scenePage(this.player, () => (s.busy() ? [] : s.town?.said() ?? [])); // (one thing at a time: the street's own talk is not written under ours)
    const floor = (x: number, z: number, y = 0): number => { const h = phys.cast(x, y + 1.2, z, 0, -1, 0, 4, G_WORLD | G_PLATFORM); return h ? y + 1.2 - h.t : y; };
    this.bodies = new Bodies(s.scene, floor);
    for (const [name, who] of Object.entries(WHO)) { const r = CAST[name], tier = s.phone ? 'heroPhone' : 'hero'; this.bodies.add(who, create(r.params, r.seed, tier, { outfit: r.outfit, head: headFor({ ...r, tier }) })); }
    const asked = game.log.live().some((l) => l.step.goal.do === 'scene' && l.step.goal.id === 'dont-go-up-there') || !game.log.save.done.length;
    if (asked) { this.player.prime([this.data]); if (game.log.save.on['covered-road'] < 3) this.stand(0); }
    game.playScene = (id) => {
      if (id !== 'dont-go-up-there') return false;
      const no = this.player.play(this.data, true);
      if (no) game.sceneOver(id, false); else { this.on = true; game.framed = true; }
      return true;
    };
  }
  /** its people where the scene has them at `t` */
  private stand(t: number): void {
    const { game, hero } = this.s, live = { aspect: 1, base: this.at, hero: { pos: hero.pos, facing: 0, vel: hero.vel }, floor: (p: Vec) => floorUnder(this.s.place.phys, p, this.data.climbs) };
    for (const [name, who] of Object.entries(WHO)) { const a = this.score.actor(name, t, live); game.folk.put(who, a.pos, a.facing); }
  }
  /** the top of their head, for those the scenes draw themselves; null for everybody else */
  crown(id: PersonId): Crown | null { const b = Object.values(WHO).includes(id) ? this.bodies.get(id) : null; return b ? crownOf(b) : null; }
  get framed(): boolean { return this.player.framed; }

  /** before the hero's own tick */
  tick(): void {
    const { game } = this.s;
    this.player.tick({ danger: game.fight.fighting, dead: game.fight.fighter.down });
    if (this.on && !this.player.main) {
      const seen = this.player.last?.why === 'end' || this.player.last?.why === 'skip';
      this.on = false; game.framed = false;
      if (seen) this.stand(this.score.length);
      game.sceneOver('dont-go-up-there', seen);
    }
  }
  lens(dt: number, aspect: number, k: number): SceneLens { return this.player.lens(dt, aspect, k); }

  /** Behind the title: its people are drawn in front of the lens under a scene's two lights, so their shaders are there
   *  when the scene begins. The way the lens looks; null puts them back where they belong */
  warm: number | null = null;

  private frame = 0;
  /** s since each of them was last seen to */
  private readonly due = new Map<string, number>();
  /** could any of them be in the picture: before the lens, with room to spare at its edges */
  private inSight(p: Vec, lens: SceneLens): boolean {
    const x = p.x - lens.eye.x, z = p.z - lens.eye.z, d = Math.hypot(x, z);
    return d < 6 || (-Math.sin(lens.look.yaw) * x - Math.cos(lens.look.yaw) * z) / d > 0.25;
  }
  /** Everybody's bodies. Gives what the scene has the Courier do, if it has them. */
  draw(dt: number, k: number, feet: Vec, lens: SceneLens): (ActorPose & { talk: number }) | null {
    const { game, sound, dress, hero } = this.s, now = this.player.actors(k, sound.audio.latency);
    for (const [name, who] of Object.entries(WHO)) {
      const b = game.folk.of(who), body = this.bodies.get(who)!, warm = this.warm, far = warm !== null ? 3 : Math.hypot(b.pos.x - lens.eye.x, b.pos.y - lens.eye.y, b.pos.z - lens.eye.z);
      body.group.visible = far < 90;
      if (!body.group.visible) continue;
      const pace = b.walking ? 3.6 : 0, p = now.get(name);
      const mine: ActorPose = { pos: b.pos, facing: b.facing, vel: { x: Math.sin(b.facing) * pace, y: 0, z: Math.cos(b.facing) * pace }, lookAt: far < 9 ? { x: feet.x, y: feet.y + 1.6, z: feet.z } : null, gaze: null, action: null, face: {}, line: null };
      if (warm !== null) { const side = who === 'ling' ? 0.5 : -0.5; mine.pos = { x: feet.x - Math.sin(warm + side) * 2.5, y: feet.y, z: feet.z - Math.cos(warm + side) * 2.5 }; }
      // (a body costs a coat's cloth every time: one who only stands there, far off or behind the lens, is seen to now and then)
      const due = (this.due.get(who) ?? 0) + dt, every = p || warm !== null ? 1 : !this.inSight(b.pos, lens) ? 12 : far > 45 ? 3 : far > 22 ? 2 : 1;
      if ((this.frame + body.group.id) % every) { this.due.set(who, due); continue; }
      this.due.set(who, 0);
      this.bodies.act(who, p ?? mine, Math.min(0.1, due));
    }
    this.frame++;
    const staged = this.player.staged(k);
    if (dress && this.warm !== null) {
      dress.look.actorLight(0, new THREE.Vector3(feet.x, feet.y + 2, feet.z + 1), LIT, 26, 9);
      dress.look.actorLight(1, new THREE.Vector3(feet.x, feet.y + 2, feet.z - 1), RIM, 34, 8);
    } else if (dress) {
      dress.lightCourier = !staged;
      if (staged) {
        // a key from the lens's side and a rim from behind, set at the cut so that the shadows hold still
        const c = staged.centre, key = ((staged.shot.key ?? 55) * Math.PI) / 180, way = Math.sign(key) || 1;
        if (staged.i !== this.shot) { this.shot = staged.i; this.bearing = Math.atan2(lens.eye.x - c.x, lens.eye.z - c.z); }
        const from = (a: number, up: number, d: number): THREE.Vector3 => new THREE.Vector3(c.x + Math.sin(a) * Math.cos(up) * d, c.y + Math.sin(up) * d, c.z + Math.cos(a) * Math.cos(up) * d);
        dress.look.actorLight(0, from(this.bearing + key, 0.6, 3.2), LIT, 26, 9);
        dress.look.actorLight(1, from(this.bearing - way * 2.5, 0.45, 2.6), RIM, 34, 8);
      } else { this.shot = -1; dress.look.lightActor(lens.heroShown ? new THREE.Vector3(feet.x, feet.y, feet.z) : null, { power: 30 }); }
    }
    this.page.draw(dt);
    void hero;
    return now.get(this.score.hero) ?? null;
  }
}
