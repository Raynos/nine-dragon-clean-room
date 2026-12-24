// Mission 4, The Show, with every fight lost once on purpose, and then won: the walk is tools/walks/the-show.mjs, the losing tools/zone/loses.mjs.
import { loses } from '../zone/loses.mjs';
import * as walk from './the-show.mjs';
export const { save, as, url, opens, brings } = walk;
export default loses(walk.default, { id: 'm4', hands: 'tests/one/m4-hands.ts', plays: 'plays4' });
