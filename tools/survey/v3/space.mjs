// Same numbering as the city atlas. X east, Z south, Y up. Check every axis before flattening
// so the south edge can never silently alias the next layer. Only a floor query adds 5 cm.
export const N = 25, SIDE = 20, WIDTH = N * SIDE, HALF = WIDTH / 2;
const inCity = (x, y, z) => x >= -HALF && y >= 0 && z >= -HALF && x < HALF && y < WIDTH && z < HALF;
export const indexOf = (x, y, z) => inCity(x, y, z)
  ? (Math.floor(y / SIDE) * N + Math.floor((z + HALF) / SIDE)) * N + Math.floor((x + HALF) / SIDE) : -1;
export const metreOf = (x, y, z) => inCity(x, y, z)
  ? (Math.floor(y) * WIDTH + Math.floor(z + HALF)) * WIDTH + Math.floor(x + HALF) : -1;
export const coords = (i) => [i % N, Math.floor(i / (N * N)), Math.floor(i / N) % N];
export const lowOf = (i) => coords(i).map((v, k) => v * SIDE - (k === 1 ? 0 : HALF));
export const cellId = (i) => {
  if (!Number.isInteger(i) || i < 0 || i >= N ** 3) throw new Error('Outside the city: ' + i);
  return coords(i).map((v, k) => 'xyz'[k] + String(v).padStart(2, '0')).join('-');
};
export const xyz = ({ x, y, z }) => [x, y, z];
export const vec = ([x, y, z]) => ({ x, y, z });
export const floorCell = ([x, y, z]) => indexOf(x, y + .05, z);
export const floorBin = ([x, y, z]) => metreOf(x, y + .05, z);
export const different = (array) => [...new Set(array.filter(Boolean))];

/** The old survey includes the top edge. The runtime lookup excludes it. Keep both observations. */
export function territory(banks, [x, y, z]) {
  return Object.keys(banks).find((id) => banks[id].some(({ min, max }) =>
    x >= min.x && x <= max.x && y >= min.y && y <= max.y && z >= min.z && z <= max.z)) ?? null;
}

export function complete(data, counts, { banks, groundOf }) {
  if (data.each !== SIDE || data.zero.join() !== [-HALF, 0, -HALF].join()) throw new Error('Unknown grid');
  const grid = new Array(N ** 3);
  for (const row of data.cubes) {
    const i = indexOf(...row.mid);
    if (i < 0 || row.id !== cellId(i) || coords(i).join() !== row.at.join()) throw new Error('Wrong coordinates for ' + row.id);
    if (grid[i]) throw new Error('duplicate cell ' + row.id);
    grid[i] = row;
  }
  const tally = {};
  for (let i = 0; i < grid.length; i++) {
    const c = grid[i], mid = lowOf(i).map((a) => a + SIDE / 2);
    const surveyGround = territory(banks, mid), ground = groundOf(vec(mid)), state = c?.state ?? 'air';
    if (c && (c.mid.join() !== mid.join() || c.ground !== surveyGround)) throw new Error('Mismatched survey or territory for ' + c.id);
    tally[state] = (tally[state] ?? 0) + 1;
    const flags = [...(c?.lack ?? [])];
    if (surveyGround !== ground) flags.push('boundary');
    if (c?.stands && c.floor < 4) flags.push('thin');
    if (c?.stands && !ground) flags.push('seam');
    grid[i] = {
      id: cellId(i), mid, state, ground, surveyGround, nearby: c?.of ?? null,
      floor: c?.floor ?? 0, stand: c?.stands ?? null, fly: c?.fly?.at ?? null, grades: [c?.view?.standIn ?? null, c?.fly?.standIn ?? null],
      m2: c?.m2 ?? 0, share: c?.real ?? null, work: c?.lanes ?? {}, flags, early: c?.missions ?? [],
      legacy: c?.mark ?? null, passed: false,
    };
  }
  for (const label of new Set([...Object.keys(tally), ...Object.keys(counts)])) {
    if ((tally[label] ?? 0) !== (counts[label] ?? 0)) throw new Error('Survey count disagrees for ' + label);
  }
  return grid;
}

// Editorial responsibility for the fifteen multiple-warning cells from CITY.md, including the pilot.
export const assigned = {
  'x18-y03-z24': ['sparrow-town', 'south-boundary'],
  'x10-y05-z10': ['the-well', 'tower-lift'],
  'x16-y06-z11': ['east-utilities'],
  'x12-y06-z15': ['south-utilities'],
  'x10-y07-z05': ['north-utilities', 'coffin-row'],
  'x15-y07-z12': ['the-well'],
  'x16-y07-z12': ['east-crossing'],
  'x15-y08-z10': ['the-well'],
  'x16-y10-z12': ['the-well', 'red-door'],
  'x17-y10-z12': ['red-door', 'the-well'],
  'x08-y16-z04': ['north-west-crossing'],
  'x07-y16-z05': ['north-west-crossing'],
  'x08-y16-z05': ['north-west-crossing'],
  'x24-y19-z15': ['east-boundary', 'cloud-gardens'],
  'x03-y24-z06': ['engine-row'],
};

const crew = (c) => {
  const [x, y, z] = c.mid;
  const side = Math.abs(x) > Math.abs(z) ? x < 0 ? 'west' : 'east' : z < 0 ? 'north' : 'south';
  if (Math.max(Math.abs(x), Math.abs(z)) === 240) return side + '-boundary';
  if (y === 490) return 'roof';
  if (y === 10 || c.state === 'solid') return 'foundations';
  if (c.state === 'water') return 'water';
  return c.stand ? side + '-crossing' : 'skyline';
};
const tasks = { people: 'residents', lamp: 'light', pictures: 'fronts', bare: 'things', thin: 'edges', seam: 'crossings', boundary: 'crossings' };
/** A crew can own a seam even where the map has no district. The endpoints are assigned by
 * directed walk to a named mark. 'Nearby' is a box heuristic and never proves a walk. */
export function owners(c, { cards }) {
  const box = cards.find((card) => card.id === c.nearby);
  const lead = assigned[c.id] ?? [c.ground || crew(c)];
  const ends = c.ground ? [] : (c.levels ?? []).flatMap((level) => level.ends.map((e) => e.district));
  const districts = different([...lead, c.ground, c.surveyGround, box?.partOf ?? box?.id, ...ends]);
  const trades = different([...Object.keys(c.work).map((n) => n === 'nobody' ? 'surfaces' : n), ...c.flags.map((n) => tasks[n])]);
  return { districts, trades: trades.length ? trades : ['inspection'] };
}
