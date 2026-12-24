// The beats of the fifth mission, Nine O'Clock, in the order they are played (missions/m01-m05.md, M5): where each of them is (m5-where.ts), and which step of the quest is over with it.
// Between its three stretches his way is his own: from the table to the switch hall, and from the red door's step up to the roof. How each is played: m5-beats.ts, m5-hall.ts, m5-nine.ts.
export type Where5 = 'home' | 'switch' | 'steps' | 'roof';
export type Stretch = 'table' | 'hall' | 'roof';
export const M5 = [
  /** the table with the envelopes, and Kang's boots */ { id: 'unopened', place: 'home', in: 'table' },
  { id: 'gallery', place: 'switch', in: 'hall', step: 'meter' },
  /** the bridge, the lamp, the spear, the lock, and Yun under the gate */ { id: 'gate', place: 'switch', in: 'hall', step: 'gate' },
  { id: 'hall', place: 'switch', in: 'hall' }, { id: 'wu', place: 'switch', in: 'hall' },
  /** she steps after her pole, and he has her by the collar */ { id: 'collar', place: 'switch', in: 'hall', step: 'strip' },
  { id: 'strip', place: 'switch', in: 'hall' },
  /** the hall goes black behind him */ { id: 'lights', place: 'switch', in: 'hall' },
  { id: 'glide', place: 'steps', in: 'hall', step: 'tunnel' }, { id: 'step', place: 'steps', in: 'hall' },
  /** past Mrs Peng and the man with the glue */ { id: 'house', place: 'roof', in: 'roof' },
  /** Shing says goodnight from every window, and Yun sits on the low wall */ { id: 'goodnight', place: 'roof', in: 'roof' },
  { id: 'nine', place: 'roof', in: 'roof', step: 'roof' },
] as const satisfies readonly { readonly id: string; readonly place: Where5; readonly in: Stretch; readonly step?: string }[];
export type M5Beat = (typeof M5)[number]['id'];
