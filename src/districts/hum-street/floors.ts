// Hum Street's two gratings and what stands in its way, for the walking floors that are felt ahead of time (src/zone/city/bake.ts).
import type { Solid } from '../../core/place';
import { solidsOf } from './shapes';
import { boxAt } from './where';

/** Between the second and the third of the city's decks is a crack of 12 cm. He steps over it, but the felt floor ended there, and with it every road along the street: a board lies over it here */
const CRACK = 16.7;
export const floors = (): Solid[] => [...solidsOf(), { ...boxAt(CRACK - .4, CRACK + .4, -.1, 0, .5, 3), tone: 'floor' }];
