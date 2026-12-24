// The railing round the roof of mission 1's cable car: whoever dodges, runs, walks or is thrown against it stays up there, on a car that goes and on one that hangs still. He can leap over it; and while a leaf
// is folded he goes out there and nowhere else.
import { Group, Scene } from 'three/webgpu';
import { beforeAll, expect, it, vi } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import { Rides, toCar } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { cableLine, CABLE_CAR, openingCar } from '../../src/move/cars';
import { Climber } from '../../src/move/climber';
import { Deck, DeckFight } from '../../src/move/deck';
import { Line, X } from '../../src/one/m1/line';
import { RAIL, Rails } from '../../src/one/m1/rails';
import { CableLook } from '../../src/rides/cable-look';
import { Ring } from '../combat/ring';
import { floor, yard } from '../move/hands';

/* (the car's number plates and bills are pictures) */ vi.mock('../../src/look/kit/prints', async (real) => ({ ...(await real<object>()), prints: async () => new Group(), carPrints: () => new Group() }));
const { roof, hx, hz } = CABLE_CAR; let look: CableLook; beforeAll(() => { look = new CableLook(); });
async function up(speed: number) {
  const place = await yard([floor(-250, 900)]), rides = new Rides(place.phys, [{ ...cableLine('roof', [{ x: 0, y: 0, z: -4000 }, { x: 0, y: 0, z: 4000 }], [{ id: 'a', at: { x: 0, y: 0, z: 0 } }, { id: 'b', at: { x: 0, y: 0, z: 3990 } }]), car: openingCar(), sway: undefined, speed }]);
  const car = rides.get('roof'), deck = new Deck(car, 0, roof), hero = new Climber(place, { x: 0, y: roof + .05, z: 0 }, 0), rails = new Rails(place.phys, look), pose = () => car.cars[0]!.pose, at = () => toCar(pose(), hero.pos); hero.umbrella = false; let all: DeckFight;
  const fight: Fight = new Fight({ level: 4, seed: 3, hero, place, nav: deck, aboard: () => all.aboard, moved: () => { rides.tick(hero); rails.tick(pose(), at()); all.moved(); } }), ring = new Ring(fight), { hand } = ring; all = new DeckFight(fight, deck); ring.look.yaw = Math.PI; ring.run(.3); if (speed) car.send('b');
  const tick = (): void => { fight.fighter.hp = fight.fighter.maxHp; ring.tick(); };
  const put = (x: number, z: number): void => { const p = pose(); Object.assign(hand.move, { x: 0, y: 0 }); hero.teleport({ x: p.x + x, y: p.y + roof + .04, z: p.z + z }, 0); for (let i = 0; i < 40; i++) tick(); };
  return { hero, hand, rails, at, tick, put };
}
const EDGE: [number, number][] = [...[-6.2, -3, 0, 1.4, 2.6, 3.6, 6.4].flatMap((z): [number, number][] => [[hx - .7, z], [.7 - hx, z]]), ...[-1.6, 0, 1.6].flatMap((x): [number, number][] => [[x, hz - .7], [x, .7 - hz]])];
it.each([['going', 2.5], ['hanging still', 0]])('holds him there on a car that is %s, whichever way he goes', async (_, speed) => {
  const c = await up(speed), off: string[] = [];
  for (const [x, z] of EDGE) for (let i = 0; i < 20; i++) for (const how of ['dodge', 'sprint', 'thrown'] as const) {
    c.put(x, z); const a = i / 20 * 2 * Math.PI, way = { x: Math.sin(a), y: Math.cos(a) }; Object.assign(c.hand.move, how === 'thrown' ? { x: 0, y: 0 } : way); if (how !== 'thrown') c.hand.press(how);
    for (let t = 0; t < .9; t += M.tick) { if (how === 'thrown' && t < .35) c.hero.drive(way.x * 9, way.y * 9); c.tick(); } if (how !== 'thrown') c.hand.release(how);
    if (c.at().y < roof - .3) off.push(`${how} from ${x.toFixed(1)} ${z}, ${i * 18} degrees`);
  }
  expect(off).toEqual([]);
}, 120_000);
it('lets him leap over it', async () => {
  const c = await up(0); c.put(hx - 1.4, -2); Object.assign(c.hand.move, { x: -1, y: 0 }); c.hand.press('jump'); for (let t = 0; t < 1.2; t += M.tick) c.tick(); expect(Math.abs(c.at().x)).toBeGreaterThan(hx);
});
it.each([['near', 0, 1], ['far', 1, -1]] as const)('is open where the %s leaf hangs folded, and there alone', async (_, i, e) => {
  const c = await up(0); c.rails.open[i] = true; for (let n = 0; n < 60; n++) c.rails.draw(1 / 60); const [a, b] = RAIL.leaf, gone = [a - 1.5, (a + b) / 2, b + 1.5].map((z) => { c.put(e * (hx - 1.4), e * z); Object.assign(c.hand.move, { x: -e, y: 0 }); c.hand.press('sprint'); for (let t = 0; t < .9; t += M.tick) c.tick(); c.hand.release('sprint'); return c.at().y < roof - .3; }); expect(gone).toEqual([false, true, false]);
});
it('sets him back on the roof of the car, wherever that is by then, and not on a ledge he touched on his way down', async () => {
  const place = await yard([floor(-250, 900), { ...floor(246, 3), x: X, z: 77 }]), hero = new Climber(place, { x: 30, y: -249.9, z: 30 }, 0), fight: Fight = new Fight({ level: 1, seed: 3, hero, place, nav: { nearest: (p) => p, path: (_, to) => [to], lineClear: () => true } });
  const back: { aboard: (() => { at: { x: number; y: number; z: number } } | null) | null } = { aboard: null }, city = { scene: new Scene(), cam: { ease() {} }, hero, fight, back, marks: {}, sound() {}, cue() {}, talk() {}, put() {}, camera: { aspect: 1 } } as unknown as Game, line = new Line(city), goes = (secs: number): void => { for (let t = 0; t < secs; t += M.tick) (city as unknown as { moves(): void }).moves(); };
  line.stands('out'); line.on(true); line.goes('home'); goes(2); const p = line.pose; hero.teleport({ x: p.x, y: p.y + roof + .05, z: p.z }, 0); goes(.2);
  // (off it, on to a ledge 6 m lower, and the car goes on)
  hero.teleport({ x: X, y: 246.03, z: 77 }, 0); hero.grounded = true; goes(3); const now = line.pose, at = toCar(now, back.aboard!()!.at); expect(now.z).toBeGreaterThan(p.z + 1); expect(line.still).toBe(false);
  expect(at.y).toBeCloseTo(roof + .04, 1); expect(Math.abs(at.x)).toBeLessThan(hx - .5); expect(Math.abs(at.z)).toBeLessThan(hz - .5); line.stop();
});
