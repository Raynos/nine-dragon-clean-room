// The conversation before the duel in the city car. Same marks, physics,
// shield and order of movement as 'both-hands'. No page, drawing or audio.
import { Group, Scene } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import { toCar } from '../../src/core/rides';
import { OneOnOne, roofOf } from '../../src/duel/one';
import { M } from '../../src/metrics';
import { CABLE_CAR } from '../../src/move/cars';
import { Climber } from '../../src/move/climber';
import { Line, STOPS } from '../../src/one/m1/line';
import { Ring } from '../combat/ring';
import { floor, yard } from '../move/hands';

// Number plates use a canvas. They have no collider.
vi.mock('../../src/look/kit/prints', async (load) => ({ ...(await load<object>()), prints: async () => new Group(), carPrints: () => new Group() }));

async function aboard() {
  const place = await yard([floor(-250, 900)]);
  const hero = new Climber(place, { x: 0, y: 250, z: 0 }, 0);
  const fight: Fight = new Fight({
    place, hero, level: 1, seed: 'one city',
    nav: { nearest: (p) => p, path: (_, to) => [to], lineClear: () => true },
    aboard: (): boolean => !!city.aboard?.(), moved: () => city.moves?.(),
  });
  const scene = new Scene();
  const city = {
    scene, hero, fight, marks: {}, cam: { ease() {} }, camera: { aspect: 1 },
    put() { throw new Error('Rescue on the roof'); },
  } as unknown as Game;
  const line = new Line(city);
  line.on(true);
  line.stands('home');
  const { duel, zhen } = line.game.marks;
  const one = new OneOnOne(fight, 'first', { ...roofOf(line.deck, scene, 0), start: () => zhen! });
  hero.teleport(duel!.at, duel!.facing);
  fight.shield = true;
  const ring = new Ring(fight);
  return {
    line, hero, ring, zhen: one.foe,
    end() { one.end(); line.stop(); place.phys.world.free(); },
  };
}

it('leaves the usual movement and fighting rules intact off the cable line', async () => {
  const c = await aboard();
  try {
    expect(c.hero.cap.restOnDeck).toBe(true);
    c.line.on(false);
    expect(c.hero.cap.restOnDeck).toBe(false);
    c.line.on(true);
    expect(c.hero.cap.restOnDeck).toBe(true);
  } finally { c.end(); }
  expect(c.hero.cap.restOnDeck).toBe(false);
});

it('keeps Tao standing while Zhen waits for an answer on the cable car', async () => {
  const c = await aboard();
  try {
    c.ring.run(1);
    const above = () => toCar(c.line.pose, c.hero.pos).y - CABLE_CAR.roof;
    const start = above(), feet = { ...c.hero.pos };
    let min = start, max = start, ungrounded = 0, separation = 0;
    // One simulated hour, including the first 90 seconds which used to
    // lower Tao by 16.75 mm. No clock jump or skipped physics steps.
    for (let frame = 0; frame < Math.round(3600 / M.tick); frame++) {
      c.ring.tick();
      const gap = above();
      min = Math.min(min, gap); max = Math.max(max, gap);
      if (!c.hero.grounded) ungrounded++;
      // Her mind can still take a step. His feet must stay on her plane.
      separation = Math.max(separation, Math.abs(c.zhen.pos.y - c.hero.pos.y));
    }
    console.log({ start, min, max, end: above(), ungrounded, separation });
    expect(ungrounded).toBe(0);
    expect(min).toBeCloseTo(M.bodySkin, 2);
    expect(max - min).toBeLessThan(.001);
    expect(c.hero.pos).toEqual(feet);
    expect(separation).toBeLessThan(.01);
  } finally { c.end(); }
}, 60_000);

it('carries the rider out and home without sliding or leaving the deck', async () => {
  const c = await aboard();
  try {
    c.ring.run(1);
    const local = () => toCar(c.line.pose, c.hero.pos), start = local();
    const cap = c.hero.cap;
    for (const stop of ['out', 'home'] as const) {
      c.line.goes(stop);
      let slip = 0, air = 0, low = Infinity, high = -Infinity;
      expect(c.ring.run(60, () => {
        // The capsule can settle as the moving deck passes through world
        // coordinates. His feet must follow it and keep their place on deck.
        const at = local(), gap = at.y - CABLE_CAR.roof;
        const bottom = cap.body.translation().y - cap.halfH - cap.radius;
        slip = Math.max(slip, Math.hypot(at.x - start.x, at.z - start.z, c.hero.pos.y - bottom));
        low = Math.min(low, gap);
        high = Math.max(high, gap);
        if (!c.hero.grounded) air++;
        return c.line.still;
      })).toBe(true);
      console.log({ stop, slip, air, low, high });
      expect(c.line.pose.z).toBeCloseTo(STOPS[stop], 3);
      expect(air).toBe(0);
      expect(slip).toBeLessThan(.001);
      expect(low).toBeCloseTo(M.bodySkin, 2);
      expect(high).toBeCloseTo(M.bodySkin, 2);
      const arrived = local();
      c.ring.run(2);
      expect(local()).toEqual(arrived);
    }
  } finally { c.end(); }
});
