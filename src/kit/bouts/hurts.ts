// K5, floors and walls that hurt, one after another in one grey run: the live rows of the cable room (M5), steam (M10, M19),
// hot plates with a damper to shut in the middle of them (M10), the arms of a great wheel through a walkway (M12), and glass
// string over a ridge (M16). He wears Kang's boots: one mistake on a live row, and no more.
import type * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import type { Vec } from '../../core/hook';
import { M } from '../../metrics';
import type { Bout, Player, Scene } from '../bout';
import { block } from '../grey';
import { HazardView } from '../hazard-view';
import { foesOf, Glass, Hazards, heroOf, Plate, Row, Steam, Wheel, type Body } from '../hazards';
import { KitPad, type Buttons } from '../pad';
import type { Game, Offer } from '../room';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** the damper's wheel, in the middle of the plates; held for so long (s) in all */
const DAMPER = V(0, 0, -25), TURN = 3.2, REACH = 1.5;
const END = -62.5;

export class Hurts implements Game {
  readonly said: string[] = [];
  ended: Game['ended'] = null;
  readonly rows = [2, -1.6, -5.2].map((z, i) => new Row({ at: V(0, 0, z), hx: 3, hz: 0.7, beat: { on: 1.6, off: 2.2, first: [1.6, 0.1, 1.7][i] } }));
  readonly steam = [[-3, -11, 1], [3, -13.6, -1], [-3, -16.2, 1]].map(([x, z, s], i) => new Steam({ from: V(x, 1.2, z), dir: V(s, -0.06, 0), len: 6, beat: { on: 1.4, off: 1.8, first: 0.4 + i * 0.9 } }));
  readonly plates = [-2, 0, 2].flatMap((x) => [-22, -24, -26, -28].map((z) => new Plate({ at: V(x, 0, z), hx: 0.97, hz: 0.97 })));
  readonly wheels = [new Wheel({ at: V(0, 0, -34), yaw: 0, up: 9, aside: 0, r: 10.6, arms: 8, every: 3.4 }), new Wheel({ at: V(0, 0, -39), yaw: 0, up: 9, aside: 0, r: 10.6, arms: 8, every: 3, from: 0.5 })];
  readonly glass = [new Glass({ a: V(-4, 0.55, -45), b: V(-4.6, 1.5, -51), by: V(8.6, 0, 0), every: 5, first: 0.6 }), new Glass({ a: V(4, 0.55, -53), b: V(4.6, 1.5, -59), by: V(-8.6, 0, 0), every: 4.4, first: 1.7 })];
  readonly all = new Hazards([...this.rows, ...this.steam, ...this.plates, ...this.wheels, ...this.glass]);
  readonly me: Body;
  /** how far the damper is round, 0 to 1 */
  damper = 0;
  offer: Offer | null = null;
  hits = 0;
  private clock = 0;
  constructor(readonly s: Scene) {
    this.me = heroOf(s.fight, 1);
    this.all.onCue((c) => {
      if (c.what === 'smoke') this.say('Your boots are smoking.');
      if (c.what !== 'hit') return;
      this.hits++;
      if (c.of.what === 'row') this.say(this.me.boots === 0 && s.fight.fighter.alive ? 'The boots took it. They won\'t again.' : 'Again. Mind the yellow.');
    });
  }
  private say(t: string): void { if (this.said.at(-1) !== t) this.said.push(t); }
  get goal(): string { return this.damper < 1 && this.s.hero.pos.z < -19 ? 'Shut the damper' : 'Get to the green floor'; }
  get count(): string | undefined { return this.damper > 0 && this.damper < 1 ? `${Math.round(this.damper * 100)}%` : undefined; }
  /** the plate he is on, if any */
  plateAt(p: Vec): Plate | undefined { return this.plates.find((q) => Math.abs(p.x - q.at.x) <= 1 && Math.abs(p.z - q.at.z) <= 1); }
  tick(c: Buttons): void {
    const { hero: h, fight } = this.s;
    this.clock += M.tick;
    // the flue lights them two columns at a time, round and round, until the damper is shut
    this.plates.forEach((p, i) => { if (this.damper < 1 && (Math.floor(this.clock / 5.5) + Math.floor(i / 4)) % 3 !== 0) p.light(); else p.cool(); });
    this.all.tick(M.tick, [this.me, ...foesOf(fight)]);
    const near = this.damper < 1 && h.grounded && !fight.fighter.floored && Math.hypot(h.pos.x - DAMPER.x, h.pos.z - DAMPER.z) < REACH;
    this.offer = near ? { press: 'interact', text: 'Turn the damper', hold: TURN, far: this.damper } : null;
    if (near && c.isHeld('interact') && Math.hypot(h.vel.x, h.vel.z) < 1) { this.damper = Math.min(1, this.damper + M.tick / TURN); if (this.damper === 1) this.say('The flue goes dark.'); }
    if (fight.fighter.down || h.pos.y < -3) this.ended = 'failed';
    else if (h.pos.z < END && this.damper < 1) this.say('The damper is still open.');
    else if (h.pos.z < END) this.ended = 'done';
  }
}

function yard(): { solids: Solid[]; spawn: Vec; facing: number; labels: { text: string; x: number; y: number; z: number }[] } {
  const wall = (z0: number, z1: number): Solid[] => [block(-3.4, -3, 0, 4, z0, z1), block(3, 3.4, 0, 4, z0, z1)];
  return {
    solids: [block(-3, 3, -1, 0, -30, 9, 'floor'), ...wall(-30, 9), block(-3, 3, 0, 4, 8.6, 9),
      // the walkway over the wheels, with a gap's width of grating where they pass; and the ridge
      block(-1.4, 1.4, -0.3, 0, -43, -30, 'floor'), block(-1.7, 1.7, -0.6, 0, -61, -43, 'floor'), block(-3, 3, -1, 0, -68, -61, 'pass')],
    spawn: V(0, 0, 6.5), facing: Math.PI,
    labels: [{ text: 'Live rows', x: 0, y: 3, z: 3 }, { text: 'Steam', x: 0, y: 3, z: -9.5 }, { text: 'Hot plates', x: 0, y: 3, z: -20 }, { text: 'The wheels', x: 0, y: 3, z: -32 }, { text: 'Glass string', x: 0, y: 3, z: -44 }],
  };
}

/** walks it by what can be seen and heard: a lamp, a knock, a colour. 'blind' takes no notice of any of it */
class Walker implements Player {
  readonly hand = new KitPad(); readonly look = { yaw: 0, pitch: -0.1 };
  constructor(readonly g: Hurts, readonly s: Scene, readonly how: string) {}
  think(): void {
    this.hand.now += M.tick;
    const { g, hand } = this, h = this.s.hero, p = h.pos, sees = this.how !== 'blind';
    // the next one ahead, and where to wait for it
    const gates: [number, () => boolean][] = [
      ...g.rows.map((r): [number, () => boolean] => [r.at.z + r.hz + 0.75, () => r.state !== 'off']), ...g.steam.map((j): [number, () => boolean] => [j.at.z + 1.75, () => j.state !== 'off']),
      ...g.wheels.map((w): [number, () => boolean] => [w.at.z + 1.6, () => w.state !== 'off']), ...g.glass.map((q): [number, () => boolean] => [Math.max(q.o.a.z, q.o.b.z) + 0.9, () => q.state !== 'off'])];
    const wait = sees && gates.some(([z, shut]) => p.z > z - 0.3 && p.z < z + 0.5 && shut());
    if (g.damper < 1 && p.z < -20) {
      // the plate under him first: off it while it is only smoking
      const spots = [V(-0.9, 0, -24.3), V(0.9, 0, -24.3), V(1.2, 0, -25.5), V(-1.2, 0, -25.5)], under = g.plateAt(p), warm = under ? under.soles('tao') : 0;
      let to = this.spot ?? spots[1];
      if (sees && under && warm > 0.55) { const cold = spots.map((q) => ({ q, k: g.plateAt(q)!.heat + g.plateAt(q)!.soles('tao') })).sort((a, b) => a.k - b.k)[0]; to = cold.q; }
      this.spot = to;
      if (hand.to(p, to.x, to.z, this.look) < 0.25) { hand.move.x = hand.move.y = 0; hand.press('interact'); } else hand.release('interact');
      return;
    }
    hand.release('interact');
    if (wait) { hand.move.x = hand.move.y = 0; return; }
    // (a string that comes while he is under it: over it)
    if (sees && g.glass.some((q) => q.state === 'on' && p.z < q.o.a.z && p.z > q.o.b.z && Math.abs(q.ends[0].x - p.x) < 1.6)) hand.tap('jump');
    hand.to(p, 0, END - 3, this.look);
  }
  private spot: Vec | null = null;
}

export const bouts: Bout<Hurts>[] = [{
  id: 'hurts', name: 'Floors and walls that hurt', row: 'K5', level: 6,
  keys: 'Walk between the yellow lines while a row is quiet. The pipe knocks three times. {interact}, held, turns the damper.',
  yard, begin: (s) => new Hurts(s), bot: (g, s, how) => new Walker(g, s, how),
  view: (g, s, scene: THREE.Scene) => new HazardView(g.all, scene, s.fight, { damper: DAMPER, turned: () => g.damper }),
}];
