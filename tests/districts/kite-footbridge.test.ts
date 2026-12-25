// The footbridge of the Kite Roofs holds whoever is on it, whatever he does: he walks, runs, dashes and leaps at its ropes from inside, all along it and in its mouth, with the real body.
// (mission 16, 24 December 2026: a dash from before its lower end took him past the end of the rope and off the roof, twice in the clean run)
import { beforeAll, expect, it } from 'vitest';
import type { Anchor } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { ridgeRims, ridgeSolids, SPAN } from '../../src/districts/kite-roofs/ridge';
import { AROUND, HIGH, RING, upperRopes } from '../../src/districts/kite-roofs/solid';
import { ENGINE, HOUSES } from '../../src/districts/kite-roofs/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { looksOn } from '../../src/zone/open/hooks';

const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): Solid => ({ tone: 'floor', x, y, z, hx, hy, hz }), LOW = SPAN.at(-1)!, TOP = SPAN[0]!, LONG = Math.hypot(TOP.x - LOW.x, TOP.z - LOW.z), DIR = { x: (TOP.x - LOW.x) / LONG, z: (TOP.z - LOW.z) / LONG };
let place: Place;
beforeAll(async () => { place = new Place(await Physics.create(), { solids: [...HOUSES.map((h) => box(h.x, h.top - .5, h.z, h.hx, .5, h.hz)), box(ENGINE.x, ENGINE.top - .5, ENGINE.z, ENGINE.hx, .5, ENGINE.hz), ...ridgeSolids(), ...ridgeRims(), /* the net round the engine house, into which both ropes are open */ ...RING.map(({ x0, x1, z0, z1 }) => box((x0 + x1) / 2, HIGH - .06, (z0 + z1) / 2, (x1 - x0) / 2, .06, (z1 - z0) / 2)), ...upperRopes()], anchors: [], updrafts: [], labels: [], spawn: { x: 199, y: 404.3, z: -152 } }); place.phys.step(); place.phys.refreshQueries(); }, 60_000);
/** how far up the bridge, and how far aside */ const on = (p: { x: number; z: number }): { s: number; l: number } => { const x = p.x - LOW.x, z = p.z - LOW.z; return { s: x * DIR.x + z * DIR.z, l: x * DIR.z - z * DIR.x }; };
const floorAt = (s: number): number => { const k = Math.min(1, Math.max(0, s / LONG)) * (SPAN.length - 1), i = Math.min(SPAN.length - 2, Math.floor(k)), a = SPAN[SPAN.length - 1 - i]!, b = SPAN[SPAN.length - 2 - i]!; return a.y + (b.y - a.y) * (k - i); };
/** so long he goes that way (degrees from the way up the bridge), with a dash or a leap; the lowest he comes under the boards */
function goes(from: { x: number; y: number; z: number }, turn: number, how: 'runs' | 'dashes' | 'dashes twice' | 'leaps', secs = 1.4, roams = true): { x: number; y: number; z: number } {
  const yaw = Math.atan2(DIR.x, DIR.z) + turn * Math.PI / 180, look = { yaw: yaw + Math.PI, pitch: 0 }, h = new Climber(place, from, yaw), pad = new CodePad(); /* (as in the free city, where nothing unseen holds him. Without it these tests were green, and he dashed off the roof) */ h.roams = roams;
  for (let t = 0, n = 0; t < secs; t += M.tick, n++) { pad.now += M.tick; if (n > 3) pad.world(Math.sin(yaw), Math.cos(yaw), look); const key = how === 'leaps' ? 'jump' as const : 'dodge' as const; if (how !== 'runs' && (n === 8 || (how === 'dashes twice' && n === 40))) pad.press(key); if (n === 14 || n === 46) pad.release(key); h.tick(pad, look); place.phys.step(); if (h.pos.y < 408.5) break; }
  return { ...h.pos };
}
/** he lies in the net round the engine house, and is not over its rim */
const inNet = (p: { x: number; y: number; z: number }): boolean => p.y > HIGH - .1 && p.x > AROUND.x0 && p.x < AROUND.x1 && p.z > AROUND.z0 && p.z < AROUND.z1;
it('whoever stands in the net beside its mouth walks on to it, from either side, and no dash out there takes him over the net\'s rim', () => {
  // (mission 16, 24 December 2026: at 185.4, 418, -166.5 he stood before its rope for 200 s, twice, with the arrow 1.2 m behind it)
  const out: string[] = [], says = (what: string, p: { x: number; y: number; z: number }): void => { const a = on(p); out.push(`${what}: ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}, ${a.s.toFixed(1)} up, ${a.l.toFixed(2)} aside`); };
  for (const [x, z] of [[185.4, -166.5], [184.6, -166.6], [184.4, -167.4], [187.9, -167], [187.9, -168.2]] as const) { const to = SPAN[0]!, k = x < 186.5 ? .66 : .82, b = SPAN[1]!, dx = to.x + (b.x - to.x) * k - x, dz = to.z + (b.z - to.z) * k - z, turn = (Math.atan2(dx, dz) - Math.atan2(DIR.x, DIR.z)) * 180 / Math.PI, p = goes({ x, y: HIGH + .05, z }, turn, 'runs', Math.hypot(dx, dz) / 3), a = on(p); if (Math.abs(a.l) > .6 || p.y < floorAt(a.s) - .2) says(`from ${x}, ${z}`, p); }
  for (const s of [LONG - 2.4, LONG - 3, LONG - 3.6]) for (let turn = 0; turn < 360; turn += 15) for (const how of ['runs', 'dashes', 'dashes twice'] as const) { const p = goes({ x: LOW.x + DIR.x * s, y: floorAt(s) + .12, z: LOW.z + DIR.z * s }, turn, how), a = on(p); if (!inNet(p) && (Math.abs(a.l) > .75 || p.y < floorAt(a.s) - .6) && a.s < LONG - .1) says(`${how} at ${turn} from ${s.toFixed(1)}`, p); }
  expect(out.slice(0, 40), `${out.length} of them`).toEqual([]);
}, 300_000);
it('nobody runs, dashes or leaps through its ropes from inside, at any angle, all along it', () => {
  const out: string[] = []; for (const s of [.4, 2.2, 4, 12.3, LONG - 1.5]) for (const l of [-.25, .25]) for (let k = 0; k < 20; k++) for (const how of ['runs', 'dashes', 'dashes twice', 'leaps'] as const) {
    const turn = k * 18 - 180, p = goes({ x: LOW.x + DIR.x * s + DIR.z * l, y: floorAt(s) + .12, z: LOW.z + DIR.z * s - DIR.x * l }, turn, how, 1.4, /* (in the free city a leap takes him over: a rope one sees is no wall. In a mission's beat not) */ how !== 'leaps'), a = on(p); if (inNet(p)) continue; if (a.s > .1 && a.s < LONG - .1 && (Math.abs(a.l) > .75 || p.y < floorAt(a.s) - .6)) out.push(`${how} at ${turn} from ${s.toFixed(1)}, ${l}: ${a.s.toFixed(1)} up, ${a.l.toFixed(2)} aside, y ${p.y.toFixed(1)}`);
  }
  expect(out.slice(0, 40), `${out.length} of them`).toEqual([]);
}, 300_000);
it('a dash in its mouth ends on it or on the roof, never beside them', () => {
  const out: string[] = []; for (const [x, z] of [[198.02, -147.85], [198.74, -147.39], [198.51, -147.62], [199, -148.6], [198.4, -148.1], [197.9, -147.9], /* (lane 10's, 24 December 2026) */ [198.55, -147.48], [198.22, -147.61]] as const) for (let turn = -60; turn <= 66; turn += 6) for (const how of ['runs', 'dashes', 'dashes twice'] as const) { const p = goes({ x, y: 410.1, z }, turn, how); if (p.y < 409.8) { const a = on(p); out.push(`${how} at ${turn} from ${x}, ${z}: ${a.s.toFixed(1)} up, ${a.l.toFixed(2)} aside, y ${p.y.toFixed(1)}`); } }
  expect(out.slice(0, 40), `${out.length} of them`).toEqual([]);
}, 300_000);
it('after an iron the lens turns to the way on within half a second or so, the iron\'s own or the arrow\'s, but not against his hand and not in a fight', () => {
  const iron = (faces?: number): Anchor => ({ id: 'x', x: 0, y: 5, z: 0, land: { x: 0, y: 4, z: 1 }, ...(faces === undefined ? {} : { faces }) }), arrow = { x: 9, y: 4, z: 1 };
  const plays = (a: Anchor, at: typeof arrow | null, o: { hand?: boolean; calm?: boolean } = {}): number => {
    let off = 5; const hero = { ropeTo: a as Anchor | null, st: 'zip', grounded: false, pos: { ...a.land } }, cam = { yaw: 0, get handsOff() { return off; }, leads(d: number) { this.yaw += d; } }, looks = looksOn(hero, cam, () => at), dt = 1 / 60;
    for (let i = 0; i < 20; i++) looks(dt, o.calm ?? true); hero.ropeTo = null; hero.st = 'vault'; for (let i = 0; i < 25; i++) { off += dt; if (o.hand && i === 5) off = 0; looks(dt, o.calm ?? true); } hero.st = 'move'; hero.grounded = true; for (let i = 0; i < 60; i++) { off += dt; looks(dt, o.calm ?? true); } return cam.yaw;
  };
  expect(Math.cos(plays(iron(-2.6), arrow) - (-2.6 + Math.PI))).toBeGreaterThan(.999); expect(Math.cos(plays(iron(), arrow) - (Math.PI / 2 + Math.PI))).toBeGreaterThan(.995); expect(plays(iron(), null)).toBe(0); expect(plays(iron(), { x: 1, y: 4, z: 1 })).toBe(0); expect(plays(iron(-2.6), arrow, { calm: false })).toBe(0); expect(Math.abs(plays(iron(-2.6), arrow, { hand: true }))).toBeLessThan(.4);
});
