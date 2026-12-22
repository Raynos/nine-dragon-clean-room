#!/usr/bin/env node
// What the look costs: draws, triangles, the processor's time, and each part's time on the graphics chip (row L1).
//   node tools/timing.mjs -- node tools/bench/look-cost.mjs --at http://localhost:<port>/look/ [--spots lane,gorge] [--whole] [--with "&shared"]
//
// It opens the test ground of pages/look at 1920 x 1200, draws one picture at a time and waits until the chip says that it is
// done. (The chip's own clock times each pass, and passes overlap: added up they came to 106 ms in pictures 33 ms apart.
// --clock still reads it.) The processor's share is in these times. A technique costs what the whole
// picture loses when it alone is left out, so it is measured beside all the others, as in the game. The whole picture is
// timed again after every one, and the two nearest readings are used, because other programs share the chip.
// Draws and triangles are those of a whole frame: mirror, shadows and all that comes after are in them.
// The laptop column is a GUESS: five times the build Mac, the plan's rule until a real laptop is timed.
import { parseArgs } from 'node:util';
import { shared, wait, withPage } from './chrome.mjs';

export const TECHNIQUES = [
  ['N', 'nearest 128 lamps', 'lamps'], ['S', 'shadows: sky, two lamps', 'shadows'], ['C', 'shade in corners', 'shade'], ['M', 'mirror of a wet street', 'mirror'],
  ['H', 'haze lit by 20 lamps', 'haze'], ['W', 'rain, 5,000 streaks', 'rain'], ['T', 'eye, colour, grain', 'grade'],
];
export const LAPTOP = 5;

/** From readings of the whole picture before and after, and one with a technique left out: what it costs. */
export const cost = (before, without, after) => Math.max(0, (before + after) / 2 - without);
/** Two readings of the same picture that differ by more than this share say the machine was not quiet. */
export const shaky = (whole) => (Math.max(...whole) - Math.min(...whole)) / Math.min(...whole);

async function main() {
  const { values: arg } = parseArgs({ options: { at: { type: 'string' }, spots: { type: 'string', default: 'lane,gorge' }, frames: { type: 'string', default: '180' }, whole: { type: 'boolean', default: false }, size: { type: 'string', default: '1920x1200' }, with: { type: 'string', default: '' }, clock: { type: 'boolean', default: false } } });
  if (!arg.at) { console.error('usage: node tools/bench/look-cost.mjs --at http://localhost:<port>/look/'); process.exit(2); }
  const page = (spot, more, work) => withPage(`${arg.at}?still&ratio=1&size=${arg.size}&${spot === 'gorge' ? 'place=gorge' : `spot=${spot}`}${arg.with}${more}`, "document.body.dataset.ready === 'yes'", work);
  const time = (spot, more = '') => page(spot, `${arg.clock ? '&time' : ''}${more}`, async ({ ask }) => {
    // (asked for and then looked for: Chrome drops a promise that waits this long)
    await ask(`void window.__stand.${arg.clock ? 'time' : 'alone'}(${Number(arg.frames)}).then((t) => { window.__time = t; }, (e) => { window.__time = { wrong: String(e) }; })`);
    for (let i = 0; i < 240; i++) { const got = await ask('window.__time'); if (got?.wrong) throw new Error(got.wrong); if (got) return got.ms; await wait(250); }
    throw new Error('the graphics chip gave no times');
  });
  const line = (name, ms) => console.log(`${name.padEnd(42)}${ms.toFixed(2).padStart(6)}   ${(ms * LAPTOP).toFixed(1).padStart(8)}`);
  for (const spot of arg.spots.split(',')) {
    // (without `time`: reading the chip's clock costs the processor something, and the game does not do it)
    const [full, half] = await page(spot, '', async ({ ask, slow }) => { const a = await ask('window.__stand.frame(200)'); await slow(2); return [a, await ask('window.__stand.frame(200)')]; });
    console.log(`\n${spot}, ${arg.size}. ${shared()}`);
    console.log(`${Math.round(full.draws)} draws and ${(full.triangles / 1e6).toFixed(2)} million triangles a frame, all passes together`);
    console.log(`processor: ${full.processor.toFixed(1)} ms a frame, ${half.processor.toFixed(1)} at half speed (1 frame in 20: ${full.worst.toFixed(1)} and ${half.worst.toFixed(1)})`);
    const whole = [await time(spot)], rows = [];
    if (arg.whole) for (let i = 0; i < 4; i++) whole.push(await time(spot));
    else {
      for (const [key, name, off] of TECHNIQUES) { const without = await time(spot, `&without=${off}`); whole.push(await time(spot)); rows.push([`${key}  ${name}`, cost(whole.at(-2), without, whole.at(-1))]); }
      const crowd = await time(spot, '&crowd'); whole.push(await time(spot));
      rows.push(['P  48 plain bodies, 7,700 triangles each', Math.max(0, crowd - (whole.at(-1) + whole.at(-2)) / 2)]);
      rows.unshift(['B  surfaces, windows, glow, steady edges', await time(spot, `&without=${TECHNIQUES.map((t) => t[2]).join(',')}`)]);
    }
    console.log(`${(arg.clock ? 'graphics chip, passes added up' : 'one picture alone, drawn and done').padEnd(42)}Mac ms   laptop ms (a GUESS: times ${LAPTOP})`);
    for (const [name, ms] of rows) line(name, ms);
    line('the whole picture, without the bodies', [...whole].sort((a, b) => a - b)[Math.floor(whole.length / 2)]);
    console.log(`the whole picture was timed ${whole.length} times and moved by ${(shaky(whole) * 100).toFixed(0)}%${shaky(whole) > .15 ? ': NOT a quiet machine, take it again' : ''}`);
  }
}
if (process.argv[1] === import.meta.filename) await main();
