// The wash house as a free place of its own, behind a door in the street (src/zone/places/wash-house.ts): men fight for money there, by the rules of
// src/life/arena.ts. Nobody speaks. Those who bet stand behind the basins, and set down a lantern when he has beaten a wave.
import { OneGame } from '../../../pages/one/game';
import type { Screen } from '../../../pages/one/stage';
import type { Free, Host } from '../../../pages/one/types';
import type { Ground } from '../../zone/grounds';
import type { Does, Stands } from '../../zone/people';
import { bets, lanterns } from './lanterns';
import { build } from './look';
import { ARENA, SPOTS, TABLE, v } from './where';

/** those behind the basins, z and what they do; and the one who counts the coins */
const HANDS: readonly (readonly [number, Does])[] = [[4.5, 'cheer'], [6, 'watch'], [7.3, 'point'], [9, 'cheer'], [10.6, 'watch']];
const crowd = (side: -1 | 1): Stands[] => HANDS.map(([z, does], i) => ({ id: `bets ${side} ${i}`, at: v(side * (7.15 + 0.14 * (i % 2)), 0.05, z + side * 0.35), facing: -side * Math.PI / 2, does: side < 0 ? does : HANDS[(i + 2) % HANDS.length]![1], role: 'watcher', dry: true }));
export const ground: Ground = {
  id: 'wash-house', name: 'The wash house', levels: [10, 12], camps: [], jobs: [], rares: [], spots: SPOTS, arena: { ...ARENA, shows: (n) => { bets.waves = n; } },
  people: { brave: true, work: true, sky: 0.15, rounds: [], stands: [...crowd(-1), ...crowd(1), { id: 'counts the coins', at: v(TABLE.x + 0.05, 0.05, TABLE.z - 0.75), facing: 0, does: 'watch', dry: true }] },
  ways: [{ id: 'out', from: 'door', name: 'the street', to: 'city', spot: 'black-streets/wash-house' }],
};
const open = async (host: Host): Promise<OneGame> => OneGame.open('wash-house', host.screen as unknown as Screen, build(), host.drift, host.input, host.told, 'start');
export const free: Free = {
  place: 'wash-house', mark: SPOTS.start, open, spot: (name) => SPOTS[name as keyof typeof SPOTS] ?? null, sounds: { mission: 'drains', place: 'drains' }, ground,
  async opens(game) { game.extras.add(lanterns(game)); }, rise: () => SPOTS.start,
};
