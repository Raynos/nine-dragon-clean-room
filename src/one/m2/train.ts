// The roof of the 6:10 as a place of the second mission: the ride of src/rides, with the page's own screen, keys and sound. The train really goes,
// so this place brings a game of its own (pages/one/types.ts, PlayedGame): the rules are rides/run.ts, the lens rides/roof-lens.ts.
//
// The picture is made in the frame of his car: the train and everybody on it stand still there, and the world goes by.
import * as THREE from 'three/webgpu';
import type { Game, Host, Lens, Mark, PlayedGame, Playing } from '../../../pages/one/types';
import { SpringCamera } from '../../actors/camera';
import { HisSounds } from '../../audio/his-sounds';
import { feel } from '../../combat/feel';
import type { FightControls } from '../../combat/fighter';
import { Framing } from '../../combat/framing';
import { Kit } from '../../combat/kit';
import type { Vec } from '../../core/hook';
import { drawn } from '../../core/rides';
import { bowHands, bowLens, bowMode } from '../../bow/play';
import { clamp, damp } from '../../core/rng';
import { Worn } from '../../faces/worn';
import type { Foe } from '../../foes/foe';
import type { HeroState } from '../../hero/state';
import type { Carrier } from '../../kit/carry';
import { M } from '../../metrics';
import { MovesBody, register } from '../../moves/page/body';
import { EdgeLight } from '../../rides/edge-light';
import { Into } from '../../rides/frame';
import { kingOf } from '../../rides/king';
import { about, type Stretch } from '../../rides/line';
import { clockAt } from '../../rides/rail-tunnel';
import { RoofLens } from '../../rides/roof-lens';
import { Run, type RunOptions } from '../../rides/run';
import { AIR, Scenery, SUN } from '../../rides/scenery';
import { CAR, carAt, CARS, NINE } from '../../rides/train';
import { BrakeSparks, poseMatrix, TrainView } from '../../rides/train-view';
import { FoeBody, HeroBody } from '../../yard/bodies';
import { Contact } from '../../yard/contact';
import plate from '../../screens/art/m2-terminus.webp?url';
import { SteelBlur } from '../../yard/effects';
import { RAIL_KING } from './folk';
import { head } from './heads';

const NONE: FightControls = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
const NO_LIGHT = { dusk() {}, blackout() {}, back() {}, reset() {} };

/** another ride than the 6:10 of mission 2: the name of its place, what goes and who is on the roof, and the air at each part of the line. Whatever is left out is as it is there */
export interface OtherRide { id?: string; ride?: RunOptions; air?(at: Stretch): (typeof AIR)[keyof typeof AIR] }

export class TrainGame implements PlayedGame {
  readonly id: string; readonly scene = new THREE.Scene(); readonly light = NO_LIGHT; readonly deck = null; readonly ways = null; moves: Game['moves'] = null; aboard: Game['aboard'] = null; readonly marks: Readonly<Record<string, Mark>> = {}; readonly extras: Game['extras'] = new Set(); armed = true;
  readonly fight: Run['fight']; readonly hero: Carrier; readonly cam: SpringCamera; readonly rides: Run['rides']; readonly kit: Kit; readonly him: HeroBody['body'];
  /** the talk at the end of the line: the King is on one knee and nobody fights */ quiet = false;
  private readonly lensOf: RoofLens; private readonly now = new Into(); private readonly body: HeroBody; private readonly people = new Map<Foe, FoeBody>(); private readonly dips = new Map<Foe, number>();
  private readonly world: Scenery; private readonly train = new TrainView(); private readonly sparks = new BrakeSparks(); private readonly contact: Contact; private readonly blur = new SteelBlur();
  private readonly sun = new THREE.DirectionalLight(0xffffff, 0); private readonly hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1); private readonly rim = new THREE.DirectionalLight(0x8fb4ff, 0.5); private readonly fog = new THREE.Fog(0x000000, 10, 100); private readonly lamps = [0, 1, 2].map(() => new THREE.PointLight(0xffb062, 0, 22, 1.7));
  private readonly rail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1, 0.13).translate(0, 0.5, 0), new THREE.MeshStandardNodeMaterial({ color: 0x8c9196, roughness: 0.34, metalness: 0.85 }));
  private readonly wind = { x: 0, y: 0, z: 0 }; private readonly looked = { x: 0, y: 0 }; private readonly inverse = new THREE.Matrix4(); private readonly cars: THREE.Matrix4[]; private readonly tip = new THREE.Vector3(0, 0, 1); private readonly edge = new THREE.Vector3(); private readonly hand3 = new THREE.Vector3();
  private cave = 0; private aside = 0; private swell = 0; private readonly glint = new EdgeLight();
  private time = 0; private drag = 1; private scrape = 0; private lifts = 0; private swung = 0; /** the terminus's lamp over the two of them as they talk: it still swings from the stop, slower and slower */ private readonly bulb = new THREE.PointLight(0xffb870, 0, 11, 1.5); private ducked = 0; private readonly slid = { x: 0, z: 0 };

  private constructor(private readonly host: Host, readonly run: Run, private readonly other: OtherRide) {
    this.id = other.id ?? 'roof'; const { fight, course } = run, phone = host.told.phone; this.fight = fight; this.hero = run.hero as Carrier; this.rides = run.rides; this.kit = new Kit(fight, true); this.cars = run.ride.cars.map(() => new THREE.Matrix4());
    const cam = this.cam = new SpringCamera(run.place.phys), framing = new Framing(cam, fight), { scene, sun, rim, rail } = this; feel(fight, cam); cam.riding = true;
    this.body = new HeroBody(fight); new MovesBody(this.body, run.moves); this.him = this.body.body; this.ducks();
    this.world = new Scenery(course); this.world.group.matrixAutoUpdate = false; this.contact = new Contact(fight); this.throws();
    sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 1024 : 2048); sun.shadow.normalBias = 0.02; Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 60 }); rail.castShadow = true; rail.visible = false;
    scene.fog = this.fog; scene.add(this.world.group, this.train.group, this.sparks.group, sun, sun.target, this.hemi, rim, rim.target, ...this.lamps, this.bulb, this.him.group, this.contact.group, this.blur.mesh, rail);
    this.behind(); run.onTurn = (by) => { cam.ease(by); }; this.lensOf = new RoofLens(run, cam, framing, null); this.sounds(); this.world.update(0, run.at, this.air(), 0);
  }
  static async open(host: Host, other: OtherRide = {}): Promise<TrainGame> {
    register(); const game = new TrainGame(host, await Run.open(other.ride ?? { line: { crossings: 3, power: true }, against: 'blade', level: 2, seed: 'six-ten' }), other);
    await Worn.on(game.him, 'ren-tao', { close: true }).catch((e: unknown) => { console.warn('his finished head does not come:', e); });
    game.glint.close.value = 0.15; game.glint.rimHue.value.set(1, 0.8, 0.55); game.glint.on(game.him.group); game.glint.on(game.rail);
    // (the line in the city's own surfaces, and the plate of the terminus. The bot has no screen to see them on)
    const { renderer, wear } = host.screen; if (wear) await game.world.dress(renderer, host.told.phone, wear, plate).then((s) => { game.train.dress(s); }).catch((e: unknown) => { console.warn('the line stays plain:', e); });
    return game;
  }
  get camera(): THREE.PerspectiveCamera { return this.host.screen.camera; }
  bowPoint(p: Vec): Vec { return this.now.at(p); }
  get drift() { return this.host.drift; }
  get hand(): FightControls { return this.host.input; }
  get line(): string | null { return this.host.told.line; }
  /** he falls and is on the roof again by himself (rides/run.ts): the beat says what that costs */
  get lost(): boolean { return false; }
  talk(id: string): Playing { return this.host.told.talk(id); }
  cue(name: string): void { this.host.told.cue(name); }
  sound(id: string, at?: Vec): void { this.host.told.sound(id, at); }
  mark(name: string, option: string): boolean { return this.host.told.story.mark(name, option); }
  chose(name: string): string | null { return this.host.told.story.chose(name); }
  count(line: string): number | null { return this.host.told.story.count(line); }
  click(line: string, by?: number): number { return this.host.told.story.click(line, by); }
  enter(scene: string | null): void { this.host.told.story.enter(scene); }
  show(): boolean { return false; }
  wears(): void {}
  put(): void { this.behind(); }
  clean(): void {}
  private behind(): void { this.cam.yaw = this.run.ride.cars[CARS - 1].pose.yaw + Math.PI; this.cam.pitch = -0.16; this.cam.cut(); }

  /** The King is beaten, whatever it takes, and the train stands in the terminus with the two of them on its last roof */
  ends(): void {
    const { run, fight } = this, { ride, course, roofs } = run, king = run.king!; if (!king.yielded) king.yieldFight(); this.quiet = true; fight.shield = true; if (run.arrived) return this.faces();
    run.passing.tick = () => {}; ride.aboard = null; ride.to = null; const p = { ...run.hero.pos };
    if (ride.bring(1, 14, { x: 0, y: -9e3, z: 0 })) { const at = roofs.point(NINE, 0, -3), his = roofs.point(NINE, 0, 0); run.hero.teleport({ ...at, y: at.y + 0.05 }, ride.cars[NINE].pose.yaw); king.carry(() => his, 0); ride.aboard = NINE; } else Object.assign(run.hero.pos, p);
    for (let i = 0; i < 1500 && !run.arrived; i++) run.tick(NONE, this.cam); void course; this.faces();
  }
  /** face to face on the last roof */
  private faces(): void { const { run } = this, { roofs, ride } = run, yaw = ride.cars[NINE].pose.yaw, at = roofs.point(NINE, 0.3, -2.4), king = run.king!, his = roofs.point(NINE, 0, 0); run.hero.teleport({ ...at, y: at.y + 0.05 }, yaw); king.carry(() => his, 0); king.facing = yaw + Math.PI; ride.aboard = NINE; this.lensOf.before(); this.behind(); }
  /** a lens between two of them: over `from`'s shoulder at `to`, in the frame */
  over(from: Vec, to: Vec, high: number, low: number): Lens { const a = this.now.at(from), b = this.now.at(to), d = Math.hypot(a.x - b.x, a.z - b.z) || 1, x = (a.x - b.x) / d, z = (a.z - b.z) / d, eye = { x: a.x + x * 0.55 + z * 0.62, y: a.y + high, z: a.z + z * 0.55 - x * 0.62 }, at = { x: b.x, y: b.y + low, z: b.z }; return { eye, look: { yaw: Math.atan2(eye.x - at.x, eye.z - at.z), pitch: Math.atan2(at.y - eye.y, Math.hypot(at.x - eye.x, at.z - eye.z)) }, fov: 42 }; }
  /** from behind the King's right shoulder: he at the left, the other before him, and the station's clock at the right */
  atClock(): Lens {
    const { now, run, host } = this, k = now.at(run.king!.pos), him = now.at(run.hero.pos), c = now.at(clockAt(run.course)), d = Math.hypot(him.x - k.x, him.z - k.z) || 1, x = (him.x - k.x) / d, z = (him.z - k.z) / d;
    const eye = { x: k.x - x * 1.8 - z * 1, y: k.y + 1.6, z: k.z - z * 1.8 + x * 1 }, to = host.screen.camera.aspect < 1 ? c : { x: him.x * 0.65 + c.x * 0.35, y: k.y + 1.45, z: him.z * 0.65 + c.z * 0.35 };
    return { eye, look: { yaw: Math.atan2(eye.x - to.x, eye.z - to.z), pitch: Math.atan2(to.y - eye.y, Math.hypot(to.x - eye.x, to.z - eye.z)) }, fov: 46 };
  }

  tick(p: Playing | null, still: boolean): void {
    const { run, fight, cam, host: { input } } = this; this.lensOf.before(); this.time += M.tick; fight.thumb = input.device === 'touch'; if (this.quiet) fight.shield = true;
    const hands = still || this.quiet ? 'none' : p?.hands ?? 'all';
    bowHands(this, input, hands, fight.fighter.arc?.ready ? this.lensOf.freeHands : '');
    run.tick(hands === 'none' ? NONE : input, cam); bowMode(this, input); for (const e of [...this.extras]) e.tick?.(M.tick);
  }
  draw(dt: number, k: number, p: Playing | null): void {
    const { run, fight, cam, lensOf, now, world: view, inverse, cars, sun, hemi, rim, fog, lamps, wind, host } = this, { ride, course, frame, brake, hero } = run, c = host.screen.camera, { renderer } = host.screen;
    host.input.consumeLook(this.looked); if ((p?.hands ?? 'all') !== 'none') cam.turn(this.looked.x, this.looked.y);
    const world = fight.slowed(dt), own = fight.frozen ? 0 : world; lensOf.duel = c.aspect >= 1 && !!run.king; /* (over his shoulder, both blades in the picture. An upright one is too narrow for it: the King was out of it one time in eight) */ lensOf.update(dt, k, c.aspect, host.input.move); const { mine, here, mid } = lensOf; now.set(frame.now); p?.draw?.(dt, k);
    const s = run.at, v = ride.v, fast = clamp(v / 21, 0, 1), rock = about(course, s).stretch.sort === 'rock';
    inverse.copy(poseMatrix(mine)).invert(); view.group.matrix.copy(inverse); view.group.matrixWorldNeedsUpdate = true; ride.cars.forEach((x, i) => { const q = drawn(x, k); cars[i].copy(inverse).multiply(poseMatrix({ ...q, rot: x.pose.rot })); }); this.train.draw(cars);
    const lens = bowLens(fight.fighter.arc, here, { yaw: cam.yaw - mine.yaw, pitch: cam.pitch }, p?.lens?.(dt));
    if (lens) { c.position.set(lens.eye.x, lens.eye.y, lens.eye.z); c.rotation.set(lens.look.pitch, lens.look.yaw, lens.roll ?? 0, 'YXZ'); c.fov = lens.fov; c.near = lens.near ?? 0.1; } else { const { eye, turned: t } = lensOf; c.position.set(eye.x, eye.y, eye.z); c.rotation.set(t.pitch, t.yaw, t.roll, 'YXZ'); c.fov = cam.fov; c.near = cam.near; }
    const near = view.near(s, 3);
    // light: the sky as it is there, a sun that turns against the train, and in the rock the lamps that go by
    view.update(dt, s, this.air(), rock ? 0.35 : 0.9, c.position); const w = view.air;
    hemi.color.setHex(w.sky); hemi.groundColor.setHex(w.ground); hemi.intensity = w.hemi; fog.color.setHex(w.fog); fog.near = w.near; fog.far = w.far; sun.color.setHex(w.sun); sun.intensity = w.bright; rim.intensity = 0.25 + 0.4 * w.hemi * (rock ? 0.5 : 1);
    const d = mid.dir({ x: SUN.x, y: SUN.y, z: SUN.z }); sun.target.position.set(here.x, here.y, here.z); sun.position.set(here.x + d.x * 30, here.y + d.y * 30, here.z + d.z * 30); rim.target.position.copy(sun.target.position); rim.position.set(here.x - d.x * 9, here.y + 6, here.z - d.z * 9);
    // in the rock: the tunnel's lamps shine along the train from beyond the two of them, so that their edges stand out from the wall whichever way one looks, and a softer light comes from the side where the nearest of them hangs. It is in the bodies' own shading: the walls and the roof stay as dark as they are. It swells a little with every lamp that goes by
    { this.cave = damp(this.cave, rock ? 1 : 0, 5, dt); const { cave, glint } = this, x = here.x - c.position.x, z = here.z - c.position.z, l = Math.hypot(x, z) || 1, at = near[0]?.at.clone().applyMatrix4(inverse), side = at && at.x < here.x ? -1 : 1, swell = at ? near[0].k * clamp(1.4 - at.distanceTo(rim.target.position) / 14, 0, 1) : 0;
      this.aside = damp(this.aside, side, 3, dt); this.swell = damp(this.swell, swell, 6, dt); const more = cave * (1 + 0.5 * this.swell);
      glint.level.value = CAVE.sky * cave; glint.rim.value = CAVE.edge * more; glint.soft.value = CAVE.side * more; glint.rimWay.value.set((x / l) * 0.7 + this.aside * 0.35, 0.5, (z / l) * 0.7).normalize(); glint.to.value.set(this.aside * 0.8 - (x / l) * 0.45, 0.35, -(z / l) * 0.45).normalize(); }
    this.hangs(dt);
    // (what is heard has its place in the world, and the picture is made in the frame of his car: so the ear is at his head)
    const { x, y, z } = hero.pos; this.steps.update(world, { eye: { x, y: y + 1.7, z }, look: { yaw: cam.yaw } });
    lamps.forEach((l, i) => { const lamp = near[i]; if (!lamp) { l.intensity = 0; return; } l.position.copy(lamp.at).applyMatrix4(inverse); l.intensity = 40 * lamp.k * clamp(1.5 - Math.hypot(l.position.x - here.x, l.position.z - here.z) / 16, 0, 1); });
    for (const x of view.shut(s, dt)) { void x; this.play('door', 0.9, 0.8 + 0.3 * Math.random()); } this.sparks.update(world, brake.glow, cars[carAt(ride, hero.pos).i], v);
    wind.z = -clamp(v * 0.62, 0, 13) * (rock ? 0.8 : 1); wind.x = Math.sin(this.time * 1.7) * 1.4 * fast; wind.y = 0.6 * fast;
    this.body.st.armed = this.armed; this.body.draw(own, here); this.him.group.visible = lens?.hero !== false; this.bodies(world); this.blade(world); for (const e of [...this.extras]) e.draw?.(world);
    const e = this.body.edge(); this.blur.draw(own, e?.[0] ?? null, e?.[1] ?? null); this.contact.update(world);
    const { audio } = host.told; audio.loop('wind', (0.12 + 0.5 * fast) * (rock ? 0.7 : 1), 0.8 + 0.45 * fast); audio.loop('monorail', (rock ? 0.75 : 0.42) * fast, 0.62 + 0.4 * fast); audio.setListener(hero.eye, { x: -Math.sin(cam.look.yaw), y: 0, z: -Math.cos(cam.look.yaw) });
    // (the page's other places paint their picture themselves; this one is painted as the train's own page paints it)
    const far = c.far, was = renderer.toneMapping, bright = renderer.toneMappingExposure; c.far = 1600; c.updateProjectionMatrix(); c.updateMatrixWorld(true); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.render(this.scene, c); renderer.toneMapping = was; renderer.toneMappingExposure = bright; c.far = far; (host.screen as { pictures?: number }).pictures! += 1;
  }
  stop(): void { const { glint } = this; glint.level.value = glint.rim.value = glint.soft.value = 0; const { audio } = this.host.told; audio.loop('wind', 0, 1); audio.loop('monorail', 0, 1); for (const e of this.extras) e.stop(); this.extras.clear(); this.scene.traverse((o) => { ((o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined)?.dispose(); }); this.scene.clear(); }

  /** a beam is coming, and he is not down yet: how long there is still (s), 1.3 at most. Null: nothing to press for */
  get beam(): number | null { const { run } = this, due = run.hero.dead || !run.hero.grounded ? null : run.passing.due(run.hero.pos); return due && due.t < 1.3 && due.t > 0.1 && !run.passing.duck.run ? due.t : null; }
  private air() { const at = this.run.stretch; return this.other.air ? this.other.air(at) : at.sort === 'rock' ? AIR.rock : [AIR.before, AIR.gold, AIR.full][(at.crossing ?? 1) - 1]; }
  private play(id: Parameters<Host['told']['audio']['play']>[0], volume: number, pitch = 1): void { this.host.told.audio.play(id, { volume, pitch }); }
  /** his steps on the tin, his landings and his hook */ private steps!: HisSounds;
  private sounds(): void {
    const { run, cam } = this, play = this.play.bind(this); this.steps = new HisSounds(run.hero, this.host.told.audio);
    run.passing.on((e) => { if (e.type === 'beam') { play('wind_rush', 1.3, 1.25); play('monorail_pass', 0.5, 1.6); cam.shake(0.16); } if (e.type === 'struck') play('hit_metal', 1.4, 0.5); if (e.type === 'thrown') play('wind_rush', 1.2, 0.8); if (e.type === 'back') play('land', 1); });
    run.on((e) => { if (e.type === 'squeal') play('squeal', 1.5, 0.8); if (e.type === 'stretch') play('wind_rush', 1.5, e.to.sort === 'rock' ? 0.5 : 0.7); if (e.type === 'up') this.behind(); });
    run.fight.on((e) => { switch (e.type) { case 'swing': play('jian_swing', 0.8, e.heavy ? 0.85 : 1); break; case 'hit': play(e.hit.blocked ? 'block' : e.hit.heavy ? 'jian_heavy' : 'jian_hit', 0.9); break; case 'parry': play('parry', 1); break; case 'clang': play('block', 0.9, 0.7); break; case 'hurt': play('guandao_hit', 1); break; case 'kill': play('enemy_die', 0.8); break; } });
  }
  // ---------------------------------------------------------------- bodies, in the frame
  private turned(st: HeroState, placed: boolean): HeroState {
    const { now, wind } = this, p = (v: Vec | null | undefined): Vec | null => (v ? now.at(v) : null);
    return { ...st, pos: placed ? st.pos : now.at(st.pos), facing: st.facing - now.yaw, vel: now.dir(st.vel), lookAt: p(st.lookAt), hookTarget: p(st.hookTarget), lip: st.lip ? { ...now.at(st.lip), over: st.lip.over } : null, blow: st.blow ? { ...st.blow, from: st.blow.from - now.yaw } : null, wind };
  }
  /** under a beam: down on one hip as in the slide, and up again */
  private ducks(): void {
    const { him, run, slid } = this, { passing, hero, fight: { fighter } } = run, draw = him.update.bind(him);
    him.update = (dt: number, st: HeroState) => {
      const to = this.turned(st, true), { duck } = passing, h = hero as unknown as { lip: Vec | null; over: number }; to.lip = (hero.st === 'hang' || hero.st === 'mantle') && h.lip ? { ...this.now.at(h.lip), over: h.over ?? 0 } : null;
      let u = this.ducked; u = duck.run ? Math.min(2, u + dt * (u < 1 ? 9 : 0.8)) : u > 0 ? (u < 2 ? 2 : u + dt * 5.5) : 0; if (u > 2.99) u = 0;
      if (u > 0 && !passing.slide.run && !fighter.act && !fighter.down && hero.grounded) { to.action = null; to.clip = { name: 'slide' as never, u }; if (duck.run) for (const f of [him.anim.feet.L, him.anim.feet.R]) { f.x += to.pos.x - slid.x; f.z += to.pos.z - slid.z; f.fx += to.pos.x - slid.x; f.fz += to.pos.z - slid.z; } } else u = duck.run ? u : 0;
      this.ducked = u; slid.x = to.pos.x; slid.z = to.pos.z; draw(dt, to);
    };
  }
  /** what lands is thrown up where it lands: in the frame */
  private throws(): void {
    const { contact, now } = this, { bits } = contact, sparks = bits.sparks.bind(bits), blood = bits.blood.bind(bits), inner = contact as unknown as { flash(at: Vec, k: number): void }, flash = inner.flash.bind(contact);
    bits.sparks = (at, dx, dz, n, floor) => { const d = now.dir({ x: dx, y: 0, z: dz }); sparks(now.at(at), d.x, d.z - 0.5, n, now.at({ x: at.x, y: floor, z: at.z }).y); };
    bits.blood = (at, dx, dz, n, floor) => { const d = now.dir({ x: dx, y: 0, z: dz }); blood(now.at(at), d.x, d.z - 0.25, n, now.at({ x: at.x, y: floor, z: at.z }).y); };
    bits.dust = () => {}; inner.flash = (at, k) => flash(now.at(at), k * 0.3);
  }
  private bodies(world: number): void {
    const { fight, run, people, scene } = this, eyes = { ...run.hero.pos };
    for (const f of fight.foes) { let b = people.get(f); if (!b) people.set(f, (b = this.dress(f))); b.draw(fight.holds(f) ? 0 : world, eyes, fight.fighter.act?.move.id ?? ''); }
    for (const [f, b] of people) if (!fight.foes.includes(f)) { scene.remove(b.body.group); people.delete(f); }
  }
  private dress(f: Foe): FoeBody {
    const king = kingOf(f), b = new FoeBody(f, 'npc', king ? RAIL_KING : undefined), own = b.body.update.bind(b.body), { dips } = this;
    b.body.update = (dt: number, st: HeroState) => {
      const to = this.turned(st, false), low = king ? (f.yielded ? 0 : king.look.k ?? 0) : f.alive && f.grounded && (this.run.passing.due(f.pos)?.t ?? 9) < 0.45 ? 1 : 0; if (king) to.carry = 'blade';
      dips.set(f, damp(dips.get(f) ?? 0, low, 12, dt)); const k = dips.get(f)!; if (k > 0.02 && !f.yielded) to.contact = { weight: k, bow: 1.15 * k, lean: 0.6 };
      if (f.yielded) { to.mode = 'down'; to.down = { t: Math.min(f.stT, 0.9), up: Infinity, knee: true }; to.action = null; } own(dt, to);
      // (beaten, he hangs his head; when he talks he looks up at him from his knee)
      if (king && this.quiet) { this.lifts = damp(this.lifts, 1, 3, dt); const { bones, rig } = b.body; for (const [bone, by] of [['chest', 0.25], ['neck', 0.4], ['head', 0.5]] as const) bones[rig.id[bone]].rotateX(-by * this.lifts); }
    };
    this.glint.on(b.body.group); if (king) void head(b.body, 'rail-king').then(() => { this.glint.on(b.body.group); }); this.scene.add(b.body.group); return b;
  }
  /** The lamp hangs before the King, a little to one side, so that it lights his face as he looks up, and the brim and the shoulder of the other */
  private hangs(dt: number): void {
    const { bulb: lamp, run, now, quiet } = this, king = run.king; if (!quiet || !king) { lamp.intensity = 0; this.swung = 0; return; }
    this.swung += dt; const a = now.at(king.pos), b = now.at(run.hero.pos), d = Math.hypot(b.x - a.x, b.z - a.z) || 1, x = (b.x - a.x) / d, z = (b.z - a.z) / d, sway = (0.18 + 0.5 * Math.exp(-this.swung / 9)) * Math.sin(this.swung * 1.7);
    lamp.position.set(a.x + x * 1.25 + z * (0.55 + sway), a.y + 2.5, a.z + z * 1.25 - x * (0.55 + sway)); lamp.intensity += (15 - lamp.intensity) * (1 - Math.exp(-2.5 * dt));
  }
  /** three metres of rail. It drags where it will come from, and that is where the sparks are */
  private blade(dt: number): void {
    const { run, people, now, rail, fight, sparks, tip, edge, hand3: hand } = this, f = run.king, b = f && people.get(f), k = kingOf(f); rail.visible = !!b; if (!f || !b || !k) return;
    const p = now.at(f.pos), yaw = f.facing - now.yaw, s = Math.sin(yaw), c = Math.cos(yaw), swing = !!f.act, grip = b.body.sockets.gripR; grip.updateWorldMatrix(true, false); hand.setFromMatrixPosition(grip.matrixWorld); this.drag = damp(this.drag, swing || f.yielded ? 0 : 1, swing ? 14 : 5, dt);
    const out = k.side * 1.25, back = -1.9, wx = p.x + c * out + s * back, wz = p.z - s * out + c * back, sideX = clamp(wx, -CAR.hx + 0.1, CAR.hx - 0.1); let to: THREE.Vector3;
    if (swing) { const act = f.act!, left = act.tell.strikeAt - fight.time, hit = act.tell.struck, wide = hit ? clamp(1 + act.t / 0.16, 1, 2.1) : left < 0.12 ? 1 - left / 0.12 : 0, first = hit ? -k.side : k.side, a = yaw + first * (hit ? 2.1 - 2.05 * wide : 2.1 * (1 - wide)); to = edge.set(Math.sin(a), left > 0.12 && !hit ? 0.12 : -0.08, Math.cos(a)).normalize(); } else to = edge.set(sideX - hand.x, p.y + 0.03 - hand.y, wz - hand.z).normalize();
    tip.lerp(to, 1 - Math.exp(-(swing ? 40 : 14) * dt)).normalize(); rail.position.copy(hand).addScaledVector(tip, -0.35); rail.quaternion.setFromUnitVectors(UP, tip); rail.scale.set(1, 3, 1); rail.updateMatrixWorld();
    if (this.drag > 0.6 && !f.yielded && f.awake && (this.scrape += dt * 45) > 1) { this.scrape = 0; const long = Math.min(2.65, (hand.y - p.y) / Math.max(0.05, -tip.y)); sparks.scrape(hand.x + tip.x * long, p.y + 0.05, hand.z + tip.z * long, Math.sign(wx - p.x) || 1); }
  }
}
const UP = new THREE.Vector3(0, 1, 0);
/** on the two of them in the rock: the light from beyond them, the one from the side, and the thin cold one all round */
const CAVE = { edge: 1.5, side: 1.6, sky: 0.2 };
