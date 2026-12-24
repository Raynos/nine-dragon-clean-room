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
];
