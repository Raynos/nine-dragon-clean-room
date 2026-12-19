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
  {
    id: 'slice/eighteen-steps', title: "Eighteen Steps, levels 2 to 4",
    text: "Round 1. A stair street made of rooms, with houses built across it again and again.",
    shots: [
      ["01-head-of-stairs", "The Head of the Stairs", "Looking down the whole street."],
      ["02-barbers-landing", "The Barber’s Landing", "Shaves, chess, and the stair going on."],
      ["03-bridge-house", "The Bridge House", "You walk under somebody’s home."],
      ["04-long-landing", "The Long Landing", "Level ground to fight on, beside the first crack."],
      ["05-rain-river", "Rain on the stair", "The first ambush."],
      ["06-goods-funicular", "The goods funicular", "It runs up its own slot beside the stair."],
      ["07-herbalists-court", "The Herbalist’s Court", "A quiet yard with the only tree."],
      ["08-look-back-up", "Looking back up", "Where you came from."],
      ["09-over-the-stair", "Over the stair", "Through the upper floors of the houses."],
      ["10-the-foot", "The Foot", "Taiping Ward starts behind the water tank."],
    ],
  },
  {
    id: 'slice/dragon-vein', title: "Dragon Vein, levels 5 to 6",
    text: "Round 1. The city’s great red pipes, and the families who live between them.",
    shots: [
      ["01-pipe-gate", "The Pipe Gate", "The way in from the market."],
      ["02-trunk-shaft-up", "The Trunk Shaft, up", "Three pipes and the walkways round them."],
      ["03-trunk-shaft-down", "The Trunk Shaft, down", "The undercity glows at the bottom."],
      ["04-warm-row", "Warm Row", "Homes on top of a warm pipe."],
      ["05-valve-floor", "The Valve Floor", "The round room for the big fight."],
      ["06-on-the-pipe", "On the pipe", "The street is the top of a pipe."],
      ["07-repair-shop", "The repair shop", "Lineman Chow’s place."],
      ["08-gauge-yard", "The Gauge Yard", "Where Ma tests her line."],
      ["09-rats-climbing", "Rats go up", "Valves blow behind you as you climb."],
      ["10-neon-hawk", "The Neon Hawk", "The duel."],
    ],
  },
  {
    id: 'slice/west-market', title: "West Market, levels 2 to 3",
    text: "Round 1. A night market that took over an old car park.",
    shots: [
      ["01-gate-hall", "The Gate Hall", "The way in, under the turning sign."],
      ["02-the-ramp", "The Ramp", "Stalls all the way up."],
      ["03-food-deck", "The Food Deck", "Grills, smoke and shared tables."],
      ["04-open-middle", "The open middle", "Five levels of market round one lantern."],
      ["05-lantern-loft", "Yee’s lantern loft", "Every lantern leans."],
      ["06-chop-shop", "The Chop Shop", "The Red Pole’s floor."],
      ["07-goldfish-steps", "Goldfish Steps", "The quiet place."],
      ["08-cloth-way", "The cloth way", "Toward Dragon Vein."],
      ["09-delivery-chase", "The chase", "Down the ramp at full crowd."],
      ["10-from-the-train-stop", "From the train stop", "The whole market across the gap."],
    ],
  },
  {
    id: 'slice/through-tower-station', title: "Through-Tower Station, levels 1 to 2",
    text: "Round 1. The train runs through the middle of a tower of homes.",
    shots: [
      ["01-platform", "The Platform", "Inside the tower."],
      ["02-train-arrives", "The train comes in", "Out of the rain, through the wall."],
      ["03-concourse", "The Concourse", "Under the track."],
      ["04-inner-balconies", "The inner balconies", "Homes look onto the trains."],
      ["05-tower-yard", "The Tower Yard", "The Golden Carp Boys."],
      ["06-track-edge", "The Track Edge", "Outside, beside the beam."],
      ["07-hole-from-below", "The hole from below", "The landmark."],
      ["08-on-the-train-roof", "On the train’s roof", "Riding through the city."],
      ["09-conductors-office", "Pang’s office", "The door that sticks."],
      ["10-roof-stair", "The shut way up", "The upper city behind a chained gate."],
    ],
  },
  {
    id: 'slice/dragon-gate-square', title: "Dragon Gate Square, levels 1 to 2",
    text: "Round 1. The square you already like, and the places round it.",
    shots: [
      ["01-covered-road", "The covered road", "The first thing you see in the game."],
      ["02-the-square", "The square", "Looking back from the temple."],
      ["03-temple-court", "The Temple Court", "Incense under a tower’s belly."],
      ["04-teahouse-gallery", "Auntie Seven’s", "One level up, over the stalls."],
      ["05-the-rim", "The Rim", "The drop, the nets and the opera below."],
      ["06-lift-hall", "The Lift Hall", "Cages up and down the canyon."],
      ["07-underdeck", "The Underdeck", "Beneath the square."],
      ["08-stair-to-roofs", "The shut way up", "Red shutter, kites behind it."],
      ["09-kite-ledge", "Kite Village from below", "The pocket you visit at level 3."],
      ["10-quiet-hour", "A quiet hour", "Slow exercises before the stalls open."],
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
