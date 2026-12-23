// Luk in the carriers' yard, off the middle of the street: one comes along it from the south or from the north.
import type { Warden } from '../../zone/wardens';
import { ROAD, SHELF, spot } from './where';

const on = (s: number, q = 0) => { const [x, , z] = spot(s, q); return { x, y: (q < -4 ? SHELF : ROAD) + 0.05, z }; }, YARD = [on(48.7), on(48.7, -2.6), on(48.7, -10)];
export const warden: Warden = { id: 'luk', name: 'Luk', levels: [2, 4], above: 1, ways: [[-30, -20, -10, 0, 10, 20, 30, 40].map((s) => on(s)), [99, 90, 80, 70, 60].map((s) => on(s))].map((c) => [...c, ...YARD]) };
