import { Matrix4 } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Dragon, Moves, PACE, LONG, onRing } from '../../src/districts/dragon-gate/dragon';
import { PIECE, RIB, RIBS } from '../../src/districts/dragon-gate/dragon-look';
import { SquareDay } from '../../src/districts/dragon-gate/day-look';
import { LAST, shiftAt } from '../../src/districts/dragon-gate/shift';
import { HOUSES, KIOSKS, WELL } from '../../src/districts/dragon-gate/plan';
import { crown } from '../../src/districts/dragon-gate/repair';
import { trouble } from '../../src/districts/dragon-gate/trouble';
import { CROWN, Day, setGate } from '../../src/zone/neighbourhood/dragon-gate/day';
import { HEAD, PARADE, TORN, stops } from '../../src/zone/neighbourhood/dragon-gate/orders';
import type { Zone } from '../../src/zone/open';
import { guestsIn } from '../../src/zone/people';
import { SaveShelf } from './saves/shelf';

function square(saved?: string) {
  const scene = {}, pos = { ...stops.bench }, visit = new SaveShelf(saved).visit();
  const game = { scene, hero: { pos, roams: true }, fight: { foes: [] }, light: { film: false }, line: null } as unknown as Game;
  const day = new Day({ visit, game, soon() {}, calm: true, mmo: { note() {} } } as unknown as Zone);
  setGate(scene, day);
  const moves = new Moves(true), look = new SquareDay(moves);
  const stop = look.begin(game);
  return { scene, game, pos, day, moves, look, stop, visit,
    tick(seconds: number) { for (let i = 0; i < seconds * 15; i++) { day.update(1 / 15); look.tick(game, 1 / 15); } } };
}

test('the original dance earns the first offer on its actual last step. Every guest goes on unload', () => {
  const { game, moves, look, scene, day, stop, tick } = square();
  const original = new Dragon(game, moves);
  expect([...guestsIn(scene)]).toHaveLength(2);
  for (let n = 0; n < 900; n++) original.tick(1 / 30);
  tick(1);
  expect(day.life.read(PARADE)).toBeUndefined();
  expect(look.head.m.getMaxScaleOnAxis()).toBeLessThan(.01);
  for (let n = 0; n < 30 * LONG; n++) original.tick(1 / 30);
  tick(1);
  expect(day.life.read(PARADE)?.result).toBe('won');
  expect(look.head.m.getMaxScaleOnAxis()).toBe(1);
  expect(look.crew.live).toContain(look.crew.left);
  original.stop(); stop();
  expect([...guestsIn(scene)]).toEqual([]);
  expect(look.crest.m.getMaxScaleOnAxis()).toBeLessThan(.01);
  expect(look.head.m.getMaxScaleOnAxis()).toBeLessThan(.01);
  expect(look.cart.m.getMaxScaleOnAxis()).toBeLessThan(.01);
});

test('a phone without crowd luggage still sees the brush and its worker in step', () => {
  const { look, tick, stop } = square();
  const who = look.crew.sweep;
  tick(1);
  expect(who.holds).not.toContain('broom');
  expect(typeof who.pose).toBe('function');
  const broom = look.movers.find(q => q.shape === look.broom.shape);
  expect(broom).toBeDefined();
  const mat=new Matrix4();
  for(let i=0;i<18;i++){
    tick(.25); broom!.at(0,mat);
    expect(mat.elements.slice(12,15)).toEqual([who.pos.x,who.pos.y,who.pos.z]);
  }
  stop(); broom!.at(0,mat);
  expect(mat.getMaxScaleOnAxis()).toBeLessThan(.01);
});

test('the profile and crown both reach the measured height. Neither jaw nor the tall point clips a door during the turn', () => {
  for (const shadow of [false, true]) {
    const mesh = crown(shadow).build(); mesh.computeBoundingBox();
    expect(mesh.boundingBox!.max.y).toBeCloseTo(CROWN, 4);
    mesh.dispose();
  }
  const { day, pos, tick, look, stop } = square();
  Object.assign(pos, stops.turn);
  day.afterDance();
  day.life.start(HEAD, { occurrence: 1, step: 'turn' });
  for (let n = 0; n < 240 && !day.carry.clear; n++) tick(1 / 15);
  expect(day.carry.clear).toBe(true);
  expect(look.shadow.m.elements[13]).toBeCloseTo(look.crest.m.elements[13]!);
  day.life.advance(HEAD, 1, { step: 'keep' });
  let passed = 0;
  for (let n = 0; n < 60; n++) {
    tick(1 / 15);
    if (Math.abs(day.carry.z - 133.15) < 1.24) {
      passed++;
      expect(look.crest.m.elements[13]! + CROWN).toBeLessThan(253.5);
      expect(Math.abs(day.carry.yaw)).toBeLessThan(.1);
    }
  }
  expect(passed).toBeGreaterThan(12);
  stop();
});

test.each(['hall', 'eaves'])('the settled %s decision changes both rooms after reopening the save', choice => {
  const shelf = new SaveShelf(), v = shelf.visit(), initial = new Day({ visit: v, soon() {} } as unknown as Zone);
  initial.afterDance();
  initial.life.start(HEAD, { occurrence: 1, step: 'keep' });
  initial.life.finish(HEAD, 1, { result: 'won', choice });
  v.keep();
  const { game, scene, look, stop } = square();
  const day = new Day({ game, visit: shelf.visit() } as Zone);
  setGate(scene, day); day.update(.1); look.tick(game, .1);
  if (choice === 'hall') {
    expect(look.crew.live).toContain(look.crew.teacher);
    expect(look.crest.m.elements[14]).toBeCloseTo(stops.terrace.z);
    expect(look.crest.m.elements[12]).toBeCloseTo(stops.terrace.x);
    expect(look.cord.m.elements).toEqual(look.crest.m.elements);
    expect(look.toys.m.getMaxScaleOnAxis()).toBeLessThan(.01);
  } else {
    expect(look.crew.live).toContain(look.crew.children[0]);
    expect(look.toys.m.elements[13]).toBeCloseTo(226.92);
    expect(look.head.m.elements[14]).toBeCloseTo(stops.eaves.z);
  }
  stop();
});

test('only a returning fighter gives up the last stool before walking to the Ring', () => {
  const first = square('after-mission-14');
  first.tick(.1);
  expect(first.look.crew.live).not.toContain(first.look.crew.trainee);
  first.stop();
  const { look, tick, stop } = square('all-over');
  const { regular, trainee } = look.crew;
  tick(1);
  expect([trainee.doing, regular.doing]).toEqual(['sit', 'stand']);
  tick(15);
  expect(regular.pos).toMatchObject(LAST);
  expect([trainee.doing, regular.doing]).toEqual(['walk', 'sit']);
  tick(5);
  expect(trainee.pos.x).toBeCloseTo(-1.67);
  stop();
});

test('the vendor notices a net impact, stall workers follow the real thief, and the strap stays when the chase ends', () => {
  const { scene, look, tick, day, pos, stop } = square();
  Object.assign(pos, stops.net);
  day.netHit(); tick(.2);
  expect(look.crew.vendor.pose).toBe('flings');
  trouble.chase!(scene, { x: -11, y: 250, z: 113 }); tick(.1);
  expect(look.crew.west[0]!.pose).toBe('points');
  trouble.chase!(scene, null); tick(4);
  expect(day.life.read(TORN)?.result).toBe('won');
  expect(look.handle.m.getMaxScaleOnAxis()).toBe(1);
  expect(look.crew.vendor.pose).toBe('calls');
  expect(look.crew.west[0]!.pose).toBe('fold');
  stop();
});

test('the pot, pole and tray each visit the same corner without stepping through a wall or falling through the square', () => {
  const passed = new Set(), fail = new Set<string>();
  for (let i = 0; i < 1700; i++) {
    const { a, b, c } = shiftAt(i * 24 / (17 * 1700));
    for (const [k, { x, z }] of [a, b, c].entries()) {
      if (Math.hypot(x + 10.84, z - 100.34) < .48) passed.add(k);
      for (const [x0, x1, z0, z1] of [WELL, ...Object.values(HOUSES)]) {
        if (x > x0 + .01 && x < x1 - .01 && z > z0 && z < z1) fail.add('house or well ' + k);
      }
      for (const [cx, cz, yaw] of KIOSKS) {
        const side = Math.abs(yaw) === 90;
        if (Math.abs(x - cx) < (side ? 1 : 1.5) && Math.abs(z - cz) < (side ? 1.5 : 1)) fail.add('stall ' + k);
      }
    }
  }
  expect(passed.size).toBe(3);
  expect([...fail]).toEqual([]);
});

test('the tail is lifted over the moving cart on the later circuit, keeping contact with the adjacent ribs', () => {
  const plain = new Moves(), next = new Moves(), s = RIBS * RIB + 39, cart = { ...onRing(39), y: 250 };
  const t = PACE.rests + PACE.lifts + s / PACE.goes;
  plain.puts(t, .02, 0);
  next.puts(t, .02, 0, false, null, null, cart);
  const m = new Matrix4();
  const point = (pieces: Moves, i: number) => { pieces.movers[i]!.at(0, m); return m.elements.slice(12, 15); };
  const tail = point(next, PIECE.tail);
  expect(tail[1]! - point(plain, PIECE.tail)[1]!).toBeGreaterThan(.4);
  const last = point(next, PIECE.ribs + RIBS - 1);
  expect(Math.hypot(...tail.map((v, i) => v - last[i]!))).toBeLessThan(RIB * 1.25);
});
