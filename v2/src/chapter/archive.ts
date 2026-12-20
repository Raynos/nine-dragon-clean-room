import type { Vec } from '../core/hook';
import type { Ride } from '../core/rides';
import type { Game } from '../game/game';
import { M } from '../metrics';
import { ARCHIVE, ArchiveHardware, type ArchiveWater } from '../places/stack/archive';
import type { Offer } from './chapter';
import { CHALLENGES, type RunMode } from './challenges';

const DRONE = 'flood-archive-drone';
export const ARCHIVE_FLAGS = ['archive-files-returned', 'archive-echo'] as const;
type Phase = 'idle' | 'pair' | 'pump' | 'open' | 'fight' | 'records' | 'return' | 'complete';
type Choice = 'quiet' | 'fight';
type Lap = { mode: RunMode; began: number; crossing?: 'approach' | 'filing'; crossedOut: boolean; crossedBack: boolean };
const PHASES: readonly Phase[] = ['idle', 'pair', 'pump', 'open', 'fight', 'records', 'return', 'complete'];
const tapes = [
  { floor: 2, echo: 'Two short taps' }, { floor: 2, echo: 'One long chime' },
  { floor: 4, echo: 'Two short taps' }, { floor: 4, echo: 'One long chime' },
] as const;
const pairing = [2, 1, 3] as const;
const recordings = ['diver.floor4-taps', 'diver.floor2-chime', 'diver.floor4-chime'] as const;
const gap = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export interface ArchiveSave {
  phase: Phase;
  pairs: number;
  listening: boolean;
  crank: boolean;
  water: ArchiveWater;
  replay: boolean;
  loop?: boolean;
  choice?: Choice;
}
const fresh = (): ArchiveSave => ({ phase: 'idle', pairs: 0, listening: false, crank: false, water: 'flooded', replay: false });
export function readArchive(value: unknown): ArchiveSave {
  const state = fresh();
  if (!value || typeof value !== 'object') return state;
  const raw = value as Partial<ArchiveSave>;
  if (raw.phase && PHASES.includes(raw.phase)) state.phase = raw.phase;
  state.pairs = typeof raw.pairs === 'number' && Number.isInteger(raw.pairs) ? Math.max(0, Math.min(pairing.length, raw.pairs)) : 0;
  if (state.phase === 'pair' && state.pairs === pairing.length) state.phase = 'pump';
  state.listening = state.phase === 'pair' && raw.listening === true;
  state.crank = raw.crank === true;
  state.replay = raw.replay === true;
  if (state.replay && raw.loop === true && ['pump', 'open', 'fight', 'records', 'return'].includes(state.phase)) state.loop = true;
  if (raw.water === 'channel' || raw.water === 'dry') state.water = raw.water;
  if (raw.choice === 'quiet' || raw.choice === 'fight') state.choice = raw.choice;
  return state;
}

export class Archive {
  private save: ArchiveSave;
  private readonly hardware: ArchiveHardware;
  private readonly lift: Ride | undefined;
  private immersion = 0;
  private shaftOpen: boolean | null = null;
  private run: Lap | null = null;

  constructor(private readonly g: Game) {
    this.save = g.save.archive = readArchive(g.save.archive);
    if (this.completed && this.save.phase === 'idle') {
      this.save.phase = 'complete'; this.save.crank = true; this.save.water = 'channel';
    }
    this.hardware = new ArchiveHardware(g.fight.phys, this.save.water);
    if (this.completed && this.save.loop) this.run = { mode: 'practice', began: g.save.seconds, crossedOut: false, crossedBack: false };
    this.lift = g.rides.rides.find((r) => r.spec.id === ARCHIVE.lift);
    g.fight.on((e) => {
      // Ranged kills can land after dens.tick. Keep the victory as soon as its reward is paid.
      if (e.type === 'kill' && e.foe.den === DRONE && this.phase === 'fight') this.save.phase = 'records';
    });
    this.sync();
  }
  private get open(): boolean { return !!this.g.connections?.isOpen('ward'); }
  private get quiet(): boolean {
    const { g } = this;
    return this.open && !g.framed && !g.box && !g.shop && !g.fight.fighter.down && !g.fight.fighting;
  }
  private get recordsOpen(): boolean { return this.save.water !== 'flooded'; }
  get completed(): boolean { return this.g.log.flag('archive-files-returned'); }
  get phase(): Phase { return this.save.phase; }
  get lap() {
    const run = this.run, next = run && this.objective;
    return run && next ? { ...next, mode: run.mode, remaining: Math.max(0, CHALLENGES.ward.limit - (this.g.save.seconds - run.began)) } : null;
  }
  private get clue(): (typeof tapes)[number] | null {
    return this.save.listening && this.save.pairs < pairing.length ? tapes[pairing[this.save.pairs]] : null;
  }
  get state() {
    const s = this.save, { west, east, filing, progress } = this.hardware.state;
    return { phase: this.phase, pairs: s.pairs, clue: this.clue, fragments: tapes, crank: s.crank,
      west, east, filing, progress, water: s.water, route: s.choice ?? null, replay: s.replay,
      lift: this.completed, echo: this.g.log.flag('archive-echo') };
  }
  get objective(): { at: Vec; text: string } | null {
    if (!this.open) return null;
    switch (this.phase) {
      case 'pair': {
        const clue = this.clue;
        return clue ? { at: ARCHIVE.playback, text: `Match Floor ${clue.floor} · ${clue.echo}` }
          : { at: ARCHIVE.listener, text: `Listen for the next pair · ${this.save.pairs}/${pairing.length}` };
      }
      case 'pump': {
        if (!this.save.crank) return { at: ARCHIVE.crank, text: 'Find the dry return crank down the west stair' };
        return { at: ARCHIVE.valve, text: this.save.replay && !this.run ? 'Drain the east bay' : 'Transfer water to float the filing bridge' };
      }
      case 'open': {
        if (!this.hardware.settled) return { at: ARCHIVE.west, text: 'Wait for the water and filing bridge to settle' };
        if (this.run?.mode === 'timed') return this.run.crossedOut ? { at: ARCHIVE.quiet, text: 'Isolate the drone for the timed return' }
          : { at: ARCHIVE.bridge, text: 'Cross the raised filing bridge on the way out' };
        return { at: ARCHIVE.east, text: this.save.water === 'dry' ? 'Take the dry approach · Bypass or wake the archive drone'
          : 'Cross to the records · Bypass or wake the archive drone' };
      }
      case 'fight': return { at: ARCHIVE.drone, text: 'Break the drone’s searchlight and recover the records' };
      case 'records': return { at: ARCHIVE.ledger, text: 'Recover the housing list' };
      case 'return': return this.run?.mode === 'timed' && !this.run.crossedBack
        ? { at: ARCHIVE.bridge, text: 'Cross the raised filing bridge on the way back' }
        : this.run ? { at: ARCHIVE.entry, text: 'Return the copy to the dry passage' } : { at: ARCHIVE.wai, text: 'Bring the housing list up the dry stairs to Wai' };
      default: return null;
    }
  }
  start(): boolean {
    if (!this.open || this.phase !== 'idle' || this.completed) return false;
    this.save.phase = 'pair';
    this.g.bark('diver.echo');
    return true;
  }
  private sync(): void {
    this.hardware.set(this.save.water, this.recordsOpen);
    const open = this.completed;
    if (open === this.shaftOpen) return;
    this.shaftOpen = open;
    this.lift?.setShut(!open, undefined, false);
  }
  private armDrone(): void {
    const { g } = this, { dens } = g.fight, p = ARCHIVE.drone;
    if (dens.has(DRONE)) return;
    dens.add({ id: DRONE, name: 'Archive survey drone', level: 5, once: true,
      box: { min: { x: 14.5, y: p.y - .6, z: -79.8 }, max: { x: 21.8, y: p.y + 3.5, z: -68.7 } },
      foes: [{ kind: 'lookout', variant: 'archive_drone', at: p, facing: 0.45 }] });
  }
  tick(): void {
    this.sync();
    const { hero, fight, save } = this.g, run = this.run;
    if (run && Math.hypot(hero.pos.x - ARCHIVE.entry.x, hero.pos.z - ARCHIVE.entry.z) > 25) this.endTrial();
    else if (run?.mode === 'timed') {
      if (save.seconds - run.began > CHALLENGES.ward.limit || fight.fighter.down || fight.fighting) this.stopClock();
      else if (hero.grounded) this.trackCrossing(run, hero.pos);
    }
    if (this.phase !== 'fight') return;
    const { x, y, z } = hero.pos;
    if (!this.open || x < 4 || x > 22 || z < -80 || z > -64 || y < ARCHIVE.entry.y - .5 || y > ARCHIVE.wai.y - .5) {
      fight.dens.remove(DRONE);
      return;
    }
    this.armDrone();
    if (fight.dens.cleared(DRONE)) this.save.phase = 'records';
  }

  private trackCrossing(run: Lap, p: Vec): void {
    const back = this.phase === 'return';
    const part = this.phase === 'open' || back ? this.hardware.bridgePart(p) : null;
    if (part === (back ? 'east' : 'west')) run.crossing = 'approach';
    else if (part === 'filing') {
      if (run.crossing === 'approach') run.crossing = 'filing';
    } else {
      if (part && run.crossing === 'filing') {
        if (back) run.crossedBack = true;
        else run.crossedOut = true;
      }
      run.crossing = undefined;
    }
  }

  private startLap(mode: RunMode): void {
    const { g } = this;
    this.run = { mode, began: g.save.seconds, crossedOut: false, crossedBack: false };
    g.fight.dens.remove(DRONE);
    this.save = g.save.archive = { ...fresh(), phase: 'pump', pairs: pairing.length, crank: true, replay: true, loop: true };
    this.sync();
    g.say(mode === 'timed' ? `Floodgate lap · ${CHALLENGES.ward.limit} seconds · Cross the filing bridge both ways`
      : 'Floodgate practice · Cross the float and bring back the copy', 5);
  }
  private stopClock(): void {
    if (this.run?.mode !== 'timed') return;
    this.run.mode = 'practice';
    this.g.say('Floodgate clock ended · You can still operate the floodgate', 5);
  }
  private finishLap(): void {
    const run = this.run, { g } = this;
    if (!run) return;
    const crossed = run.crossedOut && run.crossedBack;
    const result = run.mode === 'timed' && crossed ? g.chapter!.challenges.complete('ward', g.save.seconds - run.began) : null;
    this.run = null;
    this.save.phase = 'complete';
    this.save.loop = undefined;
    if (result?.first) g.bark('diver.lap-first');
    const note = run.mode === 'timed' && !crossed ? 'For a timed result, cross the filing bridge in both directions' : 'Floodgate practice complete';
    g.say(result?.text ?? note, 5);
  }
  private endTrial(): void {
    this.run = null;
    this.g.fight.dens.remove(DRONE);
    this.save.phase = 'complete';
    this.save.loop = undefined;
    if (this.save.water === 'flooded') this.save.water = 'channel';
    this.sync();
    this.g.say('Floodgate trial ended · You can start again', 4);
  }
  moved(): void {
    const { g } = this, { hero } = g;
    this.hardware.move(hero);
    if (g.framed || !this.open || !this.hardware.submerged(hero.pos)) { this.immersion = 0; return; }
    if ((this.immersion += M.tick) < .55) return;
    this.immersion = 0;
    this.stopClock();
    hero.teleport({ ...ARCHIVE.entry, y: ARCHIVE.entry.y + M.bodySkin });
    g.rescue.placed();
    g.say('Deep water · Back at the dry return passage', 4);
  }

  offer(add: Offer): void {
    const { g } = this, s = this.save;
    if (!this.quiet) return;
    const lift = this.lift;
    if (g.riding) {
      if (this.completed && lift?.aboard !== null && lift?.at !== null && lift?.at !== undefined) {
        const dest = 1 - lift.at;
        add(g.hero.pos, .8, dest ? 'Take the lift up to the clinic' : 'Take the lift down to the records', () => lift.send(ARCHIVE.stops[dest]));
      }
      return;
    }
    if (s.phase === 'pair') this.pair(add);
    if (this.run) add(ARCHIVE.practice, 1.1, 'End the floodgate lap', () => this.endTrial());
    else if (s.replay && s.phase !== 'complete') add(ARCHIVE.listener, 1.55, 'End the dry recording trial', () => this.endTrial());
    if (s.phase === 'pump') {
      if (!s.crank) add(ARCHIVE.crank, 1.18, 'Set the dry return crank', () => { s.crank = true; g.bark('diver.crank'); });
      add(ARCHIVE.valve, 1.08, s.replay && !this.run ? 'Drain the east bay' : 'Transfer water to the float chamber', () => {
        if (!s.crank) { g.say('Set the dry return crank before transferring water', 3); return; }
        s.water = s.replay && !this.run ? 'dry' : 'channel';
        s.phase = 'open';
        this.sync();
        g.bark('diver.float');
      }, { hold: .65 });
    }
    if (s.phase === 'open' && this.hardware.settled) {
      add(ARCHIVE.quiet, 1.1, 'Isolate the drone’s power quietly', () => { s.choice = 'quiet'; s.phase = 'records'; });
      add(ARCHIVE.awaken, 1.02, 'Wake the archive survey drone', () => {
        this.stopClock();
        s.choice = 'fight'; s.water = 'dry'; s.phase = 'fight'; this.sync(); this.armDrone(); g.bark('diver.light');
      });
    }
    if (s.water === 'dry' && s.replay && this.hardware.settled && !g.log.flag('archive-echo')) add(ARCHIVE.echo, 1.65, 'Recover the submerged recording', () => {
      g.log.raise('archive-echo');
      g.bark('diver.recording');
      g.bark('visor.cancel');
    });
    if (s.phase === 'records') add(ARCHIVE.ledger, 1.5, 'Copy the recovered housing list', () => {
      s.phase = 'return';
      g.bark('diver.list');
    });
    if (s.phase === 'return' && this.run) add(ARCHIVE.entry, 1.6, 'Return the copy to the dry passage', () => this.finishLap());
    else if (s.phase === 'return') add(ARCHIVE.wai, 2.3, 'Bring the housing list to Wai', () => {
      s.phase = 'complete';
      if (!this.completed) {
        g.log.raise('archive-files-returned');
        g.prize('flood-archive');
        g.bark('diver.lift');
        this.sync();
      }
    });
    if (s.phase === 'complete') {
      add(ARCHIVE.listener, 1.55, 'Run the dry recording trial', () => {
        g.fight.dens.remove(DRONE);
        this.save = g.save.archive = { ...fresh(), phase: 'pump', pairs: pairing.length, crank: true, replay: true };
      });
      this.g.chapter!.challenges.offer(add, 'ward',
        [ARCHIVE.entry, 1.15, 'Start the floodgate lap'],
        [ARCHIVE.practice, 1.3, 'Practice the floodgate lap'],
        mode => this.startLap(mode));
      if (this.hardware.settled) add(ARCHIVE.valve, 1.25, s.water === 'channel' ? 'Drain the east bay' : 'Float the filing bridge', () => {
        s.water = s.water === 'channel' ? 'dry' : 'channel';
        this.sync();
      }, { hold: .65 });
    }
  }

  private pair(add: Offer): void {
    const { g } = this, s = this.save;
    const label = ({ floor, echo }: (typeof tapes)[number]) => `Floor ${floor} · ${echo}`;
    add(ARCHIVE.listener, 1.35, 'Listen to the archive fragment', () => {
      s.listening = true;
      if (this.clue) { g.say(label(this.clue), 5); g.bark(recordings[s.pairs]); }
    });
    if (!s.listening) return;
    for (const [i, fragment] of tapes.entries()) add(ARCHIVE.fragments[i], 1.35, `Pair ${label(fragment)}`, () => {
      if (i !== pairing[s.pairs]) { g.say('The floor number or echo does not match', 3); return; }
      s.listening = false; s.pairs++;
      if (s.pairs === pairing.length) { s.phase = 'pump'; g.bark('diver.pair'); }
    });
  }
}
