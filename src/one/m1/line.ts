// The cable cars of mission 1, in the city: two lines over the gorge, from the lookout before the gate of Dragon Gate Square out to the north. His car
// really goes: out while he is asked for his knives, and home again when he has pulled the handle. Everything that is played on it is told in the car's
// own frame (Deck, Ride), as it was when the car stood still, so the beats of src/move/m1.ts, src/foes/m1.ts and the films need no other numbers.
//
//   const line = new Line(game);      line.game: the game with this line's rides, deck and named places     line.car: the same in the car's own frame
//   line.on(true)                     he is at it: it moves, carries him and catches him     line.goes('out' | 'home')     line.stop()
import * as THREE from 'three/webgpu';
import type { Drift, Game, Lens, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { drawn, fromCar, Rides, toCar, type RideSpec } from '../../core/rides';
import { movingShelter } from '../../look/light/moving-shelter';
import { HATCH as LID } from '../../look/kit/car';
import { weather } from '../../zone/city/now';
import { M } from '../../metrics';
import type { Back } from '../../move/back';
import { CABLE_CAR, cableLine, HATCH, openingCar, PYLON, WayBack } from '../../move/cars';
import { Deck, DeckFight } from '../../move/deck';
import { APART, farCar, twoCars } from '../../move/gap';
import { farCar as farView } from '../../rides/cable-far';
import { CableLook, GATE, LINE_UP } from '../../rides/cable-look';
import { Crossing, entrance } from '../../rides/entrance';
import { paneWeather } from '../../rides/wet-window';
import { cabinDoor, CabinSounds } from '../../rides/car-sounds';
import { hatchLight } from '../../rides/hatch-light';
import { as, Frame } from '../../zone/stories/as';
import { walks } from './pylon';
import { Rails } from './rails';
import { shot } from '../standing';
import { films } from '../../game/talk-view';

const { roof } = CABLE_CAR;
/** the middle of his line, and the floor of the car: level with the last step of the lookout */
export const X = -8.9, FLOOR = 249;
/** the car's middle along the line (z): with its end at the lookout, and out over the gorge, clear of the towers of the great bridge */
export const STOPS = { home: 66.4, out: 28 } as const;
/** m/s; so far under its roof he has fallen (m); and the other car comes from so far, for it hangs beside the lookout too (m) */
const PACE = 2.5, UNDER = 16, LEAD = 37, RUN = 420, /** s he may stand under the roof in a fight */ LOW = 7, /** the cars' own hooks (move/gap.ts) */ CARS = /^(own|far)-(lamp|end)/;

const his = (): RideSpec => ({
  ...cableLine('roof', [{ x: X, y: FLOOR, z: -20 }, { x: X, y: FLOOR, z: 90 }], [
    { id: 'home', at: { x: X, y: FLOOR, z: STOPS.home }, doors: [] },
    { id: 'out', at: { x: X, y: FLOOR, z: STOPS.out }, doors: [] },
  ]),
  car: openingCar(GATE), sway: undefined,
});
/** the other car's own numbers count from where his stands while the two are side by side */
const other = (): RideSpec => { const far = farCar(), at = (v: Vec): Vec => ({ x: v.x + X, y: v.y + FLOOR, z: v.z + STOPS.out }); return { ...far, corners: far.corners.map(at), stops: far.stops.map((s) => ({ ...s, at: at(s.at) })) }; };

const local = (x: number, y: number, z: number, facing: number): Mark => ({ at: { x, y, z }, facing });
/** in the car's own frame, as pages/one/README.md has it */
const MARKS: Readonly<Record<string, Mark>> = {
  seat: local(0, 0.05, 3.4, Math.PI), hatch: local(HATCH.x, 0.05, HATCH.z + 1.6, Math.PI), roof: local(0, roof + 0.05, -3, 0), middle: local(0, roof + 0.05, 0, 0),
  duel: local(0.6, roof + 0.05, -0.3, Math.PI), zhen: local(1.05, roof + 0.05, -4.1, 0),
};

export class Line {
  readonly rides: Rides; readonly deck: Deck; readonly drift: Drift = { gone: 0, speed: 0, to: 0 }; readonly game: Game; readonly car: Game;
  private readonly group = new THREE.Group(); private readonly look = new CableLook(); private readonly own; private readonly far; private readonly falls = hatchLight(); private readonly fight: DeckFight; private readonly way: WayBack;
  /** told in his car's own metres: the passengers */ private readonly frame: Frame; /** round his car's roof */ readonly rails: Rails; /** somebody goes over its side now, on that of the other car or on the far one: the leaf there hangs folded */ parts: 'near' | 'far' | null = null;
  private speed = 0; private was: { hooks: Game['hero']['moreHooks']; aboard: Back['aboard'] } | null = null;
  private aperture = 1;
  private readonly doors = entrance(this.look);
  private readonly pylon;
  private readonly sounds = new CabinSounds((id, at) => this.city.sound(id, at));
  private openDoor = 0;
  private crossing = false;
  private support: Deck | null = null;
  private readonly pair;

  /** `says`: a film's own spoken line, by the name of its voice */
  constructor(readonly city: Game, says: (id: string) => void = () => undefined) {
    this.rides = new Rides(city.fight.phys, [his(), other()]); const ride = this.rides.get('roof'); ride.spec.speed = () => this.speed;
    this.deck = new Deck(ride, 0, roof); this.fight = new DeckFight(city.fight, this.deck); this.way = new WayBack(city.hero, this.rides.rides); this.way.fight = city.fight;
    this.own = this.look.car({ hatch: true, boarding: true }); this.own.add(this.falls.group); this.rails = new Rails(city.fight.phys, this.look); this.own.add(this.rails.group); this.far = farView(this.look); const ropes = [0, APART].map((x) => { const r = this.look.ropes(-60, 73, LINE_UP + roof); r.position.set(X + x, FLOOR, 0); return r; });
    this.own.add(this.doors.car);
    this.doors.quay.position.set(X, FLOOR, STOPS.home + CABLE_CAR.hz + .22);
    this.pylon = walks(this.look, city.fight.phys, { x: X, y: FLOOR + roof + PYLON.high, z: STOPS.out });
    this.group.add(this.own, this.far.group, this.doors.quay, this.pylon.mesh, ...ropes); city.scene.add(this.group);
    const line = this, marks = Object.fromEntries(Object.entries(MARKS).map(([n, m]) => [n, { get at() { return fromCar(line.pose, m.at); }, facing: m.facing }]));
    this.game = as(city, { id: 'car', rides: this.rides, deck: this.deck, drift: this.drift, lead: LEAD, marks: { ...city.marks, ...marks }, talk: (id: string) => city.talk(id.includes('/') ? id : `m1/${id}`), sound: (id: string, at?: Vec) => { if (id.startsWith('m1/')) says(id); else city.sound(id, at); }, put: (m: string | Mark) => city.put(typeof m === 'string' ? marks[m] ?? m : m) });
    this.frame = new Frame(this.game, () => this.pose); this.car = this.frame.game; this.own.add(this.frame.group);
    this.rides.get('far').place(RUN - LEAD, 1); this.place();
    this.pair = twoCars(this.game, 'manual');
  }
  get pose() { return this.rides.get('roof').cars[0]!.pose; }
  /** a picture told in the car's own frame, as the city sees it */
  shows(l: Lens | null | undefined): Lens | null { return l ? { ...l, eye: fromCar(this.pose, l.eye) } : null; }
  /** m from him to the car's middle */
  get away(): number { const p = this.pose, h = this.city.hero.pos; return Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z); }

  /** he stands on his own car, but not on its roof: on the platform at its end, after a fall */
  get under(): boolean { const { hero } = this.city; return hero.grounded && this.away < 9 && hero.pos.y < this.deck.point(0, 0).y - 1; }

  goes(to: keyof typeof STOPS): void { this.speed = PACE; const r = this.rides.get('roof'); if (r.spec.stops[r.at ?? -1]?.id === to) return; r.at = null; r.to = r.spec.stops.findIndex((s) => s.id === to); }
  /** there at once, with nobody aboard */
  stands(at: keyof typeof STOPS): void { const r = this.rides.get('roof'); r.load({ reached: r.spec.stops.map((s) => s.id), shut: [], at }); this.speed = 0; }
  get still(): boolean { return this.rides.get('roof').at !== null; }

  /** Only the action on the lookout plays this. A restored game can start
   *  directly at the inspection, even when the last save was mid-stride. */
  board(): Playing {
    this.stands('home');
    const path = new Crossing(toCar(this.pose, this.city.hero.pos));
    const k = this.openDoor, initial = k * k * (3 - 2 * k);
    const at = (x: number, y: number, z: number) => fromCar(this.pose, { x, y, z });
    const dock = this.rides.get('roof').spec.stops[0]!;
    const close = this.city.fight.phys.opens(at(0, .5, 7.72), .48, true);
    const h = this.city.hero;
    h.teleport({ ...h.pos }, Math.PI);
    let t = 0, skipped = false, travel = initial;
    this.crossing = true;
    this.city.sound('lever', at(.84, .8, 7.72));
    const strike = (id: string) => this.city.sound(id, at(0, 1.4, 7.38));
    return {
      hands: 'none', skip: () => { skipped = true; },
      tick: (dt) => {
        const old = t;
        t = skipped ? path.duration : Math.min(path.duration, t + dt);
        const s = path.at(t);
        const open = t < path.threshold ? initial + (1 - initial) * s.door : s.door;
        this.doors.set(open, t < path.threshold ? .62 * initial + (1 - .62 * initial) * s.gate : s.gate);
        if (!skipped) cabinDoor(travel, open, strike);
        travel = open;
        if (!!dock.doors?.length !== (open > .54)) dock.doors = open > .54 ? [0] : [];
        const crosses = (offset: number) => !skipped && old < path.threshold + offset && t >= path.threshold + offset;
        if (crosses(-.45)) this.city.sound((weather()?.now ?? 0) > .05 ? 'step_wet' : 'step_stone', at(s.eye.x, .03, s.eye.z));
        if (crosses(-.023)) this.city.sound('step_metal', at(-.13, .02, 7.47));
        if (crosses(.26)) this.city.sound('step_wood', at(.1, .02, 6.38));
        if (crosses(.55)) this.city.sound('step_wood', at(-.13, .02, 5.16));
        if (crosses(.84)) this.city.sound('step_wood', at(.27, .02, 3.8));
        if (t < path.duration) h.carry(fromCar(this.pose, s.feet), 0);
        else this.game.put('seat');
        return t >= path.duration ? 'done' : 'on';
      },
      lens: () => {
        const { eye, pitchTo, fov, roll } = path.at(t);
        // Ho is already under the lamp when the camera reaches him.
        // Settle the light as the eye clears the end of the carriage.
        const light = Math.max(0, Math.min(1, (7.76 - eye.z) / 2.05));
        if (light) films({ eye, faces: [{ x: 0, y: 1.5, z: 1.9 }], up: .06, much: .68 * light }, this.car);
        return this.shows({ ...shot(eye, { x: 0, y: pitchTo, z: 1.9 }, fov, this.city.camera.aspect), roll, hero: false });
      },
      stop: () => {
        close();
        films(null);
        dock.doors = [];
        this.crossing = false;
        this.openDoor = 0;
        this.doors.set(0, 0);
      },
    };
  }

  private waiting(dt: number): void {
    if (this.crossing) return;
    const p = this.city.hero.pos;
    const opens = !this.was && Math.abs(this.own.position.z - STOPS.home) < .025 &&
      Math.abs(p.y - FLOOR) < 1.24 && Math.abs(p.x - X) < 2.68 && p.z > 73.9 && p.z < (this.openDoor ? 82.7 : 81.5);
    const from = this.openDoor;
    this.openDoor = Math.max(0, Math.min(1, from + dt * (opens ? 1 : -1) / .92));
    if (from === this.openDoor) return;
    cabinDoor(from, this.openDoor, (id) => this.city.sound(id, { x: X, y: FLOOR + 1.4, z: STOPS.home + 7.38 }));
    const k = this.openDoor;
    const open = k * k * (3 - 2 * k);
    this.doors.set(open, .62 * open);
  }

  /** while he is at it: the rides move and carry him, and a fall ends on the car again */
  on(yes: boolean): void {
    const { city } = this, back = (city as unknown as { back?: Back }).back;
    if (yes === !!this.was) return;
    city.hero.cap.restOnDeck = yes;
    this.underfoot(yes ? this.deck : null);
    if (yes) {
      this.was = { hooks: city.hero.moreHooks, aboard: back?.aboard ?? null };
      this.pair.hooks.give(city.hero);
      // Returning to a ledge touched on the way down can strand him in a loop.
      if (back) back.aboard = () => this.again();
      city.moves = () => this.moves();
      city.aboard = () => this.pair.aboard;
      return;
    }
    city.hero.moreHooks = this.was!.hooks; if (back) back.aboard = this.was!.aboard; this.was = null; city.moves = city.aboard = null;
  }
  /** where he is set back to after a fall: on the roof he left, wherever that is by now. In a fight never lower, and never on other ground */
  private again(): { at: Vec; facing: number } { const from = this.way.find(); return from && (from.at.y > this.deck.point(0, 0).y - 1 || !this.city.fight.fighting) ? from : { at: this.clear(), facing: this.city.hero.facing }; }
  /** on his car's roof, as far from the men as it goes */
  private clear(): Vec { const men = this.city.fight.foes.filter((f) => f.alive), far = (v: Vec): number => Math.min(...men.map((f) => Math.hypot(f.pos.x - v.x, f.pos.z - v.z))), at = [-4.5, -2.5, 0, 2.5, 4.5].map((z) => this.deck.point(0, z)).sort((a, b) => (men.length ? far(b) - far(a) : 0))[0]!; return { ...at, y: at.y + 0.04 }; }
  private low = 0;
  private underfoot(deck: Deck | null): void {
    if (this.support === deck) return;
    this.support = deck;
    this.city.movingDeck?.(deck);
  }
  private moves(): void {
    const { city, drift, rides } = this, r = rides.get('roof'); if (r.at !== null) { this.speed = 0; r.dwell({ least: M.railDwell }); }
    city.cam.ease(rides.tick(city.hero)); const out = this.rails.tick(this.pose, toCar(this.pose, city.hero.pos)); if (out && !city.hero.dead) { const p = city.hero.pos; city.hero.carry({ x: p.x + out.x, y: p.y, z: p.z + out.z }, 0); } this.fight.moved(); this.rails.contacts(this.fight); this.way.tick(); drift.speed = r.v; const { hero } = city;
    // Keep the old surface through the jump. It changes when the other
    // carriage takes his weight, before this tick's blows and footfalls.
    if (this.fight.aboard) this.underfoot(this.deck);
    else if (this.pair.over) this.underfoot(this.pair.far);
    /* (a film may let him fall) */ if ((city as { filmed?: boolean }).filmed || hero.dead) return; const { y } = this.deck.point(0, 0); if (!hero.grounded) { /* (over the city there is always something his hook could take, and he hung on his umbrella all the way down into The Well: only on the rope is he left alone, and while a hook of the two cars offers itself) */ if (hero.st !== 'zip' && !CARS.test(hero.hook?.id ?? '') && hero.pos.y < y - UNDER) hero.die(hero.drop); return; }
    // (a fight on the roof does not find him on the platform behind the car, or on whatever stands under it: after a while there he is on the roof again, as far from the men as it goes)
    const { fight } = city; this.low = fight.fighting && hero.pos.y < y - 1 ? this.low + M.tick : 0; if (this.low < LOW) return; this.low = 0;
    city.put({ at: this.clear(), facing: hero.facing });
  }
  private place(): void { const { x, y, z } = this.pose; this.own.position.set(x, y, z); }
  draw(dt: number, k = 1): void {
    const far = this.rides.get('far'), { pose, prev } = this.rides.get('roof').cars[0]!, { camera } = this.city; this.own.position.set(pose.x, pose.y, prev.z + (pose.z - prev.z) * k);
    this.frame.follow(); /* (a film's fight stands still, and its railing folds all the same) */ this.rails.open[0] = this.parts === 'near' || !!this.pair.plank; this.rails.open[1] = this.parts === 'far'; this.rails.draw(dt);
    this.far.update(far, this.pair, k);
    this.waiting(dt);
    const r = this.rides.get('roof'), open = !(r.lidKept || r.lidOn[0]);
    this.aperture = Math.max(0, Math.min(1, this.aperture + (open ? dt : -dt) / .42));
    const angle = this.aperture * this.aperture * (3 - 2 * this.aperture) * LID.open * Math.PI / 180;
    if (this.own.lid) this.own.lid.rotation.x = -angle;
    // Both carriages travel straight. Follow their drawn poses, including
    // the part of the physics step between this picture and the next one.
    const rain = movingShelter(this.city.scene);
    rain.set(0, this.own.position, CABLE_CAR, angle > .5 * Math.PI ? HATCH : undefined);
    rain.set(1, drawn(far.cars[0]!, k), CABLE_CAR);
    const lit = this.away < 12 && this.city.hero.pos.y < FLOOR + roof - 0.3;
    const intensity = weather()?.now ?? 0;
    this.sounds.draw(dt, this.own.position, camera.position, intensity, open);
    paneWeather(this.look.air, dt, intensity);
    this.falls.draw(dt, lit ? 1 - Math.max(0, Math.cos(angle)) : 0, intensity);
  }
  stop(): void {
    movingShelter(this.city.scene).clear();
    this.on(false);
    this.pair.stop();
    this.rails.stop();
    this.pylon.remove();
    this.look.dispose();
    this.look.noise.dispose();
    this.group.removeFromParent();
    this.group.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); });
    // Each car also owns its landing gates and a platform lookup. The
    // district can come back many times in the same physics world.
    for (const ride of [...this.rides.rides]) ride.retire(this.rides);
  }
}
