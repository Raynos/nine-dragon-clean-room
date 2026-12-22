// K4a, what he has to do without, in four grey rooms: his sword lies at the other end of the yard (M8), half of it is gone
// (M10), the air on the floor of the pit is no good (M11), and first one arm hangs and then the other (M14). The rules are
// src/kit/less.ts and src/kit/air.ts; here is only who comes, and when it is over.
import type * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Mind, OwnKind } from '../../foes/mind';
import { M } from '../../metrics';
import { Moves } from '../../moves/moves';
import { Air } from '../air';
import { AirView } from '../air-view';
import type { Bout, Player, Scene, Yard } from '../bout';
import { block, steps } from '../grey';
import { Less } from '../less';
import { KitPad, type Buttons } from '../pad';
import type { Game } from '../room';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);

export abstract class Without implements Game {
  readonly said: string[] = [];
  ended: Game['ended'] = null;
  t = 0;
  readonly moves: Moves; readonly less: Less;
  air: Air | null = null;
  abstract readonly goal: string;
  constructor(readonly s: Scene, knows: readonly string[]) {
    s.fight.moves = this.moves = new Moves(s.fight, { does: (id) => knows.includes(id) });
    this.less = new Less(s.fight);
  }
  say(t: string): void { if (this.said.at(-1) !== t) this.said.push(t); }
  protected comes(kind: OwnKind, level: number, at: Vec): Foe { const f = this.s.fight.spawn('cleaver_boy', level, at, { facing: Math.PI, committed: true, own: kind }); f.wake(); return f; }
  get up(): Foe[] { return this.s.fight.foes.filter((f) => f.open && f.alive); }
  get offer(): Game['offer'] { return this.less.offer; }
  protected abstract goes(c: Buttons): void;
  tick(c: Buttons): void {
    this.t += M.tick;
    this.goes(c);
    if (!this.ended && this.s.fight.fighter.down) this.ended = 'failed';
    if (this.ended) this.less.end();
  }
}

// ---- 1. the yard: it is gone, over there, and there are three of them in between
export class Yonder extends Without {
  private taken = false;
  constructor(s: Scene) {
    super(s, ['stop']);
    for (const x of [-2.4, 0, 2.4]) this.comes(OWN.cleaver, 7, V(x, 0, 7.5));
    this.less.onEvent((e) => { if (e.type === 'has') this.say('Again.'); });
  }
  get goal(): string { return this.less.armed ? 'Put them down' : 'Get the sword back'; }
  protected goes(): void {
    if (!this.taken && this.t > 0.8) { this.taken = true; this.less.throws(V(1.5, 0, 14)); }
    if (this.taken && !this.up.length) this.ended = 'done';
  }
}

// ---- 2. half of it: he has to go in where he never had to
export class Broken extends Without {
  readonly goal = 'Go on'; private done = false;
  constructor(s: Scene) { super(s, ['stop', 'wrap']); for (const x of [-2, 0, 2]) this.comes(OWN.cleaver, 11, V(x, 0, 6.5)); }
  protected goes(): void {
    if (!this.done && this.t > 0.8) { this.done = true; this.less.snaps(); this.say('Half a sword.'); }
    if (!this.up.length) this.ended = 'done';
  }
}

// ---- 3. the pit: ten seconds at a time
export const HATCH = V(0, 0, 9), LEDGE = 1.8;
export class Pit extends Without {
  readonly goal = "Open the hatch they're sitting on"; readonly all = 14;
  lifted = 0; private sent = 0;
  declare air: Air;
  constructor(s: Scene) {
    super(s, ['stop', 'slide']);
    this.air = new Air(s.fight, { bad: (m) => m.y < LEDGE + 0.9, out: V(-7.1, LEDGE, -1) });
    this.air.onEvent((e) => {
      if (e.type === 'took') this.say('My mask!');
      if (e.type === 'empty') this.say('The mask is empty.');
    });
    for (let i = 0; i < 6; i++) this.next();
  }
  /** they were told to wait here: nobody follows him up to the good air */
  private stays(kind: OwnKind, i: number): OwnKind {
    return { ...kind, mind: (f, b) => {
      const own = kind.mind(f, b), mine = Object.create(own) as Mind, a = i * 2.4, r = 1.7 + (i % 3) * 0.5;
      mine.fight = () => {
        if (this.air.bad || (f as { runs?: boolean }).runs) return own.fight?.() ?? false;
        const to = V(HATCH.x + Math.sin(a) * r, 0, HATCH.z + Math.cos(a) * r);
        b.face(this.s.fight.hero.pos, 5); if (flat(f.pos, to) > 0.4) b.go(to, f.kind.speed * 0.6);
        return true;
      };
      return mine;
    } };
  }
  private next(): void { const i = this.sent++, a = i * 2.4; this.comes(this.stays(this.air.masks(i % 4 === 1 ? OWN.shield : OWN.baton), i), 11, V(HATCH.x + Math.sin(a) * 2, 0, HATCH.z + Math.cos(a) * 2)); }
  get count(): string { return `${this.all - this.sent + this.up.length} left`; }
  override get offer(): Game['offer'] {
    if (this.air.face) return { text: 'Take his mask', press: 'interact' };
    if (this.free && flat(this.s.hero.pos, HATCH) < 1.6) return { text: 'Lift the hatch', press: 'interact', hold: 2.5, far: this.lifted };
    return null;
  }
  get free(): boolean { return this.sent === this.all && !this.up.length; }
  protected goes(c: Buttons): void {
    this.air.tick();
    if (this.air.face && c.consume('interact')) this.air.takes();
    if (this.sent < this.all && this.up.length < 5) this.next();
    if (this.free && flat(this.s.hero.pos, HATCH) < 1.6 && c.isHeld('interact')) { this.lifted += M.tick / 2.5; if (this.lifted >= 1) { this.say('Warm air.'); this.ended = 'done'; } }
    else this.lifted = Math.max(0, this.lifted - M.tick);
  }
}

// ---- 4. one arm, and then the other
/** For the grey room only, until Doctor Lin has a fight of her own (M14): one short cut, one step back, and she looks at him before she moves */
const SMALL_BLADE: OwnKind = {
  ...OWN.cleaver, name: 'A small blade', hp: 9.5, poise: 30, speed: 4.2, keep: 2.6, elite: true, strong: true,
  attacks: [{ id: 'chop', name: 'One short cut', strike: 'arc', from: [0, 2.4], wind: 0.62, recover: 0.3, cd: 1.15, mul: 1.35, reach: 1.9, arc: 70, lunge: 1, knock: 2 }],
  mind: (f, b) => {
    let back = 0, open = 0, looks = 0;
    return {
      tick: () => { open -= M.tick; },
      strike: (act) => { if (act.t > 0.05) { back = 0.55; open = 1.05; } return false; },
      // (from the front she turns it aside, but for a second after her own)
      blow: (hit) => (open > 0 || hit.finish || hit.heavy ? null : { amount: 0, poise: hit.poise * 0.3, knock: 0, blocked: true }),
      fight: () => {
        const p = f.fight.hero.pos, x = f.pos.x - p.x, z = f.pos.z - p.z, l = Math.hypot(x, z) || 1;
        b.face(p, 10);
        if ((back -= M.tick) > 0) { looks = 0.5; if (l < 3.2) b.step(x / l, z / l, 3.4); return true; }
        // (then she comes, whatever he does. Left to the common mind she kept her distance, and went round one who stood still for ever)
        if ((looks -= M.tick) > 0) return true;
        b.ask('chop'); if (l > 1.6) b.go(p, f.kind.speed * 0.7);
        return true;
      },
    };
  },
};
export class Arms extends Without {
  readonly goal = 'Stay on your feet'; readonly foe: Foe; private stage = 0; caught = false;
  constructor(s: Scene) {
    super(s, ['stop', 'wrap']);
    this.foe = this.comes(this.less.sides(SMALL_BLADE), 13, V(0, 0, 5));
    this.less.onEvent((e) => {
      if (e.type === 'openSide') this.say('From the dead side.');
      if (e.type === 'caught') { this.caught = true; this.say('The other hand.'); }
      if (e.type === 'dropped') this.say('Put it down.');
    });
  }
  protected goes(): void {
    const { less, foe, s } = this, hp = foe.hp / foe.maxHp, a = s.fight.fighter.act;
    if (this.stage === 0 && this.t > 1.5) { this.stage = 1; less.numbs('left'); this.say('The left arm is gone.'); }
    if (this.stage === 1 && hp < 0.45) { this.stage = 2; less.wakes('left'); this.say('The shoulder can feel again.'); }
    // (in the middle of his own cut)
    if (this.stage === 2 && hp < 0.3 && a && a.t > 0 && a.t < a.move.wind) { this.stage = 3; less.falls(); this.say('Now the other one.'); }
    if (this.caught && foe.alive && s.fight.fighter.act === null && foe.hurtAt > s.fight.time - 1.2) { foe.yielded = true; this.ended = 'done'; }
    if (!foe.alive || !foe.open) this.ended = 'done';
  }
}

/** how: 'well'; 'idle' stands there; and what each room must not let through: 'mashes' only cuts, 'stays' never comes up for air, 'bare' takes no mask and must win all the same, 'straight' faces her and wards */
class Bot implements Player {
  readonly hand = new KitPad(); look = { yaw: Math.PI, pitch: -0.12 };
  private cutT = 0; private seen = new WeakMap<object, number>(); private airing = false;
  constructor(readonly g: Without, readonly s: Scene, readonly how: string) {}
  private near(): Foe | null { const p = this.s.hero.pos; return [...this.g.up].sort((a, b) => flat(a.pos, p) - flat(b.pos, p))[0] ?? null; }
  think(): void {
    const { hand, look, how, g } = this, { fight, hero: h } = this.s, { less, air } = g;
    hand.now += M.tick; this.cutT -= M.tick; hand.move.x = hand.move.y = 0;
    if (how === 'idle' || fight.fighter.down) return;
    if (less.falling !== null) { if (less.falling < 0.55 && how !== 'straight') hand.tap('attack'); return; }
    const blow = fight.director.tells.filter((t) => !t.struck && !t.cancelled && !t.attack.feint && t.attack.mul > 0 && t.foe.open && flat(t.foe.pos, h.pos) < 5).find((t) => { let at = this.seen.get(t); if (at === undefined) this.seen.set(t, (at = fight.time + 0.2)); return fight.time >= at; });
    const left = blow ? blow.strikeAt - fight.time : 9, foe = this.near(), d = foe ? flat(foe.pos, h.pos) : 99;
    if (foe) look.yaw = Math.atan2(foe.pos.x - h.pos.x, foe.pos.z - h.pos.z) + Math.PI;
    // up for air, and down again when he has it
    if (air && how !== 'stays') {
      const up = h.pos.y > LEDGE - 0.3;
      if (air.mask <= 0 && (air.left < 3.4 || (g as Pit).free === false && fight.fighter.hp < fight.fighter.maxHp * 0.3)) this.airing = true;
      if (this.airing && up && air.left > 9.8 && fight.fighter.hp > fight.fighter.maxHp * 0.55) this.airing = false;
      if (this.airing) { if (left < 0.25 && !up) hand.tap('dodge'); if (!up || h.pos.x > -6.2) hand.to(h.pos, -6.6, h.pos.z > 1.4 && h.pos.x > -5.6 ? 6.6 : up ? -1 : h.pos.x < -5.6 ? -1 : 6.6, look); return; }
      if (up) { hand.to(h.pos, -6.6, 6.8, look); return; }
      if (air.face && air.mask < 6 && how !== 'bare') { hand.tap('interact'); return; }
      if ((g as Pit).free) { if (flat(h.pos, HATCH) > 1.2) hand.to(h.pos, HATCH.x, HATCH.z, look); else hand.press('interact'); return; }
    }
    if (how !== 'mashes' && left < (less.armed ? 0.3 : 0.24)) {
      if (!less.armed) { const a = Math.atan2(blow!.foe.pos.x - h.pos.x, blow!.foe.pos.z - h.pos.z) + 1.5; hand.world(Math.sin(a), Math.cos(a), look); hand.tap('dodge'); return; }
      // the bad side away from her
      if (less.open && how !== 'straight') { const a = Math.atan2(blow!.foe.pos.x - h.pos.x, blow!.foe.pos.z - h.pos.z) + (less.open === 'left' ? 0.5 : -0.5); hand.world(Math.sin(a), Math.cos(a), look); }
      if (fight.fighter.act === null || left < 0.2) hand.press('parry');
      return;
    }
    if (hand.isHeld('parry')) { hand.release('parry'); return; }
    // to where the sword lies, round whoever is in the way
    if (less.lies && how !== 'mashes') {
      const to = less.lies, x = to.x - h.pos.x, z = to.z - h.pos.z, l = Math.hypot(x, z) || 1;
      let mx = x / l, mz = z / l;
      for (const f of g.up) { const fx = h.pos.x - f.pos.x, fz = h.pos.z - f.pos.z, fd = Math.hypot(fx, fz) || 1; if (fd < 3) { mx += (fx / fd) * (3 - fd) * 0.7; mz += (fz / fd) * (3 - fd) * 0.4; } }
      hand.world(mx, mz, look); return;
    }
    if (!foe) return;
    const want = less.armed ? (less.blade === 'half' ? 1.5 : 2.1) : 1.4;
    if (d > want) hand.to(h.pos, foe.pos.x, foe.pos.z, look);
    if (d < want + 0.3 && this.cutT <= 0 && (how === 'mashes' || left > 0.7)) { hand.tap('attack'); this.cutT = 0.32; }
  }
}

const wall = (x0: number, x1: number, z0: number, z1: number, h = 4): Solid => block(x0, x1, 0, h, z0, z1);
const yard = (x: number, z0: number, z1: number): Yard => ({ solids: [block(-x, x, -1, 0, z0, z1, 'floor'), wall(-x - 0.4, -x, z0, z1), wall(x, x + 0.4, z0, z1), wall(-x, x, z0 - 0.4, z0), wall(-x, x, z1, z1 + 0.4)], spawn: V(0, 0, 0), facing: 0 });
/** a floor two men deep, a ledge along the near side and up the left of it, and steps at the corner */
const pit = (): Yard => ({
  solids: [block(-8, 8, -1, 0, -2, 15, 'floor'), block(-5.6, 8, 0, LEDGE, -2, 1, 'floor'), block(-8, -5.6, 0, LEDGE, -2, 3, 'floor'), ...steps(-6.8, 0, 3 + 9 * 0.32, '-z', 9, LEDGE / 9, 0.32, 2.2),
    wall(-8.4, -8, -2, 15, 6), wall(8, 8.4, -2, 15, 6), wall(-8, 8, -2.4, -2, 6), wall(-8, 8, 15, 15.4, 6), block(-1, 1, 0, 0.12, 8, 10, 'pass')],
  anchors: [-3, 3].map((x, i) => ({ id: `pit-${i}`, x, y: LEDGE + 2.6, z: -1.6, land: V(x, LEDGE, -0.4) })),
  spawn: V(0, LEDGE, -0.6), facing: 0,
});
const bout = (id: string, name: string, level: number, keys: string, ground: () => Yard, begin: (s: Scene) => Without): Bout<Without> => ({
  id, name, row: 'K4a', keys, level, yard: ground, begin, bot: (g, s, how) => new Bot(g, s, how), view: (g, s, scene: THREE.Scene) => new AirView(g, s, scene),
});
export const bouts: Bout<Without>[] = [
  bout('sword', 'His sword is over there', 8, 'Click strikes with the hands, {grapple} hooks. Run over the sword to have it.', () => yard(6, -3, 17), (s) => new Yonder(s)),
  bout('half', 'Half a sword', 10, 'Click cuts, {parry} wards. It reaches half as far.', () => yard(5, -4, 11), (s) => new Broken(s)),
  bout('pit', 'One breath', 11, 'Ten seconds on the floor. {interact} takes a mask and, held, lifts the hatch. {grapple} hooks out.', pit, (s) => new Pit(s)),
  bout('arm', 'One arm', 14, '{parry} wards the way you stand: hold a direction to turn the dead side away. Click cuts.', () => yard(6, -6, 10), (s) => new Arms(s)),
];
