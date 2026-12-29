// Replay the same public turns with an ordinary CodePad in the local
// packed city's geometry. A steady physics clock isolates foot clearance
// from camera, input latency, residents and streaming. It cannot verify
// any of those, so run red-door.mjs on /one/ separately.
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { cityFile, json, withCity } from '../survey/v3/input.mjs';
import { stairs } from './red-door-stairs.mjs';

const out = process.argv[2];
if (!out) throw Error('Supply a scratch folder for the packed city.');
const pos = p => [p.x, p.y, p.z].map(n => n.toFixed(3)).join('/');
const read = name => gunzipSync(readFileSync(name));

await withCity(out, async ({ city, root, load }) => {
  const [{ settle, EVERY }, { undress }, { builtCity }, { hollowed }, { hollows }, { raisedIn }, { roofSolids },
    { Physics }, { Place }, { Climber }, { CodePad }, { M }, { unpackLand }, { stops, p }, { inLane }] = await Promise.all([
    'zone/city/district', 'zone/city/undress', 'page/city-file', 'zone/city/cuts-now', 'zone/city/bodies',
    'zone/city/files', 'zone/city/roofs', 'core/physics', 'core/place', 'move/climber', 'move/climb-bot',
    'metrics', 'zone/city/land', 'zone/neighbourhood/red-door/stops', 'look/street/where',
  ].map(path => load('src/' + path + '.ts')));
  const land = unpackLand(new Uint8Array(read(join(root, 'src/zone/city/land', city + '.land'))).buffer);
  const packed = JSON.parse(read(join(root, '.vite/films', basename(cityFile().file))));
  undress(packed);
  packed.raised = raisedIn(city) ?? undefined;
  const { geo } = builtCity(packed, json(join(root, 'pages/city/places.json')));
  const stone = hollowed(hollows(geo.solids));
  const rows = json(join(root, 'src/zone/city/roofs', city + '.json'));
  const districts = ['red-door', 'mask-yard', 'stair-below-red-door', 'painters-yard', 'station-road-north', 'stair-to-red-door'];
  const lane = s => p(...inLane(s, 1.8, .05));
  const fits = (point, mark) => Math.hypot(point.x - mark.x, point.y - mark.y, point.z - mark.z) < .05;
  const short = stairs(false), long = stairs(true);
  if (!fits(short[0], stops.slit) || !fits(short.at(-1), stops.ledge) || !fits(long.at(-1), stops.trunk))
    throw Error('The slit, landing or trunk has moved.');

  // Include the actual radius even for a steeply pitched solid.
  const boxes = [
    [136, 129, 23, 17, 73, 27], [100, 64, 20, 30, 8, 29],
    [123, 250, -54, 21, 9, 19], [167, 192, 15, 9, 10, 10],
  ];
  const near = b => {
    if (b.hollow) return false;
    const d = Math.hypot(b.hx, b.hy, b.hz);
    return boxes.some(([x, y, z, w, h, l]) => Math.abs(b.x - x) <= w + d &&
      Math.abs(b.y - y) <= h + d && Math.abs(b.z - z) <= l + d);
  };
  const common = stone.filter(near);
  let runs = 0;
  for (const after of [false, true]) {
    const done = () => after;
    settle(done);
    const routes = after ? {
      road: [p(115, 250.28, -65.8), p(122, 250.28, -59.9), stops.rail, p(134, 250.22, -51.5), stops.rail],
      apron: [stops.dye, stops.sea, stops.trees, stops.trunk, stops.trees],
      kitchen: [stops.trunk, stops.trees, stops.sea, stops.dye],
      descent: long,
    } : {
      masks: [stops.bench, p(132, 192.05, 13.5), stops.case, stops.slit],
      doors: [lane(4), lane(5.28), lane(6.96), lane(8.47), lane(4)],
      cage: short,
      climb: [...short].reverse(),
    };
    for (const phone of [false, true]) {
      const solids = [...common, ...roofSolids(rows, packed.palette, EVERY).filter(near)];
      for (const id of districts) {
        const { shapes } = await load('src/districts/' + id + '/shapes.ts');
        const { ground } = await shapes({ phone, done });
        solids.push(...ground.solids.filter(near));
      }
      const phys = await Physics.create();
      const place = new Place(phys, { solids, anchors: [], updrafts: [], labels: [], spawn: stops.slit });
      for (const [, mesh] of land) phys.addStatic([], mesh);
      phys.step();
      phys.refreshQueries();
      for (const [name, path] of Object.entries(routes)) {
        const times = [];
        for (const cadence of [3, 5, 7]) {
          const hero = new Climber(place, { ...path[0], y: path[0].y + .1 }, 0);
          const pad = new CodePad(), look = { yaw: 0, pitch: -.14 };
          hero.roams = true;
          function move(ticks, x = 0, z = 0) {
            pad.world(x, z, look);
            for (let t = 0; t < ticks; t++) {
              pad.now += M.tick;
              hero.tick(pad, look);
              phys.step();
            }
          }
          move(30);
          for (const goal of path.slice(1)) {
            const start = pad.now;
            for (;;) {
              const { x, y, z } = hero.pos;
              const dx = goal.x - x, dz = goal.z - z, gap = Math.hypot(dx, dz);
              if (gap < .36) break;
              if (pad.now - start > 5 || Math.abs(y - goal.y) > 5)
                throw Error(name + ' stalled at ' + pos(hero.pos) + ' towards ' + pos(goal));
              move(cadence, dx / Math.max(gap, .85), dz / Math.max(gap, .85));
            }
            if (Math.abs(hero.pos.y - goal.y) > .6) throw Error('Missed landing at ' + pos(goal));
            if (path.length < 10 || goal.view) move(19);
          }
          move(12);
          if (!hero.grounded || Math.abs(hero.pos.y - path.at(-1).y) > .2) throw Error(name + ' ended off the street');
          times.push(+pad.now.toFixed(2));
          runs++;
        }
        console.log({ city, after, phone, solids: solids.length, name, points: path.length, times });
      }
    }
  }
  console.log({ runs });
});
