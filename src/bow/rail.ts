import type { PlayedGame, Playing } from '../../pages/one/types';
import type { Fight } from '../combat/fight';
import type { Harness } from '../zone/parts/bow';
import { Arc } from './arc';

/** The road continues to own the save. Only time and the picture change
 * hands while the smith borrows the city's train. */
export interface Drill extends Playing {
  readonly game: PlayedGame;
  end(): void;
}

/** A fresh fight on the real track. Take the player's earned loadout once.
 * Never attach Haul, achievements, contracts or the spendable magazine to
 * this fight. The street fighter and its listeners stay at the counter. */
export function trainWith(own: Fight, trial: Fight, h: Harness | null): boolean {
  const mine = own.fighter, pupil = trial.fighter;
  if (trial === own || !h?.lesson || h.active !== 'arc' || !h.owned.includes('arc') || mine.worn.fit !== 'arc' || !mine.arc?.ready) return false;
  trial.ease = own.ease;
  pupil.grow(mine.level, mine.tier, mine.extra);
  pupil.learnt = mine.learnt;
  pupil.worn = mine.worn;
  pupil.melee = mine.melee;
  pupil.arc = new Arc(trial, { rounds: h.rounds }, () => {});
  pupil.arc.rehearsal = true;
  return true;
}
