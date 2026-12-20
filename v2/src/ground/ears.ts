// The district supplies the bed. The overhead map supplies the surface
// struck by rain. Rays still feel the walls and ceiling of the room.
import type { Whereabouts } from '../audio/place';
import type { DistrictId } from '../city/types';
import type { HandCity } from './city';

export const ears = (city: HandCity, rainTop?: Whereabouts['rainTop']): Whereabouts => ({
  rainTop,
  plan: { districts: city.places.map((p) => ({ id: p.id, streets: [] })) },
  at: (x, y, z) => ({ solid: false, on: null, fill: 'open', district: (city.at({ x, y, z })?.id ?? null) as DistrictId | null, stratum: null }),
  deckAt: () => false,
});
