// The rooms of Temple Street one can go into (src/zone/rooms/kinds.ts): in the small houses under the ceiling, and behind the shutter in the candle makers' arcade. Their doors keep out of
// the thieves' ground (zone.ts), and clear of what stands against the walls: nobody goes in with somebody after him.
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { HOUSES, TURN, toCity } from './where';

/** a door in the side of a house: which of them (0 to 3, from the north), its northern or southern side, and how far behind its front */
function side(house: number, to: 'north' | 'south', back = 3.3): Line['door'] {
  const h = HOUSES[house]!, k = to === 'north' ? -1 : 1, { x, y, z } = toCity(h.front - back, 0, h.s + k * (h.half + 0.02)); return { at: [x, y, z], out: (TURN * Math.PI) / 180 + (k < 0 ? Math.PI : 0) };
}
/** the shutter in the arcade: it is up */ const SHUTTER: Line['door'] = (({ x, y, z }) => ({ at: [x, y, z] as const, out: ((TURN + 90) * Math.PI) / 180 }))(toCity(-5.16, 0, -27.3));
const EMBER = [1, 0.62, 0.28] as const, GOLD = [0.5, 0.3, 0.07] as const, ASH = [0.16, 0.3, 0.3] as const, WINE = [0.36, 0.05, 0.06] as const;

export const indoors = roomsOf([
  { kind: 'teahouse', id: 'last-cup', name: 'The last cup', only: 'Whoever comes from a burial drinks here first, and nobody asks them who it was.', door: side(1, 'north', 2.75), who: 'Auntie Fong', voice: 'granny', says: ['“Three cups. One for you, one for them, one to spill.”', '“Ash on your sleeve is no dirt here. Sit.”'], cloth: GOLD, light: EMBER, find: 'A packet of gold leaf, thinner than breath. It is spent money now.' },
  { kind: 'clinic', id: 'ash-lung', name: 'Breathe out', only: 'She treats one thing only, the cough that the ash gives, and is paid in incense.', door: SHUTTER, size: [4.4, 3.4, 2.6], who: 'Doctor Mui', voice: 'bun', says: ['“Breathe in. Now cough. Louder, the coffin maker is listening.”', '“It is the coils. It is always the coils. Take this and stand by the gorge.”'], cloth: ASH, light: EMBER, find: 'A shoe, and in the shoe what somebody was saving.' },
  { kind: 'den', id: 'paper-stakes', name: 'Paper stakes', only: 'They play for the paper money that others burn, until somebody puts down the real kind.', door: side(2, 'south', 2.7), size: [4.2, 3.3, 2.5], who: 'Lucky Bo', voice: 'tiles', says: ['“Hell notes on the left, real ones on the right. Do not mix them. I did.”', '“The dead have never asked for change.”'], cloth: WINE, light: EMBER, find: 'Under the bottles: four real coins, folded into a paper boat, and more in the next.', mirror: true },
]);
