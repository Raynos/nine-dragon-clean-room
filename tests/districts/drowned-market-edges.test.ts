// Nobody dies in the Drowned Market by a jump at a rail, or beside one: the ring, the high part of both stairs down and the bridge, tried with the real
// body. He still walks down the stair, comes in from the air, and leaves with the umbrella.
import { beforeAll, describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { SIDES, bridge } from '../../src/districts/drowned-market/bridge';
import drum from '../../src/districts/drowned-market/drum.json';
import { GAPS, HEADS, edges } from '../../src/districts/drowned-market/edges';
import { ring } from '../../src/districts/drowned-market/ring';
import { BRIDGE, RING, round } from '../../src/districts/drowned-market/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { Set4 } from '../../src/look/hall/build';

const RAD = Math.PI / 180, turn = (deg: number) => ({ x: 0, y: Math.sin(deg * RAD / 2), z: 0, w: Math.cos(deg * RAD / 2) });
/** the city's own part, as it stands in the hall */
function city(): Solid[] {
  const out: Solid[] = [], box = (x: number, y: number, z: number, l: number, h: number, w: number, deg: number): void => { out.push({ tone: 'wall', x, y, z, hx: l / 2, hy: h / 2, hz: w / 2, rot: turn(deg) }); };
  for (const [x, y, z, l, h, w, deg, arch] of drum.boxes as unknown as [number, number, number, number, number, number, number, (readonly number[])?][]) {
    if (!arch) { box(x, y, z, l, h, w, deg); continue; }
    const [half, tall] = arch as readonly [number, number], c = Math.cos(deg * RAD), n = Math.sin(deg * RAD), part = (x0: number, x1: number, y0: number, y1: number): void => { const m = (x0 + x1) / 2; box(x + m * c, y + (y0 + y1) / 2, z - m * n, x1 - x0, y1 - y0, w, deg); };
    if (l / 2 > half) { part(-l / 2, -half, -h / 2, h / 2); part(half, l / 2, -h / 2, h / 2); } if (h > tall) part(-half, half, -h / 2 + tall, h / 2);
  }
  for (const [ax, ay, az, bx, by, bz, n, deep, wide] of drum.flights as unknown as number[][]) { const deg = Math.atan2(bx! - ax!, bz! - az!) / RAD, rise = (by! - ay!) / (n! - 1); for (let i = 0; i < n!; i++) { const k = i / (n! - 1); box(ax! + (bx! - ax!) * k, ay! + (by! - ay!) * k - rise / 2, az! + (bz! - az!) * k, wide!, rise, deep! + 0.02, deg); } }
  for (const [ax, ay, az, bx, by, bz, high] of drum.rails as unknown as number[][]) { const l = Math.hypot(bx! - ax!, by! - ay!, bz! - az!), yaw = Math.atan2(bx! - ax!, bz! - az!) / 2, p = -Math.asin((by! - ay!) / l) / 2; out.push({ tone: 'wall', x: (ax! + bx!) / 2, y: (ay! + by!) / 2, z: (az! + bz!) / 2, hx: 0.04, hy: high! / 2, hz: l / 2, rot: { x: Math.cos(yaw) * Math.sin(p), y: Math.sin(yaw) * Math.cos(p), z: -Math.sin(yaw) * Math.sin(p), w: Math.cos(yaw) * Math.cos(p) } }); }
  return out;
}
const ours = (): Solid[] => { const s = new Set4(); ring(s); bridge(s); if (!process.env.NO_EDGES) edges(s, drum.rails as unknown as number[][], SIDES); return s.solids; };
let place: Place; const from = { x: 0, y: RING.y + 0.1, z: 27 };
beforeAll(async () => { place = new Place(await Physics.create(), { solids: [...city(), ...ours()], anchors: [], updrafts: [], labels: [], spawn: from }); place.phys.step(); place.phys.refreshQueries(); }, 60_000);

type How = 'runs' | 'jumps' | 'twice' | 'rolls';
interface Tried { /** the longest fall, m */ fell: number; at: string }
/** from a place, `secs` long the same way (degrees, or towards a place): how far does he fall */
function tries(p: { x: number; y: number; z: number }, to: number | { x: number; z: number }, how: How, secs = 2.6, /** as in the free city: nothing unseen holds him */ roams = false): Tried {
  const h = new Climber(place, p, 0), pad = new CodePad(), look = { yaw: 0, pitch: 0 }; h.roams = roams; let top = p.y, fell = 0; const step = (): void => { pad.now += M.tick; h.tick(pad, look); place.phys.step(); top = h.grounded ? h.pos.y : Math.max(top, h.pos.y); fell = Math.max(fell, top - h.pos.y); };
  for (let i = 0; i < 12; i++) step(); fell = 0; let n = 0;
  for (let t = 0; t < secs; t += M.tick, n++) {
    const a = typeof to === 'number' ? to * RAD : Math.atan2(to.x - h.pos.x, to.z - h.pos.z); look.yaw = a + Math.PI; pad.world(Math.sin(a), Math.cos(a), look);
    if (how === 'jumps' && n % 50 === 14 || how === 'twice' && (n % 70 === 14 || n % 70 === 34)) pad.press('jump'); else if (n % 5 === 0) pad.release('jump'); if (how === 'rolls' && n % 45 === 14) pad.press('dodge'); else if (n % 5 === 0) pad.release('dodge');
    step(); if (fell > 9) break;
  }
  const at = `${(Math.atan2(h.pos.x, h.pos.z) / RAD).toFixed(0)} deg, r ${Math.hypot(h.pos.x, h.pos.z).toFixed(1)}, y ${h.pos.y.toFixed(1)}`; return { fell, at };
}
const HOWS: readonly How[] = process.env.EVERY_WAY ? ['runs', 'jumps', 'twice', 'rolls'] : ['jumps', 'twice'];

describe('the edges of the Drowned Market', () => {
  it('hold him all the way round the ring', () => {
    const fell: string[] = [];
    for (let a = 0; a < 360; a += 37.5) { if (HEADS.down.some((h) => Math.abs(((a - h + 540) % 360) - 180) < 9)) continue; const [x, z] = round(a, 26.2); for (const aim of [180, 150, 210]) for (const how of HOWS) { const t = tries({ x, y: RING.y + 0.1, z }, a + aim, how); if (t.fell > 6) fell.push(`${a} deg, aim ${aim}, ${how}: ${t.at}`); } }
    expect(fell).toEqual([]);
  }, 240_000);
  it('leave no gap beside the two stairs down', () => {
    const fell: string[] = [];
    for (const { deg, to } of GAPS) for (const [r, by] of [[25.4, 0], [25.2, -to * 2], [23, -to * 2], [23.8, -to * 1.5]] as const) for (const aim of [90, 115]) for (const how of HOWS) {
      const [x, z] = round(deg + by, r); if (r < 24.4 && to > 0) continue; const t = tries({ x, y: RING.y + 0.1, z }, deg + to * aim, how, 1.6); if (t.fell > 6) fell.push(`${deg} deg r ${r}, aim ${to * aim}, ${how}: ${t.at}`);
    }
    expect(fell).toEqual([]);
  }, 240_000);
  it('hold him on the stairs where a fall kills', () => {
    const fell: string[] = [];
    for (const h of HEADS.down) for (let k = 1; k <= 3; k++) { const a = h + 1 + k * 22.5, y = RING.y - 2.3 * 2 * k + 0.35, [x, z] = round(a, 22.6); const f = place.phys.cast(x, y + 1.5, z, 0, -1, 0, 4); if (!f) { fell.push(`no floor at ${a}`); continue; } for (const aim of [0, 30, 180, 210]) for (const how of HOWS) { const from = { x, y: y + 1.55 - f.t, z }, t = tries(from, a + aim, how, 2); if (t.fell > 6) fell.push(`${a} deg, aim ${aim}, ${how}: ${t.at}`); } }
    expect(fell).toEqual([]);
  }, 240_000);
  // (24 December 2026: in a roll down from the ring, at 337.5 degrees, over the low corner of the next flight's rail)
  it('hold whoever roams, on the ring and the stairs, unless he leaps', () => {
    const fell: string[] = [], on = ['runs', 'rolls'] as const;
    for (let a = 0; a < 360; a += 12.5) { if (HEADS.down.some((h) => Math.abs(((a - h + 540) % 360) - 180) < 9)) continue; const [x, z] = round(a, 26.2); for (const aim of [180, 150, 210]) for (const how of on) { const t = tries({ x, y: RING.y + 0.1, z }, a + aim, how, 2.6, true); if (t.fell > 6) fell.push(`${a} deg, aim ${aim}, ${how}: ${t.at}`); } }
    for (const h of HEADS.down) for (let k = 0; k <= 3; k++) { const a = h + 1 + k * 22.5, y = RING.y - 2.3 * 2 * k + 0.35, [x, z] = round(a, 22.6), f = place.phys.cast(x, y + 1.5, z, 0, -1, 0, 4); if (!f) { fell.push(`no floor at ${a}`); continue; } for (const aim of [0, 30, 60, 75, 105, 120, 150, 180, 210]) for (const how of on) { /* (aslant down the steps a second dash carries him off the last one, half a metre over the landing and so over its rail: a leap of his own) */ if (aim === 75 && how === 'rolls') continue; const t = tries({ x, y: y + 1.55 - f.t, z }, a + aim, how, 2, true); if (t.fell > 6) fell.push(`stair ${a.toFixed(1)} deg, aim ${aim}, ${how}: ${t.at}`); } }
    expect(fell).toEqual([]);
  }, 240_000);
  it('hold him on the whole bridge, its open middle too', () => {
    const fell: string[] = [], [cx, cz] = round(BRIDGE.deg, BRIDGE.r), a = BRIDGE.deg * RAD;
    for (const v of [-9, -6, -1.5, 0, 1.5, 6, 9]) for (const side of [90, -90]) for (const how of HOWS) { const t = tries({ x: cx + v * Math.sin(a), y: BRIDGE.y + 0.1, z: cz + v * Math.cos(a) }, BRIDGE.deg + side, how, 2); if (t.fell > 6) fell.push(`${v} m, ${side}, ${how}: ${t.at}`); }
    expect(fell).toEqual([]);
  }, 240_000);
  // (from r 27.4 on the blocks under the walls carry him, which drum.json leaves out)
  it('lie over a floor without a hole, a finger under the rock he walks on', () => {
    const none: string[] = [];
    for (let a = 0; a < 360; a += 3) for (let r = 1; r < 28; r += 0.75) { const [x, z] = round(a, r), f = place.phys.cast(x, 0.5, z, 0, -1, 0, 3); if (!f || 0.5 - f.t < -0.25) none.push(`${a} deg, r ${r}`); }
    expect(none).toEqual([]);
  });
  it('let him walk down both stairs without a stop', () => {
    for (const h of HEADS.down) {
      const [x, z] = round(h, 26), hero = new Climber(place, { x, y: RING.y + 0.1, z }, 0), pad = new CodePad(), look = { yaw: 0, pitch: 0 }; let k = 0, still = 0; const way = [round(h, 23), ...Array.from({ length: 21 }, (_, i) => round(h + 3 + (i * 187) / 20, 22.6))];
      for (let t = 0; t < 45 && k < way.length; t += M.tick) { const [tx, tz] = way[k]!, dx = tx - hero.pos.x, dz = tz - hero.pos.z, d = Math.hypot(dx, dz); if (d < 1.1) { k++; continue; } look.yaw = Math.atan2(dx, dz) + Math.PI; pad.world(dx / d, dz / d, look); const was = { ...hero.pos }; pad.now += M.tick; hero.tick(pad, look); place.phys.step(); if (t > 0.5 && Math.hypot(hero.pos.x - was.x, hero.pos.z - was.z) < 0.005) still += M.tick; }
      expect([h, k, hero.pos.y < 1.5, still < 0.5], `${still.toFixed(2)} s still, y ${hero.pos.y.toFixed(1)}`).toEqual([h, way.length, true, true]);
    }
  }, 60_000);
  it('let him in from the air over the drop, and out with the umbrella', () => {
    for (const a of [15, 40, -170]) {
      const [x, z] = round(a, 22.6), hero = new Climber(place, { x, y: RING.y + 4, z }, 0), pad = new CodePad(), look = { yaw: a * RAD + Math.PI, pitch: 0 }; hero.vel.x = 6 * Math.sin(a * RAD); hero.vel.z = 6 * Math.cos(a * RAD);
      for (let i = 0; i < 90; i++) { pad.world(Math.sin(a * RAD), Math.cos(a * RAD), look); pad.now += M.tick; hero.tick(pad, look); place.phys.step(); }
      expect([a, Math.hypot(hero.pos.x, hero.pos.z) > 24.6, hero.pos.y > RING.y - 0.1]).toEqual([a, true, true]);
      const [ox, oz] = round(a, 25.6), flier = new Climber(place, { x: ox, y: RING.y + 0.1, z: oz }, 0), hand = new CodePad(), eye = { yaw: a * RAD, pitch: 0 }; flier.umbrella = true; let flew = false;
      for (let i = 0; i < 240; i++) { hand.world(-Math.sin(a * RAD), -Math.cos(a * RAD), eye); if (i === 14) hand.press('jump'); hand.now += M.tick; flier.tick(hand, eye); place.phys.step(); flew ||= flier.st === 'glide'; }
      expect([a, flew, Math.hypot(flier.pos.x, flier.pos.z) < 24]).toEqual([a, true, true]);
    }
  }, 60_000);
});
