// The whole city as the open zone (src/zone/city): the same hero, fights and save as in the missions, on the city's own floors. Nothing
// leads here yet: `?city=city` opens it, until its first districts are dressed (src/districts).
import type { Free } from '../../../pages/one/types';
import { MARKS, nearest } from '../city/marks';

export const free: Free = {
  place: 'city', mark: MARKS.start, open: async (host) => (await import('../city/open')).openCity(host), rise: nearest, spot: (id) => MARKS[id] ?? null,
  ground: { id: 'city', name: 'Nine Dragon', levels: [3, 5], camps: [], jobs: [], rares: [] },
};
