// Mission 7, "Count the faces in the lift": from the plank over the first bridge onto the roof, and up. First he counts, through the glass; then they find him.
// Who comes at which bridge is roof-fight.ts's; the car is lift.ts's, and how all go up with it aboard.ts's; here is what happens in between, one stop after the other.
import { Color, Mesh, MeshBasicNodeMaterial, SphereGeometry } from 'three/webgpu';
import type { Beat, Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { nightDye, nightRoster } from '../../crowd/wardrobe';
import { FloorShade } from '../../crowd/floor-shade';
import { Standing, type Place } from '../../crowd/gorge';
import { CrowdView } from '../../crowd/view';
import type { Foe } from '../../foes/foe';
import { eyeBody } from '../../foes/eye-body';
import { send } from '../../foes/kinds';
import type { OwnKind } from '../../foes/mind';
import type { HookMan } from '../../foes/kinds/hookman';
import type { Watcher } from '../../foes/kinds/watcher';
import { kind as WINCHMAN, type Winchman } from '../../foes/kinds/winchman';
import { PASSENGERS } from '../../hero/lift';
import { hash2 } from '../../core/rng';
import type { Goes } from '../plain';
import { painted } from '../../look/terrace/furnish';
import { at, Jib, JIB, jib } from './jib';
import type { Lift } from './aboard';
import { CAR, STOPS } from './lift';
import { Named, NAMED } from './named';
import { LEVEL, Roof, type Side, WALK } from './roof-fight';
import { HEAP, PLANK, PLANK_MARK } from './where';

const DT = 1 / 60;
/** where the stretch of each of the four begins and ends (m up from the foot): from bridge to bridge, and the last is the lift's own head */
export const LEGS = [[STOPS[0], STOPS[1]], [STOPS[1], STOPS[2]], [STOPS[2], STOPS[3]], [STOPS[3], STOPS[4]]] as const;
/** m/s between the bridges, and past one of them; how near it (m) the bell rings and the car slows; how near a face he counts it (m) */
export const RIDE = { fast: 1.7, /** with nobody up there any more: he only waits for the next bridge */ free: 4.5, slow: 0.55, /** past a bridge with nobody up there: time for what is said there, and no longer */ passes: 1, bell: 7, past: 3, sees: 1.35, /** s after he is up there, if he counts nobody, till they find him */ finds: 26, all: 40, /** s for each one that he gets by himself, up there and looking down */ alone: 0.7, /** s: so long the drone stays if nobody gets it down */ eye: 45, /** and so long it has for flying off */ off: 6 } as const;

/** Where the forty stand, on the car's floor: eight threes and eight twos, turned to each other, on a loose grid of sixteen. At a bridge they all turn to the glass (`out`) */
export const STAND: readonly { at: readonly [number, number]; facing: number; out: number }[] = Array.from({ length: 16 }, (_, g) => {
  const n = g % 2 === Math.floor(g / 4) % 2 ? 3 : 2, x = -2.75 + (g % 4) * 1.83 + (hash2(g, 5) - 0.5) * 0.3, z = -2 + Math.floor(g / 4) * 1.33 + (hash2(g, 6) - 0.5) * 0.16, from = hash2(g, 7) * 6.28, r = n === 3 ? 0.46 : 0.37;
  return Array.from({ length: n }, (_, i) => {
    const k = g * 3 + i, a = from + (i * 2 * Math.PI) / n + (hash2(k, 8) - 0.5) * 0.4; return { at: [x + Math.sin(a) * r, Math.max(-2.65, Math.min(2.65, z + Math.cos(a) * r))] as const, facing: a + Math.PI + (hash2(k, 9) - 0.5) * 0.5, out: (z < 0 ? Math.PI : 0) + (hash2(k, 10) - 0.5) * 0.7 };
  });
}).flat();
/** the four of the crowd whose places the named four have: the nearest to each */
const TAKEN = new Set<number>(); for (const [x, z] of NAMED) { let best = -1, far = Infinity; STAND.forEach(({ at }, i) => { const d = Math.hypot(at[0] - x, at[1] - z); if (d < far && !TAKEN.has(i)) { far = d; best = i; } }); TAKEN.add(best); }
/** their costumes are clean and new, but no signal colours: each nearer to its own grey */
export const calm = (c: number): number => { const v = [c >> 16, (c >> 8) & 255, c & 255] as const, y = 0.3 * v[0] + 0.55 * v[1] + 0.15 * v[2]; return v.reduce<number>((n, q) => (n << 8) | Math.round(Math.min(255, (q + (y - q) * 0.4) * 1.15)), 0); };

/** The last one of this mission is more than the same man in a gang: a player who goes by the signs needs 60 to 90 s for him, up here alone with him, and comes out of it alive.
 *  (Health alone doesn't do it: each finishing blow took two fifths of whatever he had. And with 86 times a common man's health the screen said 18,389 and 2,574, where
 *  everybody else has 200: he has as much as the strongest bosses, and a hide that lets half of a cut through. As many blows as before.
 *  With 0.65 of the harm the ordinary test player won 2 of 5; the story must go on here, so he does half, and that player wins at least 4 of 5: tests/one/m7-roof.test.ts) */
const HIDE = 0.5;
export const FOREMAN: OwnKind = { ...WINCHMAN, hp: 18, ends: 0.07, dmg: 0.5, mind: (f, b) => { const own = WINCHMAN.mind!(f, b), was = own.blow?.bind(own); own.blow = (x) => ({ amount: x.amount * HIDE, ...was?.(x) }); return own; } };
/** where each side of the roof is: over the edge there he comes */
const FROM: Record<Side, Vec> = { left: { x: 0, y: 0.05, z: -2.4 }, right: { x: 0, y: 0.05, z: 2.4 }, open: { x: -3.4, y: 0.05, z: 0 }, rails: { x: 3.4, y: 0.05, z: 0 }, 'walk-left': { x: 0, y: 0.05, z: -CAR.z - WALK.off }, 'walk-right': { x: 0, y: 0.05, z: CAR.z + WALK.off } };

/** the ride as it stands: it goes on from beat to beat, as long as the place is there */
export class Ride implements Extra {
  /** up to which of the four bridges he has come; the first is where he gets on */ at = 0; aboard = false; t = 0; readonly seen = new Set<number>(); readonly roof = new Roof(); readonly up: Foe[] = []; private sent = false; private waved = false; private named: Named | null = null; private since = 0; private watched = 0; /** the bell has rung for the bridge they are at (he gets on at one) */ private rang = true; private speed = 0; private boss: Winchman | null = null; private people: { view: CrowdView; all: Standing[] } | null = null; private over = false; private clock = 0; /** whose turn it is: who comes at bridge 1, 2, … */ wave: 1 | 2 | 3 | 4 = 1;
  readonly game: Game;
  /** `game`: as from the car; the fight itself stays in the city's metres */
  constructor(readonly lift: Lift) { const game = (this.game = lift.at.game); rides.set(lift, this); last = this; game.extras.add(this); game.scene.add(this.lamp); jib.rest(); lift.men = this.up; if (painted()) { void this.fill(); this.named = new Named(game); void this.named.fill(); } }
  static of(lift: Lift, fresh: boolean): Ride { const r = rides.get(lift); if (r && !fresh) return r; r?.stop(); return new Ride(lift); }
  /** how high the car is */ private get high(): number { return this.lift.car.up; }
  /** the forty behind the glass */
  private async fill(): Promise<void> {
    // (forty with the four who are somebody: whoever of the crowd stands where one of them is, is left out)
    const all = STAND.map(({ at, facing }, i) => { const p = PASSENGERS[i % PASSENGERS.length]!; return new Standing({ ...p, at, face: (facing * 180) / Math.PI, y: -CAR.high } as Place, 7100 + i * 13, 0); });
    const { scene, camera } = this.game, view = new CrowdView(scene, camera, { bodies: 14, roster: nightRoster(14), most: RIDE.all, dye: nightDye, night: true, shade: new FloorShade() }); await view.make(); if (this.over) { view.stop(); return; } this.people = { view, all };
  }
  get done(): boolean { return this.aboard && this.at >= this.wave && !this.up.some((f) => f.alive && !f.yielded); }
  /** The stretch from bridge `n` to the next begins. Fresh: he stands on the roof there, and has counted them all */
  begins(n: 1 | 2 | 3 | 4, fresh: boolean): void {
    this.wave = n; this.sent = false; this.clear(); this.watched = 0; if (!fresh || n === 1) return;
    for (let i = 0; i < RIDE.all; i++) this.seen.add(i); this.aboard = true; this.at = n - 1; this.t = 9; this.rang = true; this.speed = 0; this.lift.stands(LEGS[n - 1]![0]); this.lift.on = true; this.game.put('roof');
  }
  /** whoever is still about from the last bridge goes */
  private clear(): void { for (const f of this.up) if (this.game.fight.foes.includes(f)) this.game.fight.remove(f); this.up.length = 0; this.boss = null; }
  /** the end of this stretch, in m up from the foot */
  private get next(): number { return LEGS[this.wave - 1]![1]; }
  /** the bell has rung for a bridge, and the forty are at it */
  get lit(): boolean { return this.rang; }

  /** one tick of the way up. Before he is on the roof the car waits for him */
  play(): void {
    const { game, roof, lift } = this, { door } = lift.at, { hero, fight } = game, p = hero.pos, here = (f: Foe): Vec => door.from(f.pos); this.t += DT;
    if (!this.aboard) { this.aboard = hero.grounded && Math.abs(p.x) < CAR.x && Math.abs(p.z) < CAR.z && Math.abs(p.y) < 0.3; if (!this.aboard) { this.t = 0; return; } lift.on = true; game.sound('lever', { x: 0, y: 0, z: 0 }); }
    if (Math.abs(p.y) < 0.4) STAND.forEach(({ at: [x, z] }, i) => { if (!this.seen.has(i) && Math.hypot(p.x - x, p.z - z) < RIDE.sees) { this.seen.add(i); if (this.seen.size % 5 === 0) game.sound('table_tap', { x, y: 0, z }); } });
    // (and slowly by himself, those next to him first, so that nobody looks for the last three while he fights)
    if ((this.since += DT) > RIDE.alone && this.seen.size < RIDE.all) { this.since = 0; let best = -1, far = Infinity; STAND.forEach(({ at: [x, z] }, i) => { const d = Math.hypot(p.x - x, p.z - z); if (!this.seen.has(i) && d < far) { far = d; best = i; } }); if (best >= 0) this.seen.add(best); }
    // they find him: when he has them all, or stood about for long enough
    const live = this.up.filter((f) => f.alive && !f.yielded); if (!this.sent && (this.wave > 1 || this.seen.size >= RIDE.all || this.t > RIDE.finds)) { this.sent = true; roof.at(this.wave); }
    if (this.sent) {
      if (fight.markedBy) roof.marked = true; const drones = live.filter((f) => (f.kind.id as string) === 'watcher').length;
      for (const c of roof.tick(DT, { men: live.length - drones, drones, braked: !!this.boss?.braked })) { const { x, y, z } = FROM[c.from], from = door.to(x, y, z), nav = lift.ways!, f = c.kind === 'winchman' ? fight.spawn('cleaver_boy', LEVEL, from, { own: FOREMAN, nav }) : send(fight, c.kind, LEVEL, from, { nav }); f.wake(); this.up.push(f); if (c.kind === 'watcher') { (f.mind as Watcher).ahead = () => (game.camera.aspect < 1 ? game.cam.yaw + Math.PI : null); if (painted()) game.wears(f, eyeBody(f)); } if (c.from.startsWith('walk-')) (f.mind as HookMan).across = true; if (c.kind === 'winchman') { this.boss = f.mind as Winchman; } }
      if (this.boss) this.boss.brake = door.to(3.4, 0, 0); for (const f of this.up) if (f.alive && here(f).y < -3) f.overboard();
      // (who can't get the drone down is not held up by it for ever: it has seen enough and flies off. It used to wait till it was 7 m from him by chance, but it hangs 5.5 m off, so whoever stood still had it there for good: 25 December 2026)
      this.watched = drones ? this.watched + DT : 0; if (this.watched > RIDE.eye) { const f = live.find((o) => (o.kind.id as string) === 'watcher')!; (f.mind as Watcher).leaves = true; if (this.watched > RIDE.eye + RIDE.off || Math.hypot(here(f).x - p.x, here(f).z - p.z) > 7) { roof.marked = true; fight.remove(f); this.up.splice(this.up.indexOf(f), 1); } }
    }
    // up: quick between the bridges, slow past one; and it does not leave the next one behind while somebody is still at him
    const left = this.next - this.high, busy = !this.sent || !roof.out || live.length > 0, slow = busy ? RIDE.slow : RIDE.passes, want = left < 0.05 || (this.boss?.braked && live.length) ? 0 : left < RIDE.bell ? (busy && left < 1 ? 0.04 : slow) : busy ? RIDE.fast : Math.min(RIDE.free, Math.sqrt(slow ** 2 + 2 * 1.6 * (left - RIDE.bell))), by = (busy ? 0.8 : 2) * DT; this.speed += Math.max(-by, Math.min(by, want - this.speed)); lift.rises = Math.min(this.speed * DT, Math.max(0, left));
    if (this.rang && left > RIDE.bell && this.high > LEGS[this.wave - 1]![0] + RIDE.past) this.rang = false;
    if (left < RIDE.bell && !this.rang) { this.rang = true; game.sound('duel_point', { x: 0, y: -1, z: 0 }); game.cue('every-bell'); }
    this.beam(busy);
    if (left < 2 && !this.waved) { this.waved = true; if (this.wave === 1) game.cue('bridge'); }
    if (left < 0.06 && !busy && this.at < this.wave) { this.at = this.wave; this.waved = false; }
  }
  /** the jib at the third bridge: it comes round low, and whoever does not slide under it is knocked down; the guards as well */
  readonly arm = new Jib(); private readonly lamp = new Mesh(new SphereGeometry(0.075, 12, 8), new MeshBasicNodeMaterial({ color: 0xffffff })); private readonly glow = new Color();
  private beam(busy: boolean): void {
    const { arm, game, lift: { at: { door } } } = this, { hero, fight } = game, me = fight.fighter, says = arm.tick(DT, busy && this.wave === 3 && this.sent), end = at(arm, 4);
    if (says === 'bell') { game.sound('duel_point', end); game.sound('lever', { x: JIB.x, y: 1, z: JIB.z }); } else if (says) game.sound('lever', end);
    const under = arm.under(hero.dodging, DT), him = arm.touches(hero.pos, me.floored ? 0.5 : 1.7, 'him'); if (him && !me.safe && !under) { const d = door.dir(him.x, him.z); if (me.scathe('beam', JIB.share, { x: d.x, y: 0, z: d.z }, JIB.knock, 'down')) game.sound('table_tap', hero.pos); arm.took('him'); }
    for (const f of this.up) { if (!f.alive || f.yielded || f.gone) continue; const at = arm.touches(door.from(f.pos), f.st === 'down' || f.st === 'fallen' ? 0.5 : 1.7, f); if (!at) continue; const d = door.dir(at.x, at.z); arm.took(f); f.hit({ amount: Math.max(1, Math.round(f.maxHp * JIB.share)), poise: 4, knock: JIB.knock, heavy: true, dx: d.x, dz: d.z }); }
    /* (hanging down it turns back in one tick: nobody sees that, and half way is no place to be drawn at) */ jib.was = Math.abs(arm.turn - jib.turn) > 1 ? arm.turn : jib.turn; jib.leant = jib.lean; jib.turn = arm.turn; jib.lean = arm.lean; jib.lit = arm.lit;
  }
  /** the stretch is left out: he stands on the roof at the next bridge */
  skip(): void { this.clear(); for (let i = 0; i < RIDE.all; i++) this.seen.add(i); this.aboard = this.sent = true; this.at = this.wave; this.speed = 0; this.waved = false; this.rang = true; this.lift.stands(LEGS[this.wave - 1]![1]); this.lift.on = true; this.game.put('roof'); }
  draw(dt: number): void {
    const tip = at(jib, JIB.long + 0.06); this.lamp.position.set(tip.x, tip.y, tip.z); (this.lamp.material as MeshBasicNodeMaterial).color.copy(this.glow.setRGB(0.12 + 5 * jib.lit, 0.05 + 1.5 * jib.lit, 0.03));
    this.named?.draw(dt, this.lit); const { people, game } = this; if (!people) return; this.clock += dt;
    // (forty faces light up when the bell rings, and go out again when the bridge has gone by)
    const h = game.hero.pos; for (const [i, s] of people.all.entries()) {
      const { facing, out, at: [x, z] } = STAND[i]!, to = this.lit ? out : facing; s.facing += Math.atan2(Math.sin(to - s.facing), Math.cos(to - s.facing)) * Math.min(1, dt * (2.5 + (i % 5) * 0.5));
      s.pose = this.lit ? (i % 3 === 0 ? 'shades' : i % 3 === 1 ? 'up' : null) : i % 3 === 0 ? 'talk' : i % 3 === 1 ? 'listen' : 'pockets';
      // (some look up when he lands, and so does whoever has him right over his head)
      s.look = this.aboard && (this.t < 4 + (i % 4) ? i % 3 !== 2 : Math.hypot(h.x - x, h.z - z) < 0.9) ? { x: h.x, y: h.y + 0.5, z: h.z } : null;
    }
    people.view.draw(dt, this.clock, game.camera.position, people.all.filter((_, i) => !TAKEN.has(i)), null);
  }
  stop(): void { if (this.over) return; this.over = true; const { game } = this; game.extras.delete(this); rides.delete(this.lift); if (last === this) last = null; this.lamp.removeFromParent(); this.people?.view.stop(); this.named?.stop(); this.clear(); }
}
const rides = new WeakMap<Lift, Ride>();
export const rideIn = (lift: Lift): Ride | undefined => rides.get(lift);
let last: Ride | null = null; /** the ride that is on now, whoever asks */ export const riding = (): Ride | null => last;

/** what a beat on the lift says and asks (`todo`: said beside the quest's step), in the car's metres */
type OnLift = Goes & { /** for whoever plays it by keys (tests/one/m7-keys.ts) */ readonly ride: Ride; readonly todo: { text: string; at?: Vec } | null };
/** what one of the two with their hooks asks of him, as long as one is up (tests/one/m7-roof.test.ts: the winch pulls its own man over, and his line can be cut) */
const hooks = (ride: Ride): { text: string } | null => (ride.up.some((f) => (f.kind.id as string) === 'hookman' && f.alive && !f.yielded) ? { text: 'Step aside from the hook, or cut its line' } : null);
/** The first stretch: up the plank, over from it on to the roof, the counting, and the two with their hooks, up to the second bridge. As long as he is not on it the rail's unseen edge is
 *  open there: whoever misses the roof is caught by aboard.ts */
export const faces = (lift: Lift): Beat => ({ fresh }) => {
  if (fresh) lift.city.put({ at: HEAP.to(PLANK_MARK.at.x, PLANK_MARK.at.y, PLANK_MARK.at.z), facing: HEAP.out }); lift.stands(STOPS[0]); lift.holds(); const ride = Ride.of(lift, true), rail = HEAP.to(PLANK.x, 2.6, 18.5), shut = lift.city.fight.phys.opens(rail, 1.2); let open = true;
  const shuts = (): void => { if (open) { open = false; shut(); } }, local = (x: number, y: number, z: number): Vec => lift.at.door.from(HEAP.to(x, y, z));
  const playing: OnLift = {
    ride,
    /* (up the steps first, and over the rail: straight at the roof the rail is in his way) */ get to() { if (ride.aboard) return null; const p = HEAP.from(lift.city.hero.pos), by = Math.abs(p.x - PLANK.x) < PLANK.half + 0.2; return p.z > PLANK.z1 - 0.2 && p.y > PLANK.high - 0.4 ? { x: 2.6, y: 0, z: -1.4 } : by && p.z > PLANK.z0 - 0.7 ? local(PLANK.x, PLANK.high, PLANK.z1 + 0.4) : local(PLANK.x, 0, PLANK.z0 - 0.4); },
    get count() { return ride.aboard ? `Faces ${ride.seen.size} / ${RIDE.all}` : null; }, get todo() { return !ride.aboard ? { text: 'Jump on the lift' } : ride.seen.size < RIDE.all && !ride.up.length ? { text: 'Walk over the glass' } : hooks(ride) ?? { text: 'Ride up to the next bridge' }; },
    tick() { ride.play(); if (ride.aboard) shuts(); return ride.done ? 'done' : 'on'; }, draw(_dt, k) { lift.shares(k); }, skip() { ride.skip(); }, stop() { shuts(); },
  };
  return playing;
};

/** the stretch of bridge `n`, and what stands on the screen as long as `kind` is up there */
const stretch = (n: 2 | 3 | 4, kind: string, text: string) => (lift: Lift): Beat => ({ fresh }) => {
  lift.holds(); const had = rideIn(lift), ride = had && !fresh ? had : Ride.of(lift, true); ride.begins(n, fresh);
  const eye = (): Foe | undefined => ride.up.find((f) => (f.kind.id as string) === kind && f.alive && !f.yielded);
  const playing: OnLift = {
    ride,
    // (the drone hangs 3.9 m up and 5.5 m off: just over the upper edge of the picture, unless the lens looks up a little)
    get shot() { return n === 2 && eye() ? (ride.game.camera.aspect < 1 ? { tilt: 0.16, boom: 1.35 } : { tilt: 0.12 }) : undefined; },
    /* (the task alone named no key, and he was knocked down by it twice) */ get prompt() { return n === 3 && ride.arm.danger ? { press: 'dodge' as const, text: 'Slide' } : null; },
    /* (over "Beat Winchman" the city shows a count, and no task) */ get count() { return n === 4 && eye() ? text : null; },
    get todo() { if (n === 3 && ride.arm.danger) return { text: 'Slide under the beam' }; const f = eye() ?? (n === 3 ? ride.up.find((o) => o.alive && !o.yielded) : undefined); return f ? { text, at: lift.at.door.from(f.pos) } : hooks(ride) ?? (ride.up.some((o) => o.alive && !o.yielded) ? null : { text: n === 4 ? 'Ride up to the top' : 'Ride up to the next bridge' }); },
    tick() { ride.play(); return ride.done ? 'done' : 'on'; }, draw(_dt, k) { lift.shares(k); }, skip() { ride.skip(); }, stop() {},
  };
  return playing;
};
/** From the second bridge to the third: the drone whose light must not stay on him, and one more with a hook */
export const drone = stretch(2, 'watcher', 'Hook the drone down');
/** over the third bridge: two guards, or four if the light has held him */
export const guards = stretch(3, 'shield', 'Fight round the winch');
/** up to the lift's head: the winchman, who is after the brake */
export const winchman = stretch(4, 'winchman', 'Keep him off the brake');
