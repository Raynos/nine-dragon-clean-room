import { expect, it, vi } from 'vitest';
import type { Playing } from '../../pages/one/types';
import { EVERY, STREET } from '../../src/kit/breath';
import { Shape } from '../../src/look/parts/shape';
import { switches } from '../../src/zone/neighbourhood/white-wards/breath';
import { carried, carry, direction, grip, seat, turning, wind } from '../../src/zone/neighbourhood/white-wards/chair';
import { hands } from '../../src/zone/neighbourhood/white-wards/hands';
import { stops } from '../../src/zone/neighbourhood/white-wards/places';
import { CHAIR, chair, eye } from '../../src/zone/neighbourhood/white-wards/work';
import { take, turn } from '../../src/zone/neighbourhood/work';
import type { Offer, Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

function room() {
  const visit = new SaveShelf('red-door').visit(), life = streetLife(visit);
  const h = { st: 'move', pos: { ...stops.duplicate }, vel: { x: 0, y: 0, z: 0 }, facing: 0, grounded: true, dead: false, soft: 'old' };
  const game = { hero: h, scene: {}, cam: { yaw: 0 }, sound: vi.fn() };
  const state = { held: false, offers: [] as Offer[], action: null as Playing | null, next: null as null | ((how: 'done'|'lost') => void) };
  const o = { game, visit, input: { isHeld: () => state.held, move: { x: 0, y: 0 }, consume: vi.fn(), letGo: vi.fn() },
    mmo: { note: vi.fn() }, fight: { fighting: false }, soon: vi.fn(), get calm() { return !state.action; },
    offers: (all: Offer[]) => { state.offers = all; },
    plays(p: Playing, then: typeof state.next) { state.action = p; state.next = then; return true; } } as unknown as Zone;
  const step = () => {
    const action = state.action!;
    const how = action.tick(1 / 30);
    if (how !== 'on') { state.action = null; action.stop(); state.next?.(how); }
  };
  take(life, chair, turn(life, chair, visit.city.clock.now)!, 0, visit.city.clock.now);
  return { visit, life, h, game, state, o, step };
}

it('looks past the eave into the hollow from the last box, away from the adjacent roof', () => {
  const { o, h, life, game, visit, state, step } = room();
  const now = visit.city.clock.now;
  take(life, eye, turn(life, eye, now)!, 0, now);
  h.pos = { ...stops.eye, y: 372.4 };
  const run = hands(o);
  expect(state.offers).toEqual([]);
  h.pos = { ...stops.eye };
  run.tick!(.2);
  game.cam.yaw = Math.atan2(h.pos.x - stops.patient.x, h.pos.z - stops.patient.z);
  state.offers[0].press();
  for (let i = 0; i < 20; ++i) step();
  expect(life.read(eye.id)?.result).toBeUndefined();
  game.cam.yaw = Math.atan2(h.pos.x, h.pos.z + 140);
  for (let i = 0; i < 20 && state.action; ++i) step();
  expect(life.read(eye.id)?.choice).toBe('looked');
  run.end!();
});

it('places both hands on the 508 mm span on either heading and draws a closed, unlit chair', () => {
  for (let yaw = -Math.PI; yaw <= Math.PI; yaw += .39) {
    const q = grip(stops.duplicate, yaw, 1);
    expect(Math.hypot(q.left.x - q.right.x, q.left.z - q.right.z)).toBeCloseTo(.508, 5);
    expect(q.left.y - q.y).toBeCloseTo(.741);
  }
  const s = new Shape();
  seat(s, true);
  expect(s.lamps).toEqual([]);
  expect(s.triangles).toBeGreaterThan(120);
  expect(s.triangles).toBeLessThan(1800);
});

it('leaves the chair ready on cancellation, a campaign cut or a fall', () => {
  for (const reason of ['rest','cut','fall']) {
    const { o, state, visit, game, h } = room(), placed = vi.fn();
    const move = carry(o, 'duplicate', 'arch', placed);
    move.tick(.06);
    expect(carried(visit)?.tag).toBe(true);
    expect(h.soft).toBe('soft');
    state.held = true;
    if (reason === 'cut') switches(game.scene, new Set(['wards-cold']));
    if (reason === 'fall') h.grounded = false;
    let end = false;
    for (let i = 0; i < 50 && !end; i++) end = move.tick(.03) === 'done';
    expect(end).toBe(true);
    move.stop();
    expect(carried(visit)).toBeUndefined();
    expect(h.soft).toBe('old');
    expect(placed).not.toHaveBeenCalled();
  }
});

it('leaves the stick free and lets any step release the winding line', () => {
  for (const [x,y] of [[0,-1],[0,1],[-1,0],[1,0],[0,0]]) {
    const { o, h, visit } = room(), done = vi.fn();
    h.pos = { ...stops.reel };
    const p = wind(o, done);
    expect(p.hands).toBe('walk');
    expect(p.prompt?.text).toMatch(/^Wind · .+ · step away$/);
    expect(p.prompt?.hold).toBe(.88);
    for (let i = 0; i < 10; i++) p.tick(.04);
    expect(turning(visit)).toBeDefined();
    Object.assign(o.input.move, { x,y });
    expect(p.tick(x || y ? .04 : 14)).toBe('done');
    p.stop();
    expect(turning(visit)).toBeUndefined();
    expect(done).not.toHaveBeenCalled();
  }
});

it('requires a new hold at the arch, a real look back and winding with the shared click', () => {
  const { o, h, life, state, step, visit, game } = room(), run = hands(o);
  expect(state.offers[0].word).toContain('Lift');
  state.held = true;
  state.offers[0].press();
  for (let i = 0; i < 14; i++) step();
  h.pos = { ...stops.arch };
  for (let i = 0; i < 28; i++) step();
  expect(life.read(CHAIR)?.step).toBe('lift');
  state.held = false; step();
  state.held = true;
  for (let i = 0; i < 22 && state.action; i++) step();
  expect(life.read(CHAIR)?.step).toBe('look');
  expect(carried(visit)).toBeUndefined();
  const yaw = Math.atan2(h.pos.x - stops.patient.x, h.pos.z - stops.patient.z);
  game.cam.yaw = yaw + Math.PI;
  state.offers[0].press();
  for (let i = 0; i < 25; i++) step();
  expect(life.read(CHAIR)?.step).toBe('look');
  game.cam.yaw = yaw;
  expect(direction(h.pos, yaw, stops.patient)).toBe('↑');
  for (let i = 0; i < 20 && state.action; i++) step();
  expect(life.read(CHAIR)?.step).toBe('wind');
  h.pos = { ...stops.reel };
  run.tick!(.25);
  state.held = false;
  state.offers[0].press();
  const clock = STREET.t;
  try {
    STREET.t = EVERY * .6;
    step(); state.held = true;
    for (let i = 0; i < 10; i++) step();
    expect(turning(visit)?.pull).toBe(0);
    for (let i = 0; i < 74 && state.action; i++) { STREET.tick(1 / 30); step(); }
    expect(life.read(CHAIR)?.step).toBe('meter');
    expect(turning(visit)).toBeUndefined();
  } finally { STREET.t = clock; run.end!(); }
  expect(state.offers).toHaveLength(0);
});
