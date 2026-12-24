// The climb of Coffin Row comes out on the third home's roof, below the gap in the upper road's railing: nobody leaps from there past the roof into the gorge. With the real body, and the homes
// solid as life.ts makes them when the page begins (a count that knows only the district's own solids has no roof there, and says 95 m).
import { beforeAll, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { bodies } from '../../src/districts/coffin-row/life';
import { boardSolids } from '../../src/districts/coffin-row/roads';
import { balconyGuard, frameSolids, guards, railSolids, roofGuard } from '../../src/districts/coffin-row/way';
import { into } from '../../src/districts/coffin-row/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const Y = 158.54, places: Place[] = [], road: Solid = { tone: 'floor', x: -86.6, y: Y - .5, z: -91, hx: 1.9, hy: .5, hz: 8 };
beforeAll(async () => { for (const held of [false, true]) {
  const p = new Place(await Physics.create(), { solids: [road, ...railSolids(), ...guards(), balconyGuard(), ...boardSolids(), ...(held ? roofGuard() : [])], anchors: [], updrafts: [], labels: [], spawn: { x: -86, y: Y, z: -91 } });
  const homes = p.phys.platform(bodies()); p.phys.movePlatform(homes, 0, 0, 0); p.phys.step(); p.phys.refreshQueries(); places.push(p);
} }, 60_000);
/** how low he comes, off the road at `z` with one leap or two, in a direction so many degrees from straight out */
function low(place: Place, z: number, degrees: number, twice: boolean): { low: number; at: { x: number; y: number; z: number } } {
  const a = degrees * Math.PI / 180, out = [Math.cos(a), Math.sin(a)] as const, h = new Climber(place, { x: -87, y: Y + .05, z }, 0), pad = new CodePad(), look = { yaw: Math.atan2(out[0], out[1]) + Math.PI, pitch: 0 }; let least = Y, leapt = 0;
  for (let t = 0, n = 0; t < 3; t += M.tick, n++) { pad.now += M.tick; if (n > 4) pad.world(out[0], out[1], look); if (twice && n === 5) pad.press('dodge'); if (!leapt && h.pos.x > -85.3) { pad.press('jump'); leapt = n; } else if (leapt && n === leapt + 4) pad.release('jump'); else if (twice && leapt && n === leapt + 18) pad.press('jump'); else if (twice && leapt && n === leapt + 22) pad.release('jump'); h.tick(pad, look); place.phys.step(); least = Math.min(least, h.pos.y); if (least < Y - 9) break; }
  return { low: least, at: into(h.pos) };
}
it('holds every leap off the road at the roof, and without the edge some go past it', () => {
  const deep = (place: Place): string[] => [-91.6, -91.3, -91, -90.7, -90.4].flatMap((z) => [-35, -18, 0, 18, 35].flatMap((d) => [false, true].flatMap((twice) => { const r = low(place, z, d, twice); return r.low < Y - 3 ? [`${z}, ${d} degrees${twice ? ', twice' : ''}: ${r.at.x.toFixed(1)}, ${r.at.y.toFixed(1)}, ${r.at.z.toFixed(1)}`] : []; })));
  const free = deep(places[0]!), held = deep(places[1]!); console.log('without', free.length, free.slice(0, 6).join(' | '), '; with', held.length, held.join(' | ')); expect(held).toEqual([]); expect(free.length).toBeGreaterThan(0);
}, 60_000);
it('holds whoever walks out through the gap in the free city, where nothing unseen does, and without the frame he walks off the roof', async () => {
  // (24 December: W held, no leap, off the roof's south end, 7 m down on to the lower road)
  const made = async (frame: boolean): Promise<Place> => { const p = new Place(await Physics.create(), { solids: [road, ...railSolids(), ...guards(), balconyGuard(), ...boardSolids(), ...roofGuard(), ...(frame ? frameSolids() : [])], anchors: [], updrafts: [], labels: [], spawn: { x: -86, y: Y, z: -91 } }), homes = p.phys.platform(bodies()); p.phys.movePlatform(homes, 0, 0, 0); p.phys.step(); p.phys.refreshQueries(); return p; };
  /** out through the gap at `z`, and from the roof on in another direction; both in degrees from straight out */
  const walk = (place: Place, z: number, first: number, then: number, dash: boolean): number => {
    const h = new Climber(place, { x: -87, y: Y + .05, z }, 0), pad = new CodePad(); h.roams = true; let least = Y, down = false;
    for (let t = 0, n = 0; t < 4; t += M.tick, n++) { down ||= h.pos.y < Y - .8; const a = (down ? then : first) * Math.PI / 180, out = [Math.cos(a), Math.sin(a)] as const, look = { yaw: Math.atan2(out[0], out[1]) + Math.PI, pitch: 0 }; pad.now += M.tick; if (n > 4) pad.world(out[0], out[1], look); if (dash && n === 5) pad.press('dodge'); if (n === 9) pad.release('dodge'); h.tick(pad, look); place.phys.step(); least = Math.min(least, h.pos.y); }
    return least;
  };
  const deep = (place: Place): string[] => [-91.6, -91.3, -91, -90.7, -90.4].flatMap((z) => [-25, 0, 25].flatMap((first) => [-90, -45, 0, 45, 90].flatMap((then) => [false, true].flatMap((dash) => { const low = walk(place, z, first, then, dash); return low < Y - 2 ? [`${z}, ${first} then ${then}${dash ? ', dash' : ''}: ${low.toFixed(1)}`] : []; }))));
  const free = deep(await made(false)), held = deep(await made(true)); console.log('walks without the frame', free.length, free.slice(0, 4).join(' | '), '; with', held.length, held.slice(0, 12).join(' | ')); expect(free.length).toBeGreaterThan(0); expect(held).toEqual([]);
}, 90_000);
