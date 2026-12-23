// A bed of his own somewhere in the city, for a story that pays one (quests, `pays`): he lies down, it gets dark for about two seconds, and he is well again.
// Nothing else: no strength for later, so that food and drink keep their use, and the hour stays as it is, for it is the whole city's (zone/clock.ts).
//
//   const lies = bed(t.o, 'own-bunk', BUNK);     once, in the story's `after`; then  offers: () => lies()
import type { Vec } from '../../core/hook';
import type { Offer, Zone } from '../open';
import { owns } from './pays';

/** ms asleep, beside the time it takes to get dark and light again */
const SLEEPS = 1300;
/** `pays`: the thing by whose name the bed is his; `at`: the floor before it, or its edge */
export function bed(o: Zone, pays: string, at: Vec, reach = 1.7): () => readonly Offer[] {
  let asleep = false; const wakes = (): void => { const { fighter } = o.fight; if (fighter.alive) fighter.hp = fighter.maxHp; };
  const offer: Offer = {
    id: `bed ${pays}`, at, reach, word: 'Lie down', press() {
      if (asleep) return; if (!o.covered) return wakes(); asleep = true;
      o.covered(async () => { await new Promise((r) => { setTimeout(r, SLEEPS); }); wakes(); }).catch((e: unknown) => console.warn('he could not lie down:', e)).finally(() => { asleep = false; });
    },
  };
  return () => (!asleep && owns(o.visit.quests, pays) ? [offer] : []);
}
