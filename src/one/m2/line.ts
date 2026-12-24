// The 6:10 in the city, for whoever has a story on it: the train that stands at the platform of Station Road, and goes from there over the whole city to
// the western cliff, with him and a fight on its roofs. Its rules are src/rides/city-train.ts, its picture src/rides/train-view.ts; here they come
// together in the one game, as mission 1's cable cars do (src/one/m1/line.ts).
//
//   const six = new SixTen(game);              it takes the place of the one at the platform, and of the one that passes far off
//   await six.readies();                       its surfaces and shaders, while nobody looks
//   six.on(true);                              he is at it: it moves, carries him and catches him
//   six.put(4, 0, -3);                         on the roof of car 4 (0 is the first, by the eastern tunnel; 8 wears the white 9), 3 m from its middle
//   fight.spawn(kind, level, six.point(4, 0, 4), { nav: six.roofs })
//   six.goes('west', 4);  six.halts();  six.runs([{ x: 40, secs: 12 }]);    `runs`: west, with halts at signals, and in the end it stands before the rock
//   six.nine                                  the last car from inside (src/rides/car-nine.ts): its places by name, its hatch, its door, and { nav: six.nine } for who fights there
//   const king = six.king(3, (e) => {});       the Rail King on the last roof (src/rides/city-king.ts), and Tao before him; king.begins(): from there the train is his, and goes to and fro.
//                                             king.yielded: he kneels; king.asks: what to press under an arm, for the beat's `prompt`. A fall ends on the roof before him by itself
//                                             (event 'again'); a lost beat goes on with six.again(). six.kingless() takes him away, and the train is this one's again
//   six.dead(true);  six.glow = 0.6;         no power and no lamp in it (mission 19); how bright the sparks of its brake are, by the car he is on
//   six.puts('start');                        him, at one of those places
//   six.inside                                the game told from the middle of its floor, with the city's own axes (Standing, talks): put people at six.nine.told('king')
//   in the part's own draw: six.draw(dt, k);   in its end: six.stop();
import * as THREE from 'three/webgpu';
import type { Wear } from '../../../pages/one/stage';
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { Rides } from '../../core/rides';
import { M } from '../../metrics';
import type { Back } from '../../move/back';
import { CarHooks, WayBack } from '../../move/cars';
import { CityKing, type KingEvent } from '../../rides/city-king';
import { CityTrain, line, TRACK, type End } from '../../rides/city-train';
import { RAIL_SCANS } from '../../rides/rail-skin';
import type { CarNine, NineMark } from '../../rides/car-nine';
import { CAR, IRONS, NINE, type Roofs } from '../../rides/train';
import { BrakeSparks, TrainView } from '../../rides/train-view';
import { Frame } from '../../zone/stories/as';
import { partsOf, type Parts } from '../../yard/parts';
import { RAIL_KING } from './folk';
import { ducks, kingBody } from './rail-king';
import { Signals } from './signals';
import { Van } from './van';

/** what the page's own game has, and a test's has not */
interface Dressed { screen?: { wear?: Wear }; view?: { makes?(o: THREE.Object3D): Promise<void> } }
/** m under its roofs: from there on he has fallen; s he may stand beside it or under it, or hang there by his hands (so far under its roofs, m: higher up it is a car's own edge); and s between two looks whether the platform is clear; and so far to its side he is still by it (m) */
const UNDER = 12, LOW = 3, LEDGE = 3, LOOKS = 1, BESIDE = 14;
/** m/s: slow enough that the city stays round a whole fight, 300 m of it */ export const PACE = 4;
export interface Signal { /** where the middle of the train stands (x) */ x: number; /** so long (s) */ secs: number }

const ALONG = new THREE.Matrix4().makeRotationY(Math.PI / 2);
export class SixTen {
  readonly train: CityTrain; private readonly rides: Rides; private readonly view: TrainView; /** car nine from inside, as it is seen; `van.bag` says how the brown bag lies there */ readonly van: Van; private readonly hooks = new CarHooks(); private readonly way: WayBack;
  private readonly cars: THREE.Matrix4[]; private was: { hooks: Game['hero']['moreHooks']; aboard: Back['aboard'] } | null = null;
  /** what hangs in car nine, and sees him and the lens from there */ private readonly room: Frame;
  private readonly masts = new Signals(); private his: CityKing | null = null; private parts: Parts | undefined; private worn: object | null = null; private rises: (() => void) | null = null;
  private low = 0; private looked = 0; private plan: Signal[] = []; private waits = 0; private pace = PACE;
  constructor(readonly city: Game, /** a low rail along both sides of its roofs, for a fight in which he dodges to the side */ railed = false) {
    this.view = new TrainView(Math.PI / 2, true, railed);
    this.rides = new Rides(city.fight.phys, []); this.train = new CityTrain(city.fight.phys, this.rides, city.fight, undefined, railed); this.way = new WayBack(city.hero, this.rides.rides); this.way.fight = city.fight;
    this.hooks.add(this.train.ride, IRONS.map((h) => ({ ...h, /* (not from under the roof) */ on: () => !this.nine.on(city.hero.pos) }))); this.cars = this.train.ride.cars.map(() => new THREE.Matrix4()); line.taken = true; this.train.clears(); this.view.group.name = 'the 6:10 on its way'; this.room = new Frame(city, () => this.nine.pose); this.van = new Van(Math.PI / 2, city.light); city.scene.add(this.view.group, this.van.group, this.room.group, this.masts.group); this.draw(0, 1);
  }
  /** Its scanned surfaces and its shaders, before the first picture of it: until then it is painted plainly. Call it while nobody looks */
  async readies(): Promise<void> {
    const { screen, view } = this.city as unknown as Dressed, wear = screen?.wear; if (wear) { await wear.scans.add(RAIL_SCANS); this.view.dress(wear, 0.1); this.van.dress(wear); this.masts.dress(wear); }
    this.parts = await partsOf(RAIL_KING, 'npc').catch(() => undefined);
    await this.van.fills().catch((e: unknown) => { console.warn('nothing lies on the racks of car nine:', e); });
    // (the city gives whatever is new in it its own lamps, a picture or two later: a shader made before that is made twice, and until then the cars have no sides)
    if (view?.makes) for (let n = 0; n < 2; n++) { for (let i = 0; i < 4; i++) await new Promise((ok) => requestAnimationFrame(ok)); await view.makes(this.view.group); await view.makes(this.van.group); await view.makes(this.masts.group); if (this.sparks) await view.makes(this.sparks.group); }
  }
  /** 0 to 1 */ glow = 0; private sparks: BrakeSparks | null = null;
  /** with no power, or as it always is */
  dead(yes: boolean): void { this.view.power.value = yes ? 0 : 1; if (yes && !this.sparks) { this.sparks = new BrakeSparks(0); this.city.scene.add(this.sparks.group); } }
  /** the ground for whoever fights on it */
  get roofs(): Roofs { return this.train.roofs; }
  get aboard(): boolean { return this.train.aboard; }
  get nine(): CarNine { return this.train.nine; }
  get inside(): Game { return this.room.game; }
  puts(name: NineMark): void { this.city.put(this.nine.mark(name)); this.train.ride.aboard = NINE; this.low = 0; }
  /** a place on the roof of car `i`: `z` towards the east of its middle, `x` towards the north */
  point(i: number, x: number, z: number): Vec { return this.roofs.point(i, x, z); }
  /** him, there, looking west (or whichever way) */
  put(i: number, x: number, z: number, facing = -Math.PI / 2): void { const at = this.point(i, x, z); this.city.put({ at: { ...at, y: at.y + 0.04 }, facing }); this.train.ride.aboard = i; this.low = 0; }

  /** The Rail King, on the last roof, asleep until `begins`; Tao stands before him */
  king(level: number, on: (e: KingEvent) => void = () => undefined): CityKing {
    this.kingless(); this.plan = []; const { city } = this, hears = (e: KingEvent): void => { if (e.type === 'arm') city.sound('squeal', e.at); else if (e.type === 'beam') city.sound('wind_rush', city.hero.pos); else if (e.type === 'struck') city.sound('hit_metal', city.hero.pos); on(e); };
    const king = (this.his = new CityKing(this.train, city.fight, level, hears)); this.wears(); if (city.him) this.rises = ducks(city, king); this.stands(king); return king;
  }
  private stands(king: CityKing): void { this.city.put(king.mine); this.train.ride.aboard = NINE; this.low = 0; }
  /** beaten by him: both stand on the roof again, he with his wounds */
  again(): void { const { his } = this; if (!his) return; this.stands(his); his.again(); this.wears(); }
  kingless(): void { this.rises?.(); this.rises = null; this.his?.end(); this.his = this.worn = null; }
  private wears(): void { const { his, city } = this; if (!his || this.worn === his.foe) return; this.worn = his.foe; if (city.him) city.wears(his.foe, kingBody(city, his, this.parts)); }

  goes(way: End, pace = PACE, x: number | null = null): boolean { this.plan = []; return this.train.goes(way, pace, x); }
  halts(): void { this.plan = []; this.train.halts(); }
  /** west, slowly, with a halt at every signal */
  runs(signals: readonly Signal[] = [], pace = PACE): void { this.plan = [...signals]; this.pace = pace; this.waits = this.plan[0]?.secs ?? 0; this.train.goes('west', pace, this.plan[0]?.x ?? null); }
  private signals(): void {
    const { train, plan } = this; if (!plan.length || train.v > 0 || train.left > 0.05 || (this.waits -= M.tick) > 0) return;
    plan.shift(); this.waits = plan[0]?.secs ?? 0; train.goes('west', this.pace, plan[0]?.x ?? null);
  }

  /** while he is at it: it moves and carries him, his line takes its irons, and a fall ends on it again */
  on(yes: boolean): void {
    const { city } = this, back = (city as unknown as { back?: Back }).back; if (yes === !!this.was) return;
    if (yes) { this.was = { hooks: city.hero.moreHooks, aboard: back?.aboard ?? null }; this.hooks.give(city.hero); city.hero.catches.grips('car nine', [this.nine.rungs]); if (back) back.aboard = () => (this.his && !this.his.yielded ? this.his.mine : this.way.find()); city.moves = () => this.moves(); city.aboard = () => this.train.aboard || this.beside; return; }
    city.hero.moreHooks = this.was!.hooks; city.hero.catches.loose('car nine'); if (back) back.aboard = this.was!.aboard; this.was = null; city.moves = city.aboard = null;
  }
  /** On the ledge by it, or in the air next to it: it still has him, and the city's border (zone/city/edge.ts) does not fetch him. Further off he is gone from it */
  private get beside(): boolean { const { pos } = this.city.hero, to = this.roofs.nearest(pos)!; return Math.hypot(pos.x - to.x, pos.z - to.z) < BESIDE && pos.y > to.y - UNDER; }
  private moves(): void {
    const { city, train } = this, { hero, fight } = city; if ((this.looked += M.tick) > LOOKS) { this.looked = 0; train.clears(); } this.signals();
    city.cam.ease(this.rides.tick(hero)); train.moved(); this.his?.tick(); this.wears(); this.nine.lets(hero); this.hooks.moved(); this.way.tick();
    /* (while he waits for it on the footbridge he is in the free city, where a fall is his umbrella's: whoever leapt there 12 m under its roofs, anywhere near, died in the air) */ if ((city as { filmed?: boolean }).filmed || hero.dead || hero.roams) return; const y = this.point(0, 0, 0).y;
    const hangs = hero.st === 'hang' && hero.pos.y < y - LEDGE; if (!hero.grounded && !hangs) { if (!hero.hook && hero.pos.y < y - UNDER) hero.die(hero.drop); return; }
    // (beside it lies a ledge from which nobody gets up again: after a while there he is on the roof he fell from, as far from the men as it goes)
    this.low = !train.aboard && hero.pos.y < y - 1 ? this.low + M.tick : 0; if (this.low < LOW) return; this.low = 0; if (this.his && !this.his.yielded) { this.again(); return; }
    const to = this.way.find(); if (to) { city.put({ at: { ...to.at, y: to.at.y + 0.04 }, facing: to.facing }); return; }
    const at = this.roofs.nearest(hero.pos), men = fight.foes.filter((f) => f.alive); if (at && !men.some((f) => Math.hypot(f.pos.x - at.x, f.pos.z - at.z) < CAR.hx)) city.put({ at: { ...at, y: at.y + 0.04 }, facing: hero.facing });
  }
  private readonly turned = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly at = new THREE.Vector3(); private readonly one = new THREE.Vector3(1, 1, 1);
  /** Once a picture, `k` of the way from the last tick to the next. A car that is whole in the rock is not drawn: behind the cliff lies the open sea */
  draw(dt: number, k = 1): void { this.train.ride.cars.forEach(({ pose, prev }, i) => { if (pose.x < TRACK.from - CAR.hz || pose.x > TRACK.to + CAR.hz) { this.cars[i]!.makeScale(0, 0, 0); return; } this.cars[i]!.compose(this.at.set(prev.x + (pose.x - prev.x) * k, pose.y, pose.z), this.q.set(pose.rot.x, pose.rot.y, pose.rot.z, pose.rot.w), this.one); }); this.view.draw(this.cars);
    /* (the cars' own shapes are turned in the city, and the sparks know only a car that lies along z) */ this.sparks?.update(dt, this.glow, this.turned.copy(this.cars[this.train.ride.aboard ?? NINE]!).multiply(ALONG), this.train.v);
    this.masts.draw(dt, this.his?.arms ?? null); this.view.hatch.value = this.nine.open ? 1 : 0; this.van.draw(dt, this.cars[NINE]!, this.nine, this.city.camera.position, this.train.ride.aboard === NINE);
    this.room.group.position.setFromMatrixPosition(this.cars[NINE]!); this.room.group.visible = this.room.group.position.y > 1; this.room.follow();
  }
  stop(): void { this.kingless(); this.on(false); this.masts.stop(); this.van.stop(); line.taken = false; this.train.end(); this.room.group.removeFromParent(); this.sparks?.group.removeFromParent(); this.view.group.removeFromParent(); this.view.group.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); }); }
}
