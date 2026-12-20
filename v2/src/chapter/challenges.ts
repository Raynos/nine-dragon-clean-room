import type { Vec } from '../core/hook';
import type { Offer } from './chapter';
import type { Game } from '../game/game';
import type { District } from '../ground/atlas';

export type RunMode = 'practice' | 'timed';
export const CHALLENGES = {
  square: { name: 'Laundry run', limit: 90, coins: 12, reward: { id: 'laundry-ribbon', name: 'Laundry ribbon', tint: 0xe46c5e } },
  station: { name: 'Parcel dispatch', limit: 42, coins: 17, reward: { id: 'luggage-cord', name: 'Cinnabar luggage cord', tint: 0xbd3829 } },
  market: { name: 'Wind print lap', limit: 100, coins: 18, reward: { id: 'heron-tail', name: 'Heron kite tail', tint: 0x71c2c4 } },
  steps: { name: 'Delivery rings', limit: 45, coins: 18, reward: { id: 'cart-tassel', name: 'Bell-ring cart tassel', tint: 0xd7a743 } },
  ward: { name: 'Floodgate lap', limit: 62, coins: 20, reward: { id: 'float-charm', name: 'Opal float charm', tint: 0xc9e1b1 } },
  vein: { name: 'Steam ascent', limit: 35, coins: 22, reward: { id: 'steam-streamer', name: 'Copper steam streamer', tint: 0xda8957 } },
} as const satisfies Record<District, { name: string; limit: number; coins: number; reward: { id: string; name: string; tint: number } }>;

type Gate = readonly [at: Vec, reach: number, label: string];
export interface StartLine { district: District; practice: Vec; timed: Vec; seen: number }

export type ChallengeTimes = Partial<Record<District, number>>;
const districts = Object.keys(CHALLENGES) as District[];
const seconds = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0;
export function readChallengeTimes(raw: unknown): ChallengeTimes {
  const out: ChallengeTimes = {};
  if (!raw || typeof raw !== 'object') return out;
  const saved = raw as ChallengeTimes;
  for (const id of districts) {
    const t = saved[id];
    if (seconds(t) && t <= (id === 'steps' ? 120 : CHALLENGES[id].limit)) out[id] = t;
  }
  return out;
}

/** The clock belongs to the live activity. A save only keeps completed runs. */
export class Challenges {
  private readonly times: ChallengeTimes;
  constructor(private readonly g: Game) {
    this.times = g.save.challengeTimes = readChallengeTimes(g.save.challengeTimes);
    const old = readChallengeTimes({ square: g.save.laundryBest, steps: g.save.trolley?.best });
    for (const d of ['square', 'steps'] as const) {
      const time = old[d];
      if (time !== undefined) this.times[d] = Math.min(this.times[d] ?? Infinity, time);
    }
  }
  // The street and minimap use the same two points and unlock conditions
  // as the interaction prompt. Keep a mark through a footstep or short hop.
  private readonly offered = new Map<District, StartLine>();
  offer(add: Offer, district: District, timed: Gate, practice: Gate, begin: (mode: RunMode) => void): void {
    const previous = this.offered.get(district);
    if (previous) previous.seen = this.g.time;
    else this.offered.set(district, { district, timed: timed[0], practice: practice[0], seen: this.g.time });
    add(...timed, () => begin('timed'));
    add(...practice, () => begin('practice'));
  }
  start(district: District): StartLine | null {
    const gate = this.offered.get(district);
    return gate && this.g.time - gate.seen < .45 ? gate : null;
  }
  best(district: District): number | null { return this.times[district] ?? null; }
  get records() {
    return districts.flatMap((district) => {
      const best = this.times[district];
      return best === undefined ? [] : [{ district, best, ...CHALLENGES[district] }];
    });
  }
  /** Stable reward IDs and tint for costumes and street props. */
  get cosmetics() { return this.records.map(({ district, reward }) => ({ district, ...reward })); }
  complete(district: District, time: number): { best: boolean; first: boolean; text: string } | null {
    const event = CHALLENGES[district];
    if (!seconds(time) || time > event.limit) return null;
    const previous = this.times[district], first = previous === undefined;
    const best = first || time < previous;
    if (best) this.times[district] = time;
    if (first && !(district === 'square' && this.g.log.flag('laundry-won'))) this.g.earn(event.coins);
    const prize = first ? ` · ${event.reward.name} earned` : best ? ' · Personal best' : '';
    return { best, first, text: `${event.name} · ${time.toFixed(2)} s${prize}` };
  }
}
