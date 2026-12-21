// Somebody who has never played: runs at the yellow mark, presses what the screen offers, reads the box and taps it.
// It knows nothing of the city, so where it gets lost, a player does. `?city=1&bot=1` watches it; the tests play it.
import { type BattleTask, Bot as Fighter, Hand } from '../combat/bot';
import { DEFENSE_CONTROLS, DEFENSE_DEN } from '../chapter/defense';
import { SURGERY_DEN } from '../chapter/surgery';
import type { SpringCamera } from '../actors/camera';
import type { Vec } from '../core/hook';
import type { Ride, Rides } from '../core/rides';
import { angDiff } from '../core/rng';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import { GAUGE } from '../places/stack/defense';
import type { Game } from './game';

/** (s) */
const LOST = 12;
const gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export class Stranger {
  readonly hand = new Hand();
  readonly look = { yaw: 0, pitch: -0.1 };
  private readonly fighter: Fighter;
  private n = 0;
  private best = Infinity;
  private still = 0;
  private side = 1;
  private aside = 0;
  private last: Vec | null = null;
  private readonly saboteurs = new WeakSet<Foe>();
  private aim = { step: '', left: Infinity, since: 0 };
  /** how often it stood before something and did not know how to go on, and where */
  readonly lost: { at: Vec; step: string }[] = [];

  constructor(private readonly game: Game, private readonly rides: Rides, seed: number | string = 1) {
    this.fighter = new Fighter(game.fight, undefined, seed, undefined, this.hand);
  }
  /** with a real camera: in a fight it turns that one as a thumb busy with buttons does, and the framing does the rest */
  holds(cam: SpringCamera): this { this.fighter.holds(cam); this.cam = cam; return this; }
  private cam: SpringCamera | null = null;
  /** once a tick, before the game's own */
  think(): void {
    const { game, hand, look, fighter } = this, h = game.fight.hero.pos;
    this.n++;
    hand.move.x = hand.move.y = 0;
    // (somebody who fights, trades or listens is not lost)
    if (game.fight.fighting || game.box || game.shop || game.framed || game.riding) this.aim.since = game.time;
    if (!game.box && game.fight.fighting) {
      if (!this.cam) Object.assign(fighter.look, look);
      const task = this.guardCopier();
      if (!task?.control?.hold) hand.release('interact');
      fighter.goal = null;
      const surgery = game.chapter?.surgery, mask = surgery?.state.needsParry ? game.fight.dens.of(SURGERY_DEN).find((f) => f.open && f.awake) : undefined;
      fighter.think(mask, task);
      Object.assign(look, { yaw: fighter.look.yaw, pitch: fighter.look.pitch });
      this.best = Infinity; this.still = 0;
      return;
    }
    hand.now += M.tick;
    hand.release('attack'); hand.release('fire');
    if (game.fight.fighter.drawn === 'ranged' && this.n % 40 === 0) hand.tap('holster');
    if (game.shop) { if (this.n % 60 === 0 && !game.shop.wares.some((w) => game.buy(w))) hand.tap('interact'); return; }
    if (game.framed) return;
    if (game.box) { if (game.box.age > 0.9 && this.n % 15 === 0) hand.tap('interact'); return; }
    const t = game.target(), goal = game.log.tracked()?.step.goal;
    if (!t || !goal || game.fight.fighter.down) return;
    // Boarding takes a step across the sill, never a press at Pang's shop.
    const boarding = (goal.do === 'carriage' && goal.at === 'board') || (goal.do === 'scene' && goal.id === 'carriage-three');
    if (!boarding && game.prompt && t.dist < 5) { if (game.prompt.hold) hand.press('interact'); else if (this.n % 20 === 0) hand.tap('interact'); return; }
    hand.release('interact');
    if (boarding && (t.dist < 1.3 || game.riding)) {
      // Line up more precisely than at a shop. Waiting for closed doors
      // should not consume the time allowed to walk through the open ones.
      if (game.chapter?.carriage.boarding?.waiting) this.aim.since = game.time;
      const d = gap(h,t.at);
      if (d > .16) this.toward(t.at, Math.min(.65,d*.86));
      return;
    }
    if (game.riding) {
      this.best = Infinity; this.still = 0;
      const out = goal.do !== 'ride' && game.atStop && this.door(this.rides.carrying!, h);
      if (out) this.toward(Math.hypot(out.sill.x - h.x, out.sill.z - h.z) > 0.5 ? out.sill : out.out);
      return;
    }
    if (goal.do === 'ride' && t.left < 12 && this.board(goal.line, h)) return;
    if (goal.do === 'hook') {
      this.face(t.at);
      if (game.fight.hero.hook) { if (this.n % 30 === 0) hand.tap('grapple'); } else if (Math.hypot(t.at.x - h.x, t.at.z - h.z) > 3) this.toward(t.at, 0.6);
      return;
    }
    // into the steam, the umbrella open, and up with it
    if (game.rising === 'in' || (game.rising === 'under' && t.dist < 2)) {
      const { grounded, st } = game.fight.hero;
      if (grounded) { hand.release('jump'); if (this.n % 30 === 0) hand.press('jump'); } else if (st !== 'glide') hand.press('jump'); else hand.release('jump');
      return;
    }
    // off the edge at it, the umbrella up, and folded over the place
    const leap = game.leaping, hero = game.fight.hero;
    if (leap && !hero.grounded) {
      const far = Math.hypot(leap.x - h.x, leap.z - h.z);
      this.toward(leap);
      if (hero.st !== 'glide') { if (far > 5) hand.press('jump'); } else { hand.release('jump'); if (far < 4 && this.n % 30 === 0) hand.tap('jump'); }
      return;
    }
    hand.release('jump');
    if (t.dist < 1.3) return;
    this.toward(t.go);
    // no nearer for a while: a jump at it, then a step to one side, then the other
    const off = Math.hypot(t.go.x - h.x, t.go.y - h.y, t.go.z - h.z);
    if (!this.last || Math.hypot(this.last.x - t.go.x, this.last.z - t.go.z) > 1 || off < this.best - 0.3) { this.best = off; this.last = { ...t.go }; if (this.still < 1) this.still = 0; else this.still -= 0.5; } else this.still += M.tick;
    if (this.still > 0.8 && this.n % 50 === 0) hand.tap('jump');
    if (this.still > 2.5 && this.aside <= 0) { this.aside = 0.9; this.side = -this.side; this.still = 1.2; }
    // lost: no nearer to what the marker means for this long, however busily it walks about
    // One activity can send the Courier through five districts. The next
    // instruction starts a fresh distance comparison at the new destination.
    const instruction = goal.do === 'activity' ? game.words : null;
    const step = (instruction ?? game.log.tracked()!.step.text) + (game.rising ? ` (${game.rising})` : '');
    if (step !== this.aim.step || t.left < this.aim.left - 2) this.aim = { step, left: t.left, since: game.time };
    else if (game.time - this.aim.since > LOST) { this.lost.push({ at: { ...h }, step }); this.aim.since = game.time; }
    if ((this.aside -= M.tick) > 0) { hand.move.x = this.side; hand.move.y = 0.2; }
  }
  private guardCopier(): BattleTask | undefined {
    const { game } = this, goal = game.log.tracked()?.step.goal;
    if (goal?.do !== 'activity' || goal.id !== 'gauge-copy') return;
    const state = game.chapter?.defense.state;
    if (state?.phase !== 'fighting' && state?.phase !== 'warning') return;
    const h = game.hero.pos, foes = game.fight.foes.filter((f) => f.den === DEFENSE_DEN && f.open && f.awake);
    for (const foe of foes) if (foe.act?.tell.spot === GAUGE.target) this.saboteurs.add(foe);
    const raiders = foes.filter((f) => this.saboteurs.has(f) && gap(f.pos, h) < 12);
    raiders.sort((a, b) => gap(a.pos, state.at) - gap(b.pos, state.at));
    const atGong = foes.filter((f) => gap(f.pos, state.at) <= 5.5).length;
    const atPressure = foes.filter((f) => gap(f.pos, GAUGE.blow) <= 7).length;
    const use = state.defenses.find((d) => d.available && d.cooldown <= 0 && gap(d.at, h) < 12 &&
      (d.id === 'manual' ? state.interrupted || atGong >= 2 :
        d.id === 'pressure' ? atPressure >= 2 : state.incoming.some((lane) => lane.lane === 'east')));
    const hold = use && game.prompt?.text === DEFENSE_CONTROLS[use.id] ? game.prompt.hold : undefined;
    return { target: raiders[0], control: use && { at: use.at, hold } };
  }
  private face(p: Vec, k = 0.12, tilt = true): void {
    const h = this.game.fight.hero.pos, dx = p.x - h.x, dz = p.z - h.z;
    this.look.yaw += angDiff(this.look.yaw, Math.atan2(-dx, -dz)) * k;
    if (tilt) this.look.pitch += (Math.max(-0.9, Math.min(0.9, Math.atan2(p.y - h.y - M.pivotTall, Math.hypot(dx, dz)))) - this.look.pitch) * k;
  }
  private toward(p: Vec, k = 1): void {
    const h = this.game.fight.hero.pos, dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz) || 1, { look, hand } = this;
    if (d > 1) this.face({ x: p.x, y: h.y + M.pivotTall - 0.2 * d, z: p.z }, 0.1, !this.cam); // (on the run the thumb turns the camera and leaves its tilt to itself)
    const s = Math.sin(look.yaw), c = Math.cos(look.yaw);
    hand.move.x = ((c * dx - s * dz) / d) * k; hand.move.y = ((-s * dx - c * dz) / d) * k;
  }
  /** by the doors until they open, then in at the nearest open one. It sees the car and its doors, as anybody would */
  private board(line: string, h: Vec): boolean {
    const r = this.rides.get(line);
    if (r.at === null || !r.doorOpen.some((c) => c.some(Boolean))) return true;
    const d = this.door(r, h);
    if (!d || Math.hypot(d.p.x - h.x, d.p.z - h.z) > 14) return false;
    const inLine = Math.hypot(d.out.x - h.x, d.out.z - h.z) < 1.1 || Math.hypot(d.p.x - h.x, d.p.z - h.z) < 2.6;
    this.toward(inLine ? d.p : d.out, 0.8);
    return true;
  }
  /** the nearest open door: the car's middle, its sill, and a step outside */
  private door(r: Ride, h: Vec): { p: Vec; sill: Vec; out: Vec } | undefined {
    const doors = r.cars.flatMap(({ pose }, c) => r.spec.car.doors.flatMap((b, d) => (r.doorOpen[c][d] ? [{ s: Math.sin(pose.yaw), c: Math.cos(pose.yaw), b, pose }] : [])).map(({ s, c: k, b: q, pose: p }) => ({ p, out: { x: p.x + k * q.x * 2 + s * q.z, y: p.y, z: p.z - s * q.x * 2 + k * q.z }, sill: { x: p.x + k * q.x + s * q.z, y: p.y, z: p.z - s * q.x + k * q.z } })));
    return doors.sort((a, b) => Math.hypot(a.out.x - h.x, a.out.z - h.z) - Math.hypot(b.out.x - h.x, b.out.z - h.z))[0];
  }
}
