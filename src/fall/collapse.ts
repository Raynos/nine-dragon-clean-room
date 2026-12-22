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
import { atMouth, free, passage, steps, surface, top, type Mound, type Step } from './mound';

export interface Limits { /** loose bodies at one time */ moving: number; /** rubble that stays */ kept: number; /** let go in one tick */ go: number; /** lumps broken in one tick */ breaks: number; /** blocks of a building that go in one tick: a lump more is always let go */ blocks: number; /** solids made in one tick for a building that may be hit */ solids: number; /** houses beside the one that was hit that may come down with it: the same everywhere, because what falls is story */ extra: number }
export const LIMITS: Record<'laptop' | 'phone', Limits> = { laptop: { moving: 300, kept: 1500, go: 40, breaks: 12, blocks: 200, solids: 500, extra: 3 }, phone: { moving: 60, kept: 300, go: 12, breaks: 4, blocks: 80, solids: 150, extra: 3 } };
/** a landing that takes this much speed away in one tick breaks a lump (m/s); still is slower than this, for this long (s); nothing is loose for longer than OLD; a round waits for the last one to land for WAIT at most. A blow that takes more than HEARD is heard */
const HARD = 5, HEARD = 2, STILL = { speed: .35, turn: .35, for: .5 }, OLD = 12, WAIT = .5, /** m/s in one tick that need no reason */ KICK = .5, /** nothing in a fall is thrown up faster (m/s): that is half a metre */ UP = 3, /** how far from its house a loose piece gets (m) */ OUT = 20;
/** houses fall as heavy things do, not at the pull that makes the hero nimble (physics.ts: 30) */
const PULL = 9.81 / 30, DEBRIS = groups(G_DEBRIS, G_WORLD | G_PLATFORM | G_DEBRIS | G_PLAYER | G_ENEMY);

/** a box: its middle, half sizes, turn, and tonnes */
export interface Block { x: number; y: number; z: number; hx: number; hy: number; hz: number; q: Quat; mass: number }
export interface Part extends Block { /** the block of the building that it is, or is a bit of */ of: number }
/** a building that can come down: its blocks, and which of them hold together. `solid`: false for the ground it stands on */
export interface Stood { blocks: Block[]; joins: [number, number][]; solid: Uint8Array; /** how far its rubble may get: planes [x, z, d], and a place is inside where x*X + z*Z <= d. Beyond lies what must not be hit */ yard?: readonly (readonly [number, number, number])[]; /** the one heap that is left when all of it is down */ mound?: Mound; /** where people shelter while the rest comes down: a box, and the blocks that make the room. As long as all of those stand, no rubble is laid through it */ rooms?: readonly { b: Step; by: readonly number[] }[] }
export type Stage = 'lump' | 'bit' | 'heap';
export interface Loose { readonly id: number; readonly of: string; stage: Stage; body: RAPIER.RigidBody; /** in the body's own axes */ parts: Part[]; mass: number; age: number; quiet: number; /** its speed a tick ago, and where it was */ vx: number; vy: number; vz: number; at: { x: number; y: number; z: number }; landed: boolean; /** hit hard: it breaks when its turn comes */ broken: boolean; /** at rest: part of the ground now */ still: boolean; /** how large its lumps were cut (m) */ cut: number; /** its share of the heap: cells and metres */ heap?: [string, number][] }

interface House { what: Stood; body: RAPIER.RigidBody; solid: (RAPIER.Collider | null)[]; /** how many solids are made so far */ made: number; /** hit: it stands block by block now */ hit: boolean; /** lower than this and it has left the world */ low: number; /** its outline: x, x, z, z, and its top */ box: number[]; gone: Uint8Array; rounds: { ids: number[]; blown: boolean; age: number; /** not before that many rounds of another house have come down */ after?: { h: House; n: number } }[]; /** rounds it was told of, rounds let go, and how long ago the last was (s) */ came: number; went: number; since: number; /** of the round being let go: blocks still to go, lowest first */ going: number[][]; cut: number; next: Map<number, number[]>; air: Set<Loose>; /** the heap that stays: how far it has grown, 0 to 1, and its solid */ grown: number; mound?: RAPIER.RigidBody; /** pieces to be let down onto it, not done yet */ owed: number }

export class Collapse {
  readonly loose: Loose[] = []; readonly rubble: Loose[] = []; /** what came to rest on each solid, and what is loose, by its body */ private readonly on = new Map<number, Loose[]>(); private readonly of = new Map<number, Loose>();
  /** this piece can be seen, and has to make way: it goes into the heap, or goes at once. Whoever draws it hides that in dust */ onClear: (l: Loose) => void = () => {};
  /** a body comes, or goes */ onBody: (l: Loose, here: boolean) => void = () => {}; /** what lay still is carried on: down on to the heap, or to its place in it */ onMove: (l: Loose) => void = () => {};
  /** these blocks no longer stand; `blown`: by the blast itself, so they are dust and no bodies */ onGone: (of: string, ids: readonly number[], blown: boolean) => void = () => {};
  /** something loose has hit something: where, how heavy (kg), and how much speed that took from it (m/s) */ onLand: (at: { x: number; y: number; z: number }, kg: number, speed: number) => void = () => {};
  /** a building now stands block by block, and its plain solids may go */ onOpen: (of: string) => void = () => {};
  /** the heap that stays grows out of the rubble: 0 to 1, and at 1 it is solid */ onMound: (of: string, grown: number, mound: Mound, way: readonly Step[]) => void = () => {};
  /** how much of the most that may move is allowed now: less when pictures come late */ share = 1;
  private readonly houses = new Map<string, House>(); private count = 0;
  constructor(readonly phys: Physics, readonly limits: Limits = LIMITS.laptop) {}

  /** This building may be hit: its blocks are made solid beforehand, some each tick, and touch nothing yet. (The start hall's 3,541: 8 ticks of 3 ms, and 4 ms at the hit) */
  ready(of: string, what: Stood): void {
    if (this.houses.has(of)) return; const next = new Map<number, number[]>(); for (const [a, b] of what.joins) { (next.get(a) ?? next.set(a, []).get(a)!).push(b); (next.get(b) ?? next.set(b, []).get(b)!).push(a); }
    this.houses.set(of, { what, body: this.phys.world.createRigidBody(RAPIER.RigidBodyDesc.fixed()), solid: new Array<RAPIER.Collider | null>(what.blocks.length).fill(null), made: 0, hit: false, low: Math.min(...what.blocks.map((b) => b.y - b.hy)) - 60, box: outline(what), gone: Uint8Array.from(what.solid, (v) => v ? 0 : 1), rounds: [], came: 0, went: 0, since: 0, going: [], cut: 0, next, air: new Set(), grown: 0, owed: 0 });
  }
  /** it is hit: from the next tick on it stands block by block, or as soon as those are made */
  open(of: string, what: Stood): void { this.ready(of, what); const h = this.houses.get(of)!; this.fence(h); h.hit = true; }
  /** Round its yard stands a wall that only rubble feels: nobody walks into it, hooks on to it or sees it */
  private fence(h: House): void { if (h.hit) return; const [x0, x1, z0, z1, high] = h.box, low = h.low + 60; for (const [a, b, d] of h.what.yard ?? []) { const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, k = d + 2 - a * mx - b * mz, t = Math.atan2(a, b) / 2, tall = (high - low) / 2 + 20, c = this.phys.world.createCollider(RAPIER.ColliderDesc.cuboid(80, tall, 2).setTranslation(mx + a * k, (high + low) / 2, mz + b * k).setRotation({ x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }).setFriction(.2).setCollisionGroups(groups(G_DEBRIS, G_DEBRIS)), h.body); this.fences.add(c.handle); } }
  private readonly fences = new Set<number>();
  opened(of: string): boolean { const h = this.houses.get(of); return !!h && h.hit && h.made > h.what.blocks.length; }
  /** these go in the next round. `blown`: by the blast itself. `by`: rubble of that house did it, and has to have landed first */
  fall(of: string, ids: readonly number[], blown = false, by?: string): void { const h = this.houses.get(of), o = by === undefined || by === of ? undefined : this.houses.get(by); if (!h) return; h.came++; h.rounds.push({ ids: [...ids], blown, age: 0, ...(o ? { after: { h: o, n: o.came } } : {}) }); }
  /** something new gives way there: what is on its way down waits for nothing any more, or the last blow would come only after the whole tail of the one before */
  hurry(of: string): void { for (const r of this.houses.get(of)?.rounds ?? []) if (!r.after) r.age = WAIT + 1; }
  /** a building that may be hit; whether one of its blocks no longer stands; all that do not, or are about to go; and how low it is before something of it has left the world */
  what(of: string): Stood | undefined { return this.houses.get(of)?.what; }
  lost(of: string, block: number): boolean { return !!this.houses.get(of)?.gone[block]; }
  /** What still stands of it and reaches more than `by` (m) over its heap. After its last fall that has to be nothing: a wall left standing is no loose piece, so nobody
   *  who only looks at the rubble sees it */
  above(of: string, by = 1): number[] { const h = this.houses.get(of); if (!h) return []; const { blocks, solid, mound } = h.what, off = this.gone(of); return blocks.flatMap((b, i) => { if (off[i] || !solid[i]) return []; const { x, y, z, w } = b.q, up = 2 * Math.abs(x * y + w * z) * b.hx + Math.abs(1 - 2 * (x * x + z * z)) * b.hy + 2 * Math.abs(y * z - w * x) * b.hz; return b.y + up > ((mound && top(mound, b.x, b.z)) ?? mound?.base ?? 0) + by ? [i] : []; }); }
  gone(of: string): Uint8Array { const h = this.houses.get(of); if (!h) return new Uint8Array(0); const out = h.gone.map((v, i) => v && h.what.solid[i] ? 1 : 0); for (const l of [...h.going, ...h.rounds.map((r) => r.ids)]) for (const i of l) out[i] = 1; return out; }
  low(of: string): number { return this.houses.get(of)?.low ?? -Infinity; }
  /** it stands without these, as it was left in a save: nothing falls now, and their rubble has been cleared away */
  without(of: string, ids: readonly number[]): void { const h = this.houses.get(of); if (!h) return; this.fence(h); h.hit = true; for (const i of ids) { h.gone[i] = 1; h.solid[i]?.setEnabled(false); } this.onGone(of, ids, false); const m = h.what.mound; let all = 0; h.what.solid.forEach((v) => { all += v; }); if (m && ids.length >= all * DOWN) { h.grown = 1; const way = [...steps(m), ...passage(m)]; this.solidify(h, m, way); this.onMound(of, 1, m, way); } }
  /** is anything still on its way? */
  get busy(): boolean { if (this.loose.length || this.sinking.size || this.left > 0) return true; for (const h of this.houses.values()) if (h.rounds.length || h.going.length || h.grown > 0 && h.grown < 1) return true; return false; }

  /** once a tick, before the physics steps */
  tick(dt: number): void {
    for (const [of, h] of this.houses) { this.stand(of, h); if (this.opened(of)) this.let(of, h, dt); if (h.what.mound && h.grown < 1) this.grow(of, h, h.what.mound, dt); if (h.grown && !h.rounds.length && !h.going.length) this.lower(of, h, dt); }
    this.sink(dt); this.sweep(); for (const b of this.dead.splice(0, 4)) this.phys.world.removeRigidBody(b); if (!this.loose.length) return; const { limits } = this;
    this.tame(dt);
    for (const l of [...this.loose]) {
      if (this.intrudes(l)) continue; const v = l.body.linvel(), a = l.body.angvel(), lost = Math.hypot(v.x - l.vx, v.y - l.vy, v.z - l.vz); l.age += dt; if (lost > HEARD && l.age > .05) this.onLand(l.body.translation(), l.mass * 1000, lost); if (lost > HARD && l.age > .05) { l.landed = true; if (l.stage === 'lump') l.broken = true; }
      l.vx = v.x; l.vy = v.y; l.vz = v.z; l.quiet = Math.hypot(v.x, v.y, v.z) < STILL.speed && Math.hypot(a.x, a.y, a.z) < STILL.turn ? l.quiet + dt : 0; if (l.quiet > .1) l.landed = true;
      if (l.landed) this.houses.get(l.of)?.air.delete(l); if (l.body.translation().y < this.floor(l.of)) { this.drop(l); this.bury(l.body); } else if (!l.broken && l.stage === 'lump' && l.quiet > STILL.for && airy(l)) l.broken = true; else if (!l.broken && l.age > OLD && l.parts.length > 1 && wide(l.parts)) this.flatten(l); else if (!l.broken && l.age > OLD && (this.rest(l) || this.lay(l))) continue; else if (l.age > 2 * OLD) { this.drop(l); this.bury(l.body); } else if (!l.broken && l.quiet > STILL.for && !this.touches(l, -1)) { if (l.stage === 'lump' && l.parts.some((p) => dense(p) <= HOLLOW) && this.touches(l, 1)) l.broken = true; else this.rest(l); }
    }
    let left = limits.breaks; for (const l of this.loose.filter((q) => q.broken).sort((a, b) => b.mass - a.mass)) { if (left-- <= 0) break; this.split(l); }
    while (this.rubble.length > limits.kept) { let n = 0; for (let i = 1; i < Math.min(400, this.rubble.length); i++) if (this.rubble[i].mass < this.rubble[n].mass * .5) n = i; const [l] = this.rubble.splice(n, 1); l.still = false; this.unpile(l); for (let i = 0; i < l.body.numColliders(); i++) this.wake(l.body.collider(i)); this.bury(l.body); this.onBody(l, false); }
  }

  /** everything as it was before anything fell, but standing block by block */
  reset(): void { for (const l of [...this.loose, ...this.rubble]) { this.bury(l.body); this.onBody(l, false); } this.loose.length = this.rubble.length = 0; this.heap.clear(); this.sinking.clear(); this.lying.clear(); this.on.clear(); this.of.clear(); for (const h of this.houses.values()) { h.rounds.length = h.going.length = 0; h.went = h.came; h.air.clear(); h.grown = h.owed = 0; if (h.mound) { this.bury(h.mound); h.mound = undefined; } h.gone.set(h.what.solid.map((v) => v ? 0 : 1)); for (const c of h.solid) if (c && !c.isEnabled()) c.setEnabled(true); if (h.solid.some((c, i) => !c && h.what.solid[i])) h.made = 0; } }
  /** Where bodies are wedged into each other the engine throws them apart, by up to 200 m/s in a tick. Nothing here gets faster than its fall makes it, or than what runs into it, nor further from its house than OUT:
   *  what was thrown is put back to where it could have been. The page draws and hurts after this, so nobody ever sees it */
  private tame(dt: number): void {
    const back: [Loose, number, At, At][] = []; for (const l of this.loose) {
      const v = l.body.linvel(), t = l.body.translation(), s = Math.hypot(v.x, v.y, v.z), h = this.houses.get(l.of), was = speed(l) + 9.81 * dt; let most = s; if (s > was + KICK) { most = was; for (let i = 0; i < l.body.numColliders(); i++) this.phys.world.contactPairsWith(l.body.collider(i), (o) => { const b = o.parent(), q = b && b.handle !== l.body.handle ? this.of.get(b.handle) : undefined; if (q) most = Math.max(most, speed(q)); }); most += KICK; } if (h) most = Math.min(most, Math.sqrt(2 * 9.81 * Math.max(0, h.box[4] - t.y)) + 2);
      const far = Math.hypot(t.x - l.at.x, t.y - l.at.y, t.z - l.at.z), k = Math.min(1, most / Math.max(s, 1e-6)), to = { ...t }, w = { x: v.x * k, y: v.y * k, z: v.z * k }; let held = k < 1; if (w.y > UP) { w.y = UP; held = true; } if (far > (most + 1) * dt * 1.5) { const q = most * dt / far; to.x = l.at.x + (t.x - l.at.x) * q; to.y = l.at.y + (t.y - l.at.y) * q; to.z = l.at.z + (t.z - l.at.z) * q; held = true; } if (to.y > l.at.y + UP * dt * 1.5) { to.y = l.at.y + UP * dt; held = true; }
      if (h) { const x = Math.max(h.box[0] - OUT, Math.min(h.box[1] + OUT, to.x)), z = Math.max(h.box[2] - OUT, Math.min(h.box[3] + OUT, to.z)); if (x !== to.x) { to.x = x; w.x = 0; held = true; } if (z !== to.z) { to.z = z; w.z = 0; held = true; }
        // the edge of its yard: whatever comes there stays inside it
        for (const [a, b, d] of h.what.yard ?? []) { const o = a * to.x + b * to.z - d; if (o <= 0) continue; to.x -= a * o; to.z -= b * o; const f = Math.max(0, a * w.x + b * w.z); w.x -= a * f; w.z -= b * f; held = true; } } if (held) back.push([l, k, to, w]); else l.at = { ...t };
    }
    for (const [l, k, to, w] of back) { const a = l.body.angvel(); l.body.setTranslation(to, true); l.body.setLinvel(w, true); l.body.setAngvel({ x: a.x * k, y: a.y * k, z: a.z * k }, true); l.at = to; }
  }
  /** What has landed wedges itself against its neighbours and would jostle on high up until OLD, and then all of it drop at once: while the heap rises it is let down one by one, the lowest first */
  private lower(of: string, h: House, dt: number): void {
    h.owed = Math.min(4, h.owed + this.limits.moving * dt / GROWS); if (h.owed < 1) return; const l = this.loose.filter((q) => q.of === of && q.landed && !q.broken && q.age > SOON).map((q) => [this.bottom(q), q] as const).sort((a, b) => a[0] - b[0]);
    for (; h.owed >= 1; h.owed--) { const q = l.shift(); if (!q) return; if (!this.lay(q[1])) { this.drop(q[1]); this.bury(q[1].body); } }
  }
  /** Nearly all of it is down: the heap that stays rises through the rubble, under the dust. When it is there, what lies inside it goes, and what sticks out sinks in until only its top shows */
  private grow(of: string, h: House, m: Mound, dt: number): void {
    if (h.rounds.length || h.going.length || !h.went) return; if (!h.grown) { let all = 0, gone = 0; h.what.solid.forEach((v, i) => { if (v) { all++; gone += h.gone[i]; } }); if (gone < all * DOWN) return; } const way = [...steps(m), ...passage(m)]; h.grown = Math.min(1, h.grown + dt / GROWS); this.onMound(of, h.grown, m, way); if (h.grown < 1) return;
    this.solidify(h, m, way); for (const l of this.rubble.filter((q) => q.of === of)) this.fit(l, m);
  }
  /** what lies inside the heap goes, and what sticks out sinks in, or goes as well where the heap is too thin to hide it. Outside the heap nothing stays: what lay there would not be the same everywhere */
  private fit(l: Loose, m: Mound): void {
    const t = l.body.translation(), y = top(m, t.x, t.z) ?? Infinity; let high = -Infinity; for (const p of l.parts) { const at = turn(l.body.rotation(), p.x, p.y, p.z); high = Math.max(high, t.y + at.y + reach({ ...p, q: mul(l.body.rotation(), p.q) }).y); }
    this.unpile(l); let wide = 0; for (const p of l.parts) wide = Math.max(wide, Math.hypot(p.x, p.z) + Math.min(2, Math.hypot(p.hx, p.hz))); const deep = this.bottom(l) - Math.max(0, high - y - SHOWS) < m.base - 1; if (high < y || deep || atMouth(m, t.x, t.z, wide)) { if (high >= y || y === Infinity) this.onClear(l); this.rubble.splice(this.rubble.indexOf(l), 1); l.still = false; this.onBody(l, false); this.bury(l.body); return; } this.lying.add(l.body.handle); const bars = this.bars(l, m, Math.max(0, high - y - SHOWS)); if (!bars && high <= y + SHOWS + .05) return;
    for (let i = 0; i < l.body.numColliders(); i++) l.body.collider(i).setCollisionGroups(0); // (what would bar his way goes right in, and is gone when it is under)
    if (bars) this.onClear(l); const drop = high - y - (bars ? -.05 : SHOWS), a = { ...l.body.rotation() }; this.sinking.set(l, { from: { ...t }, to: { x: t.x, y: t.y - drop, z: t.z }, a, b: a, t: 0, for: Math.max(.5, drop / 1.5) });
  }
  /** does it stand in his way over the heap, once it has sunk so much? */
  private bars(l: Loose, m: Mound, sunk: number): boolean {
    let f = this.room.get(m); if (!f) this.room.set(m, f = free(m).map((b) => ({ b, s: new RAPIER.Cuboid(b.hx, b.hy, b.hz) }))); const t = l.body.translation(), r = l.body.rotation();
    return l.parts.some((p) => { const o = turn(r, p.x, p.y, p.z), at = { x: t.x + o.x, y: t.y + o.y - sunk, z: t.z + o.z }, q = mul(r, p.q), far = Math.hypot(p.hx, p.hy, p.hz); let s: RAPIER.Cuboid | null = null; return f.some(({ b, s: over }) => Math.hypot(at.x - b.x, at.y - b.y, at.z - b.z) < far + Math.hypot(b.hx, b.hy, b.hz) && (s ??= new RAPIER.Cuboid(p.hx, p.hy, p.hz)).intersectsShape(at, q, over, b, b.q)); });
  }
  private readonly room = new WeakMap<Mound, { b: Step; s: RAPIER.Cuboid }[]>();
  private solidify(h: House, m: Mound, way: readonly Step[]): void { h.mound = this.phys.addStatic(way.map(({ q, ...b }) => ({ ...b, rot: q })), surface(m)); }
  /** Gone at once, and taken out of the world four a tick: the engine walks through every solid of the city each time */
  private bury(b: RAPIER.RigidBody): void { b.setEnabled(false); this.dead.push(b); }
  private readonly dead: RAPIER.RigidBody[] = [];
  /** lower than this and it is gone: where a heap will lie, just below it, because the ground there may be a thin skin that a heavy lump goes through */
  private floor(of: string): number { const h = this.houses.get(of); return h ? h.what.mound ? h.what.mound.base - 1.5 : h.low : -1e9; }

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
    const born = this.yarded(of, d.translation.x, d.translation.z, Math.min(1.5, Math.max(...parts.map((p) => Math.min(p.hx, p.hz))))); d.setTranslation(born.x, d.translation.y, born.z);
    const own = parts.map((p) => ({ ...p, x: p.x - x, y: p.y - y, z: p.z - z })), body = w.createRigidBody(d); if (own.some((p) => Math.min(p.hx, p.hy, p.hz) < .2)) body.setSoftCcdPrediction(1);
    for (const p of joined(own)) w.createCollider(RAPIER.ColliderDesc.cuboid(Math.max(.04, p.hx - .05), Math.max(.04, p.hy - .04), Math.max(.04, p.hz - .05)).setTranslation(p.x, p.y, p.z).setRotation(p.q).setMass(Math.max(.05, p.mass)).setFriction(.7).setRestitution(.02).setCollisionGroups(DEBRIS), body);
    const v = body.linvel(), l: Loose = { id: this.count++, of, stage, body, parts: own, mass, age: 0, quiet: 0, vx: v.x, vy: v.y, vz: v.z, at: { ...body.translation() }, landed: !!like, broken: false, still: false, cut }; this.loose.push(l); this.of.set(body.handle, l); this.onBody(l, true); return l;
  }
  /** the nearest place inside its yard, so far from the edge */
  private yarded(of: string, x: number, z: number, off = 0): { x: number; z: number } { const h = this.houses.get(of); if (!h) return { x, z }; x = Math.max(h.box[0] - OUT, Math.min(h.box[1] + OUT, x)); z = Math.max(h.box[2] - OUT, Math.min(h.box[3] + OUT, z)); for (const [a, b, d] of h.what.yard ?? []) { const o = a * x + b * z - d + off; if (o > 0) { x -= a * o; z -= b * o; } } return { x, z }; }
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
    const under = parts.map((p, i) => dense(p) <= HOLLOW && foot[i] < low + 1), flat = parts.filter((_, i) => under[i]), rest = parts.filter((_, i) => !under[i]), out: [Stage, Part[], number][] = tiles(flat, up).map((q) => ['heap', [squash(q, up)], l.cut]);
    let best = rest.length ? [rest] : [], cut = l.cut;
    for (const c of [l.cut / 2, l.cut]) { const m = new Map<string, Part[]>(); for (const p of rest) { const k = [p.x, p.y, p.z].map((v) => Math.floor(v / c)).join(); (m.get(k) ?? m.set(k, []).get(k)!).push(p); } const q = c < 3 ? rest.map((p) => [p]) : [...m.values()]; if (q.length > 1 && q.length + out.length <= room) { best = q; cut = c; break; } }
    // no room for a body more, or a lump of solids that would not come apart: all of it flat
    if (best.length + out.length > room || (!flat.length && best.length === 1)) { this.flatten(l); return; }
    this.swap(l, [...out, ...best.map((q): [Stage, Part[], number] => ['lump', q, cut])]);
  }
  /** All of it flat, in blocks of about TILE m: a storey in one block was a raft larger than its house. While there is no room for them it falls on as it is,
   *  PATIENT s long; then the heaviest stay, and the others go in dust. */
  private flatten(l: Loose): void {
    const r = l.body.rotation(), up = turn({ x: -r.x, y: -r.y, z: -r.z, w: r.w }, 0, 1, 0), room = Math.max(1, this.most() - this.loose.length + 1), all = tiles(l.parts, up).map((q) => squash(q, up)).sort((a, b) => b.mass - a.mass); if (all.length > room && l.age < PATIENT) return;
    if (all.length > room) { this.onClear(l); all.length = room; } const from = this.count, { age } = l; this.swap(l, all.map((q) => ['heap', [q], l.cut])); if (age > OLD) for (const q of this.loose) if (q.id >= from) q.age = age;
  }
  /** Is there something loose on it (1), or under it (-1)? Rooms that were torn loose hold nothing up any more, so they do not come to rest
   *  whole with something on them. And nothing comes to rest on what may still slide away: a heap goes still from below */
  private touches(l: Loose, side: 1 | -1): boolean { let yes = false; for (let i = 0; i < l.body.numColliders() && !yes; i++) { const c = l.body.collider(i), y = c.translation().y; this.phys.world.contactPairsWith(c, (o) => { const b = o.parent(); if (b && b.handle !== l.body.handle && b.isDynamic() && (o.translation().y - y) * side > 0) yes = true; }); } return yes; }
  /** what lies still on this, and on that in turn, has to fall again when it goes. Where no more may move, it goes as dust */
  private wake(c: RAPIER.Collider): void {
    // (what lay on it a moment ago is loose still, and not at rest any more: without this it would come to rest in the air, in this very tick)
    if (this.loose.length) this.phys.world.contactPairsWith(c, (o) => { const b = o.parent(), l = b && this.of.get(b.handle); if (l) l.quiet = 0; });
    const on = this.on.get(c.handle); if (!on) return; this.on.delete(c.handle);
    for (const l of on) { if (!l.still) continue; l.still = false; this.unpile(l); this.rubble.splice(this.rubble.indexOf(l), 1); for (let i = 0; i < l.body.numColliders(); i++) this.wake(l.body.collider(i));
      if (this.loose.length + this.spare >= this.most()) { this.onBody(l, false); this.bury(l.body); continue; } l.quiet = l.age = 0; l.vx = l.vy = l.vz = 0; l.at = { ...l.body.translation() }; l.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); for (let i = 0; i < l.body.numColliders(); i++) l.body.collider(i).setCollisionGroups(DEBRIS); this.loose.push(l); this.of.set(l.body.handle, l); }
  }
  private swap(l: Loose, out: [Stage, Part[], number][], laid = false): void {
    this.drop(l); out.forEach(([stage, p, cut], n) => { const m = this.make(l.of, stage, p, p[0].of + n * 31 + l.id, cut, l);
      // (what a lump is squashed to may reach through a wall into a room where people shelter. What is laid next is looked at there)
      if (stage === 'heap' && !laid) this.intrudes(m); }); this.bury(l.body);
  }
  /** It comes to rest, if something fixed carries it: what does is noted, so that it falls again when that goes. False: nothing does */
  private rest(l: Loose): boolean {
    const n = this.loose.indexOf(l), under: number[] = [], beside: number[] = []; if (n < 0) return false;
    for (let i = 0; i < l.body.numColliders(); i++) { const c = l.body.collider(i), low = foot(c); this.phys.world.contactPairsWith(c, (o) => { const b = o.parent(); if (b && (b.handle === l.body.handle || b.isDynamic()) || this.fences.has(o.handle)) return; let up = 0, near = false; this.phys.world.contactPair(c, o, (m) => { if (m.numContacts()) { near = true; up = Math.max(up, Math.abs(m.normal().y)); } }); if (near) (up > .3 && foot(o) < low + .05 ? under : beside).push(o.handle); }); }
    // (nothing under it, but held between walls: those carry it, if that is no higher than the heap)
    const on = under.length ? under : beside; if (!on.length) return false; const at = this.place(l); if (!at) return false; if (this.bottom(l) > at.y + 1) { this.laid(l, at); return true; } this.pile(l, at); for (const h of on) (this.on.get(h) ?? this.on.set(h, []).get(h)!).push(l);
    this.loose.splice(n, 1); this.houses.get(l.of)?.air.delete(l); l.still = true; l.body.setBodyType(RAPIER.RigidBodyType.Fixed, false); for (let c = 0; c < l.body.numColliders(); c++) l.body.collider(c).setCollisionGroups(groups(G_WORLD, 0xffff)); this.rubble.push(l); this.lying.add(l.body.handle); this.of.delete(l.body.handle); const o = this.houses.get(l.of); if (o?.mound && o.what.mound) this.fit(l, o.what.mound); return true;
  }
  /** The heap. Rubble that comes to rest one on the other leans and props until it stands as high as the house did. So nothing may lie higher than a heap of its volume would, with a natural slope: it slides there.
   *  Metres of rubble in each cell of CELL m, over whatever stands or lies fixed below it */
  private readonly heap = new Map<string, number>(); private readonly sinking = new Map<Loose, { from: At; to: At; a: Quat; b: Quat; t: number; for: number }>();
  private level(x: number, z: number, y: number): Spot | null {
    const i = Math.floor(x / CELL), k = Math.floor(z / CELL), cx = (i + .5) * CELL, cz = (k + .5) * CELL, ray = new RAPIER.Ray({ x: cx, y, z: cz }, { x: 0, y: -1, z: 0 }), hit = this.phys.world.castRay(ray, 400, true, undefined, groups(0xffff, G_WORLD), undefined, undefined, (c) => { const b = c.parent(); return !b || b.isFixed() && !this.lying.has(b.handle); }); if (!hit) return null;
    const key = `${i},${k},${hit.collider.handle}`; return { x: cx, z: cz, y: y - hit.timeOfImpact + (this.heap.get(key) ?? 0), key, on: hit.collider.handle };
  }
  /** no rubble lies outside the yard of any house that has one near */
  private inside(x: number, z: number): boolean { for (const h of this.houses.values()) if (h.went && x > h.box[0] - 2 * OUT && x < h.box[1] + 2 * OUT && z > h.box[2] - 2 * OUT && z < h.box[3] + 2 * OUT) for (const [a, b, d] of h.what.yard ?? []) if (a * x + b * z > d) return false; return true; }
  /** bodies of rubble at rest */ private readonly lying = new Set<number>();
  private bottom(l: Loose): number { let y = Infinity; for (let i = 0; i < l.body.numColliders(); i++) y = Math.min(y, foot(l.body.collider(i))); return y; }
  /** where it comes to lie: down the slope from where it is */
  private place(l: Loose): Spot | null {
    const p = l.body.translation(), mid = (v: number): number => (Math.floor(v / CELL) + .5) * CELL; let x = p.x, z = p.z;
    // (the middle of its cell may lie beyond the edge of the yard, and far below: then the nearest cell that does not)
    if (!this.inside(mid(x), mid(z))) { let near = Infinity; for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) { const a = mid(p.x + i * CELL), b = mid(p.z + k * CELL), d = Math.hypot(a - p.x, b - p.z); if (d < near && this.inside(a, b)) { near = d; x = a; z = b; } } }
    return this.down(this.level(x, z, p.y + .1));
  }
  private down(at: Spot | null): Spot | null {
    for (let n = 0; at && n < 80; n++) { let low = at; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!this.inside(at.x + dx * CELL, at.z + dz * CELL)) continue; const q = this.level(at.x + dx * CELL, at.z + dz * CELL, at.y + CELL); if (q && q.y < low.y) low = q; } if (low.y >= at.y - SLOPE * CELL) break; at = low; } return at;
  }
  /** Its volume joins the heap: in portions, from all over where it lies, and each trickles down as far as the slope lets it */
  private pile(l: Loose, at: Spot): void {
    let a = 0; for (const p of l.parts) { const h = [p.hx, p.hy, p.hz].sort((x, y) => y - x); a = Math.max(a, 4 * h[0] * h[1]); } const half = Math.max(0, Math.min(4, Math.round(Math.sqrt(a) / CELL / 2 - .5))), starts: Spot[] = []; for (let i = -half; i <= half; i++) for (let k = -half; k <= half; k++) { const q = i || k ? this.inside(at.x + i * CELL, at.z + k * CELL) ? this.level(at.x + i * CELL, at.z + k * CELL, at.y + CELL) : null : at; if (q && q.y <= at.y + CELL) starts.push(q); }
    const all = l.mass / RUBBLE / CELL ** 2, n = Math.max(1, Math.min(120, Math.ceil(all / PORTION))), got = new Map<string, number>();
    for (let i = 0; i < n; i++) { const s = starts[i % starts.length], q = this.down(this.level(s.x, s.z, at.y + CELL + PORTION * 2)) ?? at; got.set(q.key, (got.get(q.key) ?? 0) + all / n); this.heap.set(q.key, (this.heap.get(q.key) ?? 0) + all / n); } l.heap = [...got];
  }
  private unpile(l: Loose): void { for (const [k, m] of l.heap ?? []) { const v = (this.heap.get(k) ?? 0) - m; if (v > .001) this.heap.set(k, v); else this.heap.delete(k); } l.heap = undefined; this.lying.delete(l.body.handle); this.sinking.delete(l); this.left = this.rubble.length; }
  /** how many pieces are still to be looked at since the heap last changed, and where that stands */ private left = 0; private next = 0;
  /** When rubble goes, what lay higher up on the heap comes down after it: some are looked at each tick, until all lie */
  private sweep(): void {
    for (let n = 0; n < SWEEP && this.left > 0 && this.rubble.length; n++, this.left--) { const l = this.rubble[this.next++ % this.rubble.length]; if (this.sinking.has(l) || !l.heap) continue; const left = this.left, was = l.heap; this.unpile(l); this.lying.add(l.body.handle); this.left = left; const at = this.place(l); if (!at) { this.rubble.splice(this.rubble.indexOf(l), 1); l.still = false; for (let i = 0; i < l.body.numColliders(); i++) this.wake(l.body.collider(i)); this.unpile(l); this.onBody(l, false); this.bury(l.body); continue; }
      if (this.bottom(l) <= at.y + 1.5) { l.heap = was; this.settle(l); for (const [k, m] of was) this.heap.set(k, (this.heap.get(k) ?? 0) + m); continue; } this.rubble.splice(this.rubble.indexOf(l), 1); l.still = false; l.at = { ...l.body.translation() }; this.loose.push(l); this.laid(l, at); this.left = this.rubble.length; }
  }
  /** it could not come to rest by itself */
  private lay(l: Loose): boolean { const at = this.place(l); if (!at) return false; this.laid(l, at); return true; }
  private laid(l: Loose, at: Spot): void {
    if (l.parts.length > 1) { const u = l.body.rotation(), up = turn({ x: -u.x, y: -u.y, z: -u.z, w: u.w }, 0, 1, 0); this.swap(l, [['heap', [squash(l.parts, up)], l.cut]], true); l = this.loose[this.loose.length - 1]; }
    const n = this.loose.indexOf(l); if (n < 0) return; for (let i = 0; i < l.body.numColliders(); i++) this.wake(l.body.collider(i));
    // thin side up, turned as it was; what is mostly air goes flat first
    const [p] = l.parts, h = [p.hx, p.hy, p.hz], thin = h.indexOf(Math.min(...h)), q = mul(l.body.rotation(), p.q), up = turn(q, thin === 0 ? 1 : 0, thin === 1 ? 1 : 0, thin === 2 ? 1 : 0), b = l.parts.length > 1 ? l.body.rotation() : mul(level(up), l.body.rotation()), t = l.body.translation(), c = l.parts.length > 1 ? this.bottom(l) - t.y : -h[thin] , drop = Math.max(0, t.y + c - at.y);
    this.loose.splice(n, 1); this.houses.get(l.of)?.air.delete(l); this.of.delete(l.body.handle); l.landed = l.still = true; l.body.setBodyType(RAPIER.RigidBodyType.Fixed, false); for (let i = 0; i < l.body.numColliders(); i++) l.body.collider(i).setCollisionGroups(0); this.rubble.push(l); this.lying.add(l.body.handle); this.pile(l, at); (this.on.get(at.on) ?? this.on.set(at.on, []).get(at.on)!).push(l);
    const way = { from: { ...t }, to: { x: at.x, y: Math.min(at.y - c, t.y), z: at.z }, a: { ...l.body.rotation() }, b, t: 0, for: Math.max(.25, Math.sqrt(2 * drop / 9.81), Math.hypot(at.x - t.x, at.z - t.z) / 8) };
    if (!this.sheltered(l, way)) { this.sinking.set(l, way); return; } this.onClear(l); this.unpile(l); this.rubble.splice(this.rubble.indexOf(l), 1); l.still = false; this.onBody(l, false); this.bury(l.body);
  }
  /** What moves by itself can be pushed through a wall by the others, too. It goes as soon as it is within the wall */
  private intrudes(l: Loose): boolean { const at = l.body.translation(), q = l.body.rotation(); if (!this.sheltered(l, { from: at, to: at, a: q, b: q }, WALL)) return false; this.onClear(l); this.drop(l); this.bury(l.body); return true; }
  /** What is laid glides to its place through whatever stands. Would it come through a room where people shelter, on the way or at the end of it? */
  private sheltered(l: Loose, s: { from: At; to: At; a: Quat; b: Quat }, off = 0): boolean {
    for (const h of this.houses.values()) for (const { b: r, by } of h.what.rooms ?? []) { if (by.some((i) => h.gone[i])) continue; let over: RAPIER.Cuboid | null = null; const size = Math.hypot(r.hx, r.hy, r.hz) + 2 * off, n = Math.min(40, 1 + Math.ceil(Math.hypot(s.to.x - s.from.x, s.to.y - s.from.y, s.to.z - s.from.z) / .4));
      for (const p of l.parts) { let own: RAPIER.Cuboid | null = null; const far = Math.hypot(p.hx, p.hy, p.hz); for (let i = 0; i <= n; i++) { const k = i / n, q = blend(s.a, s.b, k), o = turn(q, p.x, p.y, p.z), at = { x: s.from.x + (s.to.x - s.from.x) * k + o.x, y: s.from.y + (s.to.y - s.from.y) * k * k + o.y, z: s.from.z + (s.to.z - s.from.z) * k + o.z }; if (Math.hypot(at.x - r.x, at.y - r.y, at.z - r.z) < far + size && (own ??= new RAPIER.Cuboid(p.hx, p.hy, p.hz)).intersectsShape(at, mul(q, p.q), over ??= new RAPIER.Cuboid(r.hx + off, r.hy + off, r.hz + off), r, r.q)) return true; } } }
    return false;
  }
  /** How far it still is to whatever really lies below: the heap only knows the volume. Then it drops that much, and nothing hangs. (What touches it from above or at its side holds nothing up: hence the `false` below, and a shape that is SLIM m slimmer) */
  private settle(l: Loose): boolean {
    let free = Infinity; for (let i = 0; i < l.body.numColliders(); i++) { const c = l.body.collider(i), s = c.shape; if (!(s instanceof RAPIER.Cuboid)) continue; const h = s.halfExtents, slim = new RAPIER.Cuboid(Math.max(.02, h.x - SLIM), Math.max(.02, h.y - SLIM), Math.max(.02, h.z - SLIM));
      // (ground, and what stands and ends lower than its middle, stops it wherever it touches: a piece that sits a little in the ground would fall through it otherwise)
      for (const ground of [true, false]) { const hit = this.phys.world.castShape(c.translation(), c.rotation(), { x: 0, y: -1, z: 0 }, slim, 0, 60, ground, undefined, groups(0xffff, G_WORLD), undefined, l.body, (o) => { const b = o.parent(); if (b && !b.isFixed()) return false; const lies = !!b && this.lying.has(b.handle); /* (what lies beside it and reaches down less far carries nothing) */ if (lies && foot(o) >= foot(c) && o.translation().y >= c.translation().y) return false; return !ground || !lies && (!(o.shape instanceof RAPIER.Cuboid) || 2 * o.translation().y - foot(o) < c.translation().y); }); if (hit) free = Math.min(free, hit.time_of_impact - SLIM); } }
    if (free === Infinity || free < .1) return false; /* (and what lay on this has to be looked at again) */ this.left = this.rubble.length; for (let i = 0; i < l.body.numColliders(); i++) { const c = l.body.collider(i); this.wake(c); c.setCollisionGroups(0); } const t = l.body.translation(), a = { ...l.body.rotation() }; this.sinking.set(l, { from: { ...t }, to: { x: t.x, y: t.y - free, z: t.z }, a, b: a, t: 0, for: Math.max(.1, Math.sqrt(2 * free / 9.81)) }); return true;
  }
  private sink(dt: number): void { for (const [l, s] of this.sinking) { s.t += dt; const k = Math.min(1, s.t / s.for), y = k * k; l.body.setTranslation({ x: s.from.x + (s.to.x - s.from.x) * k, y: s.from.y + (s.to.y - s.from.y) * y, z: s.from.z + (s.to.z - s.from.z) * k }, false); l.body.setRotation(blend(s.a, s.b, k), false); this.onMove(l); if (k === 1) { this.sinking.delete(l); const h = this.houses.get(l.of); if (h?.mound && h.what.mound) { this.fit(l, h.what.mound); if (!l.still || this.sinking.has(l)) continue; } else if (this.settle(l)) continue; for (let i = 0; i < l.body.numColliders(); i++) l.body.collider(i).setCollisionGroups(groups(G_WORLD, 0xffff)); } } }
  private drop(l: Loose): void { this.of.delete(l.body.handle); const n = this.loose.indexOf(l); if (n >= 0) this.loose.splice(n, 1); this.houses.get(l.of)?.air.delete(l); this.onBody(l, false); }
}

interface At { x: number; y: number; z: number }
interface Spot extends At { key: string; /** the solid below the heap */ on: number }
/** the heap's cells (m), and how steep rubble lies */
const CELL = 1.5, SLOPE = .75, /** metres of rubble that trickle down at a time */ PORTION = .5, /** pieces looked at in a tick */ SWEEP = 6, SLIM = .08, /** the heap that stays comes when so much of the house is down, takes so long (s), and lets so much of a piece show (m) */ DOWN = .9, GROWS = 4, SHOWS = .6, /** s that a piece falls and rolls freely before that */ SOON = 2;
const mul = (a: Quat, b: Quat): Quat => ({ w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z, x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w });
/** the shortest turn that brings this line upright */
const level = (u: At): Quat => { const s = u.y < 0 ? -1 : 1, w = 1 + s * u.y, l = Math.hypot(w, u.x, u.z); return { w: w / l, x: -s * u.z / l, y: 0, z: s * u.x / l }; };
const blend = (a: Quat, b: Quat, k: number): Quat => { const s = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0 ? -1 : 1, q = { x: a.x + (s * b.x - a.x) * k, y: a.y + (s * b.y - a.y) * k, z: a.z + (s * b.z - a.z) * k, w: a.w + (s * b.w - a.w) * k }, l = Math.hypot(q.x, q.y, q.z, q.w) || 1; return { x: q.x / l, y: q.y / l, z: q.z / l, w: q.w / l }; };
/** lighter than this (t/m3) and it is rooms, not a solid; and what rubble weighs */
const HOLLOW = 1.2, RUBBLE = 1.5, /** what goes flat goes flat in blocks of so many metres */ TILE = 7, /** a chunk waits so long for room before some of it goes in dust (s) */ PATIENT = 2, /** so far into the walls round a shelter nothing may come (m) */ WALL = .15;
/** a lump of walls and floors round rooms: each block is solid, the whole is mostly air */
const airy = (l: Loose): boolean => { if (l.parts.length < 2) return false; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of l.parts) { const e = reach(p), r = [e.x, e.y, e.z]; [p.x, p.y, p.z].forEach((v, a) => { lo[a] = Math.min(lo[a], v - r[a]); hi[a] = Math.max(hi[a], v + r[a]); }); } return l.mass / ((hi[0] - lo[0]) * (hi[1] - lo[1]) * (hi[2] - lo[2])) < HOLLOW; };
const dense = (p: Part): number => p.mass / (8 * p.hx * p.hy * p.hz);
/** blocks that go flat together: by cells of TILE m, seen from above */
function tiles(parts: readonly Part[], up: { x: number; y: number; z: number }): Part[][] {
  if (!parts.length) return []; if (!wide(parts)) return [[...parts]]; const size = [up.x, up.y, up.z].map(Math.abs), a = size.indexOf(Math.max(...size)), at = (p: Part): number[] => [p.x, p.y, p.z], lo = [0, 1, 2].map((k) => Math.min(...parts.map((p) => at(p)[k]))), hi = [0, 1, 2].map((k) => Math.max(...parts.map((p) => at(p)[k]))), m = new Map<string, Part[]>();
  for (const p of parts) { const k = at(p).map((v, i) => { if (i === a) return 0; const n = Math.max(1, Math.round((hi[i] - lo[i]) / TILE)); return Math.min(n - 1, Math.floor((v - lo[i]) / Math.max(.01, hi[i] - lo[i]) * n)); }).join(); (m.get(k) ?? m.set(k, []).get(k)!).push(p); } return [...m.values()];
}
/** more than one block may cover */
function wide(parts: readonly Part[]): boolean { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of parts) { const e = reach(p); [[p.x, e.x], [p.y, e.y], [p.z, e.z]].forEach(([v, h], k) => { lo[k] = Math.min(lo[k], v - h); hi[k] = Math.max(hi[k], v + h); }); } return hi.map((v, k) => v - lo[k]).sort((x, y) => y - x)[0] > 1.5 * TILE; }
/** these, crushed: as wide as they were, lying where their underside was, and as high as their weight makes a heap of rubble */
function squash(parts: readonly Part[], up: { x: number; y: number; z: number }): Part {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; let mass = 0;
  for (const p of parts) { const e = reach(p), r = [e.x, e.y, e.z]; mass += p.mass; [p.x, p.y, p.z].forEach((v, a) => { lo[a] = Math.min(lo[a], v - r[a]); hi[a] = Math.max(hi[a], v + r[a]); }); }
  const u = [up.x, up.y, up.z], size = u.map(Math.abs), a = size.indexOf(Math.max(...size)), at = lo.map((v, k) => (v + hi[k]) / 2), h = lo.map((v, k) => (hi[k] - v) / 2);
  /* (never a cube as high as a storey or two) */ const thin = Math.min(h[a], 1.1, Math.max(.15, mass / RUBBLE / (4 * h[(a + 1) % 3] * h[(a + 2) % 3]) / 2)); at[a] = u[a] > 0 ? lo[a] + thin : hi[a] - thin; h[a] = thin;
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
const outline = (w: Stood): number[] => { const o = [1e9, -1e9, 1e9, -1e9, -1e9]; w.blocks.forEach((b, i) => { if (!w.solid[i]) return; const e = reach(b); o[0] = Math.min(o[0], b.x - e.x); o[1] = Math.max(o[1], b.x + e.x); o[2] = Math.min(o[2], b.z - e.z); o[3] = Math.max(o[3], b.z + e.z); o[4] = Math.max(o[4], b.y + e.y); }); return o; };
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
