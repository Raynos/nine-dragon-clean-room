// Mission 3, The Door, with every fight lost once on purpose, and then won: the walk is tools/walks/the-door.mjs, the losing tools/zone/loses.mjs.
import { loses } from '../zone/loses.mjs';
import * as walk from './the-door.mjs';
export const { save, brings } = walk;
export default loses(walk.default, { id: 'm3', hands: 'tests/one/m3-keys.ts', plays: 'plays' });
