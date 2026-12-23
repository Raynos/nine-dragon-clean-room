// Two of the people in the street fall out with one another, and whoever is near comes, stands round them and looks on, until they have had enough, or until
// somebody parts them. They are the street's own people: each is given a post (town/crowd.ts) and goes back to their own day from it. So it brings no body,
// no material and no light, and where too few people are about there is no quarrel.
import type { Vec } from '../core/hook';
import type { Pose } from '../crowd/poses';
import type { Zone } from './open';
import { footing } from './open/people';
import { STOREY } from './open/trouble';
import { street, type Called, type Folk } from './people';

/** s: looked for so long, then none comes; so long it lasts, and one of them speaks; m between the two; how far from him, and best; how far apart they may be when it begins; no gang so near; the ring's radii */
export const QUARREL = { waits: 25, about: [45, 65], turn: [2.4, 4.6], apart: 1.05, from: 6, to: 24, best: 11, pair: 16, gang: 14, floor: 1.2, ring: [2.1, 2.9], /** places in the ring; so many must be free; and so many people near (m) */ places: 10, room: 8, least: 3, come: 19, /** nobody who stays there may be so near (m); so far from the middle between the two it may be instead (m) */ clear: 3.4, aside: 2.6,
  /** s until the first comes, and between two of them */ first: 1.4, gap: 0.55, /** m: from here he can part them */ reach: 2.2, /** s that people clap for it; and that they take to go, one after another */ claps: 3.4, goes: 4, /** m: he has gone, and it is over */ lost: 48, /** m that it is heard */ heard: 26 } as const;
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), between = ([a, b]: readonly [number, number], k: number): number => a + (b - a) * k;

export type Feels = (from: Vec, x: number, z: number) => number | null;
export interface Site { at: Vec; two: readonly [Folk, Folk]; /** where each of the two stands */ posts: readonly [Vec, Vec]; ring: Vec[] }
/** who could quarrel, the best pair first: near to one another, before his eyes and not too far from him */
export function pairs(folk: readonly Folk[], hero: Vec, seen: (p: Vec) => boolean): [Folk, Folk][] {
  const free = folk.filter((f) => f.free), all: { two: [Folk, Folk]; cost: number }[] = [];
  free.forEach((a, i) => { for (const b of free.slice(i + 1)) { const d = flat(a.pos, b.pos), at = { x: (a.pos.x + b.pos.x) / 2, y: a.pos.y, z: (a.pos.z + b.pos.z) / 2 }, far = flat(at, hero); if (d > QUARREL.pair || Math.abs(a.pos.y - b.pos.y) > QUARREL.floor || Math.abs(at.y - hero.y) > 2.5 || far < QUARREL.from || far > QUARREL.to) continue; all.push({ two: [a, b], cost: d * 0.7 + Math.abs(far - QUARREL.best) + (seen(at) ? 0 : 12) }); } });
  return all.sort((a, b) => a.cost - b.cost).map((x) => x.two);
}
/** where these two would stand and who looks on from where; null: no room, or nobody to look on. The ring is open towards him, so that he sees them and can come in */
export function siteOf(two: readonly [Folk, Folk], folk: readonly Folk[], hero: Vec, feel: Feels): Site | null {
  const x = (two[0].pos.x + two[1].pos.x) / 2, z = (two[0].pos.z + two[1].pos.z) / 2; let best: Site | null = null;
  for (let i = 0; i <= 8; i++) { const f = i * Math.PI / 4, r = i ? QUARREL.aside : 0, s = siteAt(two, x + Math.sin(f) * r, z + Math.cos(f) * r, folk, hero, feel); if (s && s.ring.length > (best?.ring.length ?? 0)) { best = s; if (s.ring.length === QUARREL.places) break; } }
  return best;
}
function siteAt([a, b]: readonly [Folk, Folk], x: number, z: number, folk: readonly Folk[], hero: Vec, feel: Feels): Site | null {
  if (Math.hypot(x - hero.x, z - hero.z) < QUARREL.from || folk.some((f) => f.stays && Math.hypot(f.pos.x - x, f.pos.z - z) < QUARREL.clear && Math.abs(f.pos.y - a.pos.y) < 2)) return null;
  const y = feel(a.pos, x, z); if (y === null || feel(b.pos, x, z) === null) return null; const at = { x, y, z };
  // (side on to him: he sees both their faces)
  const to = Math.atan2(hero.x - x, hero.z - z), post = (f: number): Vec | null => { const px = x + Math.sin(to + f) * QUARREL.apart / 2, pz = z + Math.cos(to + f) * QUARREL.apart / 2, py = feel(at, px, pz); return py === null ? null : { x: px, y: py, z: pz }; };
  const one = post(Math.PI / 2), two = post(-Math.PI / 2); if (!one || !two) return null; const ring: Vec[] = [];
  for (let i = 0; i < QUARREL.places; i++) { const f = to + 0.6 + (i + 0.5) / QUARREL.places * (Math.PI * 2 - 1.2), r = QUARREL.ring[i % 2]!, px = x + Math.sin(f) * r, pz = z + Math.cos(f) * r, py = feel(at, px, pz); if (py !== null && Math.abs(py - y) < 0.5) ring.push({ x: px, y: py, z: pz }); }
  const near = folk.filter((f) => !f.stays && f !== a && f !== b && flat(f.pos, at) < QUARREL.come && Math.abs(f.pos.y - y) < QUARREL.floor).length; if (ring.length < QUARREL.room || near < QUARREL.least) return null;
  // (each to the side they come from, or they would walk through one another)
  const over = flat(a.pos, one) + flat(b.pos, two) > flat(a.pos, two) + flat(b.pos, one); return { at, two: [a, b], posts: over ? [two, one] : [one, two], ring };
}

const LOOKS: readonly Pose[] = ['fold', 'hip', 'listen', 'behind', 'pockets'], HEARS: readonly Pose[] = ['fold', 'hip'], SPEAKS: readonly Pose[] = ['scolds', 'flings', 'scolds'];

/** once a tick, until it says that it is over; `end`: at once */
export class Quarrel {
  private site: Site | null = null; private left: number; private wait: number = QUARREL.waits; private tries: [Folk, Folk][] = []; private look = 0; private readonly mine = new Map<string, Called>();
  private begun = 0; private turn = 0; private speaks = 0; private next: number = QUARREL.first; private open = false; private after = -1; /** whoever can't get there doesn't keep the others waiting */ private asks = 0; private over = false; private readonly eyes: Vec = { x: 0, y: 0, z: 0 };
  constructor(private readonly o: Zone, private readonly dice: () => number = Math.random) { this.left = between(QUARREL.about, dice()); }
  private readonly feel: Feels = (from, x, z) => footing(this.o.fight.place.phys, from, x, z);
  private one(of: readonly Pose[]): Pose { return of[Math.floor(this.dice() * of.length) % of.length]!; }
  private posts(id: string, p: Called): void { this.mine.set(id, p); street.posts.set(id, p); }
  /** one pair in a tick */
  private seeks(): boolean {
    const { o } = this, hero = o.game.hero.pos, folk = street.folk?.() ?? []; if (!this.tries.length) { if ((this.look -= 1) > 0) return false; this.look = 30; this.tries = pairs(folk, hero, (p) => o.fight.seesAt(p)).slice(0, 8); }
    const two = this.tries.shift(); if (!two || o.fight.foes.some((f) => f.alive && flat(f.pos, two[0].pos) < QUARREL.gang && Math.abs(f.pos.y - two[0].pos.y) < 6)) return false;
    const now = two.map((t) => folk.find((f) => f.id === t.id)); if (!now[0] || !now[1]) return false; const s = this.site = siteOf([now[0], now[1]], folk, hero, this.feel); if (!s) return false;
    s.two.forEach((f, i) => { const { x, z } = s.posts[i]!, other = s.posts[1 - i]!; this.posts(f.id, { x, z, look: { x: other.x, y: other.y + 1.5, z: other.z }, pose: 'hip' }); }); this.faces(0);
    o.marks([{ id: 'quarrel', kind: 'goal', at: s.at, name: 'Quarrel', rim: true }]); o.tasks([{ id: 'quarrel', kind: 'event', name: 'Quarrel', lines: [{ text: 'Part them' }], at: s.at }]); return true;
  }
  /** everybody looks at whoever speaks */
  private faces(i: number): void { const p = this.site!.posts[i]!; this.eyes.x = p.x; this.eyes.y = p.y + 1.5; this.eyes.z = p.z; }
  private speak(): void { const { site: s } = this; this.speaks = 1 - this.speaks; this.turn = between(QUARREL.turn, this.dice()); this.faces(this.speaks); s!.two.forEach((f, i) => { this.mine.get(f.id)!.pose = this.one(i === this.speaks ? SPEAKS : HEARS); }); }
  /** the next one comes, to the nearest place that is free */
  private joins(s: Site): void {
    this.next = QUARREL.gap * (0.6 + this.dice()); if (!s.ring.length) return; const near = (street.folk?.() ?? []).filter((f) => !f.stays && !this.mine.has(f.id) && flat(f.pos, s.at) < QUARREL.come && Math.abs(f.pos.y - s.at.y) < QUARREL.floor).sort((a, b) => flat(a.pos, s.at) - flat(b.pos, s.at));
    for (let i = 0; i < Math.min(3, near.length); i++) { const f = near[this.asks++ % near.length]!; const p = [...s.ring].sort((a, b) => flat(a, f.pos) - flat(b, f.pos))[0]!; if (this.feel(f.pos, p.x, p.z) === null) continue; s.ring.splice(s.ring.indexOf(p), 1); this.posts(f.id, { x: p.x, z: p.z, look: this.eyes, pose: this.one(LOOKS) }); return; }
  }
  private offers(on: boolean): void { if (on === this.open) return; this.open = on; this.o.offers(on ? [{ id: 'part-them', at: this.site!.at, reach: QUARREL.reach, word: 'Part them', press: () => { this.done(true); } }] : []); }
  private done(parted: boolean): void {
    const { o, site: s } = this; if (!s || this.after >= 0) return; this.after = 0; o.marks([]); o.tasks([]); this.offers(false); const { pos } = o.game.hero;
    if (parted) { for (const f of s.two) Object.assign(this.mine.get(f.id)!, { look: { x: pos.x, y: pos.y + 1.6, z: pos.z }, pose: 'behind' }); for (const [id, p] of this.mine) if (!s.two.some((f) => f.id === id)) { p.look = { x: pos.x, y: pos.y + 1.6, z: pos.z }; p.job = 'watch'; p.pose = null; } o.game.sound('clapping', { ...s.at }); o.haul.gives(o.visit.earner.errand('event'), 'Quarrel'); o.soon(); }
    else { this.after = QUARREL.claps; this.mine.get(s.two[this.speaks]!.id)!.pose = 'flings'; }
  }
  private hum(k: number): void { this.o.audio?.loop('crowd', k); }
  /** 'none': nobody was there for it, so nothing has happened */
  tick(dt: number): boolean | 'none' {
    if (this.over) return this.site ? false : 'none'; const { o } = this;
    if (!this.site) { if (!o.calm || !this.seeks()) { this.site = null; if ((this.wait -= dt) <= 0) { this.end(); return 'none'; } } return true; }
    const s = this.site, far = flat(o.game.hero.pos, s.at); if (!o.calm || far > QUARREL.lost || Math.abs(o.game.hero.pos.y - s.at.y) > STOREY) { this.end(); return false; }
    if (this.after >= 0) {
      this.after += dt; this.hum(0); if (this.after < QUARREL.claps) return true;
      // (the two first, then the others, one after another)
      const left = QUARREL.goes * (1 - (this.after - QUARREL.claps) / QUARREL.goes), all = [...this.mine.keys()], most = Math.max(0, Math.ceil((all.length * left) / QUARREL.goes)); for (const id of all.slice(0, Math.max(0, all.length - most))) { this.mine.delete(id); street.posts.delete(id); }
      if (this.mine.size) return true; this.end(); return false;
    }
    this.begun += dt; if ((this.turn -= dt) <= 0 && this.begun > 1) this.speak(); if ((this.next -= dt) <= 0) this.joins(s); if (this.begun > 2.5) this.offers(true);
    this.hum(0.3 * Math.min(1, this.begun / 4) * Math.max(0, 1 - far / QUARREL.heard)); if ((this.left -= dt) <= 0) this.done(false); return true;
  }
  end(): void { if (this.over) return; this.over = true; const { o } = this; for (const id of this.mine.keys()) street.posts.delete(id); this.mine.clear(); if (this.site) { this.offers(false); o.marks([]); o.tasks([]); this.hum(0); } }
}
