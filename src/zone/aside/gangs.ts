// What the gangs call out in a fight: six moments, three calls each, and eight throats for them. Which of them somebody has goes by his body, so that a lad
// sounds like one. Short, English, no names. The voices are made from this list (tools/sound/voices.py): a call that is written anew falls silent.
export const CALLS = {
  /** he has been seen */ sees: ['Hey! You there!', 'There he is!', 'Look who’s here!'],
  /** one of them calls a friend */ helps: ['Over here! Quick!', 'Give me a hand!', 'To me! To me!'],
  /** a heavy blow is on its way */ blow: ['Stand still!', 'Take this!', 'Now you’re mine!'],
  /** one of them has gone down */ falls: ['You’ll pay for that!', 'He got one of us!', 'Spread out!'],
  /** he has been hit hard, or lies there */ wins: ['Had enough?', 'Stay down!', 'That’s how it’s done!'],
  /** he gives up */ gives: ['Enough! Enough!', 'All right, I’m done!', 'Not worth it! I’m off!'],
} as const;
export type Call = keyof typeof CALLS;
export const THROATS = ['lad', 'woman', 'giant', 'old', 'hard', 'nasal', 'rough', 'light'] as const;
export type Throat = (typeof THROATS)[number];
/** whose it is: by sex, age and height (m), and among the many ordinary ones by turns */
export function throatOf({ sex, age, height }: { sex?: number; age?: number; height?: number }, n: number): Throat {
  if ((sex ?? 0) > .5) return 'woman'; if ((age ?? 30) < 19) return 'lad'; if ((height ?? 1.75) > 1.9) return 'giant'; if ((age ?? 30) > 44) return 'old';
  return (['hard', 'nasal', 'rough', 'light'] as const)[Math.abs(Math.trunc(n)) % 4]!;
}
/** the name of its voice */
export const callOf = (throat: Throat, call: Call, n: number): string => `gangs/${throat}.${call}-${n + 1}`;
