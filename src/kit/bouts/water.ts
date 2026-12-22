// K15 in three grey rooms. The river follows them in: four ropes to tie in a pit while the water rises, and out up a stair it runs down
// (M11, M3). Watch the water: a finger deep, too dark to trust a blade, and every blow is written on it first (M4, M17, M20). And a
// fall that he walks through (M13). The rules are src/kit/flood.ts, rings.ts and curtain.ts; here is only who comes, and when it is over.
import type * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import type { Foe } from '../../foes/foe';
import { M } from '../../metrics';
import type { Bout, Player, Scene, Yard } from '../bout';
import { Curtain } from '../curtain';
import { Flood, type Pool } from '../flood';
import { WaterView } from '../flood-view';
import { block } from '../grey';
import { KitPad, type Buttons } from '../pad';
import { Rings } from '../rings';
import type { Game, Offer } from '../room';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** (his steps on it sound wet) */
const wet = (b: Solid): Solid => ({ ...b, floor: 'wet' });
const walls = (x0: number, x1: number, z0: number, z1: number, up: number): Solid[] => [block(x0 - 0.4, x0, 0, up, z0, z1), block(x1, x1 + 0.4, 0, up, z0, z1), block(x0, x1, 0, up, z1, z1 + 0.4)];
/** what the three have in common: the water, what is written on it, and who is in it */
abstract class Wet implements Game {
  abstract readonly goal: string; readonly said: string[] = []; ended: Game['ended'] = null; offer: Offer | null = null; count?: string;
  readonly rings: Rings; readonly curtain: Curtain | null = null; t = 0;
  constructor(readonly s: Scene, readonly flood: Flood) { this.rings = new Rings(s.fight, flood); }
  protected say(t: string): void { if (this.said.at(-1) !== t) this.said.push(t); }
  tick(c: Buttons): void {
    this.t += M.tick; const all = [this.s.hero, ...this.s.fight.foes] as { pos: Vec; wade?: number }[];
    this.flood.tick(M.tick, all); this.curtain?.tick(M.tick, all); this.rings.tick(); this.play(c);
    if (!this.ended && (this.s.fight.fighter.down || this.s.hero.pos.y < -4)) this.ended = 'failed';
  }
  protected abstract play(c: Buttons): void;
}

// ---- the river follows them in
const PIT: Pool = { id: 'pit', x0: -5, x1: 5, z0: -12, z1: 5, floor: 0, top: 0.06, outs: [V(0, 0.6, -13)] };
const STEPS = 17, RISE = 0.2, GO = 0.4, UP = STEPS * RISE;
const STAIR: Pool = { id: 'stair', x0: -1.5, x1: 1.5, z0: -12 - STEPS * GO, z1: -12, floor: UP / 2, top: UP / 2 + 0.05, falls: { x: 0, z: RISE / GO }, steps: STEPS, runs: { x: 0, z: 1.6 } };
/** four posts; a rope takes so long (s); and at this depth nobody ties anything */
export const POSTS = [V(-4.2, 0, 1), V(4.2, 0, -2), V(-4.2, 0, -5.5), V(4.2, 0, -9)], TIE = 1.4;
export class River extends Wet {
  readonly goal = 'Tie a rope at each of the four posts, and get out'; readonly tied = [0, 0, 0, 0];
  constructor(s: Scene, flood: Flood) { super(s, flood); flood.rise('pit', 2.6, 0.055, () => { if (this.left) { this.say('Too deep to tie anything.'); this.ended = 'failed'; } }); }
  get left(): number { return this.tied.filter((k) => k < 1).length; }
  protected play(c: Buttons): void {
    const h = this.s.hero, i = POSTS.findIndex((p, n) => this.tied[n] < 1 && Math.hypot(h.pos.x - p.x, h.pos.z - p.z) < 1.4), near = i >= 0 && h.pos.y < 1 && h.st === 'move';
    this.offer = near ? { press: 'interact', text: 'Tie the rope', hold: TIE, far: this.tied[i] } : null; this.count = `${4 - this.left} of 4`;
    if (near && c.isHeld('interact') && Math.hypot(h.vel.x, h.vel.z) < 1) { this.tied[i] = Math.min(1, this.tied[i] + M.tick / TIE); if (this.tied[i] === 1) this.say(this.left ? 'The river is following us in.' : 'Up the stair.'); }
    if (h.pos.z < STAIR.z0 - 0.6 && !this.left) this.ended = 'done'; else if (h.pos.z < STAIR.z0 - 0.6) this.say('There are ropes to tie.');
  }
}
const pit = (flood: Flood): Yard => ({
  solids: [wet(block(-5, 5, -1, 0, -12, 5, 'floor')), ...walls(-5, 5, -12, 5, 4), block(-5, -1.5, 0, 4, -12.4, -12), block(1.5, 5, 0, 4, -12.4, -12),
    ...Array.from({ length: STEPS }, (_, i) => wet(block(-1.5, 1.5, 0, (i + 1) * RISE, STAIR.z1 - (i + 1) * GO, STAIR.z1 - i * GO, 'floor'))), block(-1.9, -1.5, 0, UP + 1, STAIR.z0, -12.4), block(1.5, 1.9, 0, UP + 1, STAIR.z0, -12.4),
    block(-3, 3, UP - 1, UP, STAIR.z0 - 4, STAIR.z0, 'pass'), ...POSTS.map((p) => block(p.x - 0.12, p.x + 0.12, 0, 1.5, p.z - 0.12, p.z + 0.12))],
  spawn: V(0, 0, 3.5), facing: Math.PI, catches: { waters: flood.waters, belts: flood.belts } });

// ---- watch the water
const POOL: Pool = { id: 'pool', x0: -7, x1: 7, z0: -7, z1: 7, floor: 0, top: 0.02 };
const COME: readonly (readonly [string, number, number])[] = [['cleaver_boy', 0, -5.5], ['cleaver_boy', -5.5, 0], ['cleaver_boy', 5, 4]];
export class Watch extends Wet {
  readonly goal = 'Watch the water, not the man'; private next = 0; private wait = 1.2; taken = 0; stopped = 0;
  constructor(s: Scene, flood: Flood) { super(s, flood); s.fight.on((e) => { if (e.type === 'hurt') this.taken++; if (e.type === 'parry') { this.stopped++; if (this.stopped === 1) this.say('The ring comes first.'); } }); }
  get up(): Foe[] { return this.s.fight.foes.filter((f) => f.alive && f.open); }
  protected play(): void {
    this.count = `${COME.length - (COME.length - this.next) - this.up.length} of ${COME.length}`; if (this.up.length) return;
    if ((this.wait -= M.tick) > 0) return; if (this.next >= COME.length) { this.ended = 'done'; return; }
    const [kind, x, z] = COME[this.next++], f = this.s.fight.spawn(kind as never, 6, V(x, 0, z), { facing: Math.atan2(-x, -z), committed: true }); f.wake(); this.wait = 1.4;
  }
}
const pool = (): Yard => ({ solids: [wet(block(-10, 10, -1, 0, -10, 10, 'floor')), block(-10.4, -10, 0, 4, -10, 10), block(10, 10.4, 0, 4, -10, 10), block(-10, 10, 0, 4, 10, 10.4), block(-10, 10, 0, 4, -10.4, -10)], spawn: V(0, 0, 0), facing: Math.PI });

// ---- through the fall
const RIVER: Pool = { id: 'river', x0: -6, x1: 6, z0: -14, z1: -3, floor: -0.35, top: 0.02, runs: { x: 0, z: -0.8 } };
export class Through extends Wet {
  readonly goal = 'Leave by the front'; came = false; override readonly curtain = new Curtain({ a: { x: -2.6, z: -4 }, b: { x: 2.6, z: -4 }, top: 7, foot: 0 });
  constructor(s: Scene, flood: Flood) { super(s, flood); this.curtain.share = 0.06; this.curtain.pour(1, 3); this.curtain.onThrough((who) => { if ((who as unknown) === s.hero) this.came = true; }); }
  protected play(): void { if (this.s.hero.pos.z < -12.5 && this.came) this.ended = 'done'; }
}
const door = (flood: Flood): Yard => ({
  solids: [block(-6, 6, -1, 0, -3, 6, 'floor'), wet(block(-6, 6, -1.35, -0.35, -14, -3, 'floor')), block(-6, -2.6, 0, 8, -4, -3), block(2.6, 6, 0, 8, -4, -3), block(-2.6, 2.6, 5.4, 8, -3.8, -3), block(-6.4, -6, -1, 8, -14, 6), block(6, 6.4, -1, 8, -14, 6), block(-6, 6, 0, 8, 6, 6.4), block(-6, 6, -0.6, 0, -18, -14, 'pass')],
  spawn: V(0, 0, 3), facing: Math.PI, catches: { waters: flood.waters, belts: flood.belts } });

// ---- hands that play them
/** 'well' ties and goes; 'idle' stands there and looks at it */
class Tier implements Player {
  readonly hand = new KitPad(); readonly look = { yaw: 0, pitch: -0.1 };
  constructor(readonly g: River, readonly s: Scene, readonly how: string) {}
  think(): void {
    const { hand, g, look } = this, p = this.s.hero.pos; hand.now += M.tick; hand.move.x = hand.move.y = 0; if (this.how === 'idle') return;
    const i = g.tied.findIndex((k) => k < 1);
    if (i < 0) { hand.release('interact'); if (Math.abs(p.x) > 1 && p.z > -12) hand.to(p, 0, -11, look); else hand.to(p, 0, STAIR.z0 - 3, look); return; }
    const to = POSTS[i], at = V(to.x - Math.sign(to.x) * 0.7, 0, to.z); if (Math.hypot(p.x - at.x, p.z - at.z) < 0.35) hand.press('interact'); else { hand.release('interact'); hand.to(p, at.x, at.z, look); }
  }
}
/** 'well' knows of a blow only what the water shows: he turns to where its ring began, and presses as it touches his feet. 'guesses' presses in a beat of his own; 'idle' does nothing */
class Reader implements Player {
  readonly hand = new KitPad(); readonly look = { yaw: 0, pitch: -0.12 }; private cuts = 0; private beat = 0; private last = 0;
  constructor(readonly g: Watch, readonly s: Scene, readonly how: string) { s.fight.on((e) => { if (e.type === 'parry') this.cuts = 1; }); }
  think(): void {
    const { hand, g, look } = this, h = this.s.hero, p = h.pos; hand.now += M.tick; this.cuts -= M.tick; hand.move.x = hand.move.y = 0; if (this.how === 'idle') return;
    if (this.how === 'guesses') { if ((this.beat += M.tick) > 0.9) { this.beat = 0; hand.tap('parry'); } }
    else { const r = g.rings.all.find((o) => o.kind === 'blow'); if (r) look.yaw = Math.atan2(r.x - p.x, r.z - p.z) + Math.PI; if (g.rings.touching(p)) hand.tap('parry'); }
    // (a stopped man is open: three quick ones, at the one before him)
    const f = g.up[0]; if (this.cuts > 0 && f && hand.now - this.last > 0.28) { this.last = hand.now; look.yaw = Math.atan2(f.pos.x - p.x, f.pos.z - p.z) + Math.PI; hand.tap('attack'); }
  }
}
class Walker implements Player {
  readonly hand = new KitPad(); readonly look = { yaw: 0, pitch: -0.05 }; constructor(readonly g: Through, readonly s: Scene, readonly how: string) {}
  think(): void { const { hand } = this; hand.now += M.tick; hand.move.x = hand.move.y = 0; if (this.how === 'idle' || (this.g.t < 3.4)) return; hand.to(this.s.hero.pos, 0, -16, this.look, 0.75); }
}

const view = (g: Wet, s: Scene, scene: THREE.Scene): WaterView => new WaterView(scene, { flood: g.flood, rings: g.rings, curtain: g.curtain, hero: s.hero });
let rivers = new Flood([PIT, STAIR]), falls = new Flood([RIVER]);
export const bouts: Bout<Wet>[] = [
  { id: 'river', name: 'The river follows them in', row: 'K15', level: 10, keys: '{interact}, held, ties a rope. The deeper it gets, the slower he is; a jump, the hook and a wall are as quick as ever.',
    yard: () => pit((rivers = new Flood([PIT, STAIR]))), begin: (s) => new River(s, rivers), bot: (g, s, how) => new Tier(g as River, s, how), view },
  { id: 'watch', name: 'Watch the water', row: 'K15', level: 6, keys: 'A ring starts under whoever is about to strike. {parry} as it touches your feet.',
    yard: pool, begin: (s) => new Watch(s, new Flood([POOL])), bot: (g, s, how) => new Reader(g as Watch, s, how), view },
  { id: 'fall', name: 'Through the fall', row: 'K15', level: 13, keys: 'Walk through it.',
    yard: () => door((falls = new Flood([RIVER]))), begin: (s) => new Through(s, falls), bot: (g, s, how) => new Walker(g as Through, s, how), view },
];
