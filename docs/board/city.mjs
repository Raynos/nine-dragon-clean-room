// Builds the city design page: fills docs/board/city.html with the boards below and copies their pictures beside it.
//   node docs/board/city.mjs <folder of painted sets> <folder to publish from>
// A set is <folder>/<id>/<key>/mockup.jpg; pictures not painted yet are left off the page.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [from, to] = process.argv.slice(2);
const lead = 'Ten mockups for each District, then the District built in grey, then the mockups again, painted over real screenshots of that grey. Round and round until each place is good. The first slice comes first.';
const boards = [
  {
    id: 'slice/taiping-ward', title: 'Taiping Ward, levels 4 to 5',
    text: 'Round 1, painted before any grey exists. One District with six mini zones stacked inside it. Like the ones that feel like the game you want.',
    shots: [
      ['01-water-gate', 'The Water Gate', 'The way in from Eighteen Steps above.'],
      ['02-dentist-row', 'Dentist Row', 'The main street, roofed over by homes.'],
      ['03-noodle-court', 'The Noodle Court', 'The heart. Ten storeys of homes round one noodle counter.'],
      ['04-court-from-above', 'The court from a bridge', 'The same room, four floors up.'],
      ['05-cut-flats', 'The Cut Flats', 'The street runs through people\u2019s front rooms.'],
      ['06-laundry-deck', 'The Laundry Deck', 'A roof under the belly of the next block.'],
      ['07-light-shaft-down', 'The Light Shaft, down', 'Temple Street glows at the bottom.'],
      ['08-light-shaft-up', 'The Light Shaft, up', 'Eighteen Steps shows at the top.'],
      ['09-blackout', 'The blackout', 'The fight when the power dies.'],
      ['10-edge-to-the-vein', 'The edge', 'Dragon Vein\u2019s red pipes are right across the gap.'],
    ],
  },
];
mkdirSync(join(to, 'c'), { recursive: true });
const files = [];
const full = boards.map((b) => ({ ...b, id: b.id.replaceAll('/', '-'), shots: b.shots.flatMap(([k, name, text]) => {
  const src = join(from, b.id, k, 'mockup.jpg'), out = `c/${b.id.replaceAll('/', '-')}-${k}.jpg`;
  if (!existsSync(src)) { console.log('not painted yet:', b.id, k); return []; }
  copyFileSync(src, join(to, out)); files.push(out);
  return [[k, name, text, out]];
}) })).filter((b) => b.shots.length);
const page = readFileSync(join(import.meta.dirname, 'city.html'), 'utf8')
  .replace("/*LEAD*/''", () => JSON.stringify(lead)).replace('/*BOARDS*/[]', () => JSON.stringify(full).replaceAll('<', '\\u003c'));
writeFileSync(join(to, 'index.html'), page);
console.log(files.length, 'pictures,', full.length, 'boards');
