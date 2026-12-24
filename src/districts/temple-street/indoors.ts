// The rooms of Temple Street one can go into (src/zone/rooms/kinds.ts): in the small houses under the ceiling, and behind the shutter in the candle makers' arcade. Their doors keep out of
// the thieves' ground (zone.ts), and clear of what stands against the walls: nobody goes in with somebody after him.
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { INTO } from './arcade';
import { HOUSES, TURN, toCity } from './where';

/** a door in the side of a house: which of them (0 to 3, from the north), its northern or southern side, and how far behind its front */
function side(house: number, to: 'north' | 'south', back = 3.3): Line['door'] {
  const h = HOUSES[house]!, k = to === 'north' ? -1 : 1, { x, y, z } = toCity(h.front - back, 0, h.s + k * (h.half + 0.02)); return { at: [x, y, z], out: (TURN * Math.PI) / 180 + (k < 0 ? Math.PI : 0) };
}
/** in the arcade's back wall */ const arcade = (q: number, s: number): Line['door'] => { const { x, y, z } = toCity(q, 0, s); return { at: [x, y, z], out: ((TURN + 90) * Math.PI) / 180 }; };
/** the shutter there: it is up */ const SHUTTER = arcade(-5.16, -27.3);
const EMBER = [1, 0.62, 0.28] as const, GOLD = [0.5, 0.3, 0.07] as const, ASH = [0.16, 0.3, 0.3] as const, WINE = [0.36, 0.05, 0.06] as const;

export const indoors = roomsOf([
  { kind: 'teahouse', id: 'last-cup', game: 'pours', name: 'The last cup', only: 'Whoever comes from a burial drinks here first, and nobody asks them who it was.', door: side(1, 'north', 2.75), who: 'Auntie Fong', voice: 'granny', says: ['“Three cups. One for you, one for them, one to spill.”', '“Ash on your sleeve is no dirt here. Sit.”'], cloth: GOLD, light: EMBER, find: 'A packet of gold leaf, thinner than breath. It is spent money now.' },
  { kind: 'clinic', id: 'ash-lung', game: 'drawers', name: 'Breathe out', only: 'She treats one thing only, the cough that the ash gives, and is paid in incense.', door: SHUTTER, size: [4.4, 3.4, 2.6], who: 'Doctor Mui', voice: 'bun', says: ['“Breathe in. Now cough. Louder, the coffin maker is listening.”', '“It is the coils. It is always the coils. Take this and stand by the gorge.”'], cloth: ASH, light: EMBER, find: 'A shoe, and in the shoe what somebody was saving.' },
  { kind: 'den', id: 'paper-stakes', game: 'throws', name: 'Paper stakes', only: 'They play for the paper money that others burn, until somebody puts down the real kind.', door: side(2, 'south', 2.7), size: [4.2, 3.3, 2.5], who: 'Lucky Bo', voice: 'tiles', says: ['“Hell notes on the left, real ones on the right. Do not mix them. I did.”', '“The dead have never asked for change.”'], cloth: WINE, light: EMBER, find: 'Under the bottles: four real coins, folded into a paper boat, and more in the next.', mirror: true },
  { kind: 'shrine', id: 'spare-names', name: 'Spare names', only: 'Here one burns a stick for whoever has nobody, and draws the name out of a tin.', door: arcade(INTO[0]!.q, INTO[0]!.s), who: 'Sister Oi', voice: 'granny', says: ['“Take a name from the tin. No, you don’t get to choose.”', '“Yesterday somebody drew his own. He laughed. Then he lit three.”'], cloth: [0.4, 0.39, 0.33], light: [1, 0.6, 0.26], find: 'In the tin, under the names: coins, and a slip that only says “you too”.', taste: 'old', finish: 0, mirror: true },
  { kind: 'store', id: 'coffin-freight', game: 'stacks', name: 'Heavier than he was', only: 'What is stored here came down the wall in coffins, and nobody opens a coffin.', door: arcade(INTO[1]!.q, INTO[1]!.s), who: 'Uncle Lum', voice: 'porter', says: ['“Four bearers for a thin man. Nobody asked. People are polite.”', '“Oranges. He was very fond of oranges.”'], cloth: [0.05, 0.26, 0.06], light: EMBER, find: 'Under a sack: a coffin plate with no name on it, and what it was wrapped in.', taste: 'old', finish: 0 },
]);
