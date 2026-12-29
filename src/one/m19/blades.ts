// Mission 19, step 3, the market (missions/m16-m20.md, M19): the rules of the fight, with no renderer. It is the place where he fell in mission 1, with new stalls and a
// new tank. Ten hired blades. When four are down, the other six walk backwards into the hall behind her. Whatever is hit twice breaks, whoever hits it: the stalls,
// and the tank that a fishmonger stands in front of with his arms out. Nobody says a word about it.
//
// The market has metres of its own: where it lies in the city, `door` says. What breaks and where they come from are told in these.
//
//   const b = new Blades(fight, { stalls, tank, comes, level });     b.tick() once a tick, after the fight's own;  b.state: 'on', 'won', 'lost'
import { OWN } from '../../foes/kinds';
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import type { Foe } from '../../foes/foe';
import { Doorway } from '../m3/where';

export const BLADES = {
  /** of the ten so many fight, and so many of them at a time */ fight: 4, at: 2, all: 10, /** the next one comes so long after one is down (s) */ next: 0.9,
  /** her best have more; these are hired by the day */ kinds: ['knives', 'dashsword', 'spear', 'knives'], hp: 1.6, poise: 3,
  /** how many hits a thing takes, a heavy one counting for all of them; how high it is (m) */ cuts: 2, high: 0.95,
} as const;
/** a thing that breaks: its middle on the floor, half its width and depth (m) */
export interface Breaks { id: string; at: Vec; hx: number; hz: number }
export interface Broken extends Breaks { broken: boolean; cuts: number }
export type BladeEvent = { type: 'breaks'; thing: Broken; dx: number; dz: number; his: boolean } | { type: 'down'; n: number } | { type: 'leave' };

export class Blades {
  private readonly deaf: () => void;
  state: 'on' | 'won' | 'lost' = 'on'; downed = 0; readonly men: Foe[] = []; readonly things: Broken[]; private readonly door: Doorway;
  private readonly bodies: ReturnType<Fight['phys']['platform']>[]; private wait = 0; private gone = false; private readonly counted = new Set<Foe>(); private readonly ears: ((e: BladeEvent) => void)[] = [];
  /** `broken`: what lay in pieces already when he was beaten. It stays so */
  constructor(readonly fight: Fight, readonly o: { things: readonly Breaks[]; comes: readonly Vec[]; level: number; broken?: readonly string[]; door?: Doorway }) {
    const { phys } = fight, door = (this.door = o.door ?? new Doorway()); this.things = o.things.map((q) => ({ ...q, broken: !!o.broken?.includes(q.id), cuts: 0 }));
    this.bodies = this.things.map((q) => { const b = phys.platform([{ x: 0, y: 0, z: 0, hx: q.hx, hy: BLADES.high / 2, hz: q.hz }]), p = door.to(q.at.x, q.at.y + BLADES.high / 2, q.at.z); phys.movePlatform(b, p.x, q.broken ? -900 : p.y, p.z, { x: 0, y: Math.sin(door.out / 2), z: 0, w: Math.cos(door.out / 2) }); return b; });
    this.deaf = fight.on((e) => { if (this.gone) return; if (e.type === 'swing') this.cuts(fight.hero.pos, fight.hero.facing, 1.5, e.heavy, true); if (e.type === 'strike') this.cuts(e.tell.foe.pos, e.tell.foe.facing, Math.min(1.6, e.tell.attack.reach), false, false); });
    for (let i = 0; i < BLADES.at; i++) this.comes();
  }
  on(f: (e: BladeEvent) => void): void { this.ears.push(f); }
  private say(e: BladeEvent): void { for (const f of this.ears) f(e); }
  get up(): Foe[] { return this.men.filter((f) => f.alive && f.open && !f.gone); }
  get broken(): string[] { return this.things.filter((q) => q.broken).map((q) => q.id); }
  whole(id: string): boolean { return !this.things.some((q) => q.id === id && q.broken); }
  private comes(): void {
    const n = this.men.length; if (n >= BLADES.fight) return; const { x, y, z } = this.o.comes[n % this.o.comes.length]!, at = this.door.to(x, y, z), h = this.fight.hero.pos;
    const f = this.fight.spawn('cleaver_boy', this.o.level, at, { facing: Math.atan2(h.x - at.x, h.z - at.z), committed: true, own: { ...OWN[BLADES.kinds[n]!]!, hp: BLADES.hp, poise: BLADES.poise } }); f.wake(); this.men.push(f);
  }
  private gap(q: Breaks, p: Vec): number { return Math.hypot(Math.max(0, Math.abs(p.x - q.at.x) - q.hx), Math.max(0, Math.abs(p.z - q.at.z) - q.hz)); }
  private cuts(from: Vec, way: number, reach: number, heavy: boolean, his: boolean): void {
    const p = this.door.from(from), facing = way - this.door.out;
    const [q] = this.things.filter((x) => !x.broken && this.gap(x, p) < reach && (this.gap(x, p) < 0.3 || Math.abs(angDiff(facing, Math.atan2(x.at.x - p.x, x.at.z - p.z))) < 0.8)).sort((a, b) => this.gap(a, p) - this.gap(b, p));
    if (!q || (q.cuts += heavy ? BLADES.cuts : 1) < BLADES.cuts) return; q.broken = true; const b = this.bodies[this.things.indexOf(q)]!; this.fight.phys.movePlatform(b, 0, -900, 0); this.say({ type: 'breaks', thing: q, dx: Math.sin(facing), dz: Math.cos(facing), his });
  }
  tick(dt: number): void {
    const { fight } = this; if (this.state !== 'on') return; if (fight.fighter.down || !fight.fighter.alive) { this.state = 'lost'; return; }
    for (const f of this.men) if (!this.counted.has(f) && (!f.alive || f.gone)) { this.counted.add(f); this.wait = BLADES.next; this.say({ type: 'down', n: ++this.downed }); }
    if (this.downed >= BLADES.fight) { this.state = 'won'; this.say({ type: 'leave' }); return; }
    if (this.wait > 0) this.wait -= dt; else if (this.up.length < BLADES.at && this.men.length < BLADES.fight) { this.comes(); this.wait = BLADES.next; }
  }
  stop(): void { if (this.gone) return; this.gone = true; this.deaf(); for (const b of this.bodies) this.fight.phys.movePlatform(b, 0, -900, 0); for (const f of this.men) if (!f.gone && f.alive) this.fight.remove(f); }
}
