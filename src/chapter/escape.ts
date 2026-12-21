import type { Vec } from '../core/hook';
import { fromCar, toCar } from '../core/rides';
import type { KindId } from '../foes/data';
import type { Foe } from '../foes/foe';
import { TrainNav } from '../foes/train-nav';
import type { Game } from '../game/game';
import type { Passer } from '../town/game';
import { evacuees } from './evacuees';
import { districtAt } from './connections';
import { DISTRICTS } from '../ground/atlas';
import { PLATFORMS } from '../ground/stack-rail';
import { ESCAPE } from '../places/stack/escape';
import { PRESSURE, pressureDraft } from '../places/stack/heat';
import { LINE_ID } from '../world/open-rides';
import type { Offer } from './chapter';

const QUEST = 'forty-thousand';
export const ESCAPE_CAR = 2;
export const ESCAPE_FLAGS = ['escape-seal', 'escape-release', 'escape-evacuated', 'escape-vent',
  'escape-shutter', 'escape-chalk', 'escape-ward-clear', 'escape-steps-clear', 'escape-han-clear', 'last-train'] as const;
const STATION = PLATFORMS.findIndex((p) => p.district === 'station');
const SQUARE = PLATFORMS.findIndex((p) => p.district === 'square');
const VENT = PRESSURE.routes[0];
const COLUMN = pressureDraft(VENT.at);
const DRAFT = 'escape-pursuit-vent';
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const changed = [...ESCAPE.breaks, ESCAPE.hanGate, ...ESCAPE.evacuationGates, ESCAPE.chalkGate];

export interface EscapeSave { leg: number; stop: number; departed?: number }
export function readEscape(value: unknown): EscapeSave {
  const s = value && typeof value === 'object' ? value as Partial<EscapeSave> : {};
  return {
    leg: typeof s.leg === 'number' && Number.isInteger(s.leg) ? Math.max(0, Math.min(ESCAPE.stops.length, s.leg)) : 0,
    ...(typeof s.departed === 'number' && Number.isFinite(s.departed) && s.departed >= 0 ? { departed: s.departed } : {}),
    stop: typeof s.stop === 'number' && Number.isInteger(s.stop) && !!PLATFORMS[s.stop] ? s.stop : STATION,
  };
}

type RouteFight = { id: string; flag: string; at: Vec; kinds: readonly KindId[] };
const fights: Record<string, RouteFight> = {
  ward: { id: 'escape-ward', flag: 'escape-ward-clear', at: { x: 49, y: 230, z: 42 }, kinds: ['visor_blade', 'lookout'] },
  steps: { id: 'escape-steps', flag: 'escape-steps-clear', at: { x: 22, y: 235.5, z: 68 }, kinds: ['visor_blade', 'visor_gunner'] },
  han: { id: 'escape-han', flag: 'escape-han-clear', at: { x: -88, y: 251.55, z: 59 }, kinds: ['cleaver_boy', 'red_pole', 'toll_shooter'] },
};

export class Escape {
  private readonly save: EscapeSave;
  private readonly rail;
  private readonly nav;
  private readonly walls;
  private readonly closed = new Set<string>();
  private readonly fights = new Map<RouteFight, Foe[]>();
  private drafted = false;
  private called = false;
  people: Passer[] = [];

  constructor(private readonly g: Game) {
    this.save = g.save.escape = readEscape(g.save.escape);
    if (this.save.departed !== undefined) this.save.departed = Math.min(this.save.departed, g.save.seconds);
    this.rail = g.rides.get(LINE_ID);
    this.nav = new TrainNav(this.rail, false);
    this.walls = g.fight.phys.addStatic(changed.map(({ at: p, axis, half }) => ({
      ...p, y: p.y + 1.35, hx: axis === 'x' ? .16 : half, hy: 1.39, hz: axis === 'z' ? .16 : half,
    })));
    for (const i of changed.keys()) this.walls.collider(i).setEnabled(false);
  }
  private get active(): boolean {
    const step = this.g.log.step(QUEST)?.goal;
    return !!step && ((step.do === 'activity' && step.id === 'escape') || this.sent);
  }
  private get sent(): boolean { return this.g.log.flag('last-train'); }
  private get branch() { return this.g.log.flag('pursue-ma') ? 'pursue' : this.g.log.flag('open-gates') ? 'gates' : null; }
  private get seal(): boolean { return this.g.log.flag('escape-seal'); }
  private get evacuated(): boolean { return this.g.log.flag('escape-evacuated'); }
  private get boarded(): boolean { return this.rail.aboard === ESCAPE_CAR && !this.rail.onTop; }
  private get phase() {
    if (!this.active || !this.branch) return 'idle';
    if (this.sent) return 'finale';
    if (this.save.leg === ESCAPE.stops.length) return this.boarded ? 'broadcast' : 'platform';
    return (['vein', 'ward', 'steps', 'market', 'square'] as const)[this.save.leg];
  }
  private get han() {
    if (this.g.log.flag('escape-shutter') || this.g.log.flag('escape-han-clear')) return 'open';
    if (this.g.log.flag('han-spared')) return 'waiting';
    if (this.g.log.flag('han-finished')) return 'threat';
    return 'none';
  }
  get state() {
    return { phase: this.phase, leg: this.save.leg, branch: this.branch, boarded: this.boarded, seal: this.seal, evacuated: this.evacuated,
      released: this.g.log.flag('escape-release'), han: this.han,
      chalk: this.g.log.flag('escape-chalk'), marked: this.g.log.flag('mei-safe') || this.g.log.isDone('under-paint'), obstacles: [...this.closed], vent: this.drafted,
      stop: this.save.stop, at: this.objective?.at ?? null } as const;
  }
  get checkpoint(): { at: Vec; on: string } | null {
    if (!this.active || !this.branch) return null;
    if (this.save.leg === ESCAPE.stops.length || this.sent) {
      const i = this.sent ? this.save.stop : STATION;
      return { at: this.g.chapter!.carriage.rearWaitAt(i), on: `${DISTRICTS[PLATFORMS[i].district].id}:platform` };
    }
    if (this.save.leg === 0) return { at: PRESSURE.yard, on: 'dragon-vein/V5' };
    if (this.save.leg === 1 && this.branch === 'gates') return { at: { x: -19.2, y: 220, z: -14.5 }, on: 'taiping-ward/W3' };
    return ESCAPE.stops[this.save.leg - 1];
  }

  private get paAt(): Vec { return fromCar(this.rail.cars[ESCAPE_CAR].pose, ESCAPE.pa); }
  get readyForFinale(): boolean {
    if (!this.active || !this.sent || !this.boarded || this.rail.at !== null || !this.g.hero.grounded || this.g.fight.fighting) return false;
    const p = toCar(this.rail.cars[ESCAPE_CAR].pose, this.g.hero.pos);
    return Math.abs(p.x) < .7 && Math.abs(p.y) < .23 && Math.abs(p.z - ESCAPE.pa.z) < 1.05;
  }
  /** The escape is an activity, so the usual ride objective has no timetable.
   * Report the platform we actually send the player to, including on Continue. */
  get trainIn(): number | null {
    const phase = this.phase;
    if ((phase !== 'platform' && phase !== 'finale') || this.g.riding || this.rail.aboard !== null) return null;
    const stop = this.sent ? this.save.stop : STATION;
    if (dist(this.g.hero.pos, this.g.chapter!.carriage.rearWaitAt(stop)) >= 14) return null;
    const eta = this.rail.eta(stop);
    // The dispatcher may be bringing this train forward. Do not flash a
    // full-loop time before that request has actually reached the driver.
    return eta <= 22 ? eta : null;
  }

  get objective(): { at: Vec; text: string } | null {
    const { g } = this, phase = this.phase;
    if (phase === 'idle') return null;
    if (phase === 'vein') {
      if (this.branch === 'pursue') {
        if (!this.seal) return this.pursuit();
      } else {
        if (!g.log.flag('escape-release')) return { at: ESCAPE.release, text: 'Raise the workers’ evacuation gates' };
        if (!this.evacuated) return { at: ESCAPE.passengers, text: 'Send the families through Pipe Gate' };
      }
    }
    if (phase === 'market' && this.han === 'waiting' && dist(g.hero.pos, ESCAPE.han) < 16) {
      return { at: ESCAPE.han, text: 'Follow the knock at Han’s service shutter' };
    }
    if (phase === 'market' && this.han === 'threat' && dist(g.hero.pos, ESCAPE.han) < 16) {
      return { at: fights.han.at, text: 'Clear Han’s shutter or take the market stair' };
    }
    if (phase === 'market' && Math.abs(g.hero.pos.x - ESCAPE.han.x) < 4.5 && g.hero.pos.z > 22) {
      return { at: ESCAPE.clothWay, text: 'Follow Cloth Way to Gate Hall' };
    }
    if (phase === 'square' && g.log.flag('escape-chalk')) {
      if (g.hero.pos.y > 257 && g.hero.pos.x < -21) return { at: ESCAPE.chalkRoof, text: 'Cross the roof and glide down towards the station' };
      if (g.hero.pos.x < ESCAPE.chalkWay.x - 2.5) return { at: ESCAPE.chalkWay, text: 'Follow Mei’s chalk up the rooftops' };
    }
    if (this.save.leg < ESCAPE.stops.length && !this.sent) return { at: ESCAPE.stops[this.save.leg].at,
      text: ['Reach Taiping Ward', 'Climb Eighteen Steps', 'Cut through West Market', 'Reach Dragon Gate Square', 'Get to Through-Tower Station'][this.save.leg] };
    if (this.boarded) return { at: this.paAt, text: this.sent ? 'Take your place in the last carriage' : 'Broadcast the order from the rear carriage' };
    if (this.rail.aboard !== null && !this.rail.onTop) {
      return { at: this.nav.path(g.hero.pos, this.paAt)?.[0] ?? this.paAt, text: 'Go to the rear carriage' };
    }
    const stop = this.sent ? this.save.stop : STATION;
    const at = g.chapter!.carriage.rearBoardAt(stop);
    const open = this.rail.at === stop && this.rail.doorOpen[ESCAPE_CAR][PLATFORMS[stop].door];
    const waiting = !open && dist(g.hero.pos, g.chapter!.carriage.rearWaitAt(stop)) < 2.5;
    return { at, text: waiting ? 'Wait here for carriage three' : 'Board carriage three of the last train' };
  }

  tick(): void {
    const { g } = this;
    if (this.active && this.branch && !this.sent) {
      const pursuit = this.branch === 'pursue';
      const elapsed = !(pursuit ? this.seal : this.evacuated) ? -1 :
        this.save.departed === undefined ? Infinity : Math.max(0, g.save.seconds - this.save.departed);
      this.people = evacuees(pursuit, elapsed, this.save.leg, g.hero.pos);
    } else if (this.people.length) this.people = [];
    if (!this.active || !this.branch) { this.syncWalls(); this.draft(false); this.clearFights(); return; }
    if (g.fight.fighter.down) { this.clearFights(); this.draft(false); return; }
    this.syncWalls();
    this.draft(this.phase === 'vein' && this.branch === 'pursue' && !this.seal && g.log.flag('escape-vent'));
    if (g.framed) return;
    if (this.save.leg === ESCAPE.stops.length || this.sent) { this.train(); return; }
    this.advance();
    this.encounters();
  }

  offer(add: Offer): void {
    const { g } = this;
    if (!this.active || g.framed || g.fight.fighter.down) return;
    if (this.phase === 'vein' && !g.fight.fighting) {
      if (this.branch === 'pursue' && !this.seal) {
        if (!g.log.flag('escape-vent')) add(VENT.at, 2, 'Use the pressure vent to follow Ma', () => {
          g.log.raise('escape-vent');
          this.draft(true);
          g.say('Hold the umbrella open in the column or take the repair stair.');
        }, { hold: .45 });
        add(ESCAPE.seal, 1.8, 'Take Ma’s emergency seal', () => { this.save.departed = g.save.seconds; g.log.raise('escape-seal'); g.bark('ma.seal'); }, { hold: .44 });
      } else if (this.branch === 'gates') {
        if (!g.log.flag('escape-release')) add(ESCAPE.release, 1.9, 'Raise the lower evacuation gates', () => {
          g.log.raise('escape-release');
          g.bark('chow.gates');
        }, { hold: g.log.flag('battery-lift') ? .5 : 1.2 });
        else if (!this.evacuated) add(ESCAPE.passengers, 2, 'Send the families to the last train', () => {
          this.save.departed = g.save.seconds;
          g.log.raise('escape-evacuated');
        }, { hold: g.log.flag('heat-balanced') ? .48 : .86 });
      }
    }
    if (this.phase === 'market' && this.han === 'waiting' && !g.fight.fighting) add(ESCAPE.han, 1.8, 'Answer Han’s knock', () => {
      g.bark('han.knock');
      g.log.raise('escape-shutter');
      this.syncWalls();
    });
    if (this.phase === 'square' && !g.log.flag('escape-chalk') && (g.log.flag('mei-safe') || g.log.isDone('under-paint'))) {
      add(ESCAPE.chalk, 2, 'Find Mei’s fresh chalk', () => { g.log.raise('escape-chalk'); g.bark('mei.escape'); });
    }
    if (this.phase === 'broadcast' && this.boarded && !g.fight.fighting) add(this.paAt, .85, 'Broadcast the order', () => {
      if (!this.boarded || !this.g.hero.grounded || this.sent) return;
      g.log.raise('last-train');
      g.bark('pang.send');
      this.depart();
    }, { hold: .65 });
  }

  private advance(): void {
    const { hero } = this.g, here = ESCAPE.stops[this.save.leg];
    if (!hero.grounded || this.g.riding || districtAt(hero.pos) !== here.district) return;
    if (this.save.leg === 0 && !(this.branch === 'pursue' ? this.seal : this.evacuated)) return;
    this.save.leg++;
  }

  private train(): void {
    const { g, rail } = this;
    if (this.sent && rail.aboard === null) {
      const near = PLATFORMS.findIndex((_, i) => rail.isOpen(i) && dist(g.hero.pos, g.chapter!.carriage.rearWaitAt(i)) < 13);
      if (near >= 0) this.save.stop = near;
    }
    const stop = this.sent ? this.save.stop : STATION, platform = PLATFORMS[stop];
    if (rail.aboard !== null && !rail.onTop && rail.at !== null) this.save.stop = rail.at;
    if (this.boarded && this.sent) { this.depart(); return; }
    const wait = g.chapter!.carriage.rearWaitAt(stop), near = dist(g.hero.pos, wait);
    if (this.boarded || near > 19 || g.riding) return;
    if (rail.at === stop && rail.doorOpen[ESCAPE_CAR][platform.door]) {
      rail.dwell({ least: 6 });
      if (!this.called) { this.called = true; g.bark('pang.last'); }
      return;
    }
    this.called = false;
    if (rail.eta(stop) > 22) {
      if (rail.at !== null && rail.at !== stop) rail.send(rail.spec.stops[stop].id);
      else if (near < 8) rail.bring(stop, 112, g.hero.pos);
    }
  }
  private depart(): void {
    const { rail } = this;
    if (rail.at === null) return;
    const to = rail.at === SQUARE ? STATION : SQUARE;
    rail.off = null;
    rail.send(rail.spec.stops[to].id);
  }

  /** The steam keeps an open umbrella until just above the landing. Keep
   * pointing up that column, then out across the lip to solid ground. */
  get rising(): 'under' | 'in' | 'over' | null {
    if (!this.drafted || this.seal) return null;
    const { pos:h, grounded } = this.g.hero;
    const gap = Math.hypot(h.x - COLUMN.x, h.z - COLUMN.z);
    if (!grounded && h.y >= COLUMN.y1 - (COLUMN.keeps ?? 0) && gap < 8) return 'over';
    if (gap > COLUMN.r || h.y < COLUMN.y0 || h.y > COLUMN.y1) return null;
    return grounded ? 'under' : 'in';
  }
  get landing(): Vec { return VENT.landing; }

  private pursuit() {
    const h = this.g.hero.pos;
    const rise = this.rising;
    if (rise === 'under') return { at: VENT.at, text: 'Hold jump to open the umbrella' };
    if (rise === 'in') return { at: VENT.landing, text: 'Ride the steam above the red main' };
    if (rise === 'over') return { at: VENT.landing, text: 'Glide to the landing above the vent' };
    if (h.y < 205.8) {
      if (h.x > 20 && h.y < 193 && !this.drafted)
        return { at: VENT.at, text: 'Follow Ma by vent or repair stair' };
      if (this.drafted && dist(h, VENT.at) < 6)
        return { at: VENT.at, text: 'Step into the steam or take the stairs' };
      return { at: ESCAPE.repairTop, text: 'Climb the repair stair after Ma' };
    }
    if (h.y < 214.4 && h.x < 13) return { at: ESCAPE.worksTop, text: 'Climb from the works to the red main' };
    if (h.y < 218 && h.x < 40) return { at: ESCAPE.upperStair, text: 'Cross the main to the pressure stair' };
    return { at: ESCAPE.seal, text: 'Take Ma’s seal at the top of the stair' };
  }

  private draft(on: boolean): void {
    if (on === this.drafted) return;
    this.drafted = on;
    this.g.hero.place.setDraft(DRAFT, on ? COLUMN : null);
  }
  private syncWalls(): void {
    const { g } = this, running = this.active && !this.sent, h = g.hero.pos;
    let update = false;
    for (const [i, w] of changed.entries()) {
      const han = w.id === 'han-shutter';
      const fallen = 'after' in w && this.save.leg >= w.after &&
        !(w.id === 'pressure-stair' && this.branch !== 'pursue') && !(w.id === 'pipe-gate' && this.branch !== 'gates');
      const market = han && this.save.leg <= 3 && (this.han === 'waiting' || this.han === 'threat');
      const evacuation = (w.id === 'warm-row-grille' || w.id === 'pipe-grille') && this.branch === 'gates' && !g.log.flag('escape-release');
      const chalk = w.id === 'chalk-ramp' && this.save.leg <= 4 && !g.log.flag('escape-chalk');
      // A fast courier can reach the ward while the last file is
      // still climbing. Hold back the physical gate until everybody clears.
      const crossing = fallen && w.id === 'pipe-gate' && this.people.some(f => f.pos.x < w.at.x + 0.92 && Math.abs(f.pos.z - w.at.z) < w.half);
      const want = running && ((fallen && !crossing) || market || evacuation || chalk);
      if (want === this.closed.has(w.id) || (want && dist(h, w.at) < w.half + 1.25)) continue;
      if (want) this.closed.add(w.id); else this.closed.delete(w.id);
      this.walls.collider(i).setEnabled(want);
      update = true;
    }
    if (update) g.fight.phys.refreshQueries();
  }

  private encounters(): void {
    const { g } = this, phase = this.phase;
    for (const [plan, foes] of this.fights) {
      if (!foes.every((f) => !f.alive)) continue;
      g.log.raise(plan.flag);
      this.fights.delete(plan);
    }
    if (phase === 'ward' && !g.log.flag('archive-family') && !g.log.flag('hawk-spared')) this.ambush(fights.ward);
    if (phase === 'steps' && !g.log.flag('brake-strap')) this.ambush(fights.steps);
    if (phase === 'market' && this.han === 'threat' && this.ambush(fights.han)) g.bark('visor.han');
  }
  private ambush(f: RouteFight): boolean {
    const { g } = this, { hero, fight } = g;
    if (g.log.flag(f.flag) || this.fights.has(f) || dist(hero.pos, f.at) > 11) return false;
    const guard = f.kinds.map((kind, i) => {
      const p = { ...f.at, x: f.at.x + (i % 2 ? -1 : 1) * (1.2 + i * .22), z: f.at.z + i * 1.3 };
      const at = g.nav.nearest(p, 2.25);
      if (!at || Math.abs(at.y - p.y) > 1.5 || !fight.ready(at) || dist(at, hero.pos) < 1.8) return null;
      return { at, kind };
    });
    if (guard.some((p) => p === null)) return false;
    const wave = guard.map((p) => { const foe = fight.spawn(p!.kind, 5, p!.at, { den: f.id }); foe.wake(); return foe; });
    this.fights.set(f, wave);
    return true;
  }
  private clearFights(): void {
    if (!this.fights.size) return;
    for (const foe of [...this.fights.values()].flat()) { this.g.fight.shots.discard(foe); this.g.fight.remove(foe); }
    this.fights.clear();
  }
}
