import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { ORIGIN } from '../../src/ways/tiles';
import { PITCH, STEP } from '../../src/ground/flat-nav';
import { CARDS } from '../../src/zone/city/district';
import { placed, SHAPES } from '../../src/zone/city/bake';
import { closed, gateSolid, locked, shuts } from '../../src/zone/city/edge';
import { sites, point, type Site } from '../../src/zone/supply/sites';

const file = 'src/zone/supply/runs.json';
const schedules = {
  kitchen: ['kitchen', 'kitchen-line/stop'],
  east: ['station-road/travel', 'east', 'station-road/travel'],
  well: ['the-well/stop', 'well', 'stool'],
  hoist: ['scale', 'beam'],
  rope: ['shelf', 'stair', 'rope-street/stop'],
  bed: ['coffin-row/stop', 'door'],
  meter: ['copper', 'hum-street/stop'],
  ward: ['white-wards/travel', 'ward', 'white-wards/travel'],
  end: ['night-market/stop', 'shelter'],
  hot: ['stamp', 'foundry/stop'],
  stores: ['sparrow-town/stop', 'anvil', 'sparrow-town/stop'],
  landing: ['hanging-village/stop', 'span'],
  pattern: ['pattern', 'cloud-gardens/stop'],
  gust: ['engine-row/stop', 'sail', 'engine-row/stop'],
  patch: ['kite-roofs/stop', 'stitch', 'kite-roofs/stop'],
  high: ['goodnight-bridge/stop', 'bridge'],
} as const;

const gap = (a: Vec, b: Vec) => Math.hypot(a.x-b.x, a.y-b.y, a.z-b.z);
const xyz = ({x, y, z}: Vec) => [x, +y.toFixed(2), z];
// TileNav tightens a path in plan. Its height can still dip or rise between the endpoints.
// Keep the treads where the difference would show at the foot of a carrier.
function profile(nav: TileNav, points: Vec[]): number[][] {
  const out = [xyz(points[0])];
  const cell = (n: number) => Math.round((n - ORIGIN) / PITCH);
  for (let k = 1; k < points.length; k++) {
    const a = points[k - 1], b = points[k], n = Math.max(1, Math.ceil(Math.hypot(b.x-a.x,b.z-a.z) * 2 / PITCH));
    let y = a.y;
    const at: number[][] = [xyz(a)];
    for (let i = 1; i <= n; i++) {
      const x = a.x + (b.x - a.x)*i/n, z = a.z + (b.z - a.z)*i/n;
      const f = nav.floor(cell(x), cell(z), y, STEP);
      if (f < 0) throw new Error('No tread near ' + [x, y, z].join(' '));
      y = nav.high(f);
      at.push([+x.toFixed(4), +y.toFixed(2), +z.toFixed(4)]);
    }
    const keep = (lo: number, hi: number): void => {
      let high = .185, mid = -1;
      for (let i = lo + 1; i < hi; i++) {
        const e = Math.abs(at[i][1] - at[lo][1] - (at[hi][1] - at[lo][1])*(i-lo)/(hi-lo));
        if (e > high) { high = e; mid = i; }
      }
      if (mid < 0) out.push(at[hi]);
      else { keep(lo,mid); keep(mid,hi); }
    };
    keep(0,n);
  }
  return out;
}
const stop = (name: string): Vec => {
  if (name in sites) return point(sites[name as Site]);
  const [id, spot] = name.split('/'), card = CARDS.find(c => c.id === id && c.open);
  if (!card?.stops?.[spot]) throw new Error('Not a public stop: ' + name);
  return card.spots[spot].at;
};

export function trace(write: boolean, survey: boolean) {
  const nav = new TileNav(), ways = new Ways(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/ways/${now.city}.ways`))).buffer);
  for (const id of ways.ids) nav.put(id, ways.tile(id)!);
  const done = () => false;
  const shut = [...closed(CARDS, done), ...CARDS.filter(c => c.open).flatMap(c => c.ways?.filter(w => locked(w, done)) ?? [])];
  const built = CARDS.filter(c=> c.open).flatMap(({ id }) => {
    const s = SHAPES[`../../districts/${id}/shapes.ts`]?.({phone:false});
    return s ? placed(s) : [];
  });
  for (const b of [...built, ...shut.map(gateSolid)]) {
    const { min, max, on, core } = shuts(b);
    if (max.y > min.y) nav.close(min, max, '', on, core);
  }
  let failed = 0;
  const runs: Record<string, number[][][]> = {};
  for (const [key, route] of Object.entries(schedules)) {
    const legs: number[][][] = [];
    for (let i = 1; i < route.length; i++) {
      const start = stop(route[i-1]), end = stop(route[i]);
      const a = nav.nearest(start,2), b = nav.nearest(end,2);
      const walk = a && b && nav.path(a,b,320_000,true);
      if (!walk || !a || !b) { console.warn('no walk', key, route[i-1], route[i], a, b); failed++; continue; }
      const pts = [a, ...walk];
      if (survey) console.log(key, route[i-1], route[i], JSON.stringify(pts.map(xyz)));
      if (walk.some(w => w.drop) || gap(a,start) > 1 || gap(b,end)>1 || walk.some((p,k) => !nav.lineClear(pts[k], p, true))) {
        console.warn('unsafe', key, route[i-1],route[i]); failed++;
      }
      legs.push(profile(nav, pts));
    }
    runs[key] = legs;
  }
  for (const site of Object.keys(sites)) {
    const a=stop(site), b=nav.nearest(a,2);
    if (!b || gap(a,b) > .45) { console.warn('off',site,a,b); failed++; }
  }
  // A leg can be sound while its job is stranded. Verify the hands-on detours as
  // well, including the school landing on the far side of the blocked gangway.
  const errands: Site[][] = [
    ['east','walk','sash','east'], ['shelf','rope','shelf','stair'], ['ward','relay','ward','branch'],
    ['stool','school'], ['anvil','stores','anvil'], ['sail','lee','runner','sail'],
  ];
  for (const route of errands) for (let i = 1; i < route.length; i++) {
    const from = route[i-1], to = route[i];
    if (!nav.path(stop(from), stop(to), 320_000, true)) { console.warn('Blocked job',from,to); failed++; }
  }
  if (failed) throw new Error(failed + ' paths need work');
  const data = '{\n' + Object.entries(runs).map(([key,legs]) => '  "' + key + '": ' + JSON.stringify(legs)).join(',\n') + '\n}\n';
  if (write) writeFileSync(file, data);
  else if (!survey && readFileSync(file,'utf8') !== data) throw new Error('Inspect and regenerate changed supply paths');
}
