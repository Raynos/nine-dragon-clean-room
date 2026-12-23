// The last street as a place of its own in his save. No gang and no contract: one comes for the view and the lamps.
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { finds } from './finds';

export const zone: Ground = { id: 'engine-row-last', name: 'Engine Row', levels: [19, 20], camps: [], rares: [], jobs: [], finds, spots: { ...card.spots } };
