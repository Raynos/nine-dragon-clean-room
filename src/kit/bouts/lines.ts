// K1, men on lines and things brought down, in six grey rooms: three men of the roof crew, clipped to their rail (M1); the squad
// that swings home when the floor goes (M6); one rope with him and Old Sze on it (M15); a striped roof on two guards (M2); a
// loaded cart down a stair (M3); and a painted street and a sandbag in the dark behind a stage (M4). The rules are
// src/kit/lines.ts and src/kit/brought.ts; here is only who comes, and when it is over.
import type * as THREE from 'three/webgpu';
import type { Look } from '../../actors/mover';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import { clamp } from '../../core/rng';
import type { Foe } from '../../foes/foe';
import { OWN, send } from '../../foes/kinds';
import { M } from '../../metrics';
import type { Bout, Player, Scene, Yard } from '../bout';
import { Awning, Brought, Cart, Sandbag, Street } from '../brought';
import { block, steps } from '../grey';
import { Homes, Rail, Shared, still } from '../lines';
import { LinesView } from '../lines-view';
import { KitPad, type Buttons } from '../pad';
import type { Game, Offer, Shot } from '../room';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);

export abstract class Ropes implements Game {
  readonly said: string[] = [];
  ended: Game['ended'] = null;
  t = 0;
  abstract readonly goal: string;
  rail?: Rail; homes?: Homes; rope?: Shared; brought?: Brought;
  constructor(readonly s: Scene) {}
  protected say(t: string): void { if (this.said.at(-1) !== t) this.said.push(t); }
  /** still in the fight: on their feet or getting to them, and not hanging off the side of it */
  get up(): Foe[] { return this.s.fight.foes.filter((f) => f.alive && f.open && !(f.line?.held && !f.line.climbs) && !this.homes?.on.some((o) => o.foe === f && o.home)); }
  protected abstract goes(c: Buttons, look: Look): void;
  tick(c: Buttons, look: Look): void {
    this.t += M.tick;
    this.rail?.tick(); this.homes?.tick(); this.rope?.after(); this.brought?.tick(look);
    this.goes(c, look);
    if (!this.ended && (this.s.fight.fighter.down || this.s.hero.pos.y < -7)) this.ended = 'failed';
  }
}

// ---- 1. three on the roof, one at a time (M1)
export class Roof extends Ropes {
  readonly goal = 'Clear the roof'; readonly all = 3;
  sent = 0; back = 0; private nextT = 0.8;
  /** seconds in which there is somebody to be seen going down, and on which side */
  private seeT = -9; private sideOf = 1;
  override rail = new Rail(this.s.fight, still(V(0, 0, 0), 1.7, 11));
  constructor(s: Scene) {
    super(s);
    this.rail.onEvent((e) => {
      if (e.type === 'taut' || e.type === 'over') { this.seeT = 2.4; this.sideOf = Math.sign(e.at.x); }
      if (e.type === 'taut') this.say(e.foe!.line!.climbs ? 'He\'s clipped!' : 'He\'s clipped! Leave him!');
      if (e.type === 'up') { this.back++; e.foe!.line!.climbs = false; e.foe!.hp = Math.round(e.foe!.maxHp * 0.5); this.say('He climbs back up his line.'); }
    });
  }
  /** the lens goes out over the drop for him, and then back behind Tao */
  get lookFrom(): number | undefined { return this.seeT > 0 ? Math.atan2(this.sideOf, -0.55) : this.seeT > -1.2 ? Math.PI : undefined; }
  get shot(): Partial<Shot> | undefined { return this.seeT > 0 ? { tilt: -0.08, boom: 1.4, rise: -1.15, side: 0 } : undefined; }
  get count(): string { return `${this.sent - this.up.length} of ${this.all}`; }
  protected goes(): void {
    this.seeT -= M.tick;
    if (this.up.length) { this.nextT = 2.6; return; }
    if (this.sent === this.all) { if (this.seeT < 0) this.ended = 'done'; return; }
    if ((this.nextT -= M.tick) > 0) return;
    const f = this.s.fight.spawn('cleaver_boy', 1, V(0, 0, 9.4), { own: this.rail.wants(OWN.baton), facing: Math.PI, committed: true });
    // the middle one of them climbs back
    this.rail.clip(f, this.sent === 1); f.wake(); this.sent++;
    this.say('Clip on first!');
  }
}

// ---- 2. the floor goes, and they swing home (M6)
const FLOOR = 'k1-floor', SILL = 6.2;
export class Home extends Ropes {
  readonly goal = 'The floor is going. Get to the green one';
  /** seconds until it goes, from the first groan of it */
  left = 9; gone = false; swung = 0;
  readonly falls = { of: FLOOR, gone: false };
  override homes = new Homes(this.s.fight, (p) => { if (p.y < 0.02 && p.x > SILL - 0.45) p.x = SILL - 0.45; });
  constructor(s: Scene) {
    super(s);
    for (const [i, z] of [-2.6, 0, 2.6].entries()) { const f = send(s.fight, i === 1 ? 'shield' : 'baton', 6, V(2.6, 0, z), { facing: -Math.PI / 2, committed: true }); this.homes.clip(f, V(SILL + 0.8, 0, z)); f.wake(); }
    this.homes.onEvent((e) => { if (e.type === 'home') { this.swung++; this.say(this.left_ ? 'He swings home.' : 'They are all home.'); } });
  }
  /** over his shoulder and down, to where they hang */
  get lookFrom(): number | undefined { return this.gone && this.s.hero.pos.x < -5 ? Math.atan2(-1, 0.45) : undefined; }
  get shot(): Partial<Shot> | undefined { return this.gone ? { tilt: -0.5, boom: 1.25, rise: 1.3, side: 0.5 } : undefined; }
  /** those who still hang, or fall */
  private get left_(): number { return this.homes.on.filter((o) => o.foe.alive && !o.home).length; }
  get count(): string | undefined { return this.gone ? undefined : `${Math.max(0, this.left).toFixed(0)} s`; }
  protected goes(): void {
    this.left -= M.tick;
    if (this.left < 3 && !this.gone) this.say('It groans.');
    if (this.left <= 0 && !this.gone) { this.gone = this.falls.gone = true; this.s.place.removeBuilding(FLOOR); this.say('The floor goes.'); }
    if (this.gone && this.s.hero.grounded && !this.left_ && this.s.hero.pos.y > -1 && this.s.hero.pos.x < -5) this.ended = 'done';
  }
}

// ---- 3. he and she on one rope (M15)
export class Sze extends Ropes {
  readonly goal = 'Beat Old Sze';
  private readonly her: Foe;
  override rope = new Shared(this.s.fight, this.s.hero, { at: V(0, 0, 0), along: V(0, 0, 1), out: V(1, 0, 0), half: 7, wide: 1.5 });
  constructor(s: Scene) {
    super(s);
    this.her = s.fight.spawn('cleaver_boy', 13, V(0.8, 0, 3), { own: this.rope.wants({ ...OWN.knives, hp: OWN.knives.hp * 5 }), facing: Math.PI, committed: true });
    this.her.wake();
    this.say('Clip on.');
    this.rope.onEvent((e) => {
      if (e.type === 'taut' && !e.foe) this.say(this.rope.comes ? 'Fifty years I\'ve made this. I\'ve never hung on it.' : 'You\'re watching the coil. Where\'s my knife?');
      if (e.type === 'taut' && e.foe && !this.rope.has) this.say('It\'s good rope.');
    });
  }
  get offer(): Offer | null { const r = this.rope; return r.has && !r.up && r.both <= 0 ? { press: 'jump', text: 'Climb' } : null; }
  get shot(): Partial<Shot> | undefined { return this.rope.has ? { tilt: 0.12, boom: 0.95, rise: -0.3, side: 0.35 } : undefined; }
  /** from out over the street, so that the wall, the rope and whoever is up there are all seen */
  get lookFrom(): number | undefined { return this.rope.has ? Math.PI / 2 + 0.5 : undefined; }
  protected goes(): void {
    const r = this.rope;
    if (!r.comes && this.her.hp < this.her.maxHp * 0.3) { r.comes = true; this.say('The path is short now. Let go of it.'); }
    // it ends when he stops climbing back
    if (r.both > 3.4) this.ended = 'done';
  }
}

// ---- 4. a striped roof on two of them (M2)
export class Stall extends Ropes {
  readonly goal = 'Stay on your feet'; under = 0;
  override brought = new Brought(this.s.fight, [new Awning({ id: 'roof', at: V(0, 0, 5), hx: 2.4, hz: 1.4, high: 2.7, pole: V(-2.4, 2.3, 3.7) })]);
  constructor(s: Scene) {
    super(s);
    for (const [x, z] of [[-0.8, 8.4], [0.9, 9], [-0.4, 11.4], [1.6, 12]]) { const f = send(s.fight, 'baton', 2, V(x, 0, z), { facing: Math.PI, committed: true }); f.wake(); }
    this.brought.onFell((e) => { if (e.how === 'down') { this.under = (this.brought.get('roof') as Awning).under.size; } if (e.how === 'struck' && e.foe) this.under = Math.max(this.under, (this.brought.get('roof') as Awning).under.size); });
  }
  get count(): string { return `${4 - this.up.length} of 4`; }
  protected goes(): void { if (!this.up.length) this.ended = 'done'; }
}

// ---- 5. the cart (M3)
const STAIR = { n: 16, rise: 0.17, run: 0.5, z: 3.5 }, TOP = STAIR.n * STAIR.rise, HEAD = STAIR.z + STAIR.n * STAIR.run;
export class Steps extends Ropes {
  readonly goal = 'Clear the steps'; struck = 0; private wait: Foe[] = [];
  /** they hold the steps, looking down at him, and come when he is near enough or it is over */
  private comes(): void { for (const f of this.wait) f.wake(); this.wait = []; }
  override brought = new Brought(this.s.fight, [new Cart({ id: 'cart', way: [V(0, TOP, HEAD + 2), V(0, TOP, HEAD), V(0, 0, STAIR.z), V(0, 0, -5.2)], brake: V(0, TOP + 1.3, HEAD + 1) })]);
  constructor(s: Scene) {
    super(s);
    for (const [k, x, z] of [['cleaver', -0.5, 8.4], ['docker', 0.4, 6.6], ['cleaver', 0.6, 10.2]] as const) { const f = send(s.fight, k, 3, V(x, (z - STAIR.z) / STAIR.run * STAIR.rise + 0.2, z), { facing: Math.PI, committed: true }); this.wait.push(f); }
    this.brought.onFell((e) => { if (e.how === 'struck' && e.foe) this.struck++; if (e.how === 'loose') this.say('The brake!'); if (e.how === 'down') this.comes(); });
  }
  get count(): string { return `${3 - this.up.length} of 3`; }
  protected goes(): void { if ((this.t > 7 && this.brought.get('cart').state === 'up') || this.s.hero.pos.z > 2.4 || (this.brought.get('cart').state === 'up' && this.wait.some((f) => f.hp < f.maxHp))) this.comes(); if (!this.up.length) this.ended = 'done'; }
}

// ---- 6. behind the stage (M4)
const WALK = 4.4;
export class Store extends Ropes {
  readonly goal = 'Keep them off the stage'; bagged = 0;
  override brought = new Brought(this.s.fight, [
    new Street({ id: 'street', at: V(-1.2, 0, 5), yaw: 0, half: 2.7, high: 4, cleat: V(-5.7, 1.9, 2.2) }),
    new Sandbag({ id: 'bag', bag: V(3.5, 5.2, 2), rope: V(4.7, 1.1, 0.5), hook: V(4.6, WALK + 1.6, -0.1), up: V(4.4, WALK, -2.2) }),
  ]);
  constructor(s: Scene) {
    super(s);
    for (const [k, x, z] of [['baton', -1.4, 11.4], ['shield', -0.6, 14.4], ['shield', -2.4, 16.2]] as const) { const f = send(s.fight, k, 4, V(x, 0, z), { facing: Math.PI, committed: true }); f.wake(); }
    this.brought.onFell((e) => { if (e.what === 'sandbag' && e.how === 'struck' && e.foe) this.bagged++; });
  }
  get count(): string { return `${3 - this.up.length} of 3`; }
  protected goes(): void { if (!this.up.length) this.ended = 'done'; }
}

/** Fights as a player would, and uses what the room has. 'idle' stands there; 'plain' fights and touches none of it; 'stays' does not leave the floor that goes, and 'stands' is in the cart's own way */
export class Rigger implements Player {
  readonly hand = new KitPad(); look = { yaw: Math.PI, pitch: -0.12 };
  private cutT = 0; private hookT = 0; private readonly seen = new WeakMap<object, number>();
  constructor(readonly g: Ropes, readonly s: Scene, readonly how: string) {}
  private hook(at: Vec): void {
    const { hand, look } = this, h = this.s.hero;
    look.yaw = Math.atan2(at.x - h.pos.x, at.z - h.pos.z) + Math.PI; look.pitch = Math.atan2(at.y - h.eye.y, flat(at, h.pos));
    if (h.hook && Math.hypot(h.hook.x - at.x, h.hook.y - at.y, h.hook.z - at.z) < 0.4 && (this.hookT -= M.tick) <= 0) { hand.tap('grapple'); this.hookT = 0.5; }
  }
  /** what he would do with the room, if now is the time for it */
  private uses(): boolean {
    const { g, hand, look } = this, { hero: h, fight } = this.s, p = h.pos;
    if (g instanceof Home) {
      if (this.how === 'stays') return false;
      if (g.left > 4.5) return false;
      hand.to(p, -8, 0, look); if (p.x < -3.4 && p.x > -4.6 && h.grounded) hand.tap('jump'); if (p.x < -6.4) hand.move.x = hand.move.y = 0;
      return true;
    }
    if (g instanceof Stall) {
      const roof = g.brought.get('roof') as Awning;
      if (roof.state !== 'up') return false;
      const n = fight.foes.filter((f) => f.alive && roof.covers(f.pos, -0.15)).length;
      if (n < 2) { if (g.t > 9) return false; hand.to(p, -0.2, 0.6, look); if (Math.hypot(p.x + 0.2, p.z - 0.6) < 0.4) hand.move.x = hand.move.y = 0; look.yaw = Math.PI; return !fight.foes.some((f) => f.alive && flat(f.pos, p) < 2.6); }
      this.hook(roof.ring!); return true;
    }
    if (g instanceof Steps) {
      const cart = g.brought.get('cart') as Cart;
      if (cart.state === 'down') return false;
      // out of its way, first
      const aside = this.how === 'stands' ? 0 : 3;
      if (Math.abs(p.x - aside) > 0.4) { hand.to(p, aside, 0.4, look); return true; }
      if (cart.state === 'up') this.hook(cart.ring!);
      return true;
    }
    if (g instanceof Store) {
      const street = g.brought.get('street') as Street, bag = g.brought.get('bag') as Sandbag, foes = g.up, near = [...foes].sort((a, b) => flat(a.pos, p) - flat(b.pos, p))[0];
      if (street.state === 'up') {
        // one through, and the others still behind it
        const through = foes.filter((f) => f.pos.z < 4.4).length, { ring } = street;
        look.yaw = Math.atan2(ring!.x - p.x, ring!.z - p.z) + Math.PI;
        if (through) this.hook(ring!);
        return !near || flat(near.pos, p) > 2.6;
      }
      // (while there are two of them left to use it on)
      if (bag.state === 'up' && foes.length > 1 && foes.length < 3) {
        const { rope, bag: over } = bag.o, d = Math.hypot(p.x - rope.x, p.z - (rope.z - 0.9));
        if (d > 0.45) { hand.to(p, rope.x, rope.z - 0.9, look); return true; }
        this.waitT += M.tick; look.yaw = Math.PI;
        if (foes.some((f) => flat(f.pos, over) < 0.85) || this.waitT > 6) { hand.world(0, 0.4, look); if (this.cutT <= 0) { hand.tap('attack'); this.cutT = 0.35; } }
        return true;
      }
      if (bag.state === 'down' && p.y < 1 && !this.went) { this.hook(bag.o.hook); if (h.st === 'zip') this.went = true; return true; }
      // down again on the one who looks for him, from the open side of it
      if (this.went && p.y > WALK - 0.4 && h.grounded) { hand.to(p, 0.6, clamp(near?.pos.z ?? -1.5, -3, -1), look); if (p.x < 2.7) hand.tap('jump'); return true; }
      if (this.went && !h.grounded && p.y > 1.4) { if (near) hand.to(p, near.pos.x, near.pos.z, look); if (p.y < WALK + 0.4) hand.tap('attack'); return true; }
    }
    if (g instanceof Sze) {
      const r = g.rope;
      if (r.has) {
        // (at the end nobody climbs)
        if (!r.comes || this.how === 'climbs') { if (r.t > 0.9 && !r.up) hand.tap('jump'); hand.world(0, Math.sign(r.rel(g.up[0]?.pos ?? p).s - r.rel(p).s) || 1, look); }
        return true;
      }
      // over the edge: once to use it, and at the end because she comes with him
      if ((r.comes || (g.t > 5 && r.mine === 0)) && !r.over && h.grounded) { hand.to(p, 3, p.z, look); if (p.x > 0.9) hand.tap('dodge'); return true; }
    }
    return false;
  }
  private went = false; private waitT = 0;
  think(): void {
    const { hand, look, how, g } = this, { fight, hero: h } = this.s;
    hand.now += M.tick; this.cutT -= M.tick; hand.move.x = hand.move.y = 0;
    if (how === 'idle' || fight.fighter.down) return;
    const blow = fight.director.tells.filter((t) => !t.struck && !t.cancelled && !t.attack.feint && t.attack.mul > 0 && t.foe.open && flat(t.foe.pos, h.pos) < 5)
      .find((t) => { let at = this.seen.get(t); if (at === undefined) this.seen.set(t, (at = fight.time)); return fight.time - at > 0.2; });
    const left = blow ? blow.strikeAt - fight.time : 9;
    if (left < 0.26 && h.grounded && how !== 'mashes') { hand.release('parry'); hand.press('parry'); return; }
    if (hand.isHeld('parry')) { hand.release('parry'); return; }
    if (how !== 'plain' && this.uses()) return;
    const foe = [...g.up].sort((a, b) => flat(a.pos, h.pos) - flat(b.pos, h.pos))[0];
    if (!foe || !h.grounded) return;
    const d = flat(foe.pos, h.pos);
    look.yaw = Math.atan2(foe.pos.x - h.pos.x, foe.pos.z - h.pos.z) + Math.PI; look.pitch = -0.12;
    if (g instanceof Roof && d > 6) return;
    if (d > 2) hand.to(h.pos, foe.pos.x, foe.pos.z, look);
    if (d < 2.4 && this.cutT <= 0 && left > 0.6) { hand.tap('attack'); this.cutT = 0.32; }
  }
}

const wall = (x0: number, x1: number, z0: number, z1: number, h = 5, y = 0): Solid => block(x0, x1, y, h, z0, z1);
const box = (x: number, z0: number, z1: number, h = 5): Solid[] => [block(-x, x, -1, 0, z0, z1, 'floor'), wall(-x - 0.4, -x, z0, z1, h), wall(x, x + 0.4, z0, z1, h), wall(-x, x, z0 - 0.4, z0, h), wall(-x, x, z1, z1 + 0.4, h)];
const YARDS: Record<string, () => Yard> = {
  roof: () => ({ solids: [block(-1.7, 1.7, -2.4, 0, -11, 11, 'floor')], spawn: V(0, 0, -7), facing: 0 }),
  home: () => ({
    solids: [...[-4, -1.6, 0.9].flatMap((x, i) => [-4.4, 0.3].map((z, k) => ({ ...block(x, [-1.6, 0.9, 4][i], -0.4, 0, z, [0.3, 4.4][k], 'floor'), of: FLOOR }))), block(-10, -5.8, -9, 0, -4, 4, 'pass'),
      block(SILL, SILL + 4, -9, 0, -5, 5, 'floor'), ...[-3.9, -1.3, 1.3, 3.9].map((z) => wall(SILL, SILL + 0.35, z - 0.45, z + 0.45, 2.6)), wall(SILL, SILL + 0.35, -5, 5, 4.4, 2.6)],
    spawn: V(-1.6, 0, 0), facing: Math.PI / 2,
  }),
  rope: () => ({ solids: [block(0, 1.5, -0.3, 0, -7, 7, 'floor'), wall(-1.2, 0, -9, 9, 7, -9)], spawn: V(0.8, 0, -3), facing: 0 }),
  stall: () => ({ solids: [...box(6, -4, 14), ...[-2.4, 2.4].flatMap((x) => [wall(x - 0.06, x + 0.06, 6.34, 6.46, 2.7)])], spawn: V(0, 0, -1), facing: 0 }),
  steps: () => ({
    solids: [block(-4.4, 4.4, -1, 0, -6.4, STAIR.z, 'floor'), ...steps(0, 0, STAIR.z, 'z', STAIR.n, STAIR.rise, STAIR.run, 4), block(-4, 4, TOP - 1, TOP, HEAD, HEAD + 6, 'floor'), wall(-4.4, -4, STAIR.z, HEAD + 6, TOP + 3), wall(4, 4.4, STAIR.z, HEAD + 6, TOP + 3), wall(-4.4, 4.4, -6.8, -6.4, 3), wall(-4, 4, HEAD + 6, HEAD + 6.4, TOP + 3)],
    spawn: V(1.2, 0, -1), facing: 0,
  }),
  store: () => ({ solids: [...box(6.4, -4, 18, 7), block(2.2, 6.4, WALK - 0.2, WALK, -4, -0.6, 'floor'), wall(-5.8, -5.6, 2.1, 2.3, 2.2)], spawn: V(0, 0, 0), facing: 0 }),
};
const bout = (id: string, name: string, level: number, keys: string, begin: (s: Scene) => Ropes): Bout<Ropes> => ({
  id, name, row: 'K1', keys, level, yard: YARDS[id], begin, bot: (g, s, how) => new Rigger(g, s, how), view: (g, s, scene: THREE.Scene) => new LinesView(g, s, scene),
});
export const bouts: Bout<Ropes>[] = [
  bout('roof', 'Three on the roof', 1, 'The last cut of a run throws him off the side.', (s) => new Roof(s)),
  bout('home', 'They swing home', 6, 'Get off the floor before it goes.', (s) => new Home(s)),
  bout('rope', 'One rope, and Old Sze', 13, 'Off the edge is a move: {jump} climbs, {left} and {right} swing you along the wall.', (s) => new Sze(s)),
  bout('stall', 'A striped roof', 2, '{grapple} hooks the pole.', (s) => new Stall(s)),
  bout('steps', 'A loaded cart', 3, '{grapple} hooks the brake. Stand aside.', (s) => new Steps(s)),
  bout('store', 'Behind the stage', 4, '{grapple} hooks a street off its cleat. A cut looses the sandbag, and {grapple} goes up its rope.', (s) => new Store(s)),
];
