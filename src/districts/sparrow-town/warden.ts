// Szeto on her gantry under the street: at the open rail by its north end down the steel stair, in by the flap, and round the three gaps in her deck.
import type { Warden } from '../../zone/wardens';
import { LONG, spot } from './where';

const at = (s: number, q: number, up = 0) => { const [x, y, z] = spot(s, q, up + 0.05); return { x, y, z }; }, street = (...all: readonly number[]) => all.map((s) => at(s, 0.4));
const DOWN = [at(2.05, 1.4), at(2.05, 3.4), at(10.8, 3.6, -6), at(10.6, 5.5, -6), at(9.5, 5.8, -6), at(9.5, 8.6, -6), at(13.3, 10.9, -6), at(18.9, 7.7, -6), at(24, 10.8, -6), at(27.6, 9.4, -6), at(30, 9.3, -6)];
export const warden: Warden = { id: 'szeto', name: 'Szeto', levels: [14, 16], ways: [[...street(LONG - 2, 46, 34, 22, 10), ...DOWN], [at(0.4, 0.4), ...DOWN]] };
