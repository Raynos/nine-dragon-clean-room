// Mission 7, "Count the faces in the lift": from the plank over the first bridge onto the roof, and up. First he counts, through the glass; then they find him.
// Who comes at which bridge is roof-fight.ts's; the car and what goes by are lift.ts's; here is what happens in between, one stop after the other.
import type { Beat, Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { nightDye, nightRoster } from '../../crowd/wardrobe';
import { FloorShade } from '../../crowd/floor-shade';
import { Standing, type Place } from '../../crowd/gorge';
import { CrowdView } from '../../crowd/view';
import type { Foe } from '../../foes/foe';
import { send } from '../../foes/kinds';
import type { HookMan } from '../../foes/kinds/hookman';
import type { Winchman } from '../../foes/kinds/winchman';
import { PASSENGERS } from '../../hero/lift';
import { hash2 } from '../../core/rng';
import type { Goes } from '../plain';
import { painted } from '../m6/furnish';
import { CAR, car, passes, STOPS } from './lift';
import { LEVEL, Roof, type Side, WALK } from './roof-fight';

const DT = 1 / 60;
/** m/s between the bridges, and past one of them; how near it (m) the bell rings and the car slows; how near a face he counts it (m) */
export const RIDE = { fast: 1.7, slow: 0.55, bell: 7, past: 3, sees: 1.35, /** s after he is up there, if he counts nobody, till they find him */ finds: 24, all: 40 } as const;

/** where the forty stand, on the car's floor: five rows of eight, nobody quite in line; those by the glass look out over it, the rest over their shoulders */
export const STAND: readonly { at: readonly [number, number]; facing: number }[] = Array.from({ length: RIDE.all }, (_, i) => {
  const c = i % 8, r = Math.floor(i / 8), x = -3.4 + c * 0.97 + (hash2(i, 5) - 0.5) * 0.24, z = -2.45 + r * 1.22 + (hash2(i, 6) - 0.5) * 0.22; return { at: [x, z], facing: (r < 2 || (r === 2 && c % 2) ? Math.PI : 0) + (hash2(i, 7) - 0.5) * 0.9 };
});

/** where each side of the roof is: over the edge there he comes */
const FROM: Record<Side, Vec> = { left: { x: 0, y: 0.05, z: -2.4 }, right: { x: 0, y: 0.05, z: 2.4 }, open: { x: -3.4, y: 0.05, z: 0 }, rails: { x: 3.4, y: 0.05, z: 0 }, 'walk-left': { x: 0, y: 0.05, z: -CAR.z - WALK.off }, 'walk-right': { x: 0, y: 0.05, z: CAR.z + WALK.off } };

/** the ride as it stands: it goes on from beat to beat, as long as the place is there */
export class Ride implements Extra {
  /** up to which of the four bridges he has come; the first is where he gets on */ at = 0; aboard = false; t = 0; readonly seen = new Set<number>(); readonly roof = new Roof(); readonly up: Foe[] = []; private sent = false; private waved = false; /** the bell has rung for the bridge they are at (he gets on at one) */ private rang = true; private speed = 0; private boss: Winchman | null = null; private people: { view: CrowdView; all: Standing[] } | null = null; private over = false; private clock = 0;
  constructor(readonly game: Game) { rides.set(game, this); game.extras.add(this); game.moves = () => passes(game); passes(game); if (painted()) void this.fill(); }
  static of(game: Game, fresh: boolean): Ride { const r = rides.get(game); if (r && !fresh) return r; r?.stop(); return new Ride(game); }
  /** the forty behind the glass */
  private async fill(): Promise<void> {
    const all = STAND.map(({ at, facing }, i) => { const p = PASSENGERS[i % PASSENGERS.length]!; return new Standing({ ...p, at, face: (facing * 180) / Math.PI, y: -CAR.high } as Place, 7100 + i * 13, 0); });
    const { scene, camera } = this.game, view = new CrowdView(scene, camera, { bodies: 14, roster: nightRoster(14), most: RIDE.all, dye: nightDye, night: true, shade: new FloorShade() }); await view.make(); if (this.over) { view.stop(); return; } this.people = { view, all };
  }
  get done(): boolean { return this.aboard && this.at >= 1 && !this.up.some((f) => f.alive && !f.yielded); }
  /** the next bridge, in m up from the foot */
  private get next(): number { return STOPS[Math.min(this.at + 1, STOPS.length - 1)]!; }
  /** the bell has rung for a bridge, and the forty are at it */
  get lit(): boolean { return this.rang; }

  /** one tick of the way up. Before he is on the roof the car waits for him */
  play(): void {
    const { game, roof } = this, { hero, fight } = game, p = hero.pos; this.t += DT;
    if (!this.aboard) { this.aboard = hero.grounded && Math.abs(p.x) < CAR.x && Math.abs(p.z) < CAR.z && Math.abs(p.y) < 0.3; if (!this.aboard) { this.t = 0; car.goes(0); return; } game.sound('lever', { x: 0, y: 0, z: 0 }); }
    if (Math.abs(p.y) < 0.4) STAND.forEach(({ at: [x, z] }, i) => { if (!this.seen.has(i) && Math.hypot(p.x - x, p.z - z) < RIDE.sees) { this.seen.add(i); if (this.seen.size % 5 === 0) game.sound('table_tap', { x, y: 0, z }); } });
    // they find him: when he has them all, or stood about for long enough
    const live = this.up.filter((f) => f.alive && !f.yielded); if (!this.sent && (this.seen.size >= RIDE.all || this.t > RIDE.finds)) { this.sent = true; roof.at(1); }
    if (this.sent) {
      if (fight.markedBy) roof.marked = true; const drones = live.filter((f) => (f.kind.id as string) === 'watcher').length;
      for (const c of roof.tick(DT, { men: live.length - drones, drones, braked: !!this.boss?.braked })) { const f = send(fight, c.kind, LEVEL, { ...FROM[c.from] }); f.wake(); this.up.push(f); if (c.from.startsWith('walk-')) (f.mind as HookMan).across = true; if (c.kind === 'winchman') { this.boss = f.mind as Winchman; this.boss.brake = { x: 3.4, y: 0, z: 0 }; } }
      for (const f of this.up) if (f.alive && f.pos.y < -3) f.overboard();
    }
    // up: quick between the bridges, slow past one; and it does not leave the next one behind while somebody is still at him
    const left = this.next - car.up, busy = !this.sent || !roof.out || live.length > 0, want = left < 0.05 ? 0 : left < RIDE.bell ? (busy && left < 1 ? 0.04 : RIDE.slow) : RIDE.fast; this.speed += Math.max(-0.8 * DT, Math.min(0.8 * DT, want - this.speed)); car.goes(Math.min(this.speed * DT, Math.max(0, left)));
    if (this.rang && left > RIDE.bell && car.up > STOPS[this.at]! + RIDE.past) this.rang = false;
    if (left < RIDE.bell && !this.rang) { this.rang = true; game.sound('duel_point', { x: 0, y: -1, z: 0 }); game.cue('every-bell'); }
    if (left < 2 && !this.waved) { this.waved = true; game.cue('bridge'); }
    if (left < 0.06 && !busy) { this.at++; this.waved = false; }
  }
  /** the stretch is left out: he stands on the roof at the next bridge */
  skip(): void { for (const f of this.up) if (this.game.fight.foes.includes(f)) this.game.fight.remove(f); this.up.length = 0; for (let i = 0; i < RIDE.all; i++) this.seen.add(i); this.aboard = this.sent = true; this.at++; car.put(STOPS[this.at]!); this.game.put('roof'); }
  draw(dt: number): void {
    const { people, game } = this; if (!people) return; this.clock += dt;
    // (forty faces light up when the bell rings, and go out again when the bridge has gone by)
    for (const [i, s] of people.all.entries()) { s.pose = this.lit ? (i % 3 ? 'up' : 'shades') : i % 2 ? null : 'pockets'; }
    people.view.draw(dt, this.clock, game.camera.position, people.all, null);
  }
  stop(): void { if (this.over) return; this.over = true; const { game } = this; game.moves = null; game.extras.delete(this); rides.delete(game); this.people?.view.stop(); for (const f of this.up) if (game.fight.foes.includes(f)) game.fight.remove(f); }
}
const rides = new WeakMap<Game, Ride>();
export const rideIn = (game: Game): Ride | undefined => rides.get(game);

/** The first stretch: over from the plank, the counting, and the two with their hooks, up to the second bridge */
export const faces: Beat = ({ game, fresh }) => {
  if (fresh) { car.put(STOPS[0]); game.put('start'); } const ride = Ride.of(game, fresh);
  const playing: Goes & { readonly todo: { text: string; at?: Vec } | null } = {
    get to() { return ride.aboard ? null : { x: 0, y: 0, z: -1.6 }; }, get count() { return ride.aboard ? `Faces ${ride.seen.size} / ${RIDE.all}` : null; },
    get todo() { return ride.aboard ? null : { text: 'Jump on the lift' }; },
    tick() { ride.play(); return ride.done ? 'done' : 'on'; }, skip() { ride.skip(); }, stop() {},
  };
  return playing;
};
