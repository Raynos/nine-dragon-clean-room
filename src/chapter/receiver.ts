import type { Vec } from '../core/hook';
import type { Game } from '../game/game';
import { DISTRICTS, ORDER, type District } from '../ground/atlas';
import { RADIOS } from '../places/stack/receivers';
import type { Offer } from './chapter';
import type { ChapterLine } from './dialogue';

export interface Receiver {
  district: District;
  title: string;
  place: string;
  at: Vec;
  /** Degrees the front of the set faces, 0 = south. */
  front: number;
  /** Tenths of MHz. A physical detent every 0.2 MHz. */
  frequency: number;
  lines: readonly ChapterLine[];
  clue: string;
}

function set(district: District, place: string, title: string, frequency: number, lines: ChapterLine[], clue: string): Receiver {
  return { ...RADIOS[district], district, title, place, frequency, lines, clue };
}

export const RECEIVERS: readonly Receiver[] = [
  set('square', 'Pigeon Roofs', 'Flat thirty-one', 956,
    ['radio.square', 'radio.square-b'], 'Listen at the west end of Through-Tower’s platform.'),
  set('station', 'The Platform', 'The biscuit tin', 1022,
    ['radio.station', 'radio.station-b'], 'Look out over the goldfish, on the market landing.'),
  set('market', 'Goldfish Landing', 'A little red boot', 914,
    ['radio.market', 'radio.market-b'], 'Listen among the herb sellers off the long landing.'),
  set('steps', 'Herbalists’ Court', 'The unmarked lift', 996,
    ['radio.steps', 'radio.steps-b'], 'Ask for the old switchboard in the shared kitchen.'),
  set('ward', 'Shared Kitchen', 'Still ringing', 1058,
    ['radio.ward', 'radio.ward-b'], 'Follow the sound of the pump to the family ledge in the Vein.'),
  set('vein', 'Family Ledge', 'A moving aerial', 972,
    ['radio.vein', 'radio.vein-b'], 'Connect all six on a moving train, by the last bench of carriage three.'),
];
export const SIGNAL_FLAGS = [...ORDER.map((d) => 'radio-' + d), 'radio-families'];
export const MHZ = (f: number): string => (f / 10).toFixed(1);
const home = ['radio.train', 'radio.join', 'radio.meet', 'radio.home'] as const;

export class Airwaves {
  pending: Receiver | null = null;
  dial = 882;
  constructor(private readonly g: Game) {}
  has(r: Receiver): boolean { return this.g.log.flag('radio-' + r.district); }
  get saved(): Receiver[] { return RECEIVERS.filter((r) => this.has(r)); }
  get strength(): number {
    if (!this.pending) return 0;
    const distance = Math.abs(this.pending.frequency - this.dial);
    return distance <= 2 ? 5 : distance <= 6 ? 4 : distance <= 14 ? 3 : distance <= 26 ? 2 : distance <= 48 ? 1 : 0;
  }
  tune(n: number): void {
    if (Number.isFinite(n)) this.dial = Math.max(880, Math.min(1080, Math.round(n / 2) * 2));
  }
  hear(r: Receiver, reply = false): void {
    if (this.has(r) && !r.lines.some(line => line === this.g.saying?.id)) {
      this.g.recording(reply ? [...r.lines, 'shan.radio2'] : r.lines);
    }
  }
  join(): void {
    if (this.g.log.flag('radio-families')) for (const line of home) this.g.bark(line);
  }
  lock(): boolean {
    const r = this.pending;
    if (!r || this.strength !== 5) return false;
    this.pending = null;
    const id = 'radio-' + r.district;
    const first = !this.has(r);
    if (first) { this.g.log.raise(id); this.g.earn(8); }
    const directions = this.g.directions, pin = directions.active?.site;
    if (pin?.kind === 'radio' && pin.district === r.district) directions.follow(null);
    this.hear(r, first && r.district === 'square' && !this.g.log.flag('shot'));
    this.g.say(`Inspection tape ${this.saved.length}/6 · ${r.title} · Saved to log`, 4);
    this.advance();
    return true;
  }
  // If this was a player's first discovery they can hand the lead straight to Mei.
  advance(): void {
    const { log } = this.g, s = log.step('under-paint');
    if (s?.goal.do === 'use' && s.goal.at === 'dragon-gate-square:radio' && log.flag('radio-square')) {
      log.used(log.get('under-paint'), s);
    }
  }
  offer(add: Offer): void {
    for (const r of RECEIVERS) {
      if (!this.g.connections?.isOpen(r.district)) continue;
      const prompt = this.has(r) ? `Replay · ${r.title}`
        : r.district === 'square' ? 'Tune the rooftop set'
        : r.district === 'ward' ? 'Tune the switchboard'
        : 'Tune the inspection radio';
      add(r.at, 2.9, prompt, () => {
        if (this.has(r)) { this.hear(r); return; }
        this.dial = r.frequency > 980 ? 928 : 1030;
        this.pending = r;
      });
    }
  }
  aboard(add: Offer): void {
    const { g } = this, r = g.rides.carrying;
    if (r?.spec.skin !== 'train' || r.aboard !== 2 || r.onTop || r.v < 0.5 || g.fight.fighting ||
        g.log.flag('radio-families') || !RECEIVERS.every((s) => this.has(s))) return;
    const { pose: p } = r.cars[2], dz = -2.75;
    add({ x: p.x + Math.sin(p.yaw) * dz, y: p.y, z: p.z + Math.cos(p.yaw) * dz }, 1.85,
      'Patch all six tapes into the aerial', () => {
        g.log.raise('radio-families'); this.join(); g.earn(30);
        g.say('Occupied · All six streets connected. Replay in the log.', 5);
      });
  }
  get label(): string { return this.pending ? DISTRICTS[this.pending.district].name : ''; }
}
