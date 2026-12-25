// Mission 19's choice in Hum Street, made by a finger on a phone: fongs-choice.mjs
import { chooses } from './fongs-choice.mjs';
export const touch = true;
export default chooses('a finger', { down: (w, x, y) => w.finger.down(1, x, y), up: (w) => w.finger.up(1) });
