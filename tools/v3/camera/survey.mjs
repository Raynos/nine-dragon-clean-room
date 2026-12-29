// node tools/v3/camera/survey.mjs <new-output-directory> [card-id,card-id,...] [search-radius]
// Staged local survey. Walk a real capsule from nearby floor and back on the
// baking world's geometry. Independently ask the drawing and the solid world
// about the game's lookout. Neither one can certify the rendered composition.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { cityFile, landmarks, withCity } from '../../survey/v3/input.mjs';
import { approach } from './approach.mjs';
import { blocked, stands, suggest } from './seats.mjs';

const [dir, only, radius] = process.argv.slice(2);
if (!dir) throw new Error('Name a new output directory');
mkdirSync(dir);
const put = (name, rows) => writeFileSync(join(dir, name + '.json'), JSON.stringify(rows, null, 2) + '\n');
const xyz = ({ x, y, z }) => [x, y, z];
function brief(shots) {
  const worst = shots.filter(blocked);
  const closest = shots.filter(s => s.centre).sort((a, b) => a.centre.distance - b.centre.distance)[0];
  return {
    blocked: worst.length, times: worst.map(s => s.time),
    centre: shots.filter(s => s.centre && s.centre.distance < 4).length,
    head: shots.filter(s => s.head).length, chest: shots.filter(s => s.chest).length,
    touches: shots.filter(s => s.touches).length, closest: closest && { t: closest.time, ...closest.centre },
  };
}

// The same nearby chests as Explore supplies to the telescope placement.
// Luggage is laid separately. The mark is where the player stands.
async function chests({ root, cards, load }, ids) {
  const [{ FINDS }, { awayOf }] = await Promise.all([load('src/look/catalogue/finds.ts'), load('src/zone/laid.ts')]);
  const obstacles = new Map();
  for (const card of cards) {
    if (!ids.has(card.id)) continue;
    const local = file => {
      const path = 'src/districts/' + card.id + '/' + file + '.ts';
      return existsSync(join(root, path)) ? load(path) : {};
    };
    const module = await local('zone'), own = await local('finds');
    const zone = module.zoneNow?.() ?? module.zone;
    const finds = zone?.finds ?? own.findsNow?.(false) ?? own.finds;
    const all = [];
    for (const item of finds?.hidden ?? []) {
      if (!(item.look in FINDS)) continue;
      const id = 'find ' + item.id;
      const { at, facing } = item.on ?? zone?.spots?.[id] ?? card.spots[id];
      const d = awayOf(item.look, .35);
      all.push({ x: at.x - Math.sin(facing) * d, y: at.y - .02, z: at.z - Math.cos(facing) * d });
    }
    obstacles.set(card.id, all);
  }
  return obstacles;
}

await withCity(dir, async city => {
  const { nav, load, root } = city;
  const registered = (await landmarks(city)).targets.filter(t => t.kind === 'view').sort((a, b) => a.key.localeCompare(b.key, 'en'));
  const keys = new Set(registered.map(t => t.save));
  if (registered.length !== 146 || keys.size !== registered.length) throw new Error('Review changed view registry');
  const views = registered.filter(v => !only || only.split(',').includes(v.key.split('/')[0]));
  if (!views.length) throw new Error('No matching viewpoints');
  const ids = new Set(views.map(v => v.key.split('/')[0]));
  const others = await chests(city, ids);
  put('registry', { city: cityFile(), views: registered });
  const [{ standing, SHAPES, OPEN }, { unpackLand }, { Place }, { Hands }, { scopeAt }, { sightLines }, { sweep }] =
    await Promise.all(['src/zone/city/bake.ts', 'src/zone/city/land.ts', 'src/core/place.ts', 'tests/move/hands.ts',
      'src/zone/laid.ts', 'tools/v3/camera/geometry.ts', 'tools/v3/camera/sweep.ts'].map(load));
  const file = join(root, '.vite/films', cityFile().file.split('/').pop());
  const phys = await standing(JSON.parse(gunzipSync(readFileSync(file)).toString()), OPEN);
  try {
    const land = gunzipSync(readFileSync(join(root, 'src/zone/city/land', city.city + '.land')));
    for (const [, tris] of unpackLand(new Uint8Array(land).buffer)) phys.addStatic([], tris);
    phys.refreshQueries();
    const place = new Place(phys);
    const solid = {
      touches: (eye, radius) => phys.holds(radius, eye),
      hit(e, to, margin = 0) {
        const x = to.x - e.x, y = to.y - e.y, z = to.z - e.z, d = Math.hypot(x, y, z);
        if (d <= margin) return null;
        const h = phys.cast(e.x, e.y, e.z, x / d, y / d, z / d, d - margin);
        if (!h) return null;
        const t = h.t / d;
        return { distance: h.t, x: e.x + t * x, y: e.y + t * y, z: e.z + t * z };
      },
    };
    // A telescope can be a real obstruction on approach. Use the game's
    // placement rule against the baking world and its actual 40 cm post.
    const posts = new Map(), obstructions = [];
    for (const v of views) {
      const p = scopeAt(phys, { at: v.p, out: (v.from + v.to) / 2 }, others.get(v.key.split('/')[0]));
      v.scope = p ? xyz(p) : null;
      if (p) posts.set(v, { p, body: phys.addStatic([stands(p)]) });
    }
    phys.refreshQueries();
    for (const v of views) {
      v.access = approach({ Hands, place, nav }, v);
      v.solid = brief(sweep(solid, v, v.p));
    }
    put('walks', views);
    if (views.some(v => v.key.startsWith('first-station/'))) {
      const { stairs } = await load('tools/v3/camera/stair.ts');
      const lanes = [];
      for (const aspect of [1440 / 900, 402 / 874, 874 / 402]) for (const hz of [30, 60]) {
        for (const side of [-.45, 0, .45]) lanes.push(stairs(place, aspect, hz, side));
      }
      put('stairs', lanes);
      console.log('Steps', lanes.length, 'flights,', lanes.filter(l => l.summary.back).length, 'returns');
    }
    console.log(views.length, 'views, missing round trips', views.filter(v => !v.access.start).map(v => v.key));
    for (const id of ids) {
      const rows = views.filter(v => v.key.startsWith(id + '/'));
      const make = SHAPES['../../districts/' + id + '/shapes.ts'];
      if (!make) continue;
      const drawings = [];
      try {
        for (const phone of [false, true]) {
          const scene = await sightLines(make({ phone }));
          drawings.push(scene);
          for (const v of rows) {
            const result = brief(sweep(scene, v, v.p));
            v[phone ? 'phone' : 'desktop'] = { triangles: scene.triangles, ...result };
          }
        }
        if (radius) for (const v of rows) {
          if (v.access.start && !v.desktop.blocked && !v.phone.blocked && !v.solid.blocked) continue;
          const old = posts.get(v);
          if (old) { phys.removeBody(old.body); phys.refreshQueries(); }
          try {
            const report = suggest({ Hands, place, nav, solid, scopeAt, sweep, drawings }, v, others.get(id), Number(radius));
            obstructions.push(report);
            console.log(v.save, report.rows.length, 'possible seats');
          } finally {
            if (old) { phys.addStatic([stands(old.p)]); phys.refreshQueries(); }
          }
        }
      } finally { for (const d of drawings) d.free(); }
      console.log(id, rows.length, 'views');
    }
    if (radius) put('seats', obstructions);
    put('views', views);
    console.log('No local triangles', views.filter(v => !v.desktop?.triangles || !v.phone?.triangles).map(v => v.key));
    console.log('Check foreground', views.filter(v => v.desktop?.blocked || v.phone?.blocked || v.solid.blocked).map(v => v.key));
  } finally { phys.world.free(); }
});
