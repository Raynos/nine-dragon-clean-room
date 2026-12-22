// Things his hook or his sword brings down (row K1): a striped roof on two men (M2, and the awning's rope in side story 28), a
// loaded cart whose brake he hooks off (M3), a painted street off its cleat, which splits two men, and a sandbag cut from the
// rope it held, which he then goes up (M4). Plain numbers: src/kit/lines-view.ts draws them.
//
//   const all = new Brought(fight, [new Awning({ … }), new Cart({ … }), new Street({ … }), new Sandbag({ … })]);
//   all.tick(look);      once a tick, after the fight's own
//
// Each is hooked at one marked ring, by the ordinary tap of the hook, and is used up by it. They do to him what they do to
// others: whoever pulls a roof down stands clear of it.
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Look } from '../actors/mover';
import type { Fight } from '../combat/fight';
import type { Anchor, Vec } from '../core/hook';
import { angDiff, clamp } from '../core/rng';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';

const DT = M.tick;
export const BROUGHT = {
  /** he means a ring when he looks as nearly at it as this (a cosine: 11 degrees) */
  looks: 0.98,
  /** the roof: s to come down; whoever is under it is out of it for so long, and has lost this share */
  awning: { falls: 0.42, under: 3.6, share: 0.12, his: 0.04 },
  /** the cart: how it gathers way on a slope of one in one (m/s2) and on the flat, and its best (m/s); half its width with a man's (m) */
  cart: { slope: 17, flat: -1.2, best: 11, starts: 3.2, half: 1.15, share: 0.5, his: 0.25 },
  /** the street: s to come down, and what is left open under it (m): enough to slide through, and not to walk */
  street: { falls: 0.34, gap: 0.72, share: 0.05, round: 6 },
  sandbag: { falls: 0.4, share: 0.45, his: 0.2, r: 0.95, /** the sword finds the rope from so far (m) */ reach: 2.2 },
} as const;
const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

export interface Fell { what: Thing['kind']; id: string; how: 'loose' | 'down' | 'struck' | 'over'; at: Vec; foe?: Foe | null }
type Say = (how: Fell['how'], at: Vec, foe?: Foe | null) => void;

export abstract class Thing {
  abstract readonly kind: 'awning' | 'cart' | 'street' | 'sandbag';
  state: 'up' | 'falling' | 'down' = 'up';
  /** seconds in this state */
  t = 0;
  /** what marks it for his hook, and what the sword may cut */
  ring: Anchor | null = null;
  constructor(readonly id: string) {}
  begin(_fight: Fight): void { /* its solids, if it has any */ }
  loose(say: Say): void { if (this.state !== 'up') return; this.state = 'falling'; this.t = 0; say('loose', this.ring ?? this.centre); }
  abstract get centre(): Vec;
  abstract tick(fight: Fight, say: Say): void;
  /** the hook's ring on it, at `at` */
  protected marks(at: Vec): Anchor { return (this.ring = { id: `${this.id}-ring`, ...at, land: { ...at }, of: this.id }); }
  protected hits(f: Foe, share: number, dx: number, dz: number, knock: number, heavy: boolean): void {
    const l = Math.hypot(dx, dz) || 1;
    f.hit({ amount: Math.max(1, Math.round(f.maxHp * share)), poise: heavy ? 4 : 3, knock, heavy, dx: dx / l, dz: dz / l });
  }
}

/** A striped roof on a pole. `pole`: where the hook takes it */
export class Awning extends Thing {
  readonly kind = 'awning';
  /** who is under the canvas now, and for how much longer: it knocks him over, and he lies till then */
  readonly under = new Map<Foe, number>();
  constructor(readonly o: { id: string; at: Vec; hx: number; hz: number; high: number; pole: Vec }) { super(o.id); this.marks(o.pole); }
  get centre(): Vec { return { ...this.o.at, y: this.o.at.y + (this.state === 'down' ? 0.1 : this.o.high) }; }
  /** how high the cloth is now, over the floor (m) */
  get height(): number { return this.o.high * (this.state === 'up' ? 1 : this.state === 'down' ? 0 : 1 - clamp(this.t / BROUGHT.awning.falls, 0, 1) ** 2); }
  covers(p: Vec, more = 0): boolean { const { at, hx, hz } = this.o; return Math.abs(p.x - at.x) < hx + more && Math.abs(p.z - at.z) < hz + more && Math.abs(p.y - at.y) < 1.2; }
  tick(fight: Fight, say: Say): void {
    const n = BROUGHT.awning;
    for (const [f, left] of this.under) { if (left <= 0 || !f.alive) { this.under.delete(f); if (f.alive) say('struck', f.pos, f); } else { this.under.set(f, left - DT); f.hold(0.2); if (f.st === 'down') f.stT = Math.min(f.stT, 0.6); } }
    if (this.state !== 'falling' || this.t < n.falls) return;
    this.state = 'down'; this.t = 0; say('down', this.o.at);
    for (const f of fight.foes) if (f.alive && this.covers(f.pos)) { this.hits(f, n.share, f.pos.x - this.o.at.x, f.pos.z - this.o.at.z, 0, false); if (f.alive) { this.under.set(f, n.under); f.hurl(0, 0, 0.9); } say('struck', f.pos, f); }
    if (this.covers(fight.hero.pos, -0.2)) fight.fighter.scathe('awning', n.his, { x: 0, y: 0, z: 0 }, 0, 'stagger');
  }
}

/** A cart with its brake on. `way`: where it goes when that is off, from where it stands down to what stops it */
export class Cart extends Thing {
  readonly kind = 'cart';
  pos: Vec; yaw: number; speed = 0; far = 0;
  private readonly lengths: number[]; private readonly met = new Set<Foe | 'he'>();
  private body: RAPIER.RigidBody | null = null;
  constructor(readonly o: { id: string; way: Vec[]; brake: Vec; hx?: number; hy?: number; hz?: number }) {
    super(o.id); this.marks(o.brake); this.pos = { ...o.way[0] };
    this.lengths = o.way.slice(1).map((p, i) => Math.hypot(p.x - o.way[i].x, p.y - o.way[i].y, p.z - o.way[i].z));
    this.yaw = Math.atan2(o.way[1].x - o.way[0].x, o.way[1].z - o.way[0].z);
  }
  get size(): { hx: number; hy: number; hz: number } { const { hx = 0.7, hy = 0.65, hz = 1.05 } = this.o; return { hx, hy, hz }; }
  get centre(): Vec { return { ...this.pos, y: this.pos.y + this.size.hy }; }
  get all(): number { return this.lengths.reduce((a, b) => a + b, 0); }
  /** how steeply it goes down where it is */
  dips = 0;
  override begin(fight: Fight): void { this.body = fight.phys.platform([{ x: 0, y: 0, z: 0, ...this.size }]); this.stands(fight); }
  private stands(fight: Fight): void { const c = this.centre; fight.phys.movePlatform(this.body!, c.x, c.y, c.z, { x: 0, y: Math.sin(this.yaw / 2), z: 0, w: Math.cos(this.yaw / 2) }); }
  tick(fight: Fight, say: Say): void {
    if (this.state !== 'falling') return;
    const n = BROUGHT.cart, { way } = this.o;
    if (this.t <= DT * 1.5) { this.speed = n.starts; fight.phys.movePlatform(this.body!, 0, -900, 0); }
    let i = 0, d = this.far;
    while (i < this.lengths.length - 1 && d > this.lengths[i]) d -= this.lengths[i++];
    const a = way[i], b = way[i + 1], k = clamp(d / this.lengths[i], 0, 1), run = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / run, uz = (b.z - a.z) / run;
    this.dips = Math.atan2(a.y - b.y, run);
    this.speed = clamp(this.speed + (n.slope * Math.sin(this.dips) + n.flat) * DT, 0.8, n.best); this.far += this.speed * DT;
    this.pos = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
    this.yaw += clamp(angDiff(this.yaw, Math.atan2(ux, uz)), -4 * DT, 4 * DT);
    const meets = (p: Vec): boolean => { const x = p.x - this.pos.x, z = p.z - this.pos.z, on = x * ux + z * uz, off = x * uz - z * ux; return Math.abs(off) < n.half && on > -0.9 && on < 1.55 && Math.abs(p.y - this.pos.y) < 1.5; };
    for (const f of fight.foes) if (f.alive && !this.met.has(f) && meets(f.pos)) {
      this.met.add(f);
      // up and aside, out of its way
      const x = f.pos.x - this.pos.x, z = f.pos.z - this.pos.z, off = x * uz - z * ux >= 0 ? 1 : -1;
      this.hits(f, n.share, ux, uz, 3, true);
      if (f.alive) f.hurl(ux * this.speed * 0.8 + uz * off * 3, uz * this.speed * 0.8 - ux * off * 3, 5);
      say('struck', f.pos, f);
    }
    if (!this.met.has('he') && meets(fight.hero.pos) && fight.hero.st !== 'dodge') { this.met.add('he'); fight.fighter.scathe('cart', n.his, { x: ux, y: 0, z: uz }, 6, 'down'); say('struck', fight.hero.pos, null); }
    if (this.far < this.all) return;
    this.state = 'down'; this.t = 0; this.dips = 0; this.stands(fight); say('down', this.pos);
  }
}

/** A painted street on a batten, hung up in the dark. `yaw`: the way its face looks */
export class Street extends Thing {
  readonly kind = 'street';
  private body: RAPIER.RigidBody | null = null;
  constructor(readonly o: { id: string; at: Vec; yaw: number; half: number; high: number; cleat: Vec }) { super(o.id); this.marks(o.cleat); }
  get centre(): Vec { return { ...this.o.at, y: this.o.at.y + this.bottom + this.o.high / 2 }; }
  /** its lower edge over the floor (m) */
  get bottom(): number { const up = this.o.high + 1.6, n = BROUGHT.street; return this.state === 'up' ? up : this.state === 'down' ? n.gap : up + (n.gap - up) * clamp(this.t / n.falls, 0, 1) ** 2; }
  override begin(fight: Fight): void { this.body = fight.phys.platform([{ x: 0, y: 0, z: 0, hx: this.o.half, hy: this.o.high / 2, hz: 0.06 }]); }
  /** which side of it, and how far along */
  rel(p: Vec): { side: number; along: number } { const x = p.x - this.o.at.x, z = p.z - this.o.at.z, s = Math.sin(this.o.yaw), c = Math.cos(this.o.yaw); return { side: x * s + z * c, along: x * c - z * s }; }
  /** does it hang between these two? */
  parts(a: Vec, b: Vec): boolean {
    if (this.state !== 'down') return false;
    const p = this.rel(a), q = this.rel(b);
    if (p.side * q.side >= 0) return false;
    const k = p.side / (p.side - q.side);
    return Math.abs(p.along + (q.along - p.along) * k) < this.o.half;
  }
  private readonly went = new Map<Foe, number>();
  tick(fight: Fight, say: Say): void {
    const n = BROUGHT.street, { at, yaw, half } = this.o, s = Math.sin(yaw), c = Math.cos(yaw);
    if (this.state === 'falling' && this.t >= n.falls) {
      this.state = 'down'; this.t = 0; say('down', at);
      fight.phys.movePlatform(this.body!, at.x, at.y + n.gap + this.o.high / 2, at.z, { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) });
      // whoever stood right in it is put to one side of it
      for (const f of fight.foes) { const r = this.rel(f.pos); if (f.alive && Math.abs(r.side) < 0.55 && Math.abs(r.along) < half + 0.2) { const o = r.side >= 0 ? 1 : -1; this.hits(f, n.share, s * o, c * o, 5, false); say('struck', f.pos, f); } }
      const r = this.rel(fight.hero.pos); if (Math.abs(r.side) < 0.4 && Math.abs(r.along) < half) fight.fighter.scathe('street', 0.02, { x: s * (r.side >= 0 ? 1 : -1), y: 0, z: c * (r.side >= 0 ? 1 : -1) }, 4, 'stagger');
    }
    if (this.state !== 'down') return;
    // whoever wants to him from the other side has to go round the end of it. (The way-finder does not know that it is there.)
    for (const f of fight.foes) {
      if (!f.alive || !f.open || !f.awake || !this.parts(f.pos, fight.hero.pos)) { if (this.went.delete(f)) f.cancelRoute(); continue; }
      if (f.act) f.hold(0.1);
      if ((this.went.get(f) ?? -9) > fight.time - 1.2) continue;
      const r = this.rel(f.pos), end = (r.along >= 0 ? 1 : -1) * (half + 0.75), o = Math.sign(r.side) || 1, near = Math.abs(r.along - end) < 0.7, to = near ? -o * 0.9 : o * 0.7;
      if (f.routeTo({ x: at.x + c * end + s * to, y: at.y, z: at.z - s * end + c * to }, false, 4)) this.went.set(f, fight.time);
    }
  }
}

/**
 * A sandbag on a rope made fast at hand height. His sword cuts it there; the bag comes down on whoever is under it, and the
 * rope's other end is marked for his hook: up it goes with him, to `up`, in the dark over their heads.
 */
export class Sandbag extends Thing {
  readonly kind = 'sandbag';
  private swingAt = -1; private fight: Fight | null = null;
  constructor(readonly o: { id: string; bag: Vec; rope: Vec; up: Vec; hook: Vec }) { super(o.id); }
  get centre(): Vec { return { ...this.o.bag, y: this.height }; }
  get height(): number { const { bag, rope } = this.o, floor = rope.y - 1.1 + 0.3; return this.state === 'up' ? bag.y : this.state === 'down' ? floor : bag.y + (floor - bag.y) * clamp(this.t / BROUGHT.sandbag.falls, 0, 1) ** 2; }
  override begin(fight: Fight): void { this.fight = fight; fight.on((e) => { if (e.type === 'swing' && this.state === 'up') this.swingAt = fight.time; }); }
  /** is the rope where that cut goes? */
  near(p: Vec, facing: number): boolean { const { rope } = this.o, d = flat(p, rope); return d < BROUGHT.sandbag.reach && Math.abs(p.y + 1.1 - rope.y) < 1.2 && (d < 0.7 || Math.abs(angDiff(facing, Math.atan2(rope.x - p.x, rope.z - p.z))) < 1.1); }
  tick(fight: Fight, say: Say): void {
    const n = BROUGHT.sandbag, { bag, up, hook } = this.o, a = fight.fighter.act;
    // (as the blade comes round, not as the button goes down)
    if (this.state === 'up') { if (this.swingAt >= 0 && a && a.t > a.move.wind && a.t < a.move.wind + a.move.active + 0.05 && this.near(fight.hero.pos, a.yaw)) { this.swingAt = -1; this.loose(say); } return; }
    if (this.state !== 'falling' || this.t < n.falls) return;
    this.state = 'down'; this.t = 0; say('down', { ...bag, y: this.height });
    fight.place.anchors.add([(this.ring = { id: `${this.id}-rope`, ...hook, land: { ...up }, of: this.id })]);
    for (const f of fight.foes) if (f.alive && flat(f.pos, bag) < n.r) { this.hits(f, n.share, f.pos.x - bag.x, f.pos.z - bag.z, 2, true); say('struck', f.pos, f); }
    if (flat(fight.hero.pos, bag) < n.r - 0.3) { fight.fighter.scathe('sandbag', n.his, { x: 0, y: 0, z: 0 }, 0, 'down'); say('struck', fight.hero.pos, null); }
  }
}

export class Brought {
  private readonly ears: ((e: Fell) => void)[] = [];
  /** he looks right at this ring of ours: it goes before any man, who may be nearer and in the same line, and before any other hold, whichever way his body faces */
  private meant: Anchor | null = null;
  constructor(readonly fight: Fight, readonly all: readonly Thing[]) {
    const { hero } = fight, was = hero.canHook;
    hero.canHook = (a) => (!was || was(a)) && (!this.meant || a.id === this.meant.id);
    for (const t of all) {
      t.begin(fight);
      if (t.ring) { t.ring.take = () => this.loose(t); fight.place.anchors.add([t.ring]); }
    }
  }
  onFell(f: (e: Fell) => void): void { this.ears.push(f); }
  get(id: string): Thing { const t = this.all.find((q) => q.id === id); if (!t) throw new Error(`nothing here is called ${id}`); return t; }
  /** as his hook or his sword would */
  loose(t: Thing): void { t.loose(this.says(t)); if (t.kind !== 'sandbag') t.ring = null; this.fight.place.anchors.removeBuilding(t.id); }
  /** it came down before he began: nothing falls, and nobody hears of it */
  lies(t: Thing): void { t.state = 'down'; t.ring = null; this.fight.place.anchors.removeBuilding(t.id); }
  private says(t: Thing): Say { return (how, at, foe) => { for (const f of this.ears) f({ what: t.kind, id: t.id, how, at: { ...at }, foe }); }; }
  private looksAt(look: Look): Anchor | null {
    const { eye, hookReach } = this.fight.hero, c = Math.cos(look.pitch), v = { x: -Math.sin(look.yaw) * c, y: Math.sin(look.pitch), z: -Math.cos(look.yaw) * c };
    let best: Anchor | null = null, most: number = BROUGHT.looks;
    for (const { ring: a } of this.all) { if (!a) continue; const x = a.x - eye.x, y = a.y - eye.y, z = a.z - eye.z, d = Math.hypot(x, y, z), s = (x * v.x + y * v.y + z * v.z) / d; if (d < hookReach && d > M.grappleMin && s > most) { most = s; best = a; } }
    return best;
  }
  tick(look?: Look): void { this.meant = look ? this.looksAt(look) : null; for (const t of this.all) { t.t += DT; t.tick(this.fight, this.says(t)); } }
}
