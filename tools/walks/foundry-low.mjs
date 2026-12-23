// The Foundry for who comes there as every player does: straight after mission 6, with the level and the coins that save has, far below the 10 to 12 of the place.
// By the map's own button, then the cutting crew and its contract, the second band, the head cutter. A band may come in two halves for him, so none is counted ahead.
import all, { BEFORE, CREW, DOWN, crew, next, well } from './foundry.mjs';
export const save = 'after-mission-6';

const part = (name) => all.find(([n]) => n === name);
const stands = async (w) => { await w.put([-68, 65.08, 133], DOWN, 1500); w.say('   who stands there:', JSON.stringify((await crew(w)).map((m) => m.name)), w.text(await w.is(CREW))); };

export default [
  part('map'), part('smith'), part('kitchen'),
  ['gang', 150, async (w) => { await well(w); await stands(w); await w.gang(CREW, BEFORE, DOWN, {}); }],
  ['second', 150, async (w) => { await next(w); await stands(w); await w.gang(CREW, BEFORE, DOWN, { pays: false }); }],
  ['head', 180, async (w) => { await next(w); await stands(w); const has = (await crew(w)).some((m) => m.name === 'Head cutter'); w.check('the head cutter is among them', has); await w.gang(CREW, BEFORE, DOWN, { pays: false, most: 110 }); }],
  part('again'),
];
