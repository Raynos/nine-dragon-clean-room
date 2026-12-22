// The plain baton guard, the first foe in the game. He has a rota, a manual and a line clipped to a rail. He comes when it is
// his turn and the others stand round and wait for theirs. His first swing is wide and slow, his second takes a full second
// over his head. The last one left, and hurt, puts his baton down.
import { angDiff, clamp, TAU } from '../../core/rng';
import { flat, pack, way } from '../field';
import type { Foe } from '../foe';
import { quits, type Grip, type Mind, type OwnKind, type Shown } from '../mind';

/** so far he may stray from it as he walks to and fro (m) */
const PROWL = 0.6;
const RING = 5, NEXT = 0.55, TURN = 4.5;
/** whose turn it is, for each fight's guards */
const turns = new WeakMap<object, { by: Foe | null; since: number; free: number }>();

class Baton implements Mind {
  readonly look: Shown = { stance: 'guard' };
  private slot = 0;
  /** how many of them there were when he started counting */
  private were = 0;
  /** blows in this turn of his; and he has had his turn, and is going back to his place */
  private blows = 0;
  private done = false;
  constructor(private f: Foe, private b: Grip) {}

  /** (those who wait for their turn stand round him on purpose, where he sees them) */
  get restless(): boolean { return this.look.stance !== 'wait' || !this.f.fight.inView(this.f); }
  private get turn() {
    let t = turns.get(this.f.fight);
    if (!t) turns.set(this.f.fight, t = { by: null, since: 0, free: 0 });
    return t;
  }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, now = f.fight.time, t = this.turn, mates = pack(f, 'baton'), d = flat(f.pos, h);
    this.were = Math.max(this.were, mates.length + 1);
    if (this.were >= 3 && !mates.length && f.hp < f.maxHp * 0.6) { this.look.stance = 'hands_up'; quits(f); return true; }
    const by = t.by;
    if (by && (!by.alive || by.yielded || by.gone || !by.awake || by.st === 'down' || by.st === 'air' || by.st === 'broken' || (now - t.since > TURN && by.st !== 'attack'))) { if (by === f) this.done = true; t.by = null; t.free = now; }
    // the nearest goes next, after a moment; one who is walked up to does not wait for his turn
    // (only of those who take turns with him: one of another lot may stand there for ever and watch)
    if (!t.by && now - t.free > NEXT && !mates.some((o) => o.st === 'fight' && (o.mind as { turn?: unknown } | null)?.turn === t && flat(o.pos, h) < d - 0.01)) { t.by = f; t.since = now; this.blows = 0; this.done = false; }
    b.face(h, 7);
    if (d > 3.4) this.done = false;
    const mine = t.by === f || now - f.hurtAt < 1.2 || (d < 1.9 && !this.done);
    this.look.stance = mine ? 'guard' : 'wait';
    if (!mine) return this.wait(mates, h, d);
    if (b.ask('high') || b.ask('swing')) { if (d > 1.7) b.go(h, f.kind.speed * 0.4); return true; }
    if (d > 2.1) b.go(f.fight.heroGround, f.kind.speed * (d > 6 ? 1 : 0.72));
    else { const w = way(h, f.pos); if (d < 1.3) b.step(w.x, w.z, 1.6); else this.prowls(h, d, 0.95); }
    return true;
  }
  /** Nobody stands like a post: a few steps round him to one side, a stop, a few to the other, his eyes on him; each man in his own time */
  private prowls(h: { x: number; z: number }, d: number, speed: number): void {
    const { f, b } = this, k = (f.fight.time * 0.27 + f.id * 0.37) % 1, side = k < 0.32 ? 1 : k > 0.5 && k < 0.82 ? -1 : 0; if (!side || d < 0.1) return;
    b.step((side * (f.pos.z - h.z)) / d, (-side * (f.pos.x - h.x)) / d, speed);
  }
  /** a place in the ring in front of him, each his own, none at his back */
  private wait(mates: Foe[], h: { x: number; z: number; y: number }, d: number): boolean {
    const { f, b } = this, all = [f, ...mates].sort((x, y) => x.id - y.id), n = all.length;
    const front = f.fight.look.yaw + Math.PI;
    this.slot += (all.indexOf(f) - this.slot) * 0.05;
    const a = front + (n > 1 ? (this.slot / (n - 1) - 0.5) * Math.min(2.6, 0.62 * n) : 0) , at = { x: h.x + Math.sin(a) * RING, y: f.pos.y, z: h.z + Math.cos(a) * RING };
    const w = way(f.pos, at), off = Math.abs(angDiff(front, Math.atan2(f.pos.x - h.x, f.pos.z - h.z)));
    if (d > RING + 3) b.go(h, f.kind.speed);
    else if (w.d > 0.5 + PROWL && !(off < TAU / 8 && Math.abs(d - RING) < 0.5)) b.step(w.x, w.z, clamp(w.d * 1.4, 0.5, 3));
    else this.prowls(h, d, 0.75);
    return true;
  }
  strike(): boolean {
    // two blows and it is the next man's turn
    const t = this.turn;
    if (t.by === this.f && this.f.act?.t !== undefined && this.f.act.t <= 0 && ++this.blows >= 2 && pack(this.f, 'baton').length) { t.by = null; t.free = this.f.fight.time + 0.5; this.done = true; }
    return false;
  }
  parried(near: boolean): void { if (near) this.turn.free = this.f.fight.time; }
  out(): void {
    // backs off with his hands up, and sits down against whatever is there
    const { f, b } = this, w = way(f.fight.hero.pos, f.pos);
    b.face(f.fight.hero.pos, 5);
    if (f.stT < 1.6) b.step(w.x, w.z, 1.5); else this.look.stance = 'sit';
    b.move();
  }
}

export const kind: OwnKind = {
  id: 'baton', family: 'company', name: 'Baton guard', zh: '保安', levels: [1, 20], outline: 'Round helmet, short stick up at the shoulder, a line from his belt, feet apart and back straight.',
  asks: 'One at a time. Let the wide swing go past or block the high one, then cut.',
  hp: 0.6, speed: 4.8, keep: 2, poise: 2, radius: 0.38, height: 1.76,
  attacks: [
    { id: 'swing', name: 'Wide swing', strike: 'arc', from: [0, 2.9], wind: 0.85, recover: 0.9, cd: 1.5, mul: 0.9, reach: 2, arc: 150, lunge: 0.9, knock: 4 },
    { id: 'high', name: 'Both hands', strike: 'arc', from: [0, 2.7], wind: 1.05, recover: 1.15, cd: 5, mul: 1.4, reach: 2.1, arc: 46, lunge: 0.9, knock: 6 },
  ],
  mind: (f, b) => new Baton(f, b),
};
