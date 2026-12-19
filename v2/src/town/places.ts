// The hand-built places that have people: each one's own list, as its layout exports it (places/<name>/plan.ts, LIFE). A
// place has to be in the city as well (ground/sunny.ts). Add a place here and it is lived in.
import { LIFE as square } from '../places/dragon-gate-square/plan';
import { LIFE as station } from '../places/through-tower-station/plan';
import type { PlaceLife } from './spots';

export const LIVES: readonly PlaceLife[] = [square, station];
