// Madam Rain (missions/m01-m05.md, M4, "The boss"): a flooded hall, a woman who makes no sound, and three stages.
//
//   1  look down    She is only in the water. Her ring says where a blow starts. One quiet cut, when she comes near, finds her.
//   2  ripples      Her blows come from where he does not look. Whoever holds his blade up for a second and stands still stops them.
//   3  no lamps     Ten seconds of dark at a time. Three blows stopped by ear, and he has her wrist.
//
// She hears a blade that never rests: a second cut within a second goes through the air, and she is behind him. So one button, pressed over
// and over, takes nothing off her at all. A blow of hers that he stops leaves her open, for as many cuts as he likes, and there she is seen.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Tell } from '../../combat/events';
import type { Attack } from '../../foes/data';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { quits, type Grip, type Mind, type OwnKind } from '../../foes/mind';
import { Ears } from '../../kit/ears';
import { EarsView } from '../../kit/ears-view';
import { Flood } from '../../kit/flood';
import { WaterView } from '../../kit/flood-view';
import { MOST, Rings } from '../../kit/rings';
import { M } from '../../metrics';
import { Moves } from '../../moves/moves';
import { FoeBody } from '../../yard/bodies';
import * as TSL from 'three/tsl';
import { Fn, clamp, positionWorld, uniform, vec3 } from '../../look/tsl';
import { headed } from '../standing';
import { Cast } from './cast';
import { drips } from './drips';
import { RAIN as HER } from './folk';
import { power } from '../../zone/city/now';
import { HALL, HALL_DOOR } from './where';
import { Reflection, SHINES } from './reflection';

const DT = M.tick, /** s from one word of hers about a cut in vain to the next */ VAIN = 12;
export const RAIN = {
  /** what is left of her when the second stage begins, and the third */ stages: [0.7, 0.4],
  /** of all her health: a quiet cut, one while she is open, a blow stopped by ear in the dark */ quiet: 0.06, open: 0.05, heard: 0.134,
  /** she hears a cut that comes sooner than this after the last one (s) */ noise: 0.85,
  /** how long she is open after a stopped blow, and how long she is gone after a cut (s) */ caught: 1.9, gone: 1.5,
  /** from one of her blows to the next, by stage (s) */ rests: [2.1, 1.9, 1.5],
  /** the lamps: out, and on (s) */ dark: 10, light: 4.5, listens: 3,
} as const;

/** the rings at her feet while she stands: how often (s), how fast (m/s), how clear (a step is drawn at a fifth of a blow's 1), and less when he has learnt to find her, how long (s) */
const FEET = { every: 0.5, speed: 0.42, loud: 2.6, later: 1.5, lasts: 1.15 } as const;
/** the light on a ring a drop makes: seen on black water, and less than on her steps */
const DROP = [0.2, 0.27, 0.3] as const, /** the middle of the hall's floor, in the city */ C = HALL_DOOR.at;
/** the water of the hall, and what is written on it: there from the first step in to the last out */
export class HallWater implements Extra {
  readonly flood = new Flood([{ id: 'hall', x0: C.x - HALL.water, x1: C.x + HALL.water, z0: C.z - HALL.water, z1: C.z + HALL.water, floor: C.y, top: C.y + 0.035 }]); readonly rings: Rings; private view: WaterView | null = null;
  private static readonly of = new WeakMap<Game, HallWater>();
  static in(g: Game): HallWater { let w = HallWater.of.get(g); if (!w) { HallWater.of.set(g, (w = new HallWater(g))); g.extras.add(w); } return w; }
  private readonly time = uniform(0);
  private constructor(private readonly game: Game) { this.rings = new Rings(game.fight, this.flood); }
  tick(dt: number): void { this.flood.tick(dt, [this.game.hero, ...this.game.fight.foes] as { pos: Vec; wade?: number }[]); this.rings.tick(); }
  draw(dt: number): void {
    const { game } = this; if (!this.view) {
      // (the market has black water of its own on this floor, with its signs in it: over that lies only what is written on it, the rings and the drops)
      this.view = new WaterView(game.scene, { flood: this.flood, rings: this.rings, hero: game.hero, water: (own) => {
        const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }), crest: N = TSL.property('float', 'RingCrest'), fell: N = TSL.property('float', 'DropCrest'); m.name = 'rings on the hall\'s water';
        m.colorNode = Fn(() => { own(positionWorld); fell.assign(drips(positionWorld, this.time).z); return vec3(...DROP).mul(fell); })(); m.opacityNode = clamp(crest.mul(1.1).add(fell.mul(0.5)), 0, 1); return m;
      } });
    }
    (this.time as { value: number }).value += dt; this.view.draw(dt, game.hero.pos, game.camera, 0);
  }
  stop(): void { HallWater.of.delete(this.game); }
}
/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

type Unseen = Attack & { unseen?: boolean };
const cut = (o: Partial<Unseen>): Unseen => ({ id: 'slash', name: 'A short cut', does: 'hold', strike: 'arc', from: [0, 2.5], wind: 0.75, recover: 0.8, cd: 0.6, mul: 0.75, reach: 2.6, arc: 120, knock: 2, ...o });

export class Rain implements Mind {
  readonly look = { stance: 'guard' }; readonly dogged = true;
  stage = 0; listens = 0; beaten = false;
  /** the lamps are out, and for how long it stays as it is */ dark = false; private lampT = 1.2;
  /** she is caught, and seen; she is on her way round him, and nothing finds her */ open = 0; gone = 0;
  private next = 1.6; private side = 1; /** what she has left after a blow that would have been the end, from the next tick on */ private keeps = 0; private cutAt = -9; /** when she last got away from a cut she had heard */ private slid = -9; private before = -9; private readonly off: () => void; private live = true;
  constructor(readonly f: Foe, private readonly b: Grip, private readonly own: { lamps(on: boolean): void; stage(n: number): void; listened(): void; /** a cut in the last stage took nothing off her */ vain?(): void }, /** she fights in the dry, there, and so far round it (m): no lamp goes out, he sees her, and it is his blade alone that beats her */ private readonly dry?: { at: Vec; round: number }) {
    f.fight.on((e) => { if (this.live && e.type === 'swing') { this.before = this.cutAt; this.cutAt = f.fight.time; } }, f); this.off = () => { this.live = false; };
  }
  get left(): number { return this.f.hp / this.f.maxHp; }
  /** is she in the air's light at all, or only in the water? */
  get seen(): boolean { return this.beaten || this.open > 0 || this.f.broken || this.f.st === 'stagger'; }
  tick(): void {
    this.open -= DT; this.gone -= DT; if (this.beaten) return; if (this.keeps) { this.f.hp = this.keeps; this.keeps = 0; }
    const n = this.left > RAIN.stages[0] ? 0 : this.left > RAIN.stages[1] ? 1 : 2;
    if (n > this.stage) { this.stage = n; this.gone = RAIN.gone; this.open = 0; this.next = 1.2; this.lampT = 1.2; this.own.stage(n); }
    // (a lamp does not go out while a blow is on its way, nor come on under it)
    if (this.stage === 2 && !this.dry && (this.lampT -= DT) <= 0 && !this.f.act) { this.dark = !this.dark; this.lampT = this.dark ? RAIN.dark : RAIN.light; this.next = this.dark ? 1.4 : 2; this.own.lamps(!this.dark); }
  }
  private spot(from: number, r: number): Vec {
    const h = this.f.fight.hero.pos, x = h.x + Math.sin(from) * r, z = h.z + Math.cos(from) * r, c = this.dry?.at ?? C, dx = x - c.x, dz = z - c.z, k = Math.min(1, (this.dry?.round ?? HALL.round) / Math.hypot(dx, dz)); return { x: c.x + dx * k, y: c.y, z: c.z + dz * k };
  }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero, dx = h.pos.x - f.pos.x, dz = h.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1, at = Math.atan2(-dx, -dz), back = h.facing + Math.PI, off = Math.atan2(Math.sin(back - at), Math.cos(back - at));
    b.face(h.pos, 9); if (this.open > 0 || this.beaten) return true;
    this.next -= DT;
    // round him, and always more to his back than to his face
    const behind = this.stage > 0 || this.gone > 0, r = this.gone > 0 ? 4.2 : this.next > 0 ? 3.6 : 1.7;
    if (this.next <= 0 && this.gone <= 0 && d < 2.3 && (!behind || Math.abs(off) < 0.9 || this.next < -3)) { b.ask(this.dark ? 'long' : 'slash', { blind: true }); if (d > 1.5) b.step(dx / d, dz / d, 1); return true; }
    if (this.next < -7) { b.go(h.pos, 5); return true; }
    const swing = behind ? Math.sign(off) * Math.min(Math.abs(off), 0.7) : 0.28 * this.side, to = this.spot(at + swing, r); if (Math.hypot(to.x - f.pos.x, to.z - f.pos.z) > 0.25) { if (!b.go(to, this.gone > 0 ? 6.4 : behind ? 4.4 : 2.7)) this.side = -this.side; }
    return true;
  }
  /** she has struck: round to somewhere else */
  strike(): boolean { this.next = RAIN.rests[this.stage]; this.side = -this.side; return false; }
  parried(): void { if (this.beaten) return; this.open = RAIN.caught; this.next = RAIN.caught + 0.8; }
  slips(): boolean { return false; }
  blow(hit: { finish?: boolean }): { amount: number; poise: number; knock: number } | null {
    const { f } = this; if (this.beaten) return { amount: 0, poise: 0, knock: 0 }; if (hit.finish) return null;
    if (this.open > 0 || f.broken) {
      // (in the dark it is his ear that beats her: a cut still tells, and never does the work of a blow he has yet to hear)
      const amount = f.maxHp * RAIN.open / (f.broken ? 1.4 : 1); return { amount: this.free ? amount : this.floored(amount / 4), poise: 0.4, knock: 0 };
    }
    const quiet = this.cutAt - this.before > RAIN.noise;
    if (this.gone <= 0 && quiet) { this.gone = RAIN.gone; this.next = 1.1; return { amount: this.free ? f.maxHp * RAIN.quiet : this.floored(f.maxHp * RAIN.quiet), poise: 0.4, knock: 0 }; }
    // she has heard it: it goes where she was
    if (!this.free) this.own.vain?.();
    f.fight.emit({ type: 'slipped', foe: f }); if (f.fight.time - this.slid > 2.4) { this.slid = f.fight.time; this.gone = Math.max(this.gone, 0.7); this.next = Math.min(this.next, 0.8); } return { amount: 0, poise: 0, knock: 0 };
  }
  private get free(): boolean { return this.stage < 2 || !!this.dry; }
  /** In the last stage no cut goes below what the blows he has yet to stop will take: her bar is those blows. (A quiet cut had no such floor, and she stood there with 1 of 1,841 and none of three, 25 December 2026) */
  private floored(amount: number): number { const { f } = this, takes = Math.max(0, Math.min(amount, Math.floor(f.hp - f.maxHp * (RAIN.listens - this.listens) * RAIN.heard))); if (!takes) this.own.vain?.(); return takes; }
  /** stopped by ear */
  heard(): void { if (this.beaten) return; if (this.stage < 2 || !this.dark) return; this.listens++; this.own.listened(); const { f } = this, least = 1; f.hp = Math.max(least, Math.round(f.hp - f.maxHp * RAIN.heard)); if (this.listens >= RAIN.listens) this.ends(); }
  ends(): void { if (this.beaten) return; this.beaten = true; this.off(); if (this.dark) { this.dark = false; this.own.lamps(true); } this.b.drop(); quits(this.f); }
  out(): void { this.b.face(this.f.fight.hero.pos, 5); this.b.move(); }
  /** Her health is gone: she is held, and not killed. But no stage is left out, and the last one ends by ear: one great blow only brings the next */
  last(): boolean {
    const { f } = this, left = this.stage < 2 ? RAIN.stages[this.stage] : this.dry ? 0 : (RAIN.listens - this.listens) * RAIN.heard; if (this.beaten || left <= 0.001) { this.ends(); return true; }
    this.keeps = Math.max(1, Math.floor(f.maxHp * left)); this.open = 0; this.gone = RAIN.gone; this.next = 1.4; return true;
  }
}
/** she as a foe. `unseen`: her blows come where he does not see them */
export const rainKind = (mind: (f: Foe, b: Grip) => Rain, unseen: () => boolean): OwnKind => ({ ...OWN.baton, id: 'madam-rain', name: 'Madam Rain', zh: '雨夫人', elite: true, hp: 14, poise: 60, speed: 4.4, keep: 1.6, guard: undefined, slips: undefined, rare: undefined,
  attacks: [cut({}), cut({ id: 'long', name: 'The long cut', from: [0, 2.7], wind: 1, recover: 1, mul: 1, reach: 2.9, arc: 80 })].map((a) => Object.defineProperty(a, 'unseen', { get: unseen, enumerable: true })), mind }) as unknown as OwnKind;
/** how far he has come with her, for whoever tries it again in the same hall */
const reached = new WeakMap<Game, number>();

/** one pair of ears for the hall, however often he tries */
const eared = new WeakMap<Game, { ears: Ears; draws(dt: number): void }>(), drawn = new WeakSet<Game>();
function earsOf(game: Game): { ears: Ears; draws(dt: number): void } {
  let e = eared.get(game); if (!e) { const ears = new Ears(game.fight); let view: EarsView | null = null; eared.set(game, (e = { ears, draws(dt) { drawn.add(game); view ??= new EarsView(ears, game.scene); view.draw(dt, game.hero.pos); } })); } return e;
}

/** `hall`: where her talking body sits, in the hall's own metres. All the rest of it is the fight's, and in the city's */
export const rain = (hall: Game): Beat => (c) => {
  const { game } = c, { fight, hero } = game, was = fight.moves, moves = new Moves(fight, { does: (id) => id === 'stop' || id === 'listen' }), { ears, draws } = earsOf(game), cast = Cast.in(hall); HallWater.in(game); hero.umbrella = false; cast.away('rain');
  if (c.fresh) game.put('mid'); else reached.delete(game);
  // one lamp that stands for all of them: too far off for him to light it again
  const lamp = { at: { x: C.x + 90, y: C.y, z: C.z }, r: 200, lit: true }; const had = ears.field.lamps; ears.field.lamps = [lamp]; fight.moves = moves;
  const lamps = (on: boolean): void => { lamp.lit = on; power('drowned-market', on); game.sound(on ? 'blackout_up' : 'blackout_down'); };
  let mind: Rain | null = null, told = false, heardOnce = false, over = 0, beside = false, beats = 0, met = 0, caught = false, vain = -VAIN;
  const kind = rainKind((f, b) => { const m: Rain = new Rain(f, b, { lamps, stage: (n) => { reached.set(game, n); }, listened: () => { if (!told) { told = true; game.cue('she-hears-him-listen'); } }, /* (he cuts, and it does nothing: she tells him why) */ vain: () => { if (met - vain < VAIN || game.saying) return; vain = met; game.says('m4/hall-fight.again'); } }); mind = m; return m; }, () => (mind?.stage ?? 0) > 0);
  const h = hero.pos, foe = fight.spawn('cleaver_boy', fight.fighter.level, HALL_DOOR.to(1, 0, Math.min(4, HALL_DOOR.from(h).z - 6)), { own: kind, facing: HALL_DOOR.out, committed: true }); foe.falls = 'his'; foe.wake();
  // (who has got as far as the second stage once does not begin at the first again)
  const from = c.fresh ? reached.get(game) ?? 0 : 0; if (from > 0) foe.hp = Math.round(foe.maxHp * RAIN.stages[from - 1]);
  moves.on((e) => { if (e.type === 'did' && e.id === 'listen' && (!e.foe || e.foe === foe)) { heardOnce = true; mind?.heard(); } });
  const body = new FoeBody(foe, 'npc', { ...HER, holds: true }); let coat: Reflection | null = null, shown: boolean | null = null, stir = 1;
  // (above the water there is nothing of her, and in it she is whole: reflection.ts. On phones too, which have no mirror)
  const shows = (on: boolean): void => { coat ??= new Reflection(body.body.group, () => undefined, C.y); (coat.much as { value: number }).value = lamp.lit ? SHINES.lit : SHINES.dark; if (on === shown) return; shown = on; body.body.group.visible = true; coat.shows(on); };
  // (her finished head brings meshes of its own, and those have to be in the water too, and not above it)
  if (typeof document !== 'undefined') void headed(body.body, 'madam-rain', true).then(() => { coat?.stop(); coat = null; shown = null; });
  game.wears(foe, { group: body.body.group, draw: (dt, him) => { body.draw(dt, him, ''); shows(mind?.seen ?? false); const go = Math.min(1, Math.hypot(foe.vel.x, foe.vel.z) / 1.4); stir += (go - stir) * Math.min(1, dt * (go > stir ? 7 : 1.6)); (coat?.stands as { value: THREE.Vector3 } | undefined)?.value.set(foe.pos.x, C.y, foe.pos.z); if (coat) { (coat.time as { value: number }).value += dt; (coat.stir as { value: number }).value = stir; } } });
  // (where she truly stands, also while she stands still: small rings open at her feet all the time, as if she breathed there. Her reflection hangs from them, and a cut belongs above them.
  // Not while she has slipped away from him, and not in the dark, where he goes by ear. They make no sound)
  const water = HallWater.in(game), marks = (dt: number): void => { if (!mind || mind.seen || mind.gone > 0 || !lamp.lit) { beats = 0; return; } if ((beats -= dt) > 0) return; beats = FEET.every; const { x, z } = foe.pos; if (water.rings.all.length < MOST) water.rings.all.push({ kind: 'step', x, z, y: water.flood.height(foe.pos) ?? C.y, speed: FEET.speed, loud: mind.stage ? FEET.later : FEET.loud, lasts: FEET.lasts, tell: null, foe, t: 0, r: 0.14, left: 1 }); };
  const unseen = (x: Tell): boolean => !x.struck && !x.cancelled && x.foe === foe, playing: Playing = {
    tick(dt) {
      ears.tick(); marks(dt); met += dt; if (mind && mind.open > 0) caught = true; foe.hidden = !!mind && !mind.seen; if (fight.fighter.down) return 'lost';
      if (!mind?.beaten) { // (never without her: she can lose her way, but not leave)
        if (foe.pos.y < C.y - 1 || !foe.alive) { mind?.ends(); } return 'on';
      }
      return (over += dt) > 2.4 ? 'done' : 'on';
    },
    draw(dt) { draws(dt); beside = true; game.cam.shot.side = 1.5 * Math.min(1, game.camera.aspect / 1.6); },
    // (from a little lower and farther back: half of the picture is water, and she is to be found in it; and well to one side of him, or he stands before it)
    shot: { boom: 1.3, tilt: 0.1, rise: -0.15 },
    get prompt() {
      if (!mind || mind.beaten) return null;
      // (between her blows, until he has stopped one: while one is on its way the bar over her name says it)
      if (mind.stage === 0) return caught || met < 3 || fight.director.tells.some(unseen) ? null : { press: 'parry' as const, text: 'Parry when the ring reaches you' };
      // (and in the last stage until the first one counts: a blow stopped while the lamps are on does not, and he stood there with none of three and no word)
      return heardOnce && (mind.stage < 2 || mind.listens) ? null : fight.director.tells.some(unseen) || mind.stage > 0 && !hero.vel.x && !hero.vel.z ? { press: 'parry' as const, text: 'Hold it, and listen' } : null;
    },
    get count() { return mind && mind.stage === 2 && !mind.beaten ? `Stopped in the dark ${mind.listens} of ${RAIN.listens}` : null; },
    stop() { moves.end(); if (fight.moves === moves) fight.moves = was; if (!lamp.lit) lamps(true); ears.field.lamps = had; ears.k = 0; if (!foe.gone) fight.remove(foe); if (drawn.has(game)) draws(0); coat?.stop(); if (beside) game.cam.shot.side = 0; },
  };
  Object.assign(playing, { rain: () => mind }); return Object.defineProperty(playing, 'fight', { get: () => mind });
};
