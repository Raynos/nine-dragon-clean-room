// Those of the queue whom he sees on the way down: whoever runs for the iron door, and the first of them, who have come up behind him.
import type { Vec } from '../../core/hook';
import type { Live } from '../../crowd/view';
import type { StreetVoiceId } from '../../town/lines';
import { V } from './river';

const VOICES: readonly StreetVoiceId[] = ['porter', 'shop', 'granny', 'tiles', 'bun', 'skewer'];
export class Runner implements Live {
  readonly who: Live['who']; readonly pos = V(0, 0, 0); readonly vel = V(0, 0, 0); doing: Live['doing'] = 'stand'; look: Live['look'] = null; far = 0; readonly idle = false; act: Live['act'] = null; job: Live['job'] = null;
  constructor(readonly n: number, at: Vec, public facing = Math.PI / 2) { this.who = { id: `m11/${n}`, role: 'stroller', kind: n % 9 === 4 ? 'child' : undefined, voice: VOICES[n % VOICES.length], seed: 2100 + (n % 60) * 13, pace: 1, stops: [], walks: [] }; Object.assign(this.pos, at); }
}
/** the front of the queue, close together, two and three abreast: its first at `at`, the others behind them the way `facing` comes from */
export const front = (n: number, at: Vec, facing: number, wide = 1.8): Runner[] => Array.from({ length: n }, (_, i) => { const back = Math.floor(i / 3) * 0.95 + (i % 2) * 0.3, side = ((i % 3) - 1) * (wide / 3) + ((i * 7) % 5) * 0.05, s = Math.sin(facing), c = Math.cos(facing); return new Runner(640 + i, V(at.x - s * back + c * side, at.y, at.z - c * back - s * side), facing + ((i * 5) % 7 - 3) * 0.06); });
