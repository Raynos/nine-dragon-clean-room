// Does Mission 3, The Door, begin in the public game? Only the first part of tools/walks/the-door.mjs, which brings nothing into the page:   node tools/walk-there.mjs the-door-begins --public
import * as walk from './the-door.mjs';
export const { save } = walk;
export default walk.default.slice(0, 1);
