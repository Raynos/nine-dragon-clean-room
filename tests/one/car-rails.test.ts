// The railing round the roof of mission 1's cable car: whoever dodges, runs, walks or is thrown against it stays up there, on a car that goes and on one that hangs still. He can leap over it; and while a leaf
// is folded he goes out there and nowhere else.
import { Group, type Mesh, PerspectiveCamera, Scene } from 'three/webgpu';
import { beforeAll, expect, it, vi } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import { Rides, toCar } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { cableLine, CABLE_CAR, openingCar, PYLON } from '../../src/move/cars';
import { Climber } from '../../src/move/climber';
import { Deck, DeckFight } from '../../src/move/deck';
import { twoCars } from '../../src/move/gap';
import { FLOOR, Line, STOPS, X } from '../../src/one/m1/line';
import { RAIL, Rails } from '../../src/one/m1/rails';
import { CableLook } from '../../src/rides/cable-look';
import { Ring } from '../combat/ring';
import { floor, yard } from '../move/hands';

/* (the car's number plates and bills are pictures) */ vi.mock('../../src/look/kit/prints', async (real) => ({ ...(await real<object>()), prints: async () => new Group(), carPrints: () => new Group() }));
const { roof, hx, hz } = CABLE_CAR; let look: CableLook; beforeAll(() => { look = new CableLook(); });
async function up(speed: number, more: readonly object[] = []) {
  let pace = speed; const place = await yard([floor(-250, 900), ...more as ReturnType<typeof floor>[]]), rides = new Rides(place.phys, [{ ...cableLine('roof', [{ x: 0, y: 0, z: -4000 }, { x: 0, y: 0, z: 4000 }], [{ id: 'a', at: { x: 0, y: 0, z: 0 } }, { id: 'b', at: { x: 0, y: 0, z: 3990 } }]), car: openingCar(), sway: undefined, speed: () => pace }]);
  const car = rides.get('roof'), deck = new Deck(car, 0, roof), hero = new Climber(place, { x: 0, y: roof + .05, z: 0 }, 0), rails = new Rails(place.phys, look), pose = () => car.cars[0]!.pose, at = () => toCar(pose(), hero.pos); hero.umbrella = false; let all: DeckFight;
  const fight: Fight = new Fight({ level: 4, seed: 3, hero, place, nav: deck, aboard: () => all.aboard, moved: () => { rides.tick(hero); const out = rails.tick(pose(), at()); if (out) hero.carry({ x: hero.pos.x + out.x, y: hero.pos.y, z: hero.pos.z + out.z }, 0); all.moved(); rails.contacts(all); } }), ring = new Ring(fight), { hand } = ring; all = new DeckFight(fight, deck); ring.look.yaw = Math.PI; ring.run(.3); if (speed) car.send('b');
  const tick = (): void => { fight.fighter.hp = fight.fighter.maxHp; ring.tick(); };
  const put = (x: number, z: number): void => { const p = pose(); Object.assign(hand.move, { x: 0, y: 0 }); hero.teleport({ x: p.x + x, y: p.y + roof + .04, z: p.z + z }, 0); for (let i = 0; i < 40; i++) tick(); };
  /** the car brakes until it stands; and on it goes */ const rests = (): void => { pace = 0; for (let i = 0; i < 300 && car.v > .001; i++) tick(); }, goes = (): void => { pace = speed; };
  return { ring, fight, hero, hand, rails, car, deck, at, tick, put, rests, goes };
}
it.each([0, 2.5])('rings once under a blow on a roof moving at %f m/s, keeps the posts fixed and settles exactly', async speed => {
  const c = await up(speed);
  c.put(hx - 1.1, -3.4);
  const p = (c.rails.group.children[0] as Mesh).geometry.getAttribute('position');
  const rest = p.array.slice();
  for (let i = 0; i < 48; i++) { c.hero.drive(7, 0); c.tick(); }
  const events = c.ring.of('rail_hit');
  expect(events).toHaveLength(1);
  const hit = events[0];
  expect(hit.foe).toBeUndefined();
  expect(hit.speed).toBeGreaterThan(5);
  expect(hit.speed).toBeLessThan(8);
  expect(hit.at.x).toBeCloseTo(hx - RAIL.in, 3);
  expect(hit.at.y).toBeCloseTo(roof + RAIL.high, 3);
  expect(hit.chain).toBe(false);
  c.rails.draw(.027);
  let bent = 0, base = 0, other = 0;
  for (let i = 0; i < p.count; i++) {
    const d = p.getX(i) - rest[i * 3]!;
    if (p.getY(i) < .02) base = Math.max(base, Math.abs(d));
    if (rest[i * 3]! < 0) other = Math.max(other, Math.abs(d));
    if (Math.abs(p.getZ(i) + 3.4) < .1) bent = Math.max(bent, d);
  }
  expect(bent).toBeGreaterThan(.008);
  expect(bent).toBeLessThan(.06);
  expect(base).toBe(0);
  expect(other).toBe(0);
  for (let i = 0; i < 65; i++) c.rails.draw(1 / 60);
  expect(p.array).toEqual(rest);
});
it('takes one combined blow on a mitred corner, and no blow across the open gangway', async () => {
  const c = await up(2.5);
  c.put(1.45, 6.35);
  for (let i = 0; i < 18; i++) { c.hero.drive(4, 4); c.tick(); }
  const hits = c.ring.of('rail_hit');
  expect(hits).toHaveLength(1);
  expect(hits[0].dx).toBeCloseTo(Math.SQRT1_2, 3);
  expect(hits[0].dz).toBeCloseTo(Math.SQRT1_2, 3);
  c.rails.open[0] = true;
  for (let i = 0; i < 30; i++) c.rails.draw(1 / 60);
  c.put(1.45, 2.5);
  c.hand.move.x = -1;
  c.hand.press('sprint');
  for (let i = 0; i < 24; i++) c.tick();
  expect(c.at().x).toBeGreaterThan(hx);
  expect(c.ring.of('rail_hit')).toHaveLength(1);
});
it('the guard who runs into the end chain strikes its sagging centre, clear of the player', async () => {
  const c = await up(2.5);
  c.put(0, 0);
  const f = c.fight.spawn('cleaver_boy', 4, c.deck.point(0, 6.8), { nav: c.deck });
  f.wake(); f.hold(2); f.grounded = true;
  c.tick();
  f.vel.z = 7;
  for (let i = 0; i < 15; i++) c.tick();
  const hits = c.ring.of('rail_hit');
  expect(hits).toHaveLength(1);
  expect(hits[0].foe).toBe(f);
  expect(hits[0].chain).toBe(true);
  expect(hits[0].at.y).toBeLessThan(roof + 1);
  expect(hits[0].at.y).toBeGreaterThan(roof + .72);
  expect(hits[0].speed).toBeGreaterThan(1.6);
});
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
// (he stood at the southern end with his body a hand's breadth in the railing, and no key took him away from it: the ten beat him there, three times in one run. 24 December 2026)
it.each([['going', 4], ['that has come to rest', 4], ['hanging still', 0]])('lets go of him again, on a car %s', async (how, speed) => {
  const c = await up(speed), stuck: string[] = [];
  for (const [x, z] of EDGE) for (const by of ['walk', 'dodge', 'sprint', 'thrown'] as const) {
    const out = Math.abs(Math.abs(x) - (hx - .7)) < .01 ? { x: Math.sign(x), y: 0 } : { x: 0, y: Math.sign(z) };
    c.put(x, z); Object.assign(c.hand.move, by === 'thrown' ? { x: 0, y: 0 } : out); if (by === 'dodge' || by === 'sprint') c.hand.press(by); for (let t = 0; t < 1.1; t += M.tick) { if (by === 'thrown' && t < .4) c.hero.drive(out.x * 9, out.y * 9); c.tick(); } if (by === 'dodge' || by === 'sprint') c.hand.release(by);
    if (how === 'that has come to rest') c.rests(); for (let i = 0; i < 20; i++) c.tick();
    for (let i = 0; i < 5; i++) { const a = (i - 2) * Math.PI / 4, way = { x: -(out.x * Math.cos(a) - out.y * Math.sin(a)), y: -(out.y * Math.cos(a) + out.x * Math.sin(a)) }, from = c.at(); Object.assign(c.hand.move, way); for (let k = 0; k < 24; k++) c.tick(); const to = c.at(), went = Math.hypot(to.x - from.x, to.z - from.z); if (went < .5) stuck.push(`${by} at ${x.toFixed(1)} ${z}: ${went.toFixed(2)} m, way ${way.x.toFixed(1)} ${way.y.toFixed(1)} at ${from.x.toFixed(2)} ${from.z.toFixed(2)}`); Object.assign(c.hand.move, out); for (let k = 0; k < 40; k++) c.tick(); }
    if (how === 'that has come to rest') c.goes();
  }
  expect(stuck).toEqual([]);
}, 120_000);
/* the four unseen edges of the lookout whose ends reach over the roof where the car hangs, in the car's frame: middle, half its length, and which way it looks */
const LOOKOUT = ([[-.8, 7.82, 1.06, -90], [-.47, 8.1, .55, 180], [.47, 8.1, .56, 180], [1.2, 7.82, 1.06, 90]] as const).map(([x, z, half, yaw]) => ({ ...floor(0, 1), x, y: 5.05, z, hx: half, hy: 4, hz: .05, rot: { x: 0, y: Math.sin(yaw * Math.PI / 360), z: 0, w: Math.cos(yaw * Math.PI / 360) }, edge: 1 as const }));
it('keeps no hold of him who comes down in the middle of it, nor where the lookout ends', async () => {
  const c = await up(0, LOOKOUT), held: string[] = [];
  for (const x of [-1.6, -.8, -.4, 0, .4, .8, 1.6]) for (const z of [7.2, 7.3, 7.4, 7.46]) for (let i = 0; i < 8; i++) {
    c.put(x, 5); c.hero.teleport({ x, y: roof + .5, z }, 0); c.hand.tap('attack'); for (let k = 0; k < 45; k++) c.tick(); const from = c.at(); if (from.z > 7.12 && from.y > roof - .3) held.push(`rests at ${from.x.toFixed(2)} ${from.z.toFixed(2)}`);
    const a = i * Math.PI / 4, way = { x: Math.sin(a), y: -Math.abs(Math.cos(a)) }; Object.assign(c.hand.move, way); for (let k = 0; k < 30; k++) c.tick(); const to = c.at(); if (Math.hypot(to.x - from.x, to.z - from.z) < .5) held.push(`from ${from.x.toFixed(2)} ${from.z.toFixed(2)} not to ${way.x.toFixed(1)} ${way.y.toFixed(1)}`);
  }
  expect(held).toEqual([]);
}, 120_000);
it('lets his blade over it: whoever stands right behind it is hit', async () => {
  const c = await up(0); c.put(0, 7.05); const man = c.fight.spawn('toll_shooter', 1, { x: 0, y: roof + .02, z: hz + .3 }); man.wake(); let hits = 0; c.fight.on((e) => { if (e.type === 'hit' && e.hit.foe === man && e.hit.amount > 0) hits++; });
  for (let i = 0; i < 90; i++) { Object.assign(man.pos, { x: 0, y: roof + .02, z: hz + .3 }); Object.assign(c.hand.move, { x: 0, y: 1 }); if (i % 20 === 0) c.hand.tap('attack'); c.tick(); } expect(hits).toBeGreaterThan(0);
});
it('lets him leap over it', async () => {
  const c = await up(0); c.put(hx - 1.4, -2); Object.assign(c.hand.move, { x: -1, y: 0 }); c.hand.press('jump'); for (let t = 0; t < 1.2; t += M.tick) c.tick(); expect(Math.abs(c.at().x)).toBeGreaterThan(hx);
});
it.each([['near', 0, 1], ['far', 1, -1]] as const)('is open where the %s leaf hangs folded, and there alone', async (_, i, e) => {
  const c = await up(0); c.rails.open[i] = true; for (let n = 0; n < 60; n++) c.rails.draw(1 / 60); const [a, b] = RAIL.leaf, gone = [a - 1.5, (a + b) / 2, b + 1.5].map((z) => { c.put(e * (hx - 1.4), e * z); Object.assign(c.hand.move, { x: -e, y: 0 }); c.hand.press('sprint'); for (let t = 0; t < .9; t += M.tick) c.tick(); c.hand.release('sprint'); return c.at().y < roof - .3; }); expect(gone).toEqual([false, true, false]);
});
it('sets him back on the roof of the car, wherever that is by then, and not on a ledge he touched on his way down', async () => {
  const place = await yard([floor(-250, 900), { ...floor(246, 3), x: X, z: 77 }]), hero = new Climber(place, { x: 30, y: -249.9, z: 30 }, 0), fight: Fight = new Fight({ level: 1, seed: 3, hero, place, nav: { nearest: (p) => p, path: (_, to) => [to], lineClear: () => true } });
  const live = () => ({ bodies: place.phys.world.bodies.len(), platforms: place.phys.platforms.size });
  const before = live();
  const back: { aboard: (() => { at: { x: number; y: number; z: number } } | null) | null } = { aboard: null }, city = { scene: new Scene(), cam: { ease() {} }, hero, fight, back, marks: {}, sound() {}, cue() {}, talk() {}, put() {}, camera: { aspect: 1 } } as unknown as Game, line = new Line(city), goes = (secs: number): void => { for (let t = 0; t < secs; t += M.tick) (city as unknown as { moves(): void }).moves(); };
  const floors: (Deck | null)[] = [];
  city.movingDeck = deck => floors.push(deck);
  // This fixture calls moves() directly, without a full fight tick.
  place.phys.step();
  line.stands('out'); line.on(true); line.goes('home'); goes(2); const p = line.pose; hero.teleport({ x: p.x, y: p.y + roof + .05, z: p.z }, 0); goes(.2);
  expect(floors[0] === line.deck).toBe(true);
  // The pylon floors stay with the bridge as the car leaves it.
  const y = FLOOR + roof + PYLON.high;
  for (const dz of [-6.4, 0, 5.2, 11.6]) {
    const z = STOPS.out + dz;
    for (const sign of [-1, 1]) {
      const hit = place.phys.below(X + sign * PYLON.mark, y + .3, z, .6);
      expect(hit?.t).toBeCloseTo(.3, 3);
      expect(hit?.floor).toBe('metal');
    }
    expect(place.phys.below(X, y + .3, z, .6)).toBeNull();
  }
  // (off it, on to a ledge 6 m lower, and the car goes on)
  hero.teleport({ x: X, y: 246.03, z: 77 }, 0); hero.grounded = true; goes(3); const now = line.pose, at = toCar(now, back.aboard!()!.at); expect(now.z).toBeGreaterThan(p.z + 1); expect(line.still).toBe(false);
  expect(at.y).toBeCloseTo(roof + .04, 1); expect(Math.abs(at.x)).toBeLessThan(hx - .5); expect(Math.abs(at.z)).toBeLessThan(hz - .5);
  // The two moving surfaces own separate boot sprays and blood marks.
  // A change of carrier is reported once, in either direction.
  const far = twoCars(line.game).far;
  for (const deck of [far, line.deck]) {
    place.phys.step(); // refresh the moving roof colliders for Ride.under
    const panel = deck.point(0, 0);
    hero.teleport({ ...panel, y: panel.y + .03 }, 0);
    hero.grounded = true;
    goes(.15);
    expect(deck.ride.aboard).toBe(deck.car);
    expect(floors.at(-1) === deck).toBe(true);
  }
  line.stop();
  expect(floors).toHaveLength(4);
  expect(floors[3]).toBeNull();
  expect(live()).toEqual(before);
});

it('rebuilds the paired cars without leaving a brake guard, plank or stale lamp hooks in the city', async () => {
  const place = await yard([floor(-250, 900)]);
  const hero = new Climber(place, { x: X, y: FLOOR + roof + .03, z: STOPS.out }, 0);
  const fight = new Fight({ level: 1, seed: 3, hero, place, nav: { nearest: p => p, path: (_, to) => [to], lineClear: () => true } });
  const city = { scene: new Scene(), cam: { ease() {} }, hero, fight, marks: {}, sound() {}, cue() {}, talk() {}, put() {}, camera: new PerspectiveCamera() } as unknown as Game;
  const before = place.phys.world.bodies.len(), hooks = hero.moreHooks;
  for (let i = 0; i < 2; i++) {
    const line = new Line(city);
    line.stands('out');
    line.draw(1 / 60); // He can look at the car before choosing to board it.
    expect(hero.moreHooks).toBe(hooks);
    line.on(true);
    const cars = twoCars(line.game);
    expect(cars.far.ride === line.rides.get('far')).toBe(true);
    expect(cars.state).toBe('runs');
    cars.set();
    cars.tick();
    const lamp = cars.hooks.get('far-lamp-0')!;
    const targets = () => hero.moreHooks(lamp).filter(h => h.id === lamp.id);
    expect(targets()).toHaveLength(1);
    line.on(false);
    expect(hero.moreHooks).toBe(hooks);
    line.on(true);
    expect(targets()).toHaveLength(1);
    cars.five(true, () => false);
    expect(cars.plank).not.toBeNull();
    const guard = cars.guard!;
    line.stop();
    expect(hero.moreHooks).toBe(hooks);
    expect(cars.plank).toBeNull();
    expect(guard.gone).toBe(true);
    expect(place.phys.world.bodies.len()).toBe(before);
  }
});
