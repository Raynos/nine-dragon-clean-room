// What really falls. Who falls is not decided here: asker.ts says so, round by round, and this lets exactly those blocks go, as loose
// bodies in the physics, and leaves the rest standing. No page and no picture: the tests run it as it is, and show.ts draws it.
//
//   standing   solid, a collider for each block, on one fixed body a building
//   falling    lumps of blocks that were joined, larger when many fall at once
//   breaking   a lump that lands hard comes apart, into smaller ones, single blocks, then bits
//   at rest    quiet for a while, or 25 s old: a fixed solid that he can climb. Of these too there is a most, and the smallest go
//
// The next round waits until the last one has landed, because the sum behind it counts on its weight lying there; but never more
// than half a second, so that nothing hangs in the air for want of a landing.
import RAPIER from '@dimforge/rapier3d-compat';
import { G_DEBRIS, G_ENEMY, G_PLATFORM, G_PLAYER, G_WORLD, groups, type Physics, type Quat } from '../core/physics';
import type { Graph } from './graph';
import type { Measured } from './measured';

export interface Limits { /** loose bodies at one time */ moving: number; /** rubble that stays */ kept: number; /** let go in one tick */ go: number; /** lumps broken in one tick */ breaks: number; /** blocks of a building that go in one tick: a lump more is always let go */ blocks: number; /** solids made in one tick for a building that may be hit */ solids: number; /** houses beside the one that was hit that may come down with it */ extra: number }
export const LIMITS: Record<'laptop' | 'phone', Limits> = { laptop: { moving: 300, kept: 1500, go: 40, breaks: 12, blocks: 200, solids: 500, extra: 3 }, phone: { moving: 60, kept: 300, go: 12, breaks: 4, blocks: 80, solids: 150, extra: 1 } };
/** a landing that takes this much speed away in one tick breaks a lump (m/s); still is slower than this, for this long (s); nothing is loose for longer than OLD; a round waits for the last one to land for WAIT at most. A blow that takes more than HEARD is heard */
const HARD = 5, HEARD = 2, STILL = { speed: .35, turn: .35, for: .5 }, OLD = 25, WAIT = .5;
/** houses fall as heavy things do, not at the pull that makes the hero nimble (physics.ts: 30) */
const PULL = 9.81 / 30, DEBRIS = groups(G_DEBRIS, G_WORLD | G_PLATFORM | G_DEBRIS | G_PLAYER | G_ENEMY);

/** a box: its middle, half sizes, turn, and tonnes */
export interface Block { x: number; y: number; z: number; hx: number; hy: number; hz: number; q: Quat; mass: number }
export interface Part extends Block { /** the block of the building that it is, or is a bit of */ of: number }
/** a building that can come down: its blocks, and which of them hold together. `solid`: false for the ground it stands on */
export interface Stood { blocks: Block[]; joins: [number, number][]; solid: Uint8Array }
export type Stage = 'lump' | 'bit' | 'heap';
export interface Loose { readonly id: number; readonly of: string; stage: Stage; body: RAPIER.RigidBody; /** in the body's own axes */ parts: Part[]; mass: number; age: number; quiet: number; /** its speed a tick ago */ vx: number; vy: number; vz: number; landed: boolean; /** hit hard: it breaks when its turn comes */ broken: boolean; /** at rest: part of the ground now */ still: boolean; /** how large its lumps were cut (m) */ cut: number }

interface House { what: Stood; body: RAPIER.RigidBody; solid: (RAPIER.Collider | null)[]; /** how many solids are made so far */ made: number; /** hit: it stands block by block now */ hit: boolean; /** lower than this and it has left the world */ low: number; gone: Uint8Array; rounds: { ids: number[]; blown: boolean; age: number; /** not before that many rounds of another house have come down */ after?: { h: House; n: number } }[]; /** rounds it was told of, rounds let go, and how long ago the last was (s) */ came: number; went: number; since: number; /** of the round being let go: blocks still to go, lowest first */ going: number[][]; cut: number; next: Map<number, number[]>; air: Set<Loose> }

export class Collapse {
  readonly loose: Loose[] = []; readonly rubble: Loose[] = []; /** what came to rest on each solid, and what is loose, by its body */ private readonly on = new Map<number, Loose[]>(); private readonly of = new Map<number, Loose>();
  /** a body comes, or goes */ onBody: (l: Loose, here: boolean) => void = () => {};
  /** these blocks no longer stand; `blown`: by the blast itself, so they are dust and no bodies */ onGone: (of: string, ids: readonly number[], blown: boolean) => void = () => {};
  /** something loose has hit something: where, how heavy (kg), and how much speed that took from it (m/s) */ onLand: (at: { x: number; y: number; z: number }, kg: number, speed: number) => void = () => {};
  /** a building now stands block by block, and its plain solids may go */ onOpen: (of: string) => void = () => {};
  /** how much of the most that may move is allowed now: less when pictures come late */ share = 1;
  private readonly houses = new Map<string, House>(); private count = 0;
  constructor(readonly phys: Physics, readonly limits: Limits = LIMITS.laptop) {}

  /** This building may be hit: its blocks are made solid beforehand, some each tick, and touch nothing yet. (The start hall's 3,541: 8 ticks of 3 ms, and 4 ms at the hit) */
  ready(of: string, what: Stood): void {
    if (this.houses.has(of)) return; const next = new Map<number, number[]>(); for (const [a, b] of what.joins) { (next.get(a) ?? next.set(a, []).get(a)!).push(b); (next.get(b) ?? next.set(b, []).get(b)!).push(a); }
    this.houses.set(of, { what, body: this.phys.world.createRigidBody(RAPIER.RigidBodyDesc.fixed()), solid: new Array<RAPIER.Collider | null>(what.blocks.length).fill(null), made: 0, hit: false, low: Math.min(...what.blocks.map((b) => b.y - b.hy)) - 60, gone: Uint8Array.from(what.solid, (v) => v ? 0 : 1), rounds: [], came: 0, went: 0, since: 0, going: [], cut: 0, next, air: new Set() });
  }
  /** it is hit: from the next tick on it stands block by block, or as soon as those are made */
  open(of: string, what: Stood): void { this.ready(of, what); this.houses.get(of)!.hit = true; }
  opened(of: string): boolean { const h = this.houses.get(of); return !!h && h.hit && h.made > h.what.blocks.length; }
  /** these go in the next round. `blown`: by the blast itself. `by`: rubble of that house did it, and has to have landed first */
  fall(of: string, ids: readonly number[], blown = false, by?: string): void { const h = this.houses.get(of), o = by === undefined || by === of ? undefined : this.houses.get(by); if (!h) return; h.came++; h.rounds.push({ ids: [...ids], blown, age: 0, ...(o ? { after: { h: o, n: o.came } } : {}) }); }
  /** a building that may be hit; whether one of its blocks no longer stands; all that do not, or are about to go; and how low it is before something of it has left the world */
  what(of: string): Stood | undefined { return this.houses.get(of)?.what; }
  lost(of: string, block: number): boolean { return !!this.houses.get(of)?.gone[block]; }
  gone(of: string): Uint8Array { const h = this.houses.get(of); if (!h) return new Uint8Array(0); const out = h.gone.map((v, i) => v && h.what.solid[i] ? 1 : 0); for (const l of [...h.going, ...h.rounds.map((r) => r.ids)]) for (const i of l) out[i] = 1; return out; }
  low(of: string): number { return this.houses.get(of)?.low ?? -Infinity; }
  /** it stands without these, as it was left in a save: nothing falls now, and their rubble has been cleared away */
  without(of: string, ids: readonly number[]): void { const h = this.houses.get(of); if (!h) return; h.hit = true; for (const i of ids) { h.gone[i] = 1; h.solid[i]?.setEnabled(false); } this.onGone(of, ids, false); }
  /** is anything still on its way? */
  get busy(): boolean { if (this.loose.length) return true; for (const h of this.houses.values()) if (h.rounds.length || h.going.length) return true; return false; }

  /** once a tick, before the physics steps */
  tick(dt: number): void {
    for (const [of, h] of this.houses) { this.stand(of, h); if (this.opened(of)) this.let(of, h, dt); }
    for (const b of this.dead.splice(0, 4)) this.phys.world.removeRigidBody(b); if (!this.loose.length) return; const { limits } = this;
    for (const l of [...this.loose]) {
      const v = l.body.linvel(), a = l.body.angvel(), lost = Math.hypot(v.x - l.vx, v.y - l.vy, v.z - l.vz); l.age += dt; if (lost > HEARD && l.age > .05) this.onLand(l.body.translation(), l.mass * 1000, lost); if (lost > HARD && l.age > .05) { l.landed = true; if (l.stage === 'lump') l.broken = true; }
      l.vx = v.x; l.vy = v.y; l.vz = v.z; l.quiet = Math.hypot(v.x, v.y, v.z) < STILL.speed && Math.hypot(a.x, a.y, a.z) < STILL.turn ? l.quiet + dt : 0; if (l.quiet > .1) l.landed = true;
      if (l.landed) this.houses.get(l.of)?.air.delete(l); if (l.body.translation().y < (this.houses.get(l.of)?.low ?? -1e9)) { this.drop(l); this.bury(l.body); } else if (!l.broken && l.age > OLD && this.rest(l)) continue; else if (l.age > 2 * OLD) { this.drop(l); this.bury(l.body); } else if (!l.broken && l.quiet > STILL.for && !this.touches(l, -1)) { if (l.stage === 'lump' && l.parts.some((p) => dense(p) <= HOLLOW) && this.touches(l, 1)) l.broken = true; else this.rest(l); }
    }
    let left = limits.breaks; for (const l of this.loose.filter((q) => q.broken).sort((a, b) => b.mass - a.mass)) { if (left-- <= 0) break; this.split(l); }
    while (this.rubble.length > limits.kept) { let n = 0; for (let i = 1; i < Math.min(400, this.rubble.length); i++) if (this.rubble[i].mass < this.rubble[n].mass * .5) n = i; const [l] = this.rubble.splice(n, 1); l.still = false; for (let i = 0; i < l.body.numColliders(); i++) this.wake(l.body.collider(i)); this.bury(l.body); this.onBody(l, false); }
  }

  /** everything as it was before anything fell, but standing block by block */
  reset(): void { for (const l of [...this.loose, ...this.rubble]) { this.bury(l.body); this.onBody(l, false); } this.loose.length = this.rubble.length = 0; this.on.clear(); this.of.clear(); for (const h of this.houses.values()) { h.rounds.length = h.going.length = 0; h.went = h.came; h.air.clear(); h.gone.set(h.what.solid.map((v) => v ? 0 : 1)); for (const c of h.solid) if (c && !c.isEnabled()) c.setEnabled(true); if (h.solid.some((c, i) => !c && h.what.solid[i])) h.made = 0; } }
  /** Gone at once, and taken out of the world four a tick: the engine walks through every solid of the city each time */
  private bury(b: RAPIER.RigidBody): void { b.setEnabled(false); this.dead.push(b); }
  private readonly dead: RAPIER.RigidBody[] = [];

  private stand(of: string, h: House): void {
    const { blocks, solid } = h.what; if (h.made < blocks.length) { let n = this.limits.solids; for (; h.made < blocks.length && n > 0; h.made++) { const i = h.made, b = blocks[i]; if (!solid[i] || h.solid[i] || h.gone[i]) continue; n--; h.solid[i] = this.phys.world.createCollider(RAPIER.ColliderDesc.cuboid(b.hx, b.hy, b.hz).setTranslation(b.x, b.y, b.z).setRotation(b.q).setCollisionGroups(0), h.body); } }
    // (one more than there are blocks: they are switched on)
    if (h.hit && h.made === blocks.length) { h.made++; for (const c of h.solid) c?.setCollisionGroups(groups(G_WORLD, 0xffff)); this.onOpen(of); }
  }
  /** room kept for the lump that is just leaving, while what lay on it wakes */ private spare = 0;
  private most(): number { return Math.max(4, Math.floor(this.limits.moving * this.share)); }
  /** lets a round go: a few lumps each tick, the lowest first, so that none falls on one that has not left yet */
  private let(of: string, h: House, dt: number): void {
    h.since += dt; const r = h.rounds[0], o = r?.after, wait = !!o && (o.h.went < o.n || o.h.going.length > 0 || o.h.air.size > 0 && o.h.since <= WAIT); for (const q of h.rounds) q.age += dt;
    if (!wait && !h.going.length && r && (r.blown || !h.air.size || r.age > WAIT)) {
      h.rounds.shift(); h.went++; h.since = 0; const ids = r.ids.filter((i) => !h.gone[i]); if (r.blown) { this.out(h, ids); this.onGone(of, ids, true); return; } if (!ids.length) return; h.air.clear();
      // as many lumps as there is room for: the more fall at once, the larger they are
      const over = this.loose.length + Math.min(ids.length, 60) - this.most(); if (over > 0) for (const l of this.loose.filter((q) => q.landed && speed(q) < 2).sort((a, b) => b.age - a.age).slice(0, over)) this.rest(l); const room = Math.max(1, this.most() - this.loose.length);
      let l: number[][] = []; for (const cut of [5, 8, 12, 18, 30, 60, 1e6]) { l = lumps(h, ids, cut); h.cut = cut; if (l.length <= room * .8) break; }
      // still too many: small things that hold on to nothing. The largest go as bodies, the rest is dust
      const mass = (q: number[]): number => q.reduce((a, i) => a + h.what.blocks[i].mass, 0); if (l.length > room) { l.sort((a, b) => mass(b) - mass(a)); const dust = l.splice(room).flat(); this.out(h, dust); this.onGone(of, dust, true); }
      const low = (q: number[]): number => Math.min(...q.map((i) => h.what.blocks[i].y - h.what.blocks[i].hy)); h.going = l.map((q) => [low(q), q] as const).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
    }
    for (let n = 0, blocks = 0; h.going.length && n < this.limits.go && blocks < this.limits.blocks && this.loose.length < this.most(); n++) { const ids = h.going.shift()!; blocks += ids.length; this.spare = 1; this.out(h, ids); this.spare = 0; this.onGone(of, ids, false); h.air.add(this.make(of, 'lump', ids.map((i) => ({ ...h.what.blocks[i], of: i })), ids[0], h.cut)); }
  }
  private out(h: House, ids: readonly number[]): void { for (const i of ids) { h.gone[i] = 1; const c = h.solid[i]; if (c) { this.wake(c); c.setEnabled(false); } } }

  /** a loose body from boxes in the world, or, with `like`, from boxes in that body's axes: then it moves on as that one did */
  private make(of: string, stage: Stage, parts: Part[], seed: number, cut: number, like?: Loose): Loose {
    let x = 0, y = 0, z = 0, mass = 0; for (const p of parts) { x += p.x * p.mass; y += p.y * p.mass; z += p.z * p.mass; mass += p.mass; } x /= mass; y /= mass; z /= mass; const w = this.phys.world, a = seed * 7919 % 200 / 100 - 1, b = seed * 104729 % 200 / 100 - 1, d = RAPIER.RigidBodyDesc.dynamic().setCanSleep(false).setLinearDamping(.05).setAngularDamping(.4).setGravityScale(PULL);
    if (like) { const q = like.body.rotation(), t = like.body.translation(), at = turn(q, x, y, z), v = like.body.linvel(), s = like.body.angvel(); d.setTranslation(t.x + at.x, t.y + at.y, t.z + at.z).setRotation(q).setLinvel(v.x * .5 + a * .6, Math.min(0, v.y), v.z * .5 + b * .6).setAngvel({ x: s.x + a * .5, y: s.y, z: s.z + b * .5 }); }
    else d.setTranslation(x, y, z).setAngvel({ x: a * .12, y: 0, z: b * .12 });
    const own = parts.map((p) => ({ ...p, x: p.x - x, y: p.y - y, z: p.z - z })), body = w.createRigidBody(d); if (own.some((p) => Math.min(p.hx, p.hy, p.hz) < .2)) body.setSoftCcdPrediction(1);
    for (const p of joined(own)) w.createCollider(RAPIER.ColliderDesc.cuboid(Math.max(.04, p.hx - .05), Math.max(.04, p.hy - .04), Math.max(.04, p.hz - .05)).setTranslation(p.x, p.y, p.z).setRotation(p.q).setMass(Math.max(.05, p.mass)).setFriction(.7).setRestitution(.02).setCollisionGroups(DEBRIS), body);
    const v = body.linvel(), l: Loose = { id: this.count++, of, stage, body, parts: own, mass, age: 0, quiet: 0, vx: v.x, vy: v.y, vz: v.z, landed: !!like, broken: false, still: false, cut }; this.loose.push(l); this.of.set(body.handle, l); this.onBody(l, true); return l;
  }
  /** What lands hard. Rooms are mostly air: the lowest layer goes flat and the rest falls on, which is how a house comes down storey by
   *  storey. What is solid (a column, a slab) breaks: a lump into smaller ones, then into its blocks, and a block into two bits */
  private split(l: Loose): void {
    // (first of all what lies on it, because that takes room too)
    for (let i = 0; i < l.body.numColliders(); i++) this.wake(l.body.collider(i)); const room = this.most() - this.loose.length + 1, { parts } = l, [one] = parts;
    if (parts.length === 1 && dense(one) > HOLLOW) {
      const h = [one.hx, one.hy, one.hz], a = h.indexOf(Math.max(...h)); if (h[a] <= .8 || room < 2) { l.broken = false; l.stage = 'bit'; return; } const half = h.map((v, k) => k === a ? v / 2 : v), off = h.map((v, k) => k === a ? v / 2 : 0);
      this.swap(l, [-1, 1].map((s) => { const at = turn(one.q, s * off[0], s * off[1], s * off[2]); return ['bit', [{ ...one, x: one.x + at.x, y: one.y + at.y, z: one.z + at.z, hx: half[0], hy: half[1], hz: half[2], mass: one.mass / 2 }], l.cut]; })); return;
    }
    // which way is up, in the lump's own axes, and how low each block reaches
    const r = l.body.rotation(), up = turn({ x: -r.x, y: -r.y, z: -r.z, w: r.w }, 0, 1, 0), foot = parts.map((p) => { const e = reach(p); return p.x * up.x + p.y * up.y + p.z * up.z - e.x * Math.abs(up.x) - e.y * Math.abs(up.y) - e.z * Math.abs(up.z); }), low = Math.min(...foot);
    const under = parts.map((p, i) => dense(p) <= HOLLOW && foot[i] < low + 1), flat = parts.filter((_, i) => under[i]), rest = parts.filter((_, i) => !under[i]), out: [Stage, Part[], number][] = flat.length ? [['heap', [squash(flat, up)], l.cut]] : [];
    let best = rest.length ? [rest] : [], cut = l.cut;
    for (const c of [l.cut / 2, l.cut]) { const m = new Map<string, Part[]>(); for (const p of rest) { const k = [p.x, p.y, p.z].map((v) => Math.floor(v / c)).join(); (m.get(k) ?? m.set(k, []).get(k)!).push(p); } const q = c < 3 ? rest.map((p) => [p]) : [...m.values()]; if (q.length > 1 && q.length + out.length <= room) { best = q; cut = c; break; } }
    // no room for a body more, or a lump of solids that would not come apart: all of it flat
    if (best.length + out.length > room || (!flat.length && best.length === 1)) { this.swap(l, [['heap', [squash(parts, up)], l.cut]]); return; }
    this.swap(l, [...out, ...best.map((q): [Stage, Part[], number] => ['lump', q, cut])]);
  }
  /** Is there something loose on it (1), or under it (-1)? Rooms that were torn loose hold nothing up any more, so they do not come to rest
   *  whole with something on them. And nothing comes to rest on what may still slide away: a heap goes still from below */
  private touches(l: Loose, side: 1 | -1): boolean { let yes = false; for (let i = 0; i < l.body.numColliders() && !yes; i++) { const c = l.body.collider(i), y = c.translation().y; this.phys.world.contactPairsWith(c, (o) => { const b = o.parent(); if (b && b.handle !== l.body.handle && b.isDynamic() && (o.translation().y - y) * side > 0) yes = true; }); } return yes; }
  /** what lies still on this, and on that in turn, has to fall again when it goes. Where no more may move, it goes as dust */
  private wake(c: RAPIER.Collider): void {
    // (what lay on it a moment ago is loose still, and not at rest any more: without this it would come to rest in the air, in this very tick)
    if (this.loose.length) this.phys.world.contactPairsWith(c, (o) => { const b = o.parent(), l = b && this.of.get(b.handle); if (l) l.quiet = 0; });
    const on = this.on.get(c.handle); if (!on) return; this.on.delete(c.handle);
    for (const l of on) { if (!l.still) continue; l.still = false; this.rubble.splice(this.rubble.indexOf(l), 1); for (let i = 0; i < l.body.numColliders(); i++) this.wake(l.body.collider(i));
      if (this.loose.length + this.spare >= this.most()) { this.onBody(l, false); this.bury(l.body); continue; } l.quiet = l.age = 0; l.vx = l.vy = l.vz = 0; l.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); for (let i = 0; i < l.body.numColliders(); i++) l.body.collider(i).setCollisionGroups(DEBRIS); this.loose.push(l); this.of.set(l.body.handle, l); }
  }
  private swap(l: Loose, out: [Stage, Part[], number][]): void { this.drop(l); out.forEach(([stage, p, cut], n) => this.make(l.of, stage, p, p[0].of + n * 31 + l.id, cut, l)); this.bury(l.body); }
  /** It comes to rest, if something fixed carries it: what does is noted, so that it falls again when that goes. False: nothing does */
  private rest(l: Loose): boolean {
    const n = this.loose.indexOf(l), under: number[] = [], beside: number[] = []; if (n < 0) return false;
    for (let i = 0; i < l.body.numColliders(); i++) { const c = l.body.collider(i), low = foot(c); this.phys.world.contactPairsWith(c, (o) => { const b = o.parent(); if (b && (b.handle === l.body.handle || b.isDynamic())) return; let up = 0, near = false; this.phys.world.contactPair(c, o, (m) => { if (m.numContacts()) { near = true; up = Math.max(up, Math.abs(m.normal().y)); } }); if (near) (up > .3 && foot(o) < low + .05 ? under : beside).push(o.handle); }); }
    // (nothing under it, but held between walls: those carry it)
    const on = under.length ? under : beside; if (!on.length) return false; for (const h of on) (this.on.get(h) ?? this.on.set(h, []).get(h)!).push(l);
    this.loose.splice(n, 1); this.houses.get(l.of)?.air.delete(l); l.still = true; l.body.setBodyType(RAPIER.RigidBodyType.Fixed, false); for (let c = 0; c < l.body.numColliders(); c++) l.body.collider(c).setCollisionGroups(groups(G_WORLD, 0xffff)); this.rubble.push(l); this.of.delete(l.body.handle); return true;
  }
  private drop(l: Loose): void { this.of.delete(l.body.handle); const n = this.loose.indexOf(l); if (n >= 0) this.loose.splice(n, 1); this.houses.get(l.of)?.air.delete(l); this.onBody(l, false); }
}

/** lighter than this (t/m3) and it is rooms, not a solid; and what rubble weighs */
const HOLLOW = 1.2, RUBBLE = 1.5;
const dense = (p: Part): number => p.mass / (8 * p.hx * p.hy * p.hz);
/** these, crushed: as wide as they were, lying where their underside was, and as high as their weight makes a heap of rubble */
function squash(parts: readonly Part[], up: { x: number; y: number; z: number }): Part {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; let mass = 0;
  for (const p of parts) { const e = reach(p), r = [e.x, e.y, e.z]; mass += p.mass; [p.x, p.y, p.z].forEach((v, a) => { lo[a] = Math.min(lo[a], v - r[a]); hi[a] = Math.max(hi[a], v + r[a]); }); }
  const u = [up.x, up.y, up.z], size = u.map(Math.abs), a = size.indexOf(Math.max(...size)), at = lo.map((v, k) => (v + hi[k]) / 2), h = lo.map((v, k) => (hi[k] - v) / 2);
  const thin = Math.min(h[a], Math.max(.15, mass / RUBBLE / (4 * h[(a + 1) % 3] * h[(a + 2) % 3]) / 2)); at[a] = u[a] > 0 ? lo[a] + thin : hi[a] - thin; h[a] = thin;
  return { x: at[0], y: at[1], z: at[2], hx: h[0], hy: h[1], hz: h[2], q: { x: 0, y: 0, z: 0, w: 1 }, mass, of: parts[0].of };
}
/** how low a solid reaches */
const foot = (c: RAPIER.Collider): number => { const s = c.shape; return s instanceof RAPIER.Cuboid ? c.translation().y - reach({ x: 0, y: 0, z: 0, hx: s.halfExtents.x, hy: s.halfExtents.y, hz: s.halfExtents.z, q: c.rotation(), mass: 0 }).y : -Infinity; };
const speed = (l: Loose): number => Math.hypot(l.vx, l.vy, l.vz);
/** the blocks of a round that hold together, in lumps of about `cut` metres each way */
function lumps(h: House, ids: readonly number[], cut: number): number[][] {
  const { blocks } = h.what, is = new Set(ids), seen = new Set<number>(), out: number[][] = [], key = (i: number): string => `${Math.floor(blocks[i].x / cut)},${Math.floor(blocks[i].y / cut)},${Math.floor(blocks[i].z / cut)}`;
  for (const i of ids) { if (seen.has(i)) continue; seen.add(i); const l = [i], k = key(i); for (const a of l) for (const q of h.next.get(a) ?? []) if (is.has(q) && !seen.has(q) && key(q) === k) { seen.add(q); l.push(q); } out.push(l); } return out;
}
/** the block a point is in, or the nearest one within 2 m; -1: none */
export function blockIn({ blocks, solid }: Stood, at: { x: number; y: number; z: number }): number {
  let best = -1, near = 2; blocks.forEach((b, i) => { if (!solid[i] || Math.abs(b.x - at.x) > 60 || Math.abs(b.z - at.z) > 60) return; const k = turn({ x: -b.q.x, y: -b.q.y, z: -b.q.z, w: b.q.w }, at.x - b.x, at.y - b.y, at.z - b.z), d = Math.hypot(Math.max(Math.abs(k.x) - b.hx, 0), Math.max(Math.abs(k.y) - b.hy, 0), Math.max(Math.abs(k.z) - b.hz, 0)); if (d < near) { near = d; best = i; } }); return best;
}
export { turn as turned };
function turn(q: Quat, x: number, y: number, z: number): { x: number; y: number; z: number } { const a = 2 * (q.y * z - q.z * y), b = 2 * (q.z * x - q.x * z), c = 2 * (q.x * y - q.y * x); return { x: x + q.w * a + q.y * c - q.z * b, y: y + q.w * b + q.z * a - q.x * c, z: z + q.w * c + q.x * b - q.y * a }; }
/** half of how far a box goes along x, y and z */
const reach = (p: Block): { x: number; y: number; z: number } => { const a = turn(p.q, p.hx, 0, 0), b = turn(p.q, 0, p.hy, 0), c = turn(p.q, 0, 0, p.hz); return { x: Math.abs(a.x) + Math.abs(b.x) + Math.abs(c.x), y: Math.abs(a.y) + Math.abs(b.y) + Math.abs(c.y), z: Math.abs(a.z) + Math.abs(b.z) + Math.abs(c.z) }; };
/** boxes of the same turn that fit end to end, as one: a lump needs few colliders */
function joined(parts: readonly Part[]): Part[] {
  const by = new Map<string, Part[]>(); for (const p of parts) { const k = [p.q.x, p.q.y, p.q.z, p.q.w].map((v) => v.toFixed(3)).join(); (by.get(k) ?? by.set(k, []).get(k)!).push(p); } const near = (a: number, b: number): boolean => Math.abs(a - b) < .02, out: Part[] = [];
  for (const same of by.values()) { const q = same[0].q, back = { x: -q.x, y: -q.y, z: -q.z, w: q.w }; let l = same.map((p) => ({ ...p, ...turn(back, p.x, p.y, p.z) }));
    for (const [a, b, c] of [['y', 'x', 'z'], ['x', 'y', 'z'], ['z', 'x', 'y']] as const) { const [ha, hb, hc] = [`h${a}`, `h${b}`, `h${c}`] as ['hx' | 'hy' | 'hz', 'hx' | 'hy' | 'hz', 'hx' | 'hy' | 'hz'], r = (v: number): number => Math.round(v * 50); l.sort((p, s) => r(p[b]) - r(s[b]) || r(p[c]) - r(s[c]) || p[a] - s[a]); const next: Part[] = [];
      for (const p of l) { const s = next[next.length - 1]; if (s && near(s[b], p[b]) && near(s[c], p[c]) && near(s[hb], p[hb]) && near(s[hc], p[hc]) && near(s[a] + s[ha], p[a] - p[ha])) { const from = s[a] - s[ha], to = p[a] + p[ha]; s[a] = (from + to) / 2; s[ha] = (to - from) / 2; s.mass += p.mass; } else next.push(p); } l = next; }
    for (const p of l) out.push({ ...p, ...turn(q, p.x, p.y, p.z) }); }
  return out;
}

/** a building of measured pieces, and one made by rule, as blocks that can fall */
export function fromMeasured(d: Measured): Stood {
  const blocks = Array.from({ length: d.nb }, (_, i): Block => { const v = (a: Measured['pos'], c: number): number => a[c] ?? 0, R = d.rot, r = (a: number, b: number): number => R[9 * i + 3 * a + b] ?? 0; return { x: v(d.pos, 3 * i), y: v(d.pos, 3 * i + 1), z: v(d.pos, 3 * i + 2), hx: v(d.half, 3 * i), hy: v(d.half, 3 * i + 1), hz: v(d.half, 3 * i + 2), q: quat(r), mass: Math.max(.05, (d.dead[i] ?? 0) / 9.81) }; });
  return { blocks, joins: d.ja.flatMap((a, j): [number, number][] => a >= 0 && !d.lean[j] ? [[a, d.jb[j]]] : []), solid: Uint8Array.from(d.held, (v) => v ? 0 : 1) };
}
export function fromGraph(g: Graph): Stood {
  const joins: [number, number][] = []; g.pieces.forEach((p, i) => { for (const q of [...p.on, ...p.side]) if (q >= 0) joins.push([i, q]); });
  return { blocks: g.pieces.map((p) => { const a = p.yaw / 2, b = p.tilt / 2; return { x: p.x, y: p.y, z: p.z, hx: p.hx, hy: p.hy, hz: p.hz, q: { x: Math.sin(a) * Math.sin(b), y: Math.sin(a) * Math.cos(b), z: Math.cos(a) * Math.sin(b), w: Math.cos(a) * Math.cos(b) }, mass: Math.max(.05, p.dead) }; }), joins, solid: Uint8Array.from(g.pieces, (p) => p.kind === 'rock' ? 0 : 1) };
}
/** a turn from a matrix with the box's axes in its columns; one that also mirrors has its third axis turned back, which a box does not show */
function quat(m: (a: number, b: number) => number): Quat {
  const det = m(0, 0) * (m(1, 1) * m(2, 2) - m(1, 2) * m(2, 1)) - m(0, 1) * (m(1, 0) * m(2, 2) - m(1, 2) * m(2, 0)) + m(0, 2) * (m(1, 0) * m(2, 1) - m(1, 1) * m(2, 0)), f = det < 0 ? -1 : 1, r = (a: number, b: number): number => m(a, b) * (b === 2 ? f : 1), t = r(0, 0) + r(1, 1) + r(2, 2);
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; return { w: s / 4, x: (r(2, 1) - r(1, 2)) / s, y: (r(0, 2) - r(2, 0)) / s, z: (r(1, 0) - r(0, 1)) / s }; }
  if (r(0, 0) > r(1, 1) && r(0, 0) > r(2, 2)) { const s = Math.sqrt(1 + r(0, 0) - r(1, 1) - r(2, 2)) * 2; return { w: (r(2, 1) - r(1, 2)) / s, x: s / 4, y: (r(0, 1) + r(1, 0)) / s, z: (r(0, 2) + r(2, 0)) / s }; }
  if (r(1, 1) > r(2, 2)) { const s = Math.sqrt(1 + r(1, 1) - r(0, 0) - r(2, 2)) * 2; return { w: (r(0, 2) - r(2, 0)) / s, x: (r(0, 1) + r(1, 0)) / s, y: s / 4, z: (r(1, 2) + r(2, 1)) / s }; }
  const s = Math.sqrt(1 + r(2, 2) - r(0, 0) - r(1, 1)) * 2; return { w: (r(1, 0) - r(0, 1)) / s, x: (r(0, 2) + r(2, 0)) / s, y: (r(1, 2) + r(2, 1)) / s, z: s / 4 };
}
