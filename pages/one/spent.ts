// The press that turns the last page of a talk is the talk's. The page's own input has heard the same key, and keeps a press for a moment: with it he opened the counter he
// stood at, and the mission ended in a shop's menu (mission 7, 23 December 2026); with Space he jumped. So when a talk or a film is over, that press is used up: it has to be
// let go before anybody in the street hears the key again.
import type { Input } from '../../src/core/input';
import type { Playing } from './types';

/** the talk's own keys (src/talk/box.ts) that are something else in the street */
const KEYS = ['interact', 'jump'] as const;
/** he looks on, and has nothing to press. (Many beats of a mission are one and the same `Playing` in the city: so it is over as well when he has his hands back) */
const films = (p: Playing | null): Playing | null => (p?.hands === 'none' && !p.prompt ? p : null);

export class Spent {
  private talked = false; private film: Playing | null = null;
  constructor(private readonly input: Pick<Input, 'spends'>) {}
  /** Before anybody hears a key, and again when what is played has moved on: a talk ends with the key or in its own time */
  tick(talking: boolean, playing: Playing | null): void {
    if ((this.talked && !talking) || (this.film && (this.film !== playing || playing.hands !== 'none'))) for (const key of KEYS) this.input.spends(key);
    this.talked = talking; this.film = films(playing);
  }
}
