// What the sound asks of the hand-built city: whose sound this is. Nothing falls from the sky up here by day, so it
// never has to know what is over you; the walls that give sound back are felt by rays (audio/place.ts).
import type { Whereabouts } from '../audio/place';
import type { DistrictId } from '../city/types';
import type { HandCity } from './city';

export const ears = (city: HandCity): Whereabouts => ({
  plan: { districts: city.places.map((p) => ({ id: p.id, streets: [] })) },
  at: (x, y, z) => ({ solid: false, on: null, fill: 'open', district: (city.at({ x, y, z })?.id ?? null) as DistrictId | null, stratum: null }),
  deckAt: () => false,
});
