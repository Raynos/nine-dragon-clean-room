// Somebody who plays the whole first slice: through the stick, the camera and the buttons, and nothing else. It
// reads the game as a player does (the marker, the prompt, the box) and finds its way with the city's own walk
// graph, hooks, ledges and drops included. It is never put anywhere, and nothing is given to it.
import { Mover } from '../../src/actors/mover';
import { PLAN, STORY } from '../../src/city/plan';
import { Bot as Fighter, Hand } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { angDiff, Rng } from '../../src/core/rng';
import { Heap } from '../../src/foes/nav';
import { Game, type GameEvent } from '../../src/game/game';
import type { GameSave } from '../../src/game/state';
import { START } from '../../src/game/state';
import { BROKEN } from '../../src/game/way';
import { nameOf, pointOf } from '../../src/game/where';
import { M } from '../../src/metrics';
import { JUMP, type KitAnchor } from '../../src/world/kit';
import { isRail } from '../../src/world/rides';
import { at, CITY, GROUND, town, type Story, type Town } from '../world/town';

type Kind = 'walk' | 'jump' | 'drop' | 'hook';
interface Leg { to: number; kind: Kind; anchor?: KitAnchor }


class Guide {
  private readonly out: number[][];
  private readonly hooks = new Map<string, KitAnchor>();
  /** legs that went wrong, and how often */
  readonly worse = new Map<string, number>();
  constructor(story: Story) {
    this.out = GROUND.edges(STORY[story]).out;
    const piece = new Map(GROUND.nodes.map((n, k) => [n.id, k] as const).filter(([, k]) => GROUND.nodes[k].kind === 'piece'));
    for (const a of GROUND.anchors) {
      if (a.needs.some((n) => !STORY[story][n])) continue;
      const from = a.off ? piece.get(a.off) : GROUND.under(...a.from), to = a.on ? piece.get(a.on) : GROUND.under(...a.land);
      if (from != null && to != null) this.hooks.set(`${from} ${to}`, a);
    }
  }
  static pos(k: number): Vec { const [x, y, z] = GROUND.nodes[k].at; return { x, y, z }; }
  path(from: number, to: number): Leg[] | null {
    const goal = Guide.pos(to), left = (k: number): number => { const p = Guide.pos(k); return Math.hypot(p.x - goal.x, p.y - goal.y, p.z - goal.z) * 0.9; };
    const best = new Map<number, { g: number; by: number; leg: Leg | null }>([[from, { g: 0, by: -1, leg: null }]]), done = new Set<number>(), heap = new Heap();
    heap.push(left(from), from);
    while (heap.size) {
      const [, k] = heap.pop();
      if (k === to) break;
      if (done.has(k)) continue;
      done.add(k);
      const p = Guide.pos(k), g = best.get(k)!.g, tight = this.out[k].length < 4;
      for (const n of this.out[k]) {
        const q = Guide.pos(n), l = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z), up = q.y - p.y, anchor = this.hooks.get(`${k} ${n}`), flat = Math.hypot(q.x - p.x, q.z - p.z);
        let cost: number, kind: Kind;
        if (anchor) { kind = 'hook'; cost = 14 + l * 0.6; }
        else if (GROUND.nodes[n].kind === 'net' || GROUND.nodes[k].kind === 'net') continue;
        else if (flat > 5) continue; // an updraft: not for this one
        else if (up > 1.2) { if (up > JUMP + 0.1) continue; kind = 'jump'; cost = 9; }
        else if (up < -1.2) { kind = 'drop'; cost = 4 + Math.max(0, -up - 8) * 1.2; }
        else { kind = 'walk'; cost = l * (tight ? 1.5 : 1); }
        if (BROKEN.includes(GROUND.nodes[n].id)) cost *= 6;
        cost += 60 * (this.worse.get(`${k} ${n}`) ?? 0);
        const c = g + cost, old = best.get(n);
        if (old && old.g <= c) continue;
        best.set(n, { g: c, by: k, leg: { to: n, kind, anchor } });
        heap.push(c + left(n), n);
      }
    }
    if (!best.has(to)) return null;
    const legs: Leg[] = [];
    for (let k = to; k !== from;) { const b = best.get(k)!; legs.unshift(b.leg!); k = b.by; }
    return legs;
  }
}
const guides = new Map<Story, Guide>();
export const guide = (s: Story): Guide => { let g = guides.get(s); if (!g) guides.set(s, (g = new Guide(s))); return g; };

export interface Trouble { at: string; on: string; leg: string; step: string }

export class Player {
  readonly hand = new Hand();
  readonly look = { yaw: 0, pitch: 0 };
  readonly fighter: Fighter;
  readonly log: (GameEvent & { t: number })[] = [];
  /** where it lost its way and had to think again */
  readonly trouble: Trouble[] = [];
  private readonly rng: Rng;
  private readonly guide = guide('netsUp');
  private legs: Leg[] = [];
  private goal: Vec | null = null;
  private goalT = 0;
  private from = -1;
  /** has been at the station's door */
  private waits = false;
  /** how high they stood when this leg began */
  private y0 = 0;
  private still = 0;
  private best = Infinity;
  private air = 0;
  private stray = 0;
  private n = 0;

  constructor(readonly game: Game, readonly city: Town, seed: string | number = 1) {
    this.rng = new Rng(seed);
    this.fighter = new Fighter(game.fight, undefined, seed, undefined, this.hand);
    game.on((e) => this.log.push({ ...e, t: game.time } as GameEvent & { t: number }));
  }
  get hero(): Mover { return this.game.fight.hero; }

  tick(): void {
    if (this.n++ % 6 === 0) this.city.near(this.hero.pos);
    this.think();
    const look = this.game.fight.fighting ? this.fighter.look : this.look;
    if (look === this.fighter.look) { this.look.yaw = look.yaw; this.look.pitch = look.pitch; } else Object.assign(this.fighter.look, this.look);
    this.game.tick(this.hand, look);
  }
  run(secs: number, stop?: () => boolean): boolean {
    for (let i = Math.round(secs / M.tick); i > 0; i--) { this.tick(); if (stop?.()) return true; }
    return false;
  }

  private think(): void {
    const { game, hand } = this;
    if (game.shop) { hand.now += M.tick; hand.move.x = hand.move.y = 0; if (this.n % 60 === 0 && !game.shop.wares.some((w) => game.buy(w))) hand.tap('interact'); return; }
    if (game.box) { hand.now += M.tick; hand.move.x = hand.move.y = 0; return this.answer(); }
    if (game.fight.fighting) { hand.release('jump'); this.legs = []; this.goal = null; this.fighter.goal = null; return this.fighter.think(); }
    hand.now += M.tick;
    hand.move.x = hand.move.y = 0;
    if (game.fight.fighter.down) return;
    if (game.fight.fighter.drawn === 'ranged' && this.n % 40 === 0) hand.tap('holster');
    // a thing to do here, if it is what the quest asks
    const t = game.log.tracked(), g = t?.step.goal;
    if (game.prompt && g && (g.do === 'talk' || g.do === 'use' || g.do === 'carry' || g.do === 'shop')) {
      const near = game.target()!;
      if (near.dist < 4) { if (game.prompt.hold) hand.press('interact'); else if (this.n % 20 === 0) hand.tap('interact'); if (this.n % 20 !== 0 && !game.prompt.hold) return; return; }
    } else hand.release('interact');
    if (!t || !g) return;
    if (g.do === 'ride' && this.ride(g.line, g.to)) return;
    if (g.do === 'hook') {
      const to = game.target();
      if (to) this.face(to.at, 0.2);
      if (hand.now % 0.5 < 0.02 && this.hero.hook) hand.tap('grapple'); else if (!this.hero.hook && to) this.go({ x: to.at.x, y: this.hero.pos.y, z: to.at.z }, 4);
      return;
    }
    const to = game.target();
    if (to) this.go(to.at, g.do === 'go' ? 3 : g.do === 'height' || g.do === 'look' ? 2 : 1.6);
  }
  private answer(): void {
    const b = this.game.box!, { hand } = this;
    if (b.choices && b.age < 0.5) return;
    if (b.choices && this.rng.chance(0.1)) { hand.move.y = -1; return; }
    if (b.age > (b.choices ? 0.8 : 0.4) && this.n % 12 === 0) hand.tap('interact');
  }

  // ---------------------------------------------------------------- the train
  /** on the platform, in the car, and out again; false when the way to the platform is still to be walked */
  private ride(line: string, to: string): boolean {
    const { game, hero } = this, r = this.city.rides.get(line), l = PLAN.rides.find((x) => x.id === line)!;
    if (r.aboard !== null) {
      // stand still in the middle of the car
      const car = r.cars[r.aboard].pose, dx = car.x - hero.pos.x, dz = car.z - hero.pos.z, d = Math.hypot(dx, dz);
      if (d > 0.7) this.stick(dx / d, dz / d, 0.4);
      return true;
    }
    const s = l.stations.filter((x) => x.id !== to).reduce((a, b) => { const f = (id: string): number => { const p = pointOf(id); return Math.hypot(p.x - hero.pos.x, p.y - hero.pos.y, p.z - hero.pos.z); }; return f(b.id) < f(a.id) ? b : a; });
    const door = game.at(s.id), off = Math.hypot(s.at[0] - hero.pos.x, s.at[2] - hero.pos.z);
    // on foot all the way to the door first: the rails lie between the platform's two ends
    const offDoor = Math.hypot(door.x - hero.pos.x, door.z - hero.pos.z);
    if (Math.abs(hero.pos.y - s.at[1]) > 0.9 || off > 16) this.waits = false; else if (offDoor < 2) this.waits = true;
    if (!this.waits) return false;
    this.legs = []; this.goal = null;
    const i = r.spec.stops.findIndex((k) => k.id === nameOf(s.id));
    if (r.at !== i || !r.doorOpen.some((c) => c.some(Boolean))) {
      // back from the edge, at the door
      const dx = door.x - hero.pos.x, dz = door.z - hero.pos.z, d = Math.hypot(dx, dz);
      if (d > 1) this.stick(dx / d, dz / d, 0.5);
      return true;
    }
    const car = r.cars.map((k) => k.pose).sort((a, b) => Math.hypot(a.x - hero.pos.x, a.z - hero.pos.z) - Math.hypot(b.x - hero.pos.x, b.z - hero.pos.z))[0];
    const yaw = r.cars[0].pose.yaw, ox = s.door[0] - s.at[0], oz = s.door[2] - s.at[2], side = isRail(l) ? Math.sign(Math.cos(yaw) * ox - Math.sin(yaw) * oz) : 0;
    const gate = { x: car.x + Math.cos(yaw) * side * 3.4, z: car.z - Math.sin(yaw) * side * 3.4 };
    // along the platform to the door, then straight in
    const ax = -Math.sin(yaw) * side * -1, az = 0, along = Math.abs((hero.pos.x - car.x) * Math.sin(yaw) + (hero.pos.z - car.z) * Math.cos(yaw)), p = along > 0.7 ? gate : car;
    void ax; void az;
    const dx = p.x - hero.pos.x, dz = p.z - hero.pos.z, d = Math.hypot(dx, dz) || 1;
    this.stick(dx / d, dz / d, 0.8);
    return true;
  }

  // ---------------------------------------------------------------- the way
  private stick(x: number, z: number, k = 1): void {
    const s = Math.sin(this.look.yaw), c = Math.cos(this.look.yaw);
    this.hand.move.x = (c * x - s * z) * k; this.hand.move.y = (-s * x - c * z) * k;
  }
  private face(p: Vec, k = 0.12): number {
    const h = this.hero.pos, dx = p.x - h.x, dz = p.z - h.z, yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(p.y - h.y - M.pivotTall, Math.hypot(dx, dz));
    this.look.yaw += angDiff(this.look.yaw, yaw) * k;
    this.look.pitch += (Math.max(-1.2, Math.min(1.2, pitch)) - this.look.pitch) * k;
    return Math.hypot(angDiff(this.look.yaw, yaw), this.look.pitch - pitch);
  }
  private lost(why: string): void {
    const h = this.hero.pos, l = this.legs[0], t = this.game.log.tracked();
    if (l) { const key = `${this.from} ${l.to}`; this.guide.worse.set(key, (this.guide.worse.get(key) ?? 0) + 1); }
    this.trouble.push({ at: at(h), on: GROUND.nodes[GROUND.under(h.x, h.y + 0.3, h.z) ?? 0].id, leg: `${why}: ${l ? `${l.kind} to ${at(Guide.pos(l.to))} on ${GROUND.nodes[l.to].id}` : 'no leg'}`, step: t ? `${t.quest.id}: ${t.step.text}` : '' });
    this.legs = []; this.goal = null; this.still = 0; this.best = Infinity;
  }
  /** on towards a place, a leg at a time */
  private go(to: Vec, near: number): void {
    const { hero, hand } = this, h = hero.pos;
    if (Math.hypot(to.x - h.x, to.z - h.z) < near && Math.abs(to.y - h.y) < 1.6) { hand.release('jump'); return; }
    const moved = !this.goal || Math.hypot(this.goal.x - to.x, this.goal.y - to.y, this.goal.z - to.z) > 2;
    if ((moved || !this.legs.length) && (hero.grounded && hero.st === 'move')) {
      const a = GROUND.under(h.x, h.y + 0.3, h.z), b = GROUND.under(to.x, to.y + 0.4, to.z);
      if (a === b) { const d = Math.hypot(to.x - h.x, to.z - h.z) || 1; return this.stick((to.x - h.x) / d, (to.z - h.z) / d, 0.6); }
      const legs = a === null || b === null ? null : this.guide.path(a, b);
      // between two squares of the graph: a few steps some way or other, and look again
      if (!legs) { if (this.n % 60 === 0) { this.lost(`no way to ${at(to)}`); this.stray = this.rng.next() * Math.PI * 2; } return this.stick(Math.sin(this.stray), Math.cos(this.stray), 0.4); }
      this.legs = legs; this.goal = { ...to }; this.from = a!; this.y0 = h.y; this.still = 0; this.best = Infinity;
    }
    const l = this.legs[0];
    if (!l) return;
    if (hero.st === 'zip' || hero.st === 'vault' || hero.st === 'stun' || hero.st === 'dodge') { this.still = 0; return; }
    const p = Guide.pos(l.to), d = Math.hypot(p.x - h.x, p.z - h.z);
    // there
    if (hero.grounded && d < (l.kind === 'walk' ? 1.3 : 2) && Math.abs(p.y - h.y) < 1.5) { this.from = l.to; this.y0 = h.y; this.legs.shift(); this.still = 0; this.best = Infinity; this.air = 0; hand.release('jump'); return; }
    const gap = Math.hypot(d, p.y - h.y);
    if (gap < this.best - 0.1) { this.best = gap; this.still = 0; } else this.still += M.tick;
    if (this.still > (l.kind === 'hook' ? 7 : 4)) return this.lost(l.anchor ? `stuck (${Math.hypot(l.anchor.from[0] - h.x, l.anchor.from[2] - h.z).toFixed(1)} m from its spot, marked ${hero.hook?.id ?? 'nothing'}, not ${l.anchor.id})` : 'stuck');
    // fallen off it
    if (hero.grounded && l.kind === 'walk' && h.y < Math.min(p.y, this.y0) - 2.5) return this.lost('fell');

    if (l.kind === 'hook' && l.anchor) {
      const a = l.anchor, f = { x: a.from[0], y: a.from[1], z: a.from[2] }, off = Math.hypot(f.x - h.x, f.z - h.z); this.face({ x: a.x, y: a.y, z: a.z }, 0.2);
      hand.release('jump');
      if (off > 0.7 && this.still < 4) return this.stick((f.x - h.x) / off, (f.z - h.z) / off, off > 2 ? 1 : 0.5);
      const mark = hero.hook?.id;
      if (!mark || !hero.grounded || this.n % 10) return;
      if (mark === a.id) hand.tap('grapple');
      // the game offers a higher hold of the same wall: all the better
      else if (mark.split('/')[0] === a.id.split('/')[0] && this.still > 0.5) { hand.tap('grapple'); this.legs = []; this.goal = null; }
      return;
    }
    // straight on over ground that is clear, as far as the next thing that is no walking
    let aim = p;
    if (l.kind === 'walk' && hero.grounded && d < 5) {
      for (let i = 1; i < Math.min(8, this.legs.length) && this.legs[i].kind === 'walk'; i++) {
        const q = Guide.pos(this.legs[i].to);
        if (!this.game.nav.lineClear(h, q)) break;
        aim = q;
        if (Math.hypot(q.x - h.x, q.z - h.z) > 9) break;
      }
      const k = this.legs.findIndex((x) => Guide.pos(x.to) === aim || (Guide.pos(x.to).x === aim.x && Guide.pos(x.to).z === aim.z));
      if (k > 0) { this.from = this.legs[k - 1].to; this.legs.splice(0, k); this.best = Infinity; this.y0 = h.y; }
    }
    const dx = aim.x - h.x, dz = aim.z - h.z, r = Math.hypot(dx, dz) || 1;
    this.face({ x: h.x + dx * 4, y: h.y + M.pivotTall, z: h.z + dz * 4 }, 0.08);
    const slow = l.kind === 'jump' || l.kind === 'drop' ? 0.8 : 1;
    this.stick(dx / r, dz / r, slow);
    if (l.kind === 'jump') {
      // a press at the wall, another at the top of it
      if (hero.grounded) { this.air = 0; if (d < 2.6 || this.still > 0.6) { hand.release('jump'); hand.tap('jump'); } } else if ((this.air += M.tick) > 0.3 && this.air < 0.3 + M.tick * 1.5) hand.tap('jump');
    } else if (l.kind === 'drop') {
      if (!hero.grounded && h.y - p.y > 9 && hero.vel.y < -6) hand.press('jump'); else if (hero.grounded || h.y - p.y < 5) hand.release('jump');
    } else if (hero.grounded && this.still > 1.2 && this.n % 45 === 0) hand.tap('jump');
  }
}

/** a fresh game, or a saved one */
export async function begin(seed: string | number = 1, save?: GameSave): Promise<Player> {
  const t = await town('netsUp', true), p = save ? save.spot.at : pointOf(START);
  t.near(p);
  const hero = new Mover(t.place, { x: p.x, y: p.y + 0.3, z: p.z }), game = new Game({ place: t.place, hero, rides: t.rides, cols: CITY.kit.columns, save, seed });
  return new Player(game, t, seed);
}
