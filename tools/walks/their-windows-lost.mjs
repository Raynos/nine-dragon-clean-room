// Mission 16, Their Windows, with every fight lost once on purpose, and then won: the walk is tools/walks/their-windows.mjs, the losing tools/zone/loses.mjs.
import { loses } from '../zone/loses.mjs';
import * as walk from './their-windows.mjs';
export const { save, as, url, opens, brings } = walk;
export default loses(walk.default, { id: 'm16', hands: 'tests/one/m16-hands.ts', plays: 'plays16', /* (a climb: whoever strikes him there is the city's) */ not: ['ridge'] });
