// Mission 12, The First Station, with every fight lost once on purpose, and then won: the walk is tools/walks/the-first-station.mjs, the losing tools/zone/loses.mjs.
import { loses } from '../zone/loses.mjs';
import * as walk from './the-first-station.mjs';
export const { save, as, url, opens, brings } = walk;
export default loses(walk.default, { id: 'm12', hands: 'tests/one/m12-hands.ts', plays: 'plays12' });
