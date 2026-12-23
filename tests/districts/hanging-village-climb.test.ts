// Both stairs of the Hanging Village above the third floor, tried with the real body in the real city: on foot to the patrol, and to what is hidden up there.
// The felt floors of the city's own file have a gap between the third floor and the fourth, so the walk map cannot say it. Without the city's file there is
// no stair to try.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { STAIR, TERRACES } from '../../src/districts/hanging-village/second';
import { DECK, GATE } from '../../src/districts/hanging-village/deck';
import { RIMS, UPPER } from '../../src/districts/hanging-village/upper';
import { shapes } from '../../src/districts/hanging-village/shapes';
import { FLIGHTS, LANDINGS, TURNS, floorOf } from '../../src/districts/hanging-village/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { edge, type Row } from '../../src/zone/city/edges';
import { undress } from '../../src/zone/city/undress';

const path = `.vite/films/${now.file.split('/').pop()!}`, here = existsSync(path);
let place: Place, h: Climber, t = 0; const pad = new CodePad();
beforeAll(async () => {
  if (!here) return; const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file);
  const city = (builtCity(file, places as never).geo.solids as Solid[]).filter((b) => b.x > -195 && b.x < -160 && b.z > -175 && b.z < -85 && b.y + b.hy > 315 && b.y - b.hy < 380), laid = (JSON.parse(readFileSync(`src/zone/city/edges/${now.city}/hanging-village.json`, 'utf8')) as Row[]).map(edge);
  place = new Place(await Physics.create(), { solids: [...city, ...shapes({ phone: false }).ground!.solids!, ...laid], anchors: [], updrafts: [], labels: [], spawn: { x: -174, y: 331.4, z: -150 } }); place.phys.step(); place.phys.refreshQueries();
}, 120_000);
const puts = (x: number, y: number, z: number): void => { h = new Climber(place, { x, y, z }, 0); };
/** On foot and with no leap: until 23 December he hung on a step near a handrail in 28 of 168 climbs (stepUp in src/core/physics.ts) */
function goes(way: readonly (readonly [number, number])[], up: number): void {
  for (const [x, z] of way) {
    const until = t + 14; while (Math.hypot(h.pos.x - x, h.pos.z - z) > .32 && t < until) { const l = Math.hypot(x - h.pos.x, z - h.pos.z), d = [(x - h.pos.x) / l, (z - h.pos.z) / l] as const, look = { yaw: Math.atan2(d[0], d[1]) + Math.PI, pitch: 0 }; pad.now += M.tick; pad.world(d[0], d[1], look); h.tick(pad, look); place.phys.step(); t += M.tick; }
    expect(Math.hypot(h.pos.x - x, h.pos.z - z), `to ${x}, ${z}: he stands at ${h.pos.x.toFixed(1)}, ${h.pos.y.toFixed(1)}, ${h.pos.z.toFixed(1)}`).toBeLessThan(.4);
  }
  expect(Math.abs(h.pos.y - up)).toBeLessThan(.3);
}
/** from flight to flight: the even ones go north, the odd ones back south */
const flightsUp = (flights: readonly { x: number }[], { south, north }: { south: number; north: number }, from: number, to: number): [number, number][] => flights.slice(from, to).flatMap(({ x }, i): [number, number][] => ((from + i) % 2 ? [[x, north - .55], [x, south + .55]] : [[x, south + .55], [x, north - .55]]));
it.skipIf(!here)('nowhere on twelve flights of both stairs does he hang for a second with forward held', () => {
  const hung: string[] = [];
  for (const [name, flights, turns] of [['first', FLIGHTS, TURNS], ['second', STAIR.flights, STAIR.turns]] as const) for (let f = 2; f < 8; f++) for (const off of [-.3, -.2, -.1, 0, .1, .2, .3]) for (const lean of [0, .08]) {
    const { x, y } = flights[f]!, up = f % 2 ? 1 : -1, look = { yaw: Math.atan2(lean, up) + Math.PI, pitch: 0 }; puts(x + off, y + .12, up < 0 ? turns.south + .3 : turns.north - .3); let still = 0, was = h.pos.z;
    for (let k = 0; k < 300 && h.pos.y <= y + 2.95 && still <= 60; k++) { pad.now += M.tick; pad.world(lean, up, look); h.tick(pad, look); place.phys.step(); still = Math.abs(h.pos.z - was) < .004 ? still + 1 : 0; was = h.pos.z; }
    if (h.pos.y <= y + 2.95) hung.push(`${name} street, flight ${f}, ${(h.pos.y - y).toFixed(1)} m up, ${off} off the middle, lean ${lean}`);
  }
  expect(hung).toEqual([]);
}, 60_000);
it.skipIf(!here)('the second street: up the stair to the fourth floor and the terrace where the patrol turns, and to the last landing', () => {
  puts(-174, 331.4, -150); goes([[-174, -154.6], ...flightsUp(STAIR.flights, STAIR.turns, 2, 8), [-174.6, -154.4], [-174.6, -136]], 350); goes([[-174.6, -154.4], ...flightsUp(STAIR.flights, STAIR.turns, 8, 9), [-175.9, STAIR.turns.north - .6]], 353.1);
}, 60_000);
/** from the city's last landing over the three flights outside the duct, along the topmost gallery, over the terrace and through its rail */
const [A, B, C] = UPPER.map((f) => f.x) as [number, number, number], { south: S, north: N } = STAIR.turns, GATEWAY = (GATE[0] + GATE[1]) / 2;
const UP: readonly (readonly [number, number])[] = [[-175.9, N - .65], [A, N - .65], [A, S + .6], [B, S + .6], [B, N - .65], [C, N - .65], [C, S + .6], [-175, -154.6], [-175.2, -140], [-175.2, GATEWAY], [DECK.x, GATEWAY]];
it.skipIf(!here)('and on from there up to the training deck, and down again', () => {
  puts(-176.5, 353.3, N - .65); goes(UP, DECK.y); goes([...UP].reverse(), 353.1);
}, 60_000);
it.skipIf(!here)('the first street: from the third row up to the head of the stair, and to the bag that lies there', () => {
  puts(-175.3, floorOf(2) + .1, -122.9); goes([...flightsUp(FLIGHTS, TURNS, 4, 8), [-175.3, -122.9], [-175.4, -118.6]], floorOf(4));
}, 60_000);
it.skipIf(!here)('no leap towards the drop takes him off either stair or the planks at its head', () => {
  const over: string[] = [], tries: (readonly [string, number, number, number])[] = [];
  for (const [name, flights, { south, north, rise }] of [['first', FLIGHTS, TURNS], ['second', STAIR.flights, STAIR.turns]] as const) flights.forEach(({ x, y }, k) => { if (k && k % 2 === 0) for (const u of [.12, .3, .5, .7, .88]) tries.push([`${name} ${k}`, x - .2, y + rise * u, south + (north - south) * u]); });
  // the rims of the upper flights, each from its own side: a flight's two sides, and the far ends of its landings
  const rims = RIMS.flatMap(([[ax, az], [bx, bz], y0, y1, way], i): (readonly [string, number, number, number, number, number])[] => {
    const ox = Math.round(Math.sin(way * Math.PI / 180)), oz = Math.round(Math.cos(way * Math.PI / 180)); return Math.hypot(bx - ax, bz - az) < .5 ? [] : [.2, .5, .8].map((u) => [`rim ${i}`, ax + (bx - ax) * u - ox * .5, y0 + (y1 - y0) * u, az + (bz - az) * u - oz * .5, ox, oz] as const);
  });
  // the deck's three open sides, and the terrace before it
  const { x: dx, z: dz, y: dy, half } = DECK, top = TERRACES.at(-1)!; for (const u of [-.8, -.4, 0, .4, .8]) rims.push(['deck', dx + half - .7, dy, dz + u * half, 1, 0], ['deck', dx + u * half, dy, dz + half - .7, 0, 1], ['deck', dx + u * half, dy, dz - half + .9, 0, -1]);
  for (const z of [top.from + .5, GATE[0] - .4, GATE[1] + .4, top.to - .6]) rims.push(['terrace', top.front - .7, top.y, z, 1, 0]); for (const x of [-176.5, -175.5, -174.6]) rims.push(['terrace', x, top.y, top.to - .6, 0, 1]);
  for (let z = -124; z <= -116; z += .5) tries.push(['head', -175.7, floorOf(4), z]); for (const l of [LANDINGS[7]!, LANDINGS[8]!]) tries.push(['landing', l.x + 1, l.y, l.z]);
  for (const [name, x, y, z, ox, oz] of [...tries.map((q) => [...q, 1, 0] as const), ...rims]) for (const twice of [false, true]) { puts(x, y + .25, z); const look = { yaw: Math.atan2(ox, oz) + Math.PI, pitch: 0 }; for (let n = 0; n < 150; n++) { pad.now += M.tick; if (n > 6) pad.world(ox, oz, look); if (n === 14 || (twice && n === 32)) pad.press('jump'); else if (n % 5 === 0) pad.release('jump'); h.tick(pad, look); place.phys.step(); if (h.pos.y < y - 4) { over.push(`${name} at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}${twice ? ', twice' : ''}`); break; } } }
  expect(tries.length).toBeGreaterThan(55); expect(rims.length).toBeGreaterThan(40); expect(over).toEqual([]);
}, 90_000);
