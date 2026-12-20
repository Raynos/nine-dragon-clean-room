import type { Vec } from '../core/hook';
import type { Ride } from '../core/rides';
import type { Game } from '../game/game';
import { M } from '../metrics';
import { ARCHIVE, ArchiveHardware, type ArchiveWater } from '../places/stack/archive';
import type { Offer } from './chapter';

const DRONE = 'flood-archive-drone';
export const ARCHIVE_FLAGS = ['archive-files-returned', 'archive-echo'] as const;
type Phase = 'idle' | 'pair' | 'pump' | 'open' | 'fight' | 'records' | 'return' | 'complete';
type Choice = 'quiet' | 'fight';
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

  constructor(private readonly g: Game) {
    this.save = g.save.archive = readArchive(g.save.archive);
    if (this.completed && this.save.phase === 'idle') {
      this.save.phase = 'complete'; this.save.crank = true; this.save.water = 'channel';
    }
    this.hardware = new ArchiveHardware(g.fight.phys, this.save.water);
    this.lift = g.rides.rides.find((r) => r.spec.id === ARCHIVE.lift);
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
        return clue ? { at: ARCHIVE.fragments[pairing[this.save.pairs]], text: `Match Floor ${clue.floor} · ${clue.echo}` }
          : { at: ARCHIVE.listener, text: `Listen for the next pair · ${this.save.pairs}/${pairing.length}` };
      }
      case 'pump': return this.save.crank ? { at: ARCHIVE.valve, text: 'Set the reservoirs and float the filing bridge' }
        : { at: ARCHIVE.crank, text: 'Find the dry return crank down the west stair' };
      case 'open': return { at: ARCHIVE.east, text: 'Cross to the records · Bypass or wake the archive drone' };
      case 'fight': return { at: ARCHIVE.drone, text: 'Break the drone’s searchlight and recover the records' };
      case 'records': return { at: ARCHIVE.ledger, text: 'Recover the housing list' };
      case 'return': return { at: ARCHIVE.wai, text: 'Bring the housing list up the dry stairs to Wai' };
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
    dens.add({ id: DRONE, name: 'Archive survey drone', level: 5, once: true, coming: true,
      box: { min: { x: 14.5, y: p.y - .6, z: -79.8 }, max: { x: 21.8, y: p.y + 3.5, z: -68.7 } },
      foes: [{ kind: 'lookout', variant: 'archive_drone', at: p, facing: 0.45 }] });
  }
  tick(): void {
    this.sync();
    if (this.phase !== 'fight') return;
    this.armDrone();
    if (this.g.fight.dens.cleared(DRONE)) this.save.phase = 'records';
  }
  moved(): void {
    const { g } = this, { hero } = g;
    this.hardware.move(hero);
    if (g.framed || !this.open || !this.hardware.submerged(hero.pos)) { this.immersion = 0; return; }
    if ((this.immersion += M.tick) < .55) return;
    this.immersion = 0;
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
    if (s.phase === 'pump') {
      if (!s.crank) add(ARCHIVE.crank, 1.18, 'Set the dry return crank', () => { s.crank = true; g.bark('diver.crank'); });
      add(ARCHIVE.valve, 1.08, s.replay ? 'Drain the east bay' : 'Transfer water to the float chamber', () => {
        if (!s.crank) { g.say('Set the dry return crank before transferring water', 3); return; }
        s.water = s.replay ? 'dry' : 'channel';
        s.phase = 'open';
        this.sync();
        g.bark('diver.float');
      }, { hold: .65 });
    }
    if (s.phase === 'open' && this.hardware.settled) {
      add(ARCHIVE.quiet, 1.1, 'Isolate the drone’s power quietly', () => { s.choice = 'quiet'; s.phase = 'records'; });
      add(ARCHIVE.awaken, 1.02, 'Wake the archive survey drone', () => {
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
    if (s.phase === 'return') add(ARCHIVE.wai, 2.3, 'Bring the housing list to Wai', () => {
      s.phase = 'complete';
      if (!this.completed) {
        g.log.raise('archive-files-returned');
        g.prize('flood-archive');
        g.bark('diver.lift');
        this.sync();
      }
    });
    if (s.phase === 'complete') add(ARCHIVE.listener, 1.55, 'Run the dry recording trial', () => {
      g.fight.dens.remove(DRONE);
      this.save = g.save.archive = { ...fresh(), phase: 'pump', pairs: pairing.length, crank: true, replay: true };
    });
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
