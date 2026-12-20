import type { Vec } from '../core/hook';
import { fromCar } from '../core/rides';
import { PITCH } from '../course/car-plan';
import type { Game } from '../game/game';
import { POCKET } from '../game/shop';
import { world } from '../ground/atlas';
import { vec } from '../ground/city';
import { PLATFORMS } from '../ground/stack-rail';
import type { P3 } from '../places/build';
import { footbridge } from '../places/stack/footbridge';
import { SORTER, YARD } from '../places/stack/yard-fight';
import { LINE_ID } from '../world/open-rides';
import type { Offer } from './chapter';
import { CHALLENGES, type RunMode } from './challenges';

const stop = PLATFORMS.findIndex((p) => p.district === 'station');
const square = PLATFORMS.findIndex((p) => p.district === 'square');
const platform = PLATFORMS[stop], rear = 2, door = platform.door;
const JAM_GAP = 170, JAM_TIME = 23, DISPATCH_TIME = CHALLENGES.station.limit, RELAY_TIME = 36;
const at = (p: P3): Vec => vec(world(p));
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const windows = [2.45, 3.65, -2.55] as const;
const codes = [
  { color: 'Amber', symbol: 'Triangle', glyph: '▲' }, { color: 'Blue', symbol: 'Circle', glyph: '●' },
  { color: 'Jade', symbol: 'Square', glyph: '■' }, { color: 'Amber', symbol: 'Circle', glyph: '●' },
  { color: 'Blue', symbol: 'Square', glyph: '■' }, { color: 'Jade', symbol: 'Triangle', glyph: '▲' },
] as const;
type Code = (typeof codes)[number];
type PassengerStage = 'windows' | 'seat' | 'choose' | 'relay' | 'meet' | 'done';
type PassengerRun = { phase: PassengerStage; windows: number; relay?: { leg: 0 | 1; until: number } };
type JamRun = { phase: 'isolate' | 'release'; until: number };
type DispatchRun = { mode: RunMode; began: number; moved: number; serial: number };
export interface StationSave {
  passenger?: PassengerRun;
  nextJam: number;
  jam?: JamRun;
  followup?: 'riding' | 'waiting';
  lastJam?: 'rescued' | 'missed' | 'checked';
  dispatchBest: number;
}
export const STATION_FLAGS = ['station-footbridge'] as const;

const initial = (): StationSave => ({ nextJam: 90, dispatchBest: 0 });
const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const stages: readonly PassengerStage[] = ['windows', 'seat', 'choose', 'relay', 'meet', 'done'];
export function readStation(value: unknown, seconds: number): StationSave {
  const state = initial();
  if (!value || typeof value !== 'object') return state;
  const raw = value as Partial<StationSave>;
  if(raw.lastJam==='rescued'||raw.lastJam==='checked'||raw.lastJam==='missed')state.lastJam=raw.lastJam;
  if (finite(raw.nextJam)) state.nextJam = Math.max(0, Math.min(raw.nextJam, seconds + JAM_GAP));
  if (finite(raw.dispatchBest)) state.dispatchBest = Math.max(0, Math.min(3, Math.floor(raw.dispatchBest)));
  if (raw.followup === 'riding' || raw.followup === 'waiting' || raw.jam?.phase === 'isolate' || raw.jam?.phase === 'release') {
    state.followup = 'waiting';
    state.lastJam = 'missed';
    if (raw.jam) state.nextJam = seconds + JAM_GAP;
  }
  const p = raw.passenger;
  if (!p || !stages.includes(p.phase)) return state;
  state.passenger = { phase: p.phase === 'relay' ? 'choose' : p.phase, windows: p.phase === 'windows' && finite(p.windows)
    ? Math.max(0, Math.min(2, Math.floor(p.windows))) : p.phase === 'windows' ? 0 : 3 };
  if (p.phase === 'relay' && p.relay && (p.relay.leg === 0 || p.relay.leg === 1) && finite(p.relay.until) && p.relay.until > seconds) {
    state.passenger.phase = 'relay';
    state.passenger.relay = { leg: p.relay.leg, until: Math.min(p.relay.until, seconds + RELAY_TIME) };
  }
  return state;
}

export class Station {
  readonly dispatchDesk = at(YARD.dispatch);
  readonly dispatchPractice = { ...this.dispatchDesk, x: this.dispatchDesk.x + 2.55, z: this.dispatchDesk.z - .65 };
  readonly scanner = at([34, 11, 14.2]);
  readonly handoff = at([53, 5, 39]);
  readonly inspector = at([53, 11, 14.7]);
  readonly bridge = at([57, 11, 13.1]);
  readonly isolator = at([44, 11, 10.2]);
  private readonly save: StationSave;
  private readonly rail;
  private readonly unlockBridge: () => void;
  private run: DispatchRun | null = null;
  private serial = 0;
  private lastStop: number | null = null;
  private heldForSearch = false;

  constructor(private readonly g: Game) {
    this.rail = g.rides.get(LINE_ID);
    this.save = g.save.station = readStation(g.save.station, g.save.seconds);
    this.unlockBridge = footbridge(g.fight.phys, this.completed);
    if (this.completed) this.save.passenger = { phase: 'done', windows: 3 };
    else if (this.save.passenger?.phase === 'done') this.save.passenger.phase = 'meet';
  }
  private get open(): boolean { return !!this.g.connections?.isOpen('station'); }
  private get quiet(): boolean {
    const { g } = this;
    return this.open && !g.framed && !g.box && !g.shop && !g.fight.fighting && !g.fight.fighter.down && !g.fight.boss.holds;
  }
  private get trainQuest(): boolean {
    return this.g.log.live().some(({ quest, step }) => quest.main &&
      (quest.id === 'forty-thousand' || step.goal.do === 'ride' || step.goal.do === 'carriage' ||
       step.goal.do === 'scene' && step.goal.id === 'carriage-three'));
  }
  private get stoppedHere(): boolean { return this.rail.at === stop && this.rail.to === null; }
  private get insideRear(): boolean { return this.rail.aboard === rear && !this.rail.onTop; }
  private get now(): number { return this.g.save.seconds; }
  private get followupAt(): Vec { return vec(PLATFORMS[square].wait); }
  get completed(): boolean { return this.g.log.flag('station-footbridge'); }
  get phase(): PassengerStage | null { return this.save.passenger?.phase ?? null; }
  get jam(): { phase: JamRun['phase']; seconds: number; target: Vec } | null {
    const run = this.save.jam;
    return run ? { phase: run.phase, seconds: Math.max(0, run.until - this.now),
      target: run.phase === 'isolate' ? this.isolator : this.window(0) } : null;
  }
  get passenger(): { at: Vec; caught: boolean } | null {
    if (this.save.followup) return { at: this.save.followup === 'riding' ? this.seat : this.followupAt, caught: false };
    if (this.save.jam) return { at: this.window(0), caught: true };
    if (this.phase === 'meet') return { at: this.bridge, caught: false };
    return null;
  }

  start(): boolean {
    if (!this.open || this.phase || this.completed || this.trainQuest || this.g.framed) return false;
    this.save.passenger = { phase: 'windows', windows: 0 };
    this.g.bark('pang.passenger');
    return true;
  }

  private window(z: number): Vec {
    const [x, y, pz] = platform.wait, side = door === 0 ? 1 : -1;
    return { x: x + platform.sideZ * side * (PITCH - z), y, z: pz - platform.sideX * side * (PITCH - z) };
  }
  private get seat(): Vec { return fromCar(this.rail.cars[rear].pose, { x: 0.35, y: 0, z: -2.6 }); }
  private get readyToBoard(): boolean { return this.stoppedHere && this.rail.doorOpen[rear][door]; }
  private boardTarget(h: Vec): Vec {
    const wait = this.window(0);
    const aligned = Math.abs((h.x - wait.x) * platform.sideZ - (h.z - wait.z) * platform.sideX) < 0.58;
    return this.readyToBoard && aligned && distance(h, wait) < 3.6
      ? fromCar(this.rail.cars[rear].pose, { x: 0, y: 0, z: 0 }) : wait;
  }
  private label(code: Code): string { return `${code.color} ${code.symbol} ${code.glyph}`; }

  get sorting(): boolean { return !!this.run; }

  get dispatch() {
    const r = this.run;
    if (!r) return null;
    const target = (r.serial + r.moved) % 3, crate = codes[(r.serial + 2 * r.moved) % codes.length];
    const decoys = [codes.find((c) => c !== crate && c.color === crate.color)!, codes.find((c) => c !== crate && c.symbol === crate.symbol)!];
    const elapsed = this.now - r.began;
    return { crate, moved: r.moved, mode: r.mode, seconds: Math.max(0, DISPATCH_TIME - elapsed), best: this.save.dispatchBest,
      bestTime: this.g.chapter?.challenges.best('station') ?? null,
      cars: [0, 1, 2].map((index) => {
        const progress = ((elapsed + 3 * index) % 9) / 9;
        const code = index === target ? crate : decoys[(index - target + 2) % 3];
        // Bay one is on the left facing the register from the scales.
        const at = { ...this.dispatchDesk, x: this.dispatchDesk.x + (1 - index) * SORTER.pitch, z: this.dispatchDesk.z - SORTER.depth };
        return { index, code, at, progress, loading: progress >= 0.2 && progress <= 0.68 };
      }) };
  }
  get objective(): { at: Vec; text: string } | null {
    const jam = this.jam, dispatch = this.dispatch, p = this.save.passenger, h = this.g.hero.pos;
    if (!this.open || this.trainQuest) return null;
    if (jam) return { at: jam.target, text: jam.phase === 'isolate' ? 'Isolate the jammed door' : 'Release the jammed door' };
    if (dispatch) {
      const car = dispatch.cars.find((c) => c.code === dispatch.crate)!;
      return { at: car.at, text: `Dispatch · ${this.label(dispatch.crate)} · ${dispatch.moved}/3 loaded` };
    }
    if (this.save.followup && !(p && p.phase !== 'done')) return { at: this.followupAt, text: 'Check on the passenger at Dragon Gate Square' };
    if (!p) return null;
    switch (p.phase) {
      case 'windows': return { at: this.window(windows[p.windows]), text: `Trace carriage three · Window ${p.windows + 1}/3` };
      case 'seat': return { at: this.insideRear ? this.seat : this.boardTarget(h), text: 'Lift the false seat in carriage three' };
      case 'choose': return { at: this.scanner, text: 'Disable the ticket scanner or pick up a parcel at dispatch' };
      case 'relay': return { at: p.relay?.leg === 0 ? this.handoff : this.inspector, text: 'Run the parcel relay' };
      case 'meet': return { at: this.bridge, text: 'Meet the stowaway by the maintenance footbridge' };
      default: return null;
    }
  }

  tick(): void {
    const { g, rail } = this;
    const p = this.save.passenger, d = this.dispatch, jam = this.save.jam;
    if (d && ((!d.seconds && d.mode === 'timed') || distance(g.hero.pos, this.dispatchDesk) > 15 || g.fight.fighter.down || this.trainQuest || g.fight.fighting)) this.endDispatch(false);
    if (p?.phase === 'relay' && (!p.relay || p.relay.until <= this.now)) {
      p.phase = 'choose'; p.relay = undefined;
      g.say('Relay missed · Try the parcel again or use the ticket scanner', 4);
    }
    if (this.save.followup === 'riding' && rail.at === square && rail.doorOpen[rear][PLATFORMS[square].door]) {
      this.save.followup = 'waiting';
    }
    if (jam && (jam.until <= this.now || this.trainQuest || g.fight.fighter.down)) this.finishJam(false);
    if (rail.at !== stop) this.heldForSearch = false;
    if (!this.heldForSearch && this.quiet && !this.trainQuest && p && (p.phase === 'windows' || p.phase === 'seat') &&
        this.stoppedHere && distance(g.hero.pos, this.window(0)) < 7 && !this.save.jam) {
      this.heldForSearch = true;
      rail.dwell({ least: 7 });
    }
    const arriving = rail.at === stop && this.lastStop !== stop;
    this.lastStop = rail.at;
    if (!arriving || !this.quiet || this.trainQuest || !g.log.isDone('price-on-your-arm') || this.save.jam || d ||
        this.now < this.save.nextJam || this.save.followup || (p && p.phase !== 'done') ||
        distance(g.hero.pos, this.window(0)) > 17 || !rail.jamDoor(rear, door)) return;
    this.save.jam = { phase: 'isolate', until: this.now + JAM_TIME };
    g.bark('pang.jam');
  }

  private finishJam(rescued: boolean): void {
    this.rail.releaseDoor();
    this.rail.dwell({ most: rescued ? 4 : 1 });
    this.save.jam = undefined;
    this.save.followup = rescued ? undefined : 'riding';
    this.save.lastJam = rescued ? 'rescued' : 'missed';
    this.save.nextJam = this.now + JAM_GAP;
    if (rescued) this.g.earn(12);
    this.g.bark(rescued ? 'pang.jam-clear' : 'pang.jam-miss');
  }
  private endDispatch(done: boolean): void {
    const r = this.run;
    if (!r) return;
    this.run = null;
    if (r.mode === 'timed') this.save.dispatchBest = Math.max(this.save.dispatchBest, r.moved);
    const result = done && r.mode === 'timed' ? this.g.chapter!.challenges.complete('station', this.now - r.began) : null;
    if (result && !result.first) this.g.earn(9);
    if (done) this.g.bark(result?.first ? 'pang.lap-first' : 'pang.dispatch-good');
    this.g.say(result?.text ?? (done && r.mode === 'practice' ? 'Dispatch practice complete · All three crates loaded' : `Dispatch ended · ${r.moved}/3 crates loaded`), 4);
  }

  private startDispatch(mode: RunMode): void {
    this.run = { mode, began: this.now, moved: 0, serial: this.serial++ };
    this.g.bark('pang.dispatch');
    this.g.say('Step on the matching stamp. Wait for LOAD.', 2.65);
  }

  offer(add: Offer): void {
    const { g } = this, p = this.save.passenger, jam = this.jam, d = this.dispatch;
    if (!this.quiet || this.trainQuest) return;
    if (p?.phase === 'seat' && this.insideRear) add(this.seat, 1.15, 'Lift the false seat', () => {
      p.phase = 'choose'; g.bark('tenant.stowaway'); g.bark('pang.scanner');
    });
    if (g.riding) return;
    if (jam) add(jam.target, 1.9, jam.phase === 'isolate' ? 'Isolate the door motor' : 'Pull the emergency release', () => {
      if (jam.phase === 'isolate') this.save.jam!.phase = 'release';
      else this.finishJam(true);
    }, { hold: jam.phase === 'release' ? 0.65 : 0 });
    if (this.save.followup === 'waiting') add(this.followupAt, 2.6, 'Check on the passenger', () => {
      this.save.followup = undefined;
      this.save.lastJam = 'checked';
      g.bark('tenant.platform');
    });
    if (d) {
      add(this.dispatchDesk, 1.1, 'End the dispatch run', () => this.endDispatch(false), { small: true });
      for (const car of d.cars) add(car.at, 1.15,
        `Car ${car.index + 1} · ${this.label(car.code)}${car.loading ? ' · Load' : ' · Wait'}`, () => {
          if (!this.run || !car.loading || d.mode === 'timed' && !d.seconds) return;
          if (car.code !== d.crate) { g.say('Wrong car · Match the colour and symbol', 2); g.bark('pang.dispatch-bad'); return; }
          this.run.moved++;
          if (this.run.moved === 3) this.endDispatch(true);
        });
    } else if (!jam && p?.phase !== 'choose' && p?.phase !== 'relay') {
      this.g.chapter!.challenges.offer(add, 'station',
        [this.dispatchDesk, 1.9, 'Start parcel dispatch'],
        [this.dispatchPractice, 1.65, 'Practice parcel dispatch'],
        mode => this.startDispatch(mode));
    }
    if (!p) return;
    if (p.phase === 'windows' && this.stoppedHere) add(this.window(windows[p.windows]), 1.15, `Inspect window ${p.windows + 1} of carriage three`, () => {
      p.windows++;
      const last = p.windows === windows.length;
      this.rail.dwell({ least: last ? 8 : 4 });
      if (last) { p.phase = 'seat'; g.bark('pang.window'); }
    });
    if (p.phase === 'choose') {
      add(this.scanner, 1.65, 'Disable the ticket scanner', () => { p.phase = 'meet'; g.bark('you.scanner'); }, { hold: 0.8 });
      add(this.dispatchDesk, 1.8, 'Pick up an inspector’s parcel', () => {
        p.phase = 'relay'; p.relay = { leg: 0, until: this.now + RELAY_TIME }; g.bark('you.relay');
      });
    }
    if (p.phase === 'relay' && p.relay) add(p.relay.leg === 0 ? this.handoff : this.inspector, 1.8, 'Hand over the parcel', () => {
      if (p.relay?.leg === 0) { p.relay.leg = 1; g.bark('pang.relay'); }
      else { p.phase = 'meet'; p.relay = undefined; }
    });
    if (p.phase === 'meet') add(this.bridge, 2, 'Meet the stowaway', () => {
      p.phase = 'done';
      g.log.raise('station-footbridge');
      this.unlockBridge();
      g.bark('pang.bridge');
      g.bark('tenant.bridge');
      g.progress.save.buns = Math.min(POCKET, g.progress.save.buns + 1);
      g.earn(16);
    });
  }
}
