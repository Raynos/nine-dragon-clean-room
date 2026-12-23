// From the Foundry's rolling street to the freight yard on foot, by somebody who has just begun: from the Foundry's stop through the yard gate to the street's end, along the gallery over the abyss, down the lane
// between the low houses and up the iron stair to the gap in the yard's fence; and all the way back. He follows the floors the arrow goes by. And that the railings hold a sprint and leaps.
export const opens = ['yard-stair'];
import { along, run, says, spotOf } from '../zone/by-the-floors.mjs';

const FOUNDRY = 'foundry/stop', YARD = 'edge-gate-yard/stop', GATE = [-109.3, 65.1, 211.4], END = [-121.7, 65.1, 239.8], CORNER = [-134.1, 65.1, 238.3], LANE = [-146, 64.1, 233.3], FOOT = [-166.5, 64.1, 234], HALF = [-165.7, 84, 233.4], HEAD = [-168.1, 104, 231];
const WAY = [['through the yard gate', GATE], ['to the street\'s end', END], ['along the gallery', CORNER], ['into the lane', LANE], ['to the foot of the iron stair', FOOT], ['up the first half', HALF], ['to the gap in the fence', HEAD]], names = WAY.map(([, p]) => p);
export default [
  ['there', 420, async (w) => { if (!(await w.arrives(FOUNDRY))) return; await w.wait(1500); await along(w, [...WAY, ['to the yard\'s stop', await spotOf(w, YARD)]]); await says(w); }],
  ['back', 420, async (w) => { const [g, e, c, l, f, m, h] = names; await along(w, [['back to the gap', h], ['down the first half', m], ['down to the ground', f], ['back up the lane', l], ['up to the gallery', c], ['to the street', e], ['through the yard gate', g], ['to the Foundry\'s stop', await spotOf(w, FOUNDRY)]]); await says(w); }],
  ['half', 120, async (w) => { await w.put(HALF, 0, 2000); await w.again('half way up the iron stair'); }],
  ['gallery', 120, async (w) => { await w.put([-128, 65.1, 241], 0, 2000); await w.again('the gallery'); }],
  ['holds', 280, async (w) => {
    for (const [what, x, y, z, tx, tz] of [['the gallery, to the abyss', -128, 65.1, 241, -124, 250], ['the street\'s end', -114, 65.1, 243, -117, 252], ['a landing in the north at 87', -165.7, 87.4, 226.5, -165.7, 218], ['a landing in the south at 97, to the valley', -165.4, 97.4, 233.4, -158, 236], ['a flight at 92, to the side', -165, 92.4, 230, -158, 230], ['down the flight from 94, and leaps over its end', -166.5, 94, 227, -166.5, 245], ['down the flight from 97, and leaps over its end', -165, 97.4, 233, -165, 215], ['the head', -166, 104.1, 233.4, -162, 240], ['the bridge to the yard', -168.2, 104.1, 230.3, -168.2, 222]]) {
      const { far, low, v } = await run(w, [x, y + .1, z], Math.atan2(tx - x, tz - z)); /* (pressed against a flight's railing he slides down that flight: he is held as long as he stands between the stair's railings, on the landing below at the lowest) */ const on = y > 80 && v.x > -169.2 && v.x < -164.2 && v.z > 225.5 && v.z < 234.4; w.check(`${what} holds him`, low > y - (on ? 5.3 : 3.7) && v.hp > 0, `moved ${far.toFixed(1)} m, lowest ${low.toFixed(1)}, ${w.text(v)}`); }
  }],
];
