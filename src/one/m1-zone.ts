// Where in the city mission 1 begins: on Dragon Gate Square, a few steps from where every new player stands. It ends in the Night Market, where the next one begins.
import type { ZoneOf } from '../../pages/one/types';
export const zone: ZoneOf = { begins: { place: 'city', at: 'dragon-gate/gate', word: 'Begin: One Hand' }, ends: { place: 'city', spot: 'night-market/m2-start' } };
