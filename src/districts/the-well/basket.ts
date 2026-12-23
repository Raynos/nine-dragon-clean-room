// The Well's race: somebody's dinner goes by rope from the noodle shop up to the terrace, down to the repair shop and out to the porters on the deck, and he
// has to be at each of them before the basket. Its line runs along the street's inner edge, so that he sees it beside him all the way. What it looks like
// is in basket-look.ts; the rules are src/life/chase.ts.
import type { Vec } from '../../core/hook';
import type { ChaseAt } from '../../life/chase';
import { RAD, TERRACE, on, toCity } from './where';

/** the line: metres from the tower's middle, and how high it hangs over the street and over the terrace */
export const LINE = { r: 33.6, low: 3.05, high: TERRACE.y + 2.75 } as const;
/** where it goes up and comes down again, a step past either end of the terrace; the repair shop; the noodle shop, where it begins (degrees); and the deck */
export const TURNS = { up: -18.4, down: -43.6, shop: -52.75, from: -8.4, out: 6 } as const; const DECK = { x: 1.75, z: [45, 70] } as const;
const at = (deg: number, y: number, r: number = LINE.r): Vec => toCity(...on(deg, r, y)), arc = (a: number, b: number, y: number): Vec[] => { const n = Math.ceil(Math.abs(b - a) / 6); return Array.from({ length: n }, (_, i) => at(a + (b - a) * (i + 1) / n, y)); };
const { from, up, down, shop, out } = TURNS, { low, high } = LINE, OVER = TERRACE.deg;
/** up over the terrace to the shop */ const there: Vec[] = [at(from, low), ...arc(from, up, low), at(up, high), ...arc(up, OVER, high), ...arc(OVER, down, high), at(down, low), ...arc(down, shop, low)];
/** straight back under it, and out over the deck */ const back: Vec[] = [...arc(shop, out, low), ...DECK.z.map((z) => toCity(DECK.x, low, z))];
const first = there.findIndex((p) => Math.hypot(p.x - at(OVER, high).x, p.z - at(OVER, high).z) < 0.01);
export const WAY: readonly Vec[] = [...there, ...back];
export const chase: ChaseAt = {
  id: 'the-well-basket', name: 'Faster than the basket', word: 'Race the basket', rival: 'The basket', each: true, prize: 'step-boots', way: WAY,
  start: at(-8.4, .05, 35.9), facing: (-8.4 - 90) * RAD, medals: { gold: 18, silver: 23, bronze: 30 },
  goals: [{ id: 'terrace', iron: 'the-well/terrace', name: 'Terrace', at: at(-31, TERRACE.y + .05, 34.4), r: 1.9, on: first }, { id: 'shop', name: 'Repair shop', at: at(shop, .05, 36.6), r: 1.9, on: there.length - 1 }, { id: 'deck', name: "Porters' deck", at: toCity(4.4, .05, 69.5), r: 2.1, on: WAY.length - 1 }],
  // (its queues stand along the houses behind the repair shop)
  shut: ({ event }) => event === 'one-tap',
  look: async () => (await import('./basket-look')).basketLook(WAY),
};
