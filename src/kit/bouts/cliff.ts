// K8 in a grey room: eighty-eight houses on their legs under the lip of a cliff (M15, step 4). One of the four ropes parts. They
// drop half a metre and are caught, with everybody in them, and the cut end is running out over the ground. He gets the tail of
// it back to its drum and winds: the ratchet holds each whole turn, and what is less than a turn slips back. The young man who
// sawed takes the other side of the crank. The next rope is half sawn through, so there is an end to it either way.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import type { Solid } from '../../core/place';
import { M } from '../../metrics';
import { Apart, type Rider, type SectionSpec } from '../apart';
import { ApartView, type Shows } from '../apart-view';
import type { Bout, Player, Scene, Yard } from '../bout';
import type { One } from '../crowd';
import { block } from '../grey';
import { Many } from '../hazard-view';
import { KitPad, type Buttons } from '../pad';
import { heroRides } from '../riders';
import type { Game, Offer } from '../room';
import { Sounds } from '../sounds';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): BoxCol => ({ x, y, z, hx, hy, hz });

export const CLIFF = {
  /** how far they drop (m), and how many turns of the crank bring them back: a thumb's length each */ drops: 0.5, turns: 8,
  /** a turn alone, and with two at the crank (s); he comes after so many turns */ alone: 1.5, both: 0.75, joins: 3,
  /** the tail is over the edge after so long, and the next rope goes so long after the first (s) */ tail: 7, next: 45,
  /** what a turn alone takes from him: his stitches (share of his full health) */ stitches: 0.012,
} as const;
const HOUSES = 88, COLS = 15, PITCH = 3.6, OUT = 4.6, DOWN = 2.3;
/** where each house's floor is */
export const HOMES: readonly Vec[] = Array.from({ length: HOUSES }, (_, i) => V(2.8 + OUT * Math.floor(i / COLS), -2.9 - DOWN * Math.floor(i / COLS), ((i % COLS) - (COLS - 1) / 2) * PITCH));
const ROWS = Math.ceil(HOUSES / COLS);

export function cliff(): SectionSpec[] {
  return [{ id: 'village', at: V(0, 0, 0), axis: 'x', tilt: 0,
    pieces: HOMES.map((h, i) => ({ id: `h${i}`, box: box(h.x - 0.35, h.y - 0.1, h.z, 1.75, 0.1, 1.6), keeps: true })),
    frame: HOMES.flatMap((h) => [box(h.x - 1.2, h.y + 1.1, h.z, 0.08, 1.1, 1.4), box(h.x, h.y + 1.1, h.z - 1.4, 1.2, 1.1, 0.08), box(h.x - 0.35, h.y + 2.25, h.z, 1, 0.06, 1.6), box(h.x + 1, h.y - 1.2, h.z + 1.2, 0.09, 1.1, 0.09), box(h.x + 1, h.y - 1.2, h.z - 1.2, 0.09, 1.1, 0.09)]) }];
}
/** the drum whose rope parts, its crank on the side away from the lip, and the three others */
const DRUM = V(-5, 0, 0), CRANK = V(-6.2, 0, 0), OTHERS = [-14, -7, 7], SAWED = V(-3, 0, 1.2);

export type Part = 'saw' | 'tail' | 'back' | 'wind' | 'tied' | 'vote';
export class Cliff implements Game, Shows {
  readonly goal = 'Hold the village'; readonly said: string[] = []; ended: Game['ended'] = null; offer: Offer | null = null;
  readonly apart: Apart; readonly lamps = LAMPS; readonly taps: { at: Vec; t: number }[] = []; readonly dusty = 0; people: One[] = [];
  part: Part = 'saw'; t = 0; private partT = 0;
  /** whole turns the ratchet has kept, and how far the one he is at has come (0 to 1) */ turns = 0; turn = 0; both = false; dark = false;
  /** the cut end: how far it has run, 0 to 1 */ ran = 0; private sinceCut = 0;
  private riders: Rider[]; private readonly young = { ...SAWED };
  constructor(readonly s: Scene, seed = 1) {
    this.apart = new Apart(s.fight.phys, cliff(), seed); this.riders = [heroRides(s.fight)];
    s.moves = () => this.apart.moves(this.riders); s.aboard = () => this.apart.moving;
  }
  say(t: string): void { if (this.said.at(-1) !== t) this.said.push(t); }
  /** where the cut end lies: it runs from the drum to the lip, and he has it in his hand after that */
  get tail(): Vec { return this.part === 'back' ? { ...this.s.hero.pos } : V(DRUM.x + 1 + 3.8 * this.ran ** 1.5, 0.05, 0); }
  get light(): Vec | null { return this.part === 'tail' ? this.tail : this.part === 'back' || this.part === 'wind' ? CRANK : null; }
  /** from above, over the lip: what hangs on this rope is the whole of the picture */
  get shot() { return this.part === 'saw' ? { rise: 1.2, boom: 1.25, tilt: -0.08 } : { rise: 2.6, boom: 1.55, tilt: -0.16 }; }
  get count(): string | undefined { return this.part === 'wind' ? `${this.turns} of ${CLIFF.turns}` : undefined; }
  private to(p: Part): void { this.part = p; this.partT = 0; }
  /** the rest of the ropes go, one after another, and the village with them */
  private lost(): void { if (this.ended) return; this.apart.gives('village', 40); this.say('No.'); this.ended = 'failed'; }

  tick(c: Buttons): void {
    const DT = M.tick, h = this.s.hero.pos, village = this.apart.section('village'); this.t += DT; this.partT += DT; this.offer = null;
    this.apart.tick(this.riders);
    if (this.part !== 'saw' && this.part !== 'tied' && this.part !== 'vote' && !this.ended) {
      const was = this.sinceCut; this.sinceCut += DT;
      if (was < CLIFF.next * 0.5 && this.sinceCut >= CLIFF.next * 0.5) this.say('The next one is half sawn through.');
      if (this.sinceCut > CLIFF.next) this.lost();
    }
    switch (this.part) {
      case 'saw': if (this.partT > 1.5 || h.x > -7) { this.apart.gives('village', CLIFF.drops); this.say('Get the end of it!'); Sounds.now?.play('cart', { pos: DRUM, volume: 1.1, pitch: 1.6 }); this.to('tail'); } break;
      case 'tail':
        this.ran = Math.min(1, this.ran + DT / CLIFF.tail); if (this.ran >= 1) { this.lost(); break; }
        if (flat(h, this.tail) < 1.5) { this.offer = { press: 'interact', text: 'Grab it' }; if (c.consume('interact')) { this.to('back'); this.say('Back to the drum.'); } }
        break;
      case 'back': if (flat(h, CRANK) < 1.3) { this.offer = { press: 'interact', text: 'Jam it in' }; if (c.consume('interact')) { this.to('wind'); this.say('Wind.'); Sounds.now?.play('hit_metal', { pos: DRUM, volume: 1 }); } } break;
      case 'wind': this.winds(c, village); break;
      case 'tied': if (this.partT > 2.2) { this.dark = true; this.to('vote'); } break;
      case 'vote': if (this.partT > 1) { this.dark = false; this.say('That is the vote. One knot for every house.'); this.ended = 'done'; }
    }
    this.lives(village);
    if (h.y < -3) this.s.hero.teleport(V(-3, 0, h.z)); // (he is clipped on)
    if (this.s.fight.fighter.down) this.ended = 'failed';
  }
  private winds(c: Buttons, village: ReturnType<Apart['section']>): void {
    const DT = M.tick, at = flat(this.s.hero.pos, CRANK) < 1.3, step = CLIFF.drops / CLIFF.turns, secs = this.both ? CLIFF.both : CLIFF.alone;
    if (at) this.offer = { press: 'interact', text: 'Wind', hold: secs, far: this.turn };
    // what is less than a whole turn slips back to the last tooth
    this.turn = at && c.isHeld('interact') ? this.turn + DT / secs : Math.max(0, this.turn - DT / 0.3);
    if (this.turn >= 1) {
      this.turn = 0; this.turns++; Sounds.now?.play('hit_metal', { pos: DRUM, volume: 0.8, pitch: 1.5 });
      if (!this.both) this.s.fight.fighter.scathe('stitches', CLIFF.stitches, V(0, 0, 0), 0, 'flinch');
      if (this.turns === CLIFF.joins) this.say('They said it was empty.');
    }
    village.wound(Math.max(0, CLIFF.drops - step * (this.turns + this.turn)), 0.35);
    if (this.turns >= CLIFF.turns) { this.to('tied'); this.say('Tie it off.'); }
  }
  /** the young man, and some of those who live there: they stand in their doorways and go where the house goes */
  private lives(village: ReturnType<Apart['section']>): void {
    const y = this.young, to = this.turns >= CLIFF.joins ? V(CRANK.x, 0, 1.3) : SAWED, d = flat(y, to);
    if (d > 0.1) { y.x += ((to.x - y.x) / d) * 2.4 * M.tick; y.z += ((to.z - y.z) / d) * 2.4 * M.tick; } else if (this.turns >= CLIFF.joins && this.part === 'wind') this.both = true;
    this.people = [{ ...y, facing: this.turns >= CLIFF.joins ? Math.PI : Math.PI / 2, stance: 'ready' }, ...LIVES.map((i) => ({ ...village.world(V(HOMES[i].x - 1.75, HOMES[i].y, HOMES[i].z)), facing: -Math.PI / 2, reel: village.drop > 0.05 && village.moving ? 0.6 : 0 }))];
  }
}
const LIVES = Array.from({ length: 22 }, (_, i) => i * 4 + 1);
const LAMPS = HOMES.map((h) => ({ section: 'village', at: V(h.x - 1.5, h.y + 2.15, h.z + 0.7) }));

function yard(): Yard {
  const rock: Solid[] = Array.from({ length: ROWS + 1 }, (_, r) => block(OUT * r - 6.2, 0.6 + OUT * r, -40, -4.9 - DOWN * r, -32, 32));
  return { solids: [block(-24, 0, -8, 0, -32, 32, 'floor'), ...rock, ...[0, ...OTHERS].map((z) => block(DRUM.x - 0.6, DRUM.x + 0.6, 0, 1.9, z - 0.8, z + 0.8))], spawn: V(-9.5, 0, 2.2), facing: Math.PI / 2 };
}

/** 'well' gets the end and winds; 'lets go' at half a turn, every time; 'idle' stands there */
export class Winder implements Player {
  readonly hand = new KitPad(); look = { yaw: -Math.PI / 2, pitch: -0.3 }; private pressT = 0;
  constructor(readonly g: Cliff, readonly s: Scene, readonly how: string) {}
  think(): void {
    const { hand, g } = this, h = this.s.hero.pos; hand.now += M.tick; this.pressT -= M.tick; hand.move.x = hand.move.y = 0;
    if (this.how === 'idle') return;
    const to = g.part === 'tail' ? g.tail : g.part === 'back' || g.part === 'wind' ? CRANK : null; if (!to) return;
    // (round the drum, not through it)
    const past = (h.x < DRUM.x - 0.4) !== (to.x < DRUM.x - 0.4) && Math.abs(h.z) < 1.5, aim = past ? V(h.x, 0, 2) : (h.x < DRUM.x - 0.4) !== (to.x < DRUM.x - 0.4) ? V(to.x, 0, 1.9) : to;
    if (flat(h, to) > 1) hand.to(h, aim.x, aim.z, this.look);
    if (g.part === 'wind') { if (this.how === 'lets go' && g.turn > 0.5) hand.release('interact'); else if (g.turn === 0 || this.how !== 'lets go') hand.press('interact'); }
    else if (g.offer && this.pressT <= 0) { hand.tap('interact'); this.pressT = 0.4; }
  }
}

class CliffView {
  private readonly house: ApartView; private readonly bits = new Many(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardNodeMaterial({ roughness: 0.7 }), 90, true);
  private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly p = new THREE.Vector3(); private readonly s = new THREE.Vector3(); private readonly e = new THREE.Euler();
  private spin = 0;
  constructor(private readonly g: Cliff, scene: THREE.Scene) { this.house = new ApartView(g, scene); scene.add(this.bits.mesh); }
  private put(x: number, y: number, z: number, sx: number, sy: number, sz: number, c: THREE.Color, rz = 0): void { this.bits.add(this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(0, 0, rz)), this.s.set(sx, sy, sz)), c); }
  private rope(a: Vec, b: Vec): void { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z); if (l < 0.01) return; this.q.setFromUnitVectors(this.p.set(1, 0, 0), this.s.set(x / l, y / l, z / l)); this.bits.add(this.m.compose(this.p.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), this.q, this.s.set(l, 0.11, 0.11)), ROPE); }
  draw(dt: number, feet: Vec, eye: THREE.Camera): void {
    const { g } = this, drop = g.apart.section('village').drop; this.bits.begin();
    const whole = g.part === 'wind' || g.part === 'tied' || g.part === 'vote' || g.part === 'saw', want = (g.turns + g.turn) * Math.PI * 2; this.spin += (want - this.spin) * Math.min(1, dt * 12);
    for (const z of [0, ...OTHERS]) {
      const mine = z === 0, a = mine ? this.spin : 0;
      // the gears: twelve teeth as tall as a man, on the side of the drum
      for (let i = 0; i < 12; i++) { const u = a / 8 + (i / 12) * Math.PI * 2; this.put(DRUM.x + Math.cos(u) * 0.95, 1.15 + Math.sin(u) * 0.95, z - 0.95, 0.2, 0.26, 0.14, IRON, u); }
      if (mine) { this.put(DRUM.x - 0.9 + Math.cos(a) * 0.22, 1.15 + Math.sin(a) * 0.22, 0.95, 0.5, 0.07, 0.07, BRASS, a); this.put(DRUM.x - 0.9 + Math.cos(a) * 0.45, 1.15 + Math.sin(a) * 0.45, 1.05, 0.08, 0.08, 0.4, BRASS); }
      const lip = V(-0.02, 0.12, z), low = V(2.6, -0.65 - drop, z);
      if (!mine || whole) { this.rope(V(DRUM.x + 0.5, 1.5, z), lip); this.rope(lip, low); }
      else if (!g.ended) { const t = g.tail; this.rope(V(t.x, g.part === 'back' ? 1 : 0.06, t.z), lip); this.rope(lip, low); }
    }
    this.bits.end(); this.house.draw(dt, feet, eye);
  }
}
const IRON = new THREE.Color(0.09, 0.09, 0.1), BRASS = new THREE.Color(0.55, 0.36, 0.1), ROPE = new THREE.Color(0.42, 0.33, 0.2);

export const bouts: Bout<Cliff>[] = [{
  id: 'cliff', name: 'Eighty-eight houses', row: 'K8', level: 15, yard,
  keys: '{interact} takes the end of the rope. At the drum, hold {interact} to wind: only a whole turn is kept.',
  begin: (s) => new Cliff(s), bot: (g, s, how) => new Winder(g, s, how), view: (g, _s, scene: THREE.Scene) => new CliffView(g, scene),
}];
