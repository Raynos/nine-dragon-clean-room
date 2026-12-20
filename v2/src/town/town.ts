// The life of the street, in three calls: make it with the page, tick it with the game, draw it with the frame. It plans
// its people in a worker once the city stands, so nothing waits for it.
import type * as THREE from 'three/webgpu';
import type { PageSound } from '../audio/page';
import type { Vec } from '../core/hook';
import type { Physics } from '../core/physics';
import type { Rides } from '../core/rides';
import { Rng } from '../core/rng';
import type { FacePose } from '../hero/anim/face';
import { M } from '../metrics';
import type { Said } from '../scene/player';
import { Crowd, type Ball, type Feel } from './crowd';
import { footing } from './footing';
import { STALL } from './ground';
import type { Sound } from './life';
import type { Sunlight } from './light';
import { ARRIVING, STATIONS } from './lines';
import type { TownPlan } from './plan';
import { StreetTalk, type Street } from './talk';
import { TownView, type Crown, type Figure } from './view';

export interface TownParts { shopCats?: boolean; scene: THREE.Scene; /** who is out of its sight is not drawn */ camera?: THREE.Camera; /** the look's day, where there is one */ sun?: Sunlight | null; phys: Physics; tier: { name: 'phone' | 'desktop' }; sound: PageSound; rides?: Rides; /** who lives where */ plans(): Promise<TownPlan[]>; /** is the city there, at this point? */ ready(p: Vec): boolean }
export interface TownNow {
  hero: Vec; vel: Vec;
  /** on their feet, or on a ride */
  grounded: boolean;
  /** foes awake: people run from them */
  danger?: readonly Ball[];
  /** nobody stops here: quest people, a goal, a shop */
  keep?: readonly Ball[];
  /** the story speaks, or a choice is open: the street says nothing */
  hush?: boolean;
  events?: Street['events'];
  /** is this quest finished? What people talk about follows it */
  done?(quest: string): boolean;
}
/** falling faster than this (m/s) and higher than that over people makes them look up */
const FALLS = 13, OVER = 5;
/** a station is heard from this far off (m), and says that a train comes when it is this near */
const STATION = 38, COMES = 70;

export class Town {
  readonly crowd = new Crowd();
  readonly view: TownView;
  readonly talk: StreetTalk;
  /** ms from the start of load() until each was there, and what the last tick took */
  readonly steps = { bodies: 0, plans: 0, shaders: 0 };
  tickMs = 0;
  /** has load() done all it does? */
  there = false;
  private readonly hearts: { at: Vec; sound: Sound; next: number; beat: number }[] = [];
  private readonly rng = new Rng('town');
  private clock = 0;
  private stared = -10;
  private fought = 0;
  private readonly ring: Vec = { x: 0, y: 0, z: 0 };
  private hero: Vec = { x: 0, y: 0, z: 0 };
  private vel: Vec = { x: 0, y: 0, z: 0 };
  private danger: readonly Ball[] = [];
  private came = '';

  private readonly feel: Feel;
  constructor(private readonly w: TownParts) {
    this.feel = footing(w.phys);
    this.view = new TownView(w.scene, w.tier.name, w.camera, w.sun);
    if (w.shopCats) this.view.shopCats(w.phys, w.ready);
    this.talk = new StreetTalk(w.sound.street);
  }
  private start(): Promise<void> { return (this.planning ??= this.w.plans().then((all) => all.forEach((p) => this.add(p)))); }
  private planning: Promise<void> | null = null;
  /**
   * Behind the loading screen: everybody is planned, every look there, every shader of the street's built (`drawn`:
   * View.drawn), so that nobody who comes round a corner costs a frame. `yours`: people who are not the street's.
   */
  async load(drawn: () => Promise<void>, yours: readonly Figure[] = []): Promise<void> {
    const from = performance.now(), took = (): number => Math.round(performance.now() - from);
    await this.view.make(yours); this.steps.bodies = took();
    await this.start(); this.steps.plans = took();
    await this.view.rehearse(drawn); this.steps.shaders = took();
    this.view.ready(); this.there = true;
  }
  add(p: TownPlan): void {
    this.crowd.add(p);
    this.view.furnish([...p.stalls.map((s) => ({ kind: 'stall' as const, ...s })), ...p.things]);
    // one block from the back to the counter's front: nowhere behind it to be stuck
    this.w.phys.addStatic(p.stalls.map((s) => ({ x: s.x + (Math.sin(s.face) * STALL.deep) / 2, y: s.y + STALL.high / 2, z: s.z + (Math.cos(s.face) * STALL.deep) / 2, hx: STALL.long / 2, hy: STALL.high / 2, hz: STALL.deep / 2, rot: { x: 0, y: Math.sin(s.face / 2), z: 0, w: Math.cos(s.face / 2) } })));
    this.view.fly(p.kites ?? [], p.birds ?? [], p.lanes ?? []);
    if (p.lion) this.view.dance(p.lion, p.lion.wide);
    for (const s of p.sounds) this.hearts.push({ ...s, next: 4, beat: 0 });
  }

  /** once a tick of the game, after the hero's own */
  tick(n: TownNow): void {
    const from = performance.now(), { w, crowd, talk } = this, danger = n.danger ?? [], rain = w.sound.wet;
    void this.start();
    this.clock += M.tick;
    this.hero = n.hero; this.vel = n.vel; this.danger = danger;
    this.view.wet(Math.min(1, rain) * 0.7);
    crowd.tick(M.tick, { hero: n.hero, vel: n.vel, rain, danger, keep: n.keep ?? [], ready: w.ready, feel: this.feel });

    // ---- somebody falls out of the sky
    if (!n.grounded && n.vel.y < -FALLS && this.clock - this.stared > 5) {
      const under = [...crowd.awake].some((a) => a.pos.y < n.hero.y - OVER && Math.hypot(a.pos.x - n.hero.x, a.pos.z - n.hero.z) < 25);
      if (under) { this.stared = this.clock; crowd.notice(n.hero); talk.tell('falling'); }
    }
    // ---- a fight begins near by, and is over
    const near = danger.some((b) => Math.hypot(b.x - n.hero.x, b.y - n.hero.y, b.z - n.hero.z) < 30);
    if (near && this.fought <= 0) talk.tell('fight');
    if (near) { this.fought = 4; const b = danger.reduce((p, q) => (Math.hypot(q.x - n.hero.x, q.z - n.hero.z) < Math.hypot(p.x - n.hero.x, p.z - n.hero.z) ? q : p)); Object.assign(this.ring, { x: b.x, y: b.y, z: b.z }); }
    else if (this.fought > 0 && (this.fought -= M.tick) <= 0) { talk.tell('after-fight'); crowd.aftermath({ ...this.ring }); }

    this.rings(n);
    this.trains(n);
    talk.tick(M.tick, crowd.awake, { hero: n.hero, rain, done: n.done ?? (() => false), hush: !!n.hush, events: n.events });
    for (const { birds } of this.view.wings) for (let p = birds.rose.pop(); p; p = birds.rose.pop()) w.sound.audio.play('wings', { pos: { ...p, y: p.y + 1 } });
    for (const { drones } of this.view.freight) for (let p = drones.hums.pop(); p; p = drones.hums.pop()) w.sound.audio.play('drone_hum', { pos: p, volume: 0.35, pitch: 1.5, spread: 0.12 });
    for (const h of this.hearts) if (this.clock > h.next) {
      const { beat, every } = h.sound;
      if (beat) { h.beat = (h.beat + 1) % beat.length; h.next += h.beat ? beat[h.beat] - beat[h.beat - 1] : every - beat[beat.length - 1]; if (h.next < this.clock) h.next = this.clock; } else h.next = this.clock + every * this.rng.range(0.6, 1.4);
      if (Math.hypot(h.at.x - n.hero.x, h.at.y - n.hero.y, h.at.z - n.hero.z) < h.sound.reach) w.sound.audio.play(h.sound.id, { pos: { ...h.at, y: h.at.y + 1.5 }, volume: h.sound.volume * (beat && h.beat ? 0.7 : 1), pitch: h.sound.pitch, spread: beat ? 0.05 : 0.2 });
    }
    this.tickMs = performance.now() - from;
  }
  /** something else falls, or breaks, or goes up in the air: people near look at it */
  notice(p: Vec, secs?: number): void { this.crowd.notice(p, secs); if (secs === undefined) this.talk.tell('falling'); }

  /** once a frame. `yours`: people who are not the street's; they get a body before anybody */
  draw(dt: number, eye: Vec, yours: readonly Figure[] = []): void {
    const { talk, w } = this, face: FacePose = {}, loud = talk.speaker ? w.sound.street.mouth(face, w.sound.audio.latency) : 0;
    this.view.draw(dt, eye, this.crowd.awake, yours, { speaker: talk.speaker, party: talk.party, face: talk.speaker ? face : null, loud }, this.hero, this.vel, this.danger);
  }
  /** where the top of somebody's head is: a name hangs over it */
  crown(key: string): Crown { return this.view.crown(key); }
  said(): Said[] { return this.talk.said(this.hero); }

  /** who rides at the hero rings the bell, once */
  private rings(n: TownNow): void {
    if (this.clock < this.rung) return;
    for (const a of this.crowd.awake) {
      if (a.job !== 'ride' || a.far > 10 || Math.abs(a.pos.y - n.hero.y) > 2) continue;
      const x = n.hero.x - a.pos.x, z = n.hero.z - a.pos.z, v = Math.hypot(a.vel.x, a.vel.z), ahead = (x * a.vel.x + z * a.vel.z) / (v || 1);
      if (v < 1.5 || ahead < 2.5 || Math.abs(x * a.vel.z - z * a.vel.x) / v > 1.6) continue;
      this.rung = this.clock + 5; this.w.sound.audio.play('bike_bell', { pos: { x: a.pos.x, y: a.pos.y + 1, z: a.pos.z } });
      return;
    }
  }
  private rung = 0;
  /** the stop nearest the hero says what comes, and what has come */
  private trains(n: TownNow): void {
    for (const r of this.w.rides?.rides ?? []) {
      const i = r.at ?? r.to;
      if (r.spec.kind !== 'rail' || i === null) continue;
      const stop = r.spec.stops[i], id = STATIONS[stationOf(r.spec.id, stop.id)];
      if (!id || Math.hypot(stop.at.x - n.hero.x, stop.at.y - n.hero.y, stop.at.z - n.hero.z) > STATION) continue;
      const car = r.cars[0].pose, key = `${r.spec.id}/${i}/${r.at === null ? 'comes' : 'here'}`;
      if (key === this.came || (r.at === null && Math.hypot(car.x - stop.at.x, car.y - stop.at.y, car.z - stop.at.z) > COMES)) continue;
      // (one that stood there all the time has nothing to say)
      const news = r.at === null || this.came === key.replace(/here$/, 'comes');
      this.came = key;
      if (!n.hush && news) this.talk.announce(r.at === null ? ARRIVING : id, stop.at);
    }
  }
}
const stationOf = (ride: string, name: string): string => `${ride}/${name.toLowerCase().replace(/ /g, '-')}`;
