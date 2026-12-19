// Builds the city design page: fills docs/board/city.html with the boards below and copies their pictures beside it.
//   node docs/board/city.mjs <folder of painted sets> <folder to publish from>
// A set is <folder>/<set>/<key>/mockup.jpg; pictures not painted yet are left off the page.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [from, to] = process.argv.slice(2);
const lead = 'You were right, and we measured it. In today\u2019s city you see 25 metres ahead on average, and getting to the next District takes four or five turns. So the city is being designed first, place by place, from pictures. No more streets get built until its shape is right.';
const boards = [
  {
    id: 'shape', title: 'What shape is the whole city?',
    text: 'Ten different answers, each cut open so you can see inside. I would build The crossroads: your square is the heart, and four routes leave it that you could never mix up. Like the ones that feel right, and parts of several can be joined.',
    shots: [
      ['10-the-crossroads', 'The crossroads', 'One great square halfway up. A grand stair goes up to gardens, a gallery runs out to the markets, a ramp drops to the old temples, and lifts fall to the foundries. Each way loops back.'],
      ['03-river-gorge', 'The river gorge', 'Two cliffs of homes face each other across dark water, joined by a few big bridges. You always see the other side.'],
      ['09-three-giants', 'Three giants', 'An old brick town, a tower of homes and a steel works, joined by bridges that are streets.'],
      ['02-great-stair', 'The great stair', 'One huge stair cuts through everything. Every District opens off a landing.'],
      ['01-winding-road', 'The winding road', 'One road winds down like a mountain pass, with a square hanging over every bend.'],
      ['06-the-train', 'The train', 'The train line is the thread. Every big place is a station.'],
      ['04-the-hill', 'The hill', 'Built over a steep hidden hill, like Chongqing. Streets curve round it and a funicular climbs straight up.'],
      ['07-canyon-street', 'The canyon street', 'One wide sloping street with galleries of shops on both walls and market bridges across.'],
      ['05-open-courts', 'Open courts', 'A chain of big open courtyards, each a different shape, joined by gateways.'],
      ['08-the-bowl', 'The bowl', 'Terraces round a giant open bowl with a floating market at the bottom.'],
    ],
  },
];
mkdirSync(join(to, 'c'), { recursive: true });
const files = [];
const full = boards.map((b) => ({ ...b, shots: b.shots.flatMap(([k, name, text]) => {
  const src = join(from, b.id, k, 'mockup.jpg'), out = `c/${b.id}-${k}.jpg`;
  if (!existsSync(src)) { console.log('not painted yet:', b.id, k); return []; }
  copyFileSync(src, join(to, out)); files.push(out);
  return [[k, name, text, out]];
}) })).filter((b) => b.shots.length);
const page = readFileSync(join(import.meta.dirname, 'city.html'), 'utf8')
  .replace("/*LEAD*/''", () => JSON.stringify(lead)).replace('/*BOARDS*/[]', () => JSON.stringify(full).replaceAll('<', '\\u003c'));
writeFileSync(join(to, 'index.html'), page);
console.log(files.length, 'pictures,', full.length, 'boards');
