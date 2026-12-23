// The luggage boy of East Cliff station says that nobody on this road is faster. He runs his round with a case in his hand: to the tea counter behind the
// hall, down to the lorry, and back to left luggage; and he keeps to the road, as he always has. One can go straight through the hall as well, which is shorter
// and no quicker: its door and the counter's corner cost what the metres save. By the keys, running and never sprinting, the round takes 24 s. What he looks like is in luggage-boy-look.ts; the rules are src/life/chase.ts.
import type { Vec } from '../../core/hook';
import type { ChaseAt } from '../../life/chase';
import { TEA } from './tea';
import { on } from './things';

/** a place on the road, metres along it and across to the cliff; the verge is a hand higher */
const road = (along: number, across: number): Vec => { const [x, y, z] = on(along, across, across > 3.7 ? 0.15 : 0.05).at; return { x, y, z }; }, low = road(20, 0).y, city = (x: number, z: number, y = low): Vec => ({ x, y, z });
/** where he stands, beside left luggage; the way round the hall's south end past the noodle stall, there and back; and the guests' side of the tea counter */
const POST = road(53, 4.4), ROUND = [city(185.2, 12.1), city(186.6, 14.5), city(187, 16.9), city(188.6, 18.7), city(189.6, 19.9), city(191, 20.6), city(202.4, 21.3)] as const, COUNTER = city(202.45, 17.6, TEA.floor + 0.02), STEPS = city(202.4, 19.5, TEA.floor + 0.02), LORRY = road(14, 0.6);
const there: Vec[] = [POST, road(50, 1.6), ...ROUND, STEPS, COUNTER], down: Vec[] = [STEPS, ...[...ROUND].reverse(), city(182, 14), city(182, 19), city(184.6, 25), road(29, 0.8), road(20, 0.6), LORRY], back: Vec[] = [road(20, -0.6), road(30, -0.6), road(40, -0.2), road(48, 1), POST];
const HOME = road(51.4, 2.6);
export const boy: ChaseAt = {
  id: 'station-road-boy', name: 'Against the luggage boy', word: 'Race the boy', rival: 'The boy', each: false, prize: 'step-boots', way: [...there, ...down, ...back],
  start: road(52.6, 2.2), facing: Math.atan2(ROUND[0].x - HOME.x, ROUND[0].z - HOME.z), medals: { gold: 17, silver: 21, bronze: 27 },
  goals: [{ id: 'counter', name: 'Tea counter', at: COUNTER, r: 1.8, on: there.length - 1 }, { id: 'lorry', name: 'Lorry', at: LORRY, r: 2.2, on: there.length + down.length - 1 }, { id: 'luggage', name: 'Left luggage', at: road(52.6, 2.8), r: 2, on: there.length + down.length + back.length - 1 }],
  // (while one of his stories is at its step `night`: guards fight at the tea counter then)
  shut: ({ on: his }) => Object.values(his).includes('night'),
  look: async (him) => (await import('./luggage-boy-look')).boyLook(him),
};
