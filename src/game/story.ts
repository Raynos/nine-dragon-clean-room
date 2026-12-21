// What the log says of a quest that is done: what they saw and did, in a line or two. What it comes to nobody says.
import type { Quest } from '../quests/types';

export const STORY: Readonly<Record<string, string>> = {
  'covered-road': 'You brought a parcel for Chief Engineer Ma, to be given by hand. Her office was empty. A note on the door said: gone to look at a door.',
  'doors-that-stick': 'Conductor Pang had a train door that would not shut. You got his crowbar back, and it shut. The door is fine, he says. The frame has moved.',
  'every-lantern-leans': 'Yee hangs her lanterns straight, and every one of them leans the same way. You hung one high over the market. It leans more up there.',
  'the-nineteenth-step': 'Old Yeung counts eighteen steps every day. Today there was a nineteenth. Ma glues strips of glass over cracks, and you kept the last one whole.',
  'weighing-the-kitchen': 'Somebody came at night and chalked on every door what the home behind it weighs. The last number was 19: a child’s bed.',
  'rats-go-up': 'Every rat in the Vein is going up. You shut two steam wheels and stopped the Neon Hawk, who is paid for each glass strip he breaks.',
  'the-plumb-line': 'You found Ma at the bottom and gave her the parcel: a plumb line. She hung it, measured, and asked you not to say a word yet.',
  'everyone-looks-up': 'You hung the line over the rim of the square, and it points down the Throat. Then the great lift stuck, with people in it. There is a hand winch in Pear Garden, under the opera.',
  'the-cat': 'A cat was carrying her kittens up to a higher roof. You found the one she dropped and brought it to the others.',
  'the-next-one': 'Mr. Lau rode the train every morning, waiting for his wife. She waited at the next station, in the afternoons. Now they ride together.',
  'nine-dumplings': 'Mr. Guo sets a bowl for his wife and one for his boy, though the floor they stood on is gone. Ping brings ten dumplings now, and brings them herself.',
  'one-pair': 'Cobbler Fei makes one pair of shoes a year for two brothers with one good foot each. They had not spoken for nine years.',
  'the-tooth': 'Tam’s filling says which lift will stop, a day before it does. He wants to keep the tooth. He likes to know.',
  'hot-bath': 'A pipe had split, and for once Dou had a whole hot bath. You turned the wheel.',
};

/** all that a quest gave: its steps' and its own */
export function wages(q: Quest): { xp: number; coins: number } {
  return q.steps.reduce((s, x) => ({ xp: s.xp + (x.xp ?? 0), coins: s.coins + (x.coins ?? 0) }), { xp: q.xp, coins: q.coins });
}
