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
import type { SceneData } from '../scene/data';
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

/** Siu Ling comes out of Train Street, whose gate stands close by the stairs: round its pier, and past the Courier's shoulder */
const ROUND = [{ t: 6.7, to: [-7, -7.6], speed: 5.2 }, { t: 8.05, to: [-6.9, -5.6], speed: 5.2 }, { t: 8.6, to: [-6.05, -4.3], speed: 5.2 }] as const;
/** the first scene as the city it is played in has it */
export function dontGo(): SceneData {
  const origin = stage('dont-go-up-there');
  if (!handCity()) return { ...DONT_GO_SCENE, origin, climbs: 0 };
  const m = DONT_GO_SCENE.moves!;
  return { ...DONT_GO_SCENE, origin, climbs: 4.5, moves: { ...m, girl: [...ROUND.map((r) => ({ ...r, to: [...r.to] as [number, number] })), ...m.girl.slice(1)] } };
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
      this.bodies.act(who, p ?? mine, dt);
    }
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
