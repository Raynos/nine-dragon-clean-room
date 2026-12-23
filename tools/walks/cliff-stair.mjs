// From Kitchen Line up to the Hanging Village on foot, by somebody who has just begun: from the stop to the public stair at the street's northern end, up its twelve storeys, over the ledge and through the back
// yards, up the village's own first two flights and to its stop; and all the way back down. He follows the floors the arrow goes by. And that the railings hold a sprint and leaps.
export const opens = ['cliff-stair'];
import { along, run, says, spotOf } from '../zone/by-the-floors.mjs';

const KITCHEN = 'kitchen-line/stop', VILLAGE = 'hanging-village/stop', FOOT = [-162.9, 250.2, -49.7], MIDDLE = [-163.4, 287.6, -47.4], HEAD = [-165, 325.1, -45.6], LEDGE = [-178.6, 325.1, -62], YARDS = [-171.5, 325.1, -118], UP = [-174, 325.1, -155.9], LANDING = [-175.4, 331.3, -155.9];
const WAY = [['to the foot of the public stair', FOOT], ['up the first six storeys', MIDDLE], ['up the last six', HEAD], ['over the deck to the ledge', LEDGE], ['through the back yards', YARDS], ['to the foot of the village\'s stair', UP], ['up two flights to its first landing', LANDING]];
export default [
  ['up', 420, async (w) => { if (!(await w.arrives(KITCHEN))) return; await w.wait(1500); await along(w, WAY.slice(0, 3)); await says(w); }],
  ['village', 420, async (w) => { await along(w, [...WAY.slice(3), ['to the village\'s stop', await spotOf(w, VILLAGE)]]); await says(w); }],
  ['back', 420, async (w) => { const at = await spotOf(w, KITCHEN), [f, m, h, l, y, u, g] = WAY.map(([, p]) => p); await along(w, [['back to the landing over the yards', g], ['down to the yards', u], ['back through them', y], ['to the ledge', l], ['to the stair\'s head', h], ['down six storeys', m], ['down the other six', f], ['to Kitchen Line\'s stop', at]]); await says(w); }],
  ['stair', 120, async (w) => { await w.put(MIDDLE, 0, 2000); await w.again('the landing at 287'); }],
  ['yard', 120, async (w) => { await w.put(YARDS, 0, 2000); await w.again('the back yards'); }],
  ['holds', 280, async (w) => {
    for (const [what, x, y, z, tx, tz] of [['the wide landing at 306, to the valley', -163.2, 306.3, -46.9, -156, -39], ['the wide landing at 306, at its northern end', -161.6, 306.3, -48.6, -154, -55.5], ['the wide landing at 306, at its southern end', -166.5, 306.3, -43.6, -174, -37], ['the landing at the rock at 303', -168, 303.2, -53.6, -174, -60.5], ['the landing at 312, to the valley', -163.7, 312.6, -48.6, -157, -41], ['the head, to the valley', -163, 325.1, -46, -156, -38], ['the deck, to the red house', -173.6, 325.1, -53.2, -181, -46.5], ['the deck, to the gorge', -174.4, 325.1, -54.4, -166, -61.8], ['the brink of the ledge', -174, 325.2, -61.5, -165, -57], ['the fence', -172, 325.2, -70, -162, -72]]) {
      const { far, low, v } = await run(w, [x, y + .1, z], Math.atan2(tx - x, tz - z)); w.check(`${what} holds him`, low > y - 3.6 && v.hp > 0, `moved ${far.toFixed(1)} m, lowest ${low.toFixed(1)}, ${w.text(v)}`); }
  }],
];
