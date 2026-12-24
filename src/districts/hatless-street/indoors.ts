// The rooms of Hatless Street one can go into (src/zone/rooms/kinds.ts): three, on the first, third and fourth terrace, each in the bare end of a wall beside a home (where.ts, `ROOMS`; plan.ts keeps the
// windows and cages out of there). None is one of the ten homes, and none says a word of the hats: they are the story's (What a Hat Is For).
import { roomsOf } from '../../zone/rooms/kinds';
import { GORGE, HALF, ROCK, ROOMS, levelOf, spot } from './where';

const OFF = .02;
const place = (n: number): { door: { at: readonly [number, number, number]; out: number }; up: number; aside: number } => { const { k, side, s, aside } = ROOMS[n]!; return { door: { at: spot(s, side * (HALF - OFF), levelOf(k) + .01), out: side > 0 ? GORGE : ROCK }, up: .25, aside }; };
const DUSK = [.32, .2, .44] as const, MOSS = [.2, .34, .12] as const, RUST = [.46, .2, .07] as const, LAMP = [1, .7, .38] as const, OIL = [1, .62, .3] as const;

export const indoors = roomsOf([
  { shut: true, kind: 'tailor', id: 'collars-only', name: 'Everything but hats', only: 'Coats, collars and trousers he takes in at any hour, and there is one thing nobody on this street asks him for.', ...place(0), who: 'Buttons Lai', voice: 'tiles', says: ['“A collar? Certainly. Sleeves? With pleasure. Next question, please.”', '“I had a sign with all I do. I took one word off it.”'], cloth: DUSK, light: LAMP, taste: 'trade', finish: 2, find: 'In the coat nobody fetched: the tailor’s fee, paid long before the last fitting.' },
  { shut: true, kind: 'flat', id: 'never-shut', name: 'Never shut', only: 'His door has stood open since the winter, for a shut one would have to be knocked at, and he sleeps in his coat.', ...place(1), who: 'Draughty Kan', voice: 'porter', says: ['“Come in. Everybody does. That is the trouble with it.”', '“Shut it? Then somebody would have to knock.”'], cloth: RUST, light: OIL, taste: 'trade', finish: 0, find: 'Behind the photograph: what he has saved on locks.' },
  { shut: true, kind: 'pigeons', id: 'thirty-steps', name: 'Thirty steps', only: 'Her pigeons go up the street on foot, one step after the other, and she walks behind them so that nobody hurries them.', ...place(2), who: 'Miss Tau', voice: 'bun', says: ['“They can fly. They are being polite.”', '“Thirty steps, twice a day. Look at those legs.”'], cloth: MOSS, light: LAMP, taste: 'poor', finish: 0, find: 'In the lowest box, under the straw: the prize from the only race run on foot.' },
]);
