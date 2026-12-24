// Does Mission 2, The Rent, begin in the public game? Only the first part of tools/walks/the-rent.mjs, which brings nothing into the page:   node tools/walk-there.mjs the-rent-begins --public
import * as walk from './the-rent.mjs';
export const { save, url } = walk;
export default walk.default.slice(0, 1);
