// Mission 2, The Rent, with every fight lost once on purpose, and then won: the walk is tools/walks/the-rent.mjs, the losing tools/zone/loses.mjs.
import { loses } from '../zone/loses.mjs';
import * as walk from './the-rent.mjs';
export const { save, url, brings } = walk;
export default loses(walk.default, { id: 'm2', hands: 'tests/one/m2-keys.ts', plays: 'plays' });
