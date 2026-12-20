import type { Vec } from '../core/hook';
import type { Game } from '../game/game';
import { world } from '../ground/atlas';
import { vec } from '../ground/city';
import { PRESSURE, pressureDraft } from '../places/stack/heat';
import type { Offer } from './chapter';
import { CHALLENGES, type RunMode } from './challenges';

export const STEAM_CLIMB = {
  timed: vec(world([35.53, -60, 56.4])),
  practice: vec(world([31.5, -60, 57.15])),
  jets: PRESSURE.routes,
} as const;

type Route = 0 | 1;
type Mode = RunMode | 'free';
type Trial = { mode: Mode; began: number; route: Route | null; low: [boolean, boolean] };
const all = [0, 1] as const;
const keys = ['practice-steam-a', 'practice-steam-b'] as const;
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Two existing vent shafts can be used outside the emergency. A scored run must climb one from below. */
export class SteamClimb {
  private run: Trial | null = null;
  private readonly hot = [false, false];
  constructor(private readonly g: Game) {}

  get active(): boolean { return this.run !== null; }
  private get now(): number { return this.g.save.seconds; }
  private get blocked(): boolean {
    const { g } = this, c = g.chapter;
    if (!c || !g.connections?.isOpen('vein') || g.framed || g.fight.fighter.down || g.fight.fighting) return true;
    const surge = c.surge.state.phase, raid = c.defense.state.phase;
    return surge === 'warning' || surge === 'active' || raid === 'warning' || raid === 'fighting' || c.hawk.objective !== null || c.escape.state.phase !== 'idle';
  }
  get lap(): { at: Vec; text: string; mode: RunMode; remaining: number } | null {
    const r = this.run;
    if (!r || r.mode === 'free') return null;
    const h = this.g.hero.pos, route = r.route ?? (flat(h, PRESSURE.routes[0].at) <= flat(h, PRESSURE.routes[1].at) ? 0 : 1);
    const p = PRESSURE.routes[route];
    const at = r.route === null ? p.at : p.wheel;
    return { at, text: r.route === null ? `Ride the steam and steer ${p.heading} over the rail` : 'Touch the upper pressure wheel',
      mode: r.mode, remaining: Math.max(0, CHALLENGES.vein.limit - (this.now - r.began)) };
  }
  get state() {
    return { mode: this.run?.mode ?? 'idle', route: this.run?.route ?? null, lap: this.lap,
      jets: PRESSURE.routes.map((route, i) => ({ at: route.at, landing: route.landing, wheel: route.wheel, on: this.hot[i] })) };
  }

  private jet(i: Route, on: boolean): void {
    if (on === this.hot[i]) return;
    this.hot[i] = on;
    this.g.hero.place.setDraft(keys[i], on ? pressureDraft(PRESSURE.routes[i].at) : null);
  }
  private start(mode: Mode, route: Route | null = null): void {
    this.run = { mode, began: this.now, route, low: [false, false] };
    for (const i of all) this.jet(i, route === null || route === i);
    if (mode === 'practice') this.g.bark('chow.vent-practice');
    this.g.say(mode === 'timed' ? `Steam ascent · ${CHALLENGES.vein.limit} seconds · Ride either vent to its pressure wheel`
      : 'Jump and hold the umbrella open in the steam. Steer over the rail at the top.', 5);
  }
  private end(): void {
    this.run = null;
    for (const i of all) this.jet(i, false);
  }
  tick(): void {
    const r = this.run;
    if (!r) return;
    const { hero, rides } = this.g, h = hero.pos, d = flat(h, PRESSURE.yard);
    if (this.blocked || rides.carrying || d > 24) { this.end(); return; }
    if (r.mode === 'free') {
      const base = PRESSURE.routes[r.route!].at, time = this.now - r.began;
      if (time > 20 && (time > 29 || hero.st !== 'glide' || flat(h, base) > 2)) this.end();
      return;
    }
    if (r.mode === 'timed' && this.now - r.began > CHALLENGES.vein.limit) {
      r.mode = 'practice';
      this.g.say('Steam clock ended · The vents are still open for practice', 4);
    }
    if (h.y < PRESSURE.yard.y + 3 && r.route !== null) { r.route = null; r.low.fill(false); }
    for (const i of all) {
      const p = PRESSURE.routes[i].at, up = h.y - p.y;
      if (flat(h, p) > 1.7) continue;
      if (up >= -.25 && up < 3) r.low[i] = true;
      if (r.route === null && r.low[i] && up > 19 && up < 29 && hero.st === 'glide' && hero.vel.y > 0) r.route = i;
    }
  }

  offer(add: Offer): void {
    if (flat(this.g.hero.pos, PRESSURE.yard) > 20 || this.blocked || this.g.shop || this.g.box || this.g.riding) return;
    const r = this.run;
    if (!r) {
      this.g.chapter!.challenges.offer(add, 'vein',
        [STEAM_CLIMB.timed, 1.46, 'Start the steam ascent'],
        [STEAM_CLIMB.practice, 1.46, 'Practice the steam ascent'],
        mode => this.start(mode));
    }
    for (const i of all) {
      const route = PRESSURE.routes[i];
      if (!r || r.mode === 'free') add(route.at, 1.46, this.hot[i] ? 'Close the steam vent' : `Open the ${route.heading} steam vent`, () => {
        if (this.hot[i]) this.end(); else this.start('free', i);
      }, { hold: this.hot[i] ? 0 : .55 });
      if (r && r.mode !== 'free' && r.route === i) add(route.wheel, 1.45, 'Touch the upper pressure wheel', () => {
        const result = r.mode === 'timed' ? this.g.chapter!.challenges.complete('vein', this.now - r.began) : null;
        this.end();
        if (result?.first) this.g.bark('chow.vent-best');
        this.g.say(result?.text ?? 'Steam ascent practice complete', 5);
      }, { hold: .35 });
    }
    if (r && r.mode !== 'free') add(STEAM_CLIMB.timed, 1.25, 'End the steam ascent', () => this.end(), { hold: .65 });
  }
}
