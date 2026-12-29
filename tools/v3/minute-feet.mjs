// Read the current city walking file. The stair, gallery, hook and lift
// have separate entrances. Only assert a walk where a player goes on foot.
import { withCity } from '../survey/v3/input.mjs';

const out = process.argv[2];
if (!out) throw new Error('Give a scratch folder for the survey.');
await withCity(out, async ({ nav, load, city }) => {
  const home = 'src/zone/neighbourhood/four-towers/';
  const { stops } = await load(home + 'stops.ts');
  const { leg } = await load(home + 'route.ts');
  const { minute } = await load(home + 'minute.ts');
  const { trolley } = await load(home + 'jobs.ts');
  const { gallery } = await load(home + 'edge.ts');
  const { treads } = await load(home + 'descent.ts');
  const { people: house } = await load('src/districts/four-towers/people.ts');
  const { people: lane } = await load('src/districts/linen-walk/people.ts');
  const { LEVERS } = await load('src/districts/four-towers/lift.ts');
  const { HANDLES } = await load('src/districts/mill-roofs/hoist.ts');
  const { card } = await load('src/districts/four-towers/card.ts');
  const { on } = await load('src/districts/east-bridge/plan.ts');
  const bad = [];
  const point = p => [p.x, p.y, p.z].map(k => k.toFixed(2)).join(',');
  let floor = 0, lines = 0, paths = 0;
  function feet(id, p) {
    const q = nav.nearest(p, .66);
    if (!q || Math.abs(q.y - p.y) > .41) bad.push(id + ' has no ground ' + point(p));
    else floor++;
    return q;
  }
  function walk(id, points, direct = false) {
    for (let j = 1; j < points.length; j++) {
      const a = points[j - 1], b = points[j];
      if (direct) {
        if (!nav.lineClear(a, b, true)) bad.push(id + ' line ' + j + ' from ' + point(a) + ' to ' + point(b));
        else lines++;
        continue;
      }
      const u = feet(id, a), v = feet(id, b);
      if (!u || !v || point(u) === point(v)) continue;
      for (const [from, to] of [[u, v], [v, u]]) {
        const end = nav.path(from, to, 55000, true)?.at(-1);
        if (!end || Math.hypot(end.x - to.x, end.y - to.y, end.z - to.z) > .55)
          bad.push(id + ' route ' + j + ' from ' + point(a) + ' to ' + point(b));
        else paths++;
      }
    }
  }
  for (const [name, p] of Object.entries(stops)) feet(name, p);
  for (const p of gallery) feet('staff by the pane', p);
  for (const z of [-.872, -.008, .859]) {
    const seat = { ...stops.supper, x: 116.23, z: stops.supper.z + z };
    feet('meal stool', seat);
    walk('rise together', [{ ...seat, x: seat.x - .29 }, seat, { ...seat, x: seat.x + .305 }], true);
  }
  walk('lesson', [{ ...stops.return, x: treads[0].x }, ...treads]);
  const people = [...house.stands, ...house.rounds, ...lane.stands, ...lane.rounds].filter(a =>
    ['tray-yau', 'sze-wai', 'steward-luk', 'ping'].includes(a.is));
  for (const q of people) {
    const path = q.along || [q.at];
    for (const p of path) feet(q.id, p);
    walk(q.id, path, true);
  }
  for (const job of [minute, trolley]) {
    for (const [step, base] of Object.entries(job.turns)) {
      for (const [i, t] of [base, ...base.later ?? []].entries()) {
        const trip = leg({ ...base, ...t, id: job.id, occurrence: i + 1, step });
        if (!trip) continue;
        const path = [stops[trip.from], ...trip.route.map(e => e.at)];
        walk(step, path);
        walk(step, path, true);
      }
    }
  }
  for (const [name, keys] of [
    ['story', ['gate','book','turn','pantry','cut','supper','north','sills','pass','front','linen','return']],
    ['lids', ['mark','bowl','spoon','pot','rack']],
    ['bridge', ['whisper','eaves','reply']],
    ['canopy', ['cord','hem','tag']],
  ]) walk(name, keys.map(k => stops[k]));
  walk('lift', [LEVERS[1].at, stops.pane]);
  const deck = s => { const [x, y, z] = on(s, -.26, .05); return { x, y, z }; };
  walk('under the roof', [stops.whisper, deck(90), deck(61.7), stops.eaves, deck(61.7), deck(8.1), stops.reply], true);
  const aisle = (x,z) => ({x, y:330.05,z});
  const galleryFloor = (x,z) => ({x, y:412.05,z});
  walk('around the ballroom columns', [LEVERS[1].at, galleryFloor(153,-127),
    galleryFloor(156.5,-112), galleryFloor(159,-110.5)], true);
  walk('the four lids to the rail', [stops.mark, aisle(133.8,-135.57), aisle(133.98,-148.97),
    aisle(133.91,-139.2), aisle(145.34,-139.2), aisle(137.12,-139.14), aisle(134.17,-139.21),
    aisle(132.53,-157.24), aisle(130.08,-157.18), deck(90)], true);
  walk('behind the carts', [stops.hatch, aisle(150.32,-139.18), aisle(150.4,-137.88),
    aisle(159.44,-137.88), aisle(159.68,-139.15), LEVERS[0].at], true);
  walk('clipped edges', [stops.cord, stops.hem, stops.tag, { x: 133.99, y: 335.69, z: -182.35 }], true);
  walk('road', [LEVERS[0].at, stops.hatch, card.spots.door.at]);
  walk('hoist', [HANDLES.lane.at, stops.hatch]);
  walk('mill', [HANDLES.roof.at, stops.reel]);
  console.log({ city, stops: Object.keys(stops).length, residents: people.length, floor, lines, paths });
  if (bad.length) throw new Error(bad.join('\n'));
});
