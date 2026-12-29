// Nobody dies on Engine Row by a jump at a rail: along the whole edge, at its bends, over the parapets and on the gangway, tried with the real body.
// And whoever opens the umbrella still leaves.
import { beforeAll, describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { card } from '../../src/districts/engine-row/card';
import { GANGWAY, bolted } from '../../src/districts/engine-row/edge';
import { HOUSES } from '../../src/districts/engine-row/plan';
import { shapes } from '../../src/districts/engine-row/shapes';
import { BACK, ENGINES, LIP, ROAD, SHEDS, STAIR, by, type V2 } from '../../src/districts/engine-row/where';
import { LIP_NORTH, WIND } from '../../src/districts/engine-row/wind-gap';
import { shapes as annex } from '../../src/districts/fire-roofs/shapes';
import { shapes as shed } from '../../src/districts/wind-shed/shapes';
import { bridges } from '../../src/districts/wind-shed/site';
import { on } from '../../src/zone/rooms/street/courts';
import { M } from '../../src/metrics';
import { CARDS } from '../../src/zone/city/district';
import { Edge, closed, gateSolid } from '../../src/zone/city/edge';
import { zone } from '../../src/districts/engine-row/zone';
import { STANDS as SKY } from '../../src/districts/sky-cable/gap';
import { barred, ground as landing } from '../../src/districts/sky-cable/made';
import { solidsOf } from '../../src/page/pieces';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ tone: 'wall', x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
const turned = (b: Solid, x: number, z = 0): Solid => ({ ...b, rot: z ? { x: 0, y: 0, z: Math.sin(z / 2), w: Math.cos(z / 2) } : { x: 0, y: Math.sin(x / 2), z: 0, w: Math.cos(x / 2) } });
/** where the drawn edge is at this z, and nothing beyond it: here every step past the line is a fall */
function rim(z: number): [number, number] {
  const cross = (lines: readonly (readonly V2[])[], most: boolean): number => { const all = lines.flatMap((l) => l.slice(1).flatMap((b, i) => { const a = l[i]!; if ((a[1] - z) * (b[1] - z) > 0 || a[1] === b[1]) return []; return [a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])]; })); return all.length ? (most ? Math.max(...all) : Math.min(...all)) : NaN; };
  /* (between two lists stand the hut and the stair's gate) */ const east = cross([...LIP, LIP_NORTH, [LIP[2]!.at(-1)!, LIP[3]![0]!], [[STAIR.x, STAIR.north], [STAIR.x, STAIR.south]], [BACK[1]![2]!, BACK[1]![3]!]], true), west = cross(BACK, false); return [Number.isNaN(west) ? -241.6 : west - .1, Number.isNaN(east) ? -222.95 : east + .1];
}
/** the city's own ground, houses, engine feet and gangway, as they stand there */
function city(): Solid[] {
  const out: Solid[] = [], step = .5; for (let z = -226.6; z < -88.1; z += step) { const [w, e] = rim(z + step / 2); out.push(box(w, e, 446, ROAD, z, z + step)); }
  // The rock carries the west approach to the meters beyond the return
  // in the ironwork. RockLand.height is 450 to x = -223.25 on all of
  // these rows. Stop there, before the rock drops away under the flight.
  out.push(box(-224.65, -223.25, 446, 450, -169.53, -165.5));
  // The gap in the lip at the meters leads onto the public stair. Its
  // two turns sit beyond rim(). Use the real slabs and the 15 treads
  // between them. Keep the void under and beside the open flight.
  for (const [x, y, z, w, h, d, yaw] of [
    [-226.616, 449.7, -168.083, 7.853, .75, 4.43, -86.684],
    [-222.678, 449.875, -164.807, 1.5, .35, 5.5, -89.875],
    [-222.405, 447.085, -170.358, 1.5, .35, 5.6, -89.875],
  ]) {
    const slab = box(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2);
    out.push(turned(slab, yaw * Math.PI / 180));
  }
  out.push(...solidsOf({
    id: '26775', g: '3495', shape: 'bar', kind: '', dist: 0, mat: 'steel',
    c: [-221.809, 448.468, -167.584], size: [5.107, .2, 1.15], yaw: -89.875,
    ends: [[-221.813, 447.098, -169.675], [-221.804, 449.869, -165.385]], thick: [.2, 1.15],
    steps: { n: 15, deep: .27, wide: 1.15, first: [-221.813, 447.434, -169.474], last: [-221.805, 449.876, -165.694] },
  }, 26775));
  for (const h of HOUSES) out.push(box(h.x - h.deep, h.x, ROAD, h.top, h.north, h.south));
  for (const h of SHEDS) out.push(box(h.x0, h.x1, ROAD, h.top, h.z0, h.z1)); out.push(box(-224.9, -213.6, 449.4, 450, -187.2, -183.6));
  for (const e of ENGINES) for (const u of [-1, 1]) for (const v of [-1, 1]) { const [x, , z] = by(e, u * 3.2, v * 3.2); out.push(turned(box(x - 1.55, x + 1.55, 449, 450.4, z - 1.55, z + 1.55), e.turn * Math.PI / 180)); }
  out.push(turned(box(-223.47, -215.16, 451.25, 451.45, -126.15, -124.75), 0, Math.atan2(3, 8.3))); out.push(box(-215.6, -212, 452.5, 453, -131.9, -123.3));
  for (const [z] of GANGWAY.sides) for (const [x, y, half] of GANGWAY.pieces) out.push(turned(box(x - half, x + half, y - .557, y + .557, z - .05, z + .05), 0, Math.atan2(3, 8.3)));
  return out;
}
let place: Place; const from = { x: -225.6, y: ROAD + .1, z: -146 };
const rimRuns = [...LIP, LIP_NORTH]; // Keep the old unbroken launch lines as well as the new cut ends.
beforeAll(async () => {
  const s = shapes({ phone: false });
  const court = [annex, shed].flatMap(make => make({ phone: false }).ground.solids)
    .filter(b => !process.env.NO_EDGES || !b.edge);
  place = new Place(await Physics.create(), { solids: [...city(), ...court, /* (the stair's gate, as if it were shut: behind it is ../last-stair, which isn't here) */ ...card.ways!.filter((w) => w.to === 'last-stair').map(gateSolid), ...(process.env.NO_EDGES ? s.ground!.solids.filter((q) => !(q as Solid).edge) : s.ground!.solids), ...bolted(), /* (the sky cable's landing, its gate shut) */ ...(SKY ? [...landing(), ...barred(0)] : [])], anchors: [], updrafts: [], labels: [], spawn: from }); place.phys.step(); place.phys.refreshQueries(); }, 60_000);

type How = 'runs' | 'dashes' | 'jumps' | 'twice' | 'sprints';
/** from a place, `secs` long the same way (rad): how deep does he fall, and where is he then */
function tries(p: { x: number; y: number; z: number }, a: number, how: How, secs = 2.4, opens = false, /** as in the free city: nothing unseen holds him */ roams = false): { fell: number; at: string } {
  const h = new Climber(place, p, a), pad = new CodePad(), look = { yaw: a + Math.PI, pitch: 0 }; h.roams = roams; const step = (): void => { pad.now += M.tick; h.tick(pad, look); place.phys.step(); };
  for (let i = 0; i < 12; i++) step(); const floor = h.pos.y; let n = 0, low = floor;
  for (let t = 0; t < secs; t += M.tick, n++) {
    pad.world(Math.sin(a), Math.cos(a), look); const jumps = opens || how === 'jumps' || how === 'sprints' ? n % 50 === 14 : how === 'twice' && (n % 70 === 14 || n % 70 === 34);
    if (jumps || opens && n === 30) pad.press('jump'); else if (n % 5 === 0 && !opens) pad.release('jump'); else if (opens && n === 20) pad.release('jump'); if (how === 'sprints' && n === 1) pad.press('sprint'); if (how === 'dashes' && n % 45 === 14) pad.press('dodge'); else if (n % 5 === 0) pad.release('dodge');
    step(); low = Math.min(low, h.pos.y); if (floor - low > 7) break;
  }
  place.phys.removeCapsule(h.cap);
  return { fell: floor - low, at: `${h.pos.x.toFixed(1)}, ${h.pos.y.toFixed(1)}, ${h.pos.z.toFixed(1)}` };
}
const HOWS: readonly How[] = ['jumps', 'twice', 'sprints'], fell: string[] = [], tell = (what: string, t: { fell: number; at: string }): void => { if (t.fell > 4) fell.push(`${what}: ${t.at}`); };

describe('the edge of Engine Row', () => {
  it('holds him along the rail, straight on, aslant and nearly along it, past every bend', () => {
    fell.length = 0; for (const l of rimRuns) l.slice(1).forEach((b, i) => { const a = l[i]!, long = Math.hypot(b[0] - a[0], b[1] - a[1]), out = Math.atan2(b[1] - a[1], -(b[0] - a[0])); for (let s = .3; s < long; s += 3.1) for (const by of [0, 45, -45, 78, -78]) for (const how of HOWS) { const x = a[0] + (b[0] - a[0]) * s / long - Math.sin(out) * 1.3, z = a[1] + (b[1] - a[1]) * s / long - Math.cos(out) * 1.3; tell(`${a} + ${s.toFixed(1)} m, ${by} deg, ${how}`, tries({ x, y: ROAD + .1, z }, out + by * Math.PI / 180, how)); } });
    expect(fell).toEqual([]);
  }, 240_000);
  it('holds whoever roams along the rail, unless he leaps', () => {
    fell.length = 0; for (const l of rimRuns) l.slice(1).forEach((b, i) => { const a = l[i]!, long = Math.hypot(b[0] - a[0], b[1] - a[1]), out = Math.atan2(b[1] - a[1], -(b[0] - a[0])); for (let s = .3; s < long; s += 3.1) for (const by of [0, 45, -45, 78, -78]) for (const how of ['runs', 'dashes'] as const) { const x = a[0] + (b[0] - a[0]) * s / long - Math.sin(out) * 1.3, z = a[1] + (b[1] - a[1]) * s / long - Math.cos(out) * 1.3; tell(`${a} + ${s.toFixed(1)} m, ${by} deg, ${how}`, tries({ x, y: ROAD + .1, z }, out + by * Math.PI / 180, how, 2.4, false, true)); } });
    expect(fell).toEqual([]);
  }, 240_000);
  it('keeps every side of the new landings, from either the shelf or a stair', () => {
    fell.length = 0;
    expect(bridges.length).toEqual(WIND.length);
    for (const { from, span, road, arrival } of bridges) {
      const [a, b] = span.ends, x = (a!.x + b!.x) / 2;
      const line = (from.turn + 90) * Math.PI / 180;
      const stops = [road, arrival];
      for (let z = span.start + .55; z < Math.min(a!.z, b!.z); z += 2.1) {
        const y = span.run ? span.rise * Math.max(0, 1 - (z - span.start) / span.run) : 0;
        stops.push(on(from, x, y + .19, z));
      }
      for (const p of stops) for (const side of [0, Math.PI]) for (const by of [-45, 0, 45])
        for (const how of HOWS) tell(`at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} by ${by} deg, ${how}`,
          tries(p, line + side + by * Math.PI / 180, how));
    }
    expect(fell).toEqual([]);
  }, 120_000);
  it('holds him at the parapets and the gate', () => {
    fell.length = 0; for (const [x, z, a] of [[-240, -112, -90], [-240, -114, -60], [-239.6, -118.6, -130], [-240, -106.4, -90], [-240, -100, -90], [-240, -90, -135], [-235, -89.6, 0], [-229.8, -89.8, 40], [-228.4, -91, 45], [-240, -162, -90], [-240, -200, -90], [-240.2, -224.4, -135], [-237.2, -225, 180], [-233.6, -222.6, 60], [-231.4, -214.6, 90], [-231.2, -216.6, 60], [-226.6, -185.4, 90], [-226.4, -187.2, 70]] as const) for (const how of HOWS) tell(`${x}, ${z}, ${a} deg, ${how}`, tries({ x, y: ROAD + .1, z }, a * Math.PI / 180, how));
    expect(fell).toEqual([]);
  }, 120_000);
  it('holds him at the barred mouth of the gangway, and beside it on both sides of its bars', () => {
    fell.length = 0; for (const z of [-126, -125.45, -124.9]) for (const a of [90, 60, 120, 30, 150]) for (const how of HOWS) tell(`from ${z}, ${a} deg, ${how}`, tries({ x: -224.4, y: ROAD + .1, z }, a * Math.PI / 180, how, 1.5));
    /* (its top belongs to the Last Stair's landing, which is that district's) */ for (const x of [-221.5, -220, -219]) for (const a of [0, 180, 40, 140]) for (const how of HOWS) tell(`on it at ${x}, ${a} deg, ${how}`, tries({ x, y: 450 + (x + 223.5) * .361 + .25, z: -125.45 }, a * Math.PI / 180, how, 1.4));
    expect(fell).toEqual([]); expect(Number(tries({ x: -224.4, y: ROAD + .1, z: -125.45 }, Math.PI / 2, 'runs', 2.2).at.split(',')[0])).toBeLessThan(-223);
  }, 120_000);
  it('lets him leave with the umbrella open', () => { expect(Number(tries({ x: -225, y: ROAD + .1, z: -140 }, Math.PI / 2, 'jumps', 3, true).at.split(',')[0])).toBeGreaterThan(-221); }, 60_000);
});

it('the deck behind the sixth engine: he comes in where the gate was, and stays on it on all three sides', async () => {
  const shut = place; place = new Place(await Physics.create(), { solids: [...city(), ...shapes({ phone: false }).ground!.solids], anchors: [], updrafts: [], labels: [], spawn: from }); place.phys.step(); place.phys.refreshQueries();
  try {
    const inside = tries({ x: -240, y: ROAD + .1, z: -106.4 }, -Math.PI / 2, 'runs', 2.4); expect(inside.fell).toBeLessThan(.3); expect(Number(inside.at.split(',')[0])).toBeLessThan(-243);
    fell.length = 0; for (const [x, z, a] of [[-245, -106, 180], [-248, -106, 200], [-248, -90.6, 0], [-247, -90.4, 12], [-247.6, -98, -90], [-247.8, -103, -70], [-247.8, -92, -115]] as const) for (const how of HOWS) tell(`${x}, ${z}, ${a} deg, ${how}`, tries({ x, y: ROAD + .1, z }, a * Math.PI / 180, how)); expect(fell).toEqual([]);
  } finally { place = shut; }
}, 120_000);
it('is open: every spot of it is inside, and one way leads out of it on foot, the stair out of the gorge', () => {
  const mine = () => CARDS.find((c) => c.id === card.id)!; expect(mine().open).toBe(true); const e = new Edge([mine()]);
  for (const [k, { at }] of Object.entries({ ...mine().spots, ...zone.spots })) expect(e.inside(at), k).toBe(true); expect(closed([mine()], () => true), 'no shutter').toEqual([]);
});
