// Mrs Yiu on her platform. There is one way to her: round by the first street to its western end, out over the crooked bridge, and down the gangway.
import type { Warden } from '../../zone/wardens';
import { PLATFORM } from './lift';
import { CROOKED, round, toCity } from './where';

const on = ([x, z]: readonly [number, number]) => toCity(x, 0.05, z);
export const warden: Warden = {
  id: 'yiu', name: 'Mrs Yiu', levels: [5, 7],
  ways: [[...[8, -8, -22, -36, -50, -64, -78, -92, -100].map((deg) => on(round(deg, 35.6))), on(CROOKED[0]!), on(CROOKED[1]!), on(PLATFORM.from), on(PLATFORM.to), toCity(0, 0.05, -2.7)]],
};
