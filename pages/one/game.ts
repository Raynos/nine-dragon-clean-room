// The one game of a place: its ground, him, the fight, the lens, the bodies. There is one for the car and one for the market, both on the page's
// one renderer, keys and sound. What is played in it are the beats (beats.ts).
import { bowHands, bowLens, bowMode } from '../../src/bow/play';
import type { Drill } from '../../src/bow/rail';
import { SpringCamera } from '../../src/actors/camera';
import { feel } from '../../src/combat/feel';
import { impacts } from '../../src/combat/haptics';
import { Fight } from '../../src/combat/fight';
import type { FightControls } from '../../src/combat/fighter';
import { Framing, roofTilt } from '../../src/combat/framing';
import { Kit } from '../../src/combat/kit';
import type { Vec } from '../../src/core/hook';
import type { Input } from '../../src/core/input';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import type { Foe } from '../../src/foes/foe';
import type { Nav } from '../../src/foes/nav';
import { Inside } from '../../src/hero/inside';
import { Carrier } from '../../src/kit/carry';
import { Ways } from '../../src/kit/ways';
import { M } from '../../src/metrics';
import { N } from '../../src/move/numbers';
import { CABLE_CAR, CarHooks, WayBack } from '../../src/move/cars';
import { Back } from '../../src/move/back';
import { Deck, DeckFight } from '../../src/move/deck';
import { FallCam } from '../../src/move/fall-cam';
import { hookPicture, Sight } from '../../src/move/sight';
import { looksPast } from '../../src/rides/sight';
import { HisSounds } from '../../src/audio/his-sounds';
import { Speaking } from '../../src/one/speaking';
import { surfaceWater } from '../../src/zone/city/now';
import { fightCues } from '../../src/audio/fight-cues';
import { Worn } from '../../src/faces/worn';
import * as THREE from 'three/webgpu';
import { MovesBody, movesOf, register } from '../../src/moves/page/body';
import { FoeBody, HeroBody, lookIn, roleOf } from '../../src/yard/bodies';
import { FAR_OFF, mayWait, MOST, MOST_PHONE, oneTooMany, STAND, STAND_PHONE, whoStands, worn } from '../../src/yard/spare';
import { between, Slowly } from '../../src/core/breath';
import { ends } from '../../src/draw/ends';
import { heroParts, partsOf, type Parts } from '../../src/yard/parts';
import { Contact } from '../../src/yard/contact';
import { SteelBlur } from '../../src/yard/effects';
import type { Hero } from '../../src/hero/hero';
import { SASH } from '../../src/hero/anim/stow';
import { seatedGrip, SWORD } from '../../src/hero/jian';
import { onTreads } from '../../src/hero/treads';
import { works } from '../../src/core/works';
import { offTheEdge } from './edge';
import { mayFall } from './rules';
import type { Screen, Scenery } from './stage';
import { Viewpoint } from './viewpoint';
import type { Drift, Extra, Game, Lens, Mark, PlaceParts, Playing, PlayedGame, Told } from './types';

/** a fall off the car is over so far under its roof (m): after not quite two seconds. Not in the duel, which puts him back by itself, alive: src/duel/beat.ts */
const UNDER = 16;
/** Only inspection runs opt into the flight control. Capture once, before travel clears the query. */
const DEV_FLIGHT = new URLSearchParams(globalThis.location?.search).get('dev') === '1';

const NONE: FightControls = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
/** he walks and looks, and hurts nobody */
const WALK = new Set(['attack', 'heavy', 'fire', 'aim', 'ultimate', 'sweep', 'rise', 'reversal', 'holster']);
const walks = (c: FightControls): FightControls => ({ get move() { return c.move; }, isHeld: (a) => !WALK.has(a) && c.isHeld(a), heldFor: (a) => (WALK.has(a) ? 0 : c.heldFor(a)), consume: (a, t) => !WALK.has(a) && c.consume(a, t) });

/** Ground that comes in round him as he goes, and is not all there from the start (src/zone/city) */
export interface Comes { place: Place; nav: Nav; /** is the ground there in yet? */ ready(p: Vec): boolean; /** before each tick. False: what he could touch in it is not in yet, and time stands still */ tick(hero: Carrier): boolean }

export interface Solid { readonly from: Physics; readonly which: readonly ReturnType<Physics['platform']>[] }
/** pictures from one pose to the next of a man so far off who neither strikes nor was struck: as he goes, and as he stands. (The crowd's do the same, crowd/view.ts) */ const SELDOM = { goes: 2, stands: 3 } as const;
export class OneGame implements PlayedGame {
  private readonly speech = new Speaking();
  private readonly viewpoint = new Viewpoint();
  get eyeLevel(): boolean { return this.viewpoint.inside; }
  private readonly inside = new Inside();
  talkPose?: Game['talkPose'];
  private readonly launcher = new THREE.Vector3();
  private readonly fold = { at: new THREE.Vector3(), left: 0, mouth: new THREE.Vector3(), exposed: 0 };
  private readonly hilt = new THREE.Vector3();
  private readonly holds = { L: new THREE.Vector3(), R: new THREE.Vector3(), lead: new THREE.Vector3() };
  readonly phys: Physics; readonly place: Place; readonly hero: Carrier; readonly fight: Fight; readonly cam: SpringCamera; readonly rides: Rides; readonly deck: Deck | null; readonly marks: Readonly<Record<string, Mark>>;
  readonly kit: Kit; readonly back: Back; readonly sounds: HisSounds; readonly ways: Ways | null; readonly him: Hero; zhen?: Hero; armed = true; readonly extras = new Set<Extra>(); moves: (() => void) | null = null; aboard: (() => boolean) | null = null;
  /** where he is drawn */ readonly feet: Vec;
  private readonly was: Vec; private readonly framing: Framing; private readonly fall: FallCam; private readonly sight: Sight; private readonly way: WayBack; private readonly body: HeroBody; private readonly walk: FightControls;
  private readonly foes = new Map<Foe, FoeBody>(); /** bodies of men who are gone, for the next of their kind. New ones at every try filled the page until it stood still: whatever lights a body keeps it */ private readonly spare: FoeBody[] = []; private readonly worn = new WeakMap<Foe, Parameters<Game['wears']>[1]>(); private readonly shown = new Set<Parameters<Game['wears']>[1]>();
  private readonly blur = new SteelBlur(); private readonly contact: Contact; /** what the bosses taught him, on his body */ private readonly taught: MovesBody; private readonly looked = { x: 0, y: 0 }; private hooks = new CarHooks();

  private constructor(readonly id: string, readonly screen: Screen, readonly view: Scenery, readonly parts: PlaceParts, phys: Physics, readonly drift: Drift, readonly input: Input, readonly told: Told, readonly start: Mark, made?: Parts, private readonly comes?: Comes) {
    this.phys = phys; this.marks = parts.marks; this.lowest = Math.min(...Object.values(parts.marks).map((m) => m.at.y)); const { ground } = parts, spawn = { ...start.at };
    this.place = comes?.place ?? new Place(phys, { solids: ground.solids, veils: parts.lens ?? [], anchors: ground.anchors ?? [], updrafts: ground.updrafts ?? [], labels: [], spawn });
    this.rides = new Rides(phys, ground.rides ?? []); const own = this.rides.get('roof') ?? null;
    this.hero = new Carrier(this.place, spawn, start.facing, ground.catches); this.hero.umbrella = false; this.cam = new SpringCamera(phys);
    this.deck = own ? new Deck(own, 0, CABLE_CAR.roof) : null; this.ways = own || comes ? null : new Ways(phys); this.ways?.look(parts.box);
    for (const [ride, h] of Object.entries(ground.hooks ?? {})) this.hooks.add(this.rides.get(ride), h);
    this.way = new WayBack(this.hero, this.rides.rides);
    let all: DeckFight | null = null;
    this.fight = new Fight({ place: this.place, hero: this.hero, level: told.level, seed: `one ${id}`, nav: (comes?.nav ?? this.deck ?? this.ways) as Nav, ready: comes && ((p) => comes.ready(p)), aboard: () => !!all?.aboard || !!this.aboard?.(), moved: () => { this.moves?.(); this.cam.ease(this.rides.tick(this.hero)); all?.moved(); this.hooks.moved(); this.way.tick(); } });
    this.way.fight = this.fight;
    // (whoever is after him from far off, or from another floor, holds no lift up: with one who cannot get to him it would never go)
    this.rides.pressed = () => { const { x, y, z } = this.hero.pos; return this.fight.foes.some((f) => f.alive && f.awake && Math.hypot(f.pos.x - x, f.pos.z - z) < 9 && Math.abs(f.pos.y - y) < 3); };
    if (this.deck) all = new DeckFight(this.fight, this.deck);
    this.hooks.give(this.hero); // (the fight has its own to give, and sets them first)
    const { fight } = this; this.hero.vital = { get hp() { return fight.fighter.hp; }, set hp(v: number) { fight.fighter.hp = v; }, get max() { return fight.fighter.maxHp; } } as Carrier['vital']; fight.fighter.drawn = 'melee';
    this.kit = new Kit(fight, true); this.framing = new Framing(this.cam, fight); this.fall = new FallCam(this.hero, this.cam); this.sight = new Sight(hookPicture()); this.back = new Back(this.hero, () => start); this.back.aboard = () => this.way.find(); this.back.fight = this.fight; feel(fight, this.cam);
    this.body = new HeroBody(fight, 'hero', made); this.him = this.body.body; /* (his feet on the treads of a stair: not in a fight, not on what moves, and not where a scene says how he stands) */ onTreads(this.him, phys, () => !this.deck && !this.him.lifted && !this.taught.quiet && !fight.fighting); register(); this.taught = new MovesBody(this.body, () => movesOf(this.fight.moves)); this.contact = new Contact(fight, view.flash); this.scene.add(this.him.group, this.sight.group, this.blur.mesh, this.contact.group); /* (what one sees through writes no slopes over the floor behind it, or that is shaded in specks) */ this.contact.clears(view.dark, this.blur.mesh); this.light.edge?.on(this.him.group);
    this.sounds = new HisSounds(this.hero, told.audio,
      id === 'city' ? (x, y, z) => surfaceWater({ x, y, z }, this.contact.deck) > 0 : undefined,
      () => {
        // Sample only when sounding a breath. His head may be well
        // ahead of the controller on a wall or down on the landing.
        const { bones, rig } = this.him, m = bones[rig.id.jaw].matrixWorld.elements, out = .076 * rig.m.hk;
        return { x: m[12] + out*m[8], y: m[13] + out*m[9], z: m[14] + out*m[10] };
      });
    this.sounds.onLanding = impacts(fight, input);
    this.sounds.onWeight = step => this.viewpoint.eyes.stepOn(step);
    this.body.st.breathing = this.viewpoint.eyes.breathing = this.sounds.breath;
    fightCues(fight, told.audio); this.walk = walks(input);
    this.born = new Set(phys.platforms.keys()); this.was = { ...spawn }; this.feet = { ...spawn }; this.cam.yaw = start.facing + Math.PI;
  }
  private readonly born: ReadonlySet<ReturnType<Physics['platform']>>;
  static async open(id: string, screen: Screen, parts: PlaceParts, drift: Drift, input: Input, told: Told, mark: string | Mark, /** its picture, if that is there already (kept.ts) */ built?: Scenery): Promise<OneGame> {
    const [phys, view, made] = await Promise.all([Physics.create(), built ?? screen.scene(id, parts, told.phone, drift), heroParts()]);
    const g = new OneGame(id, screen, view, parts, phys, drift, input, told, typeof mark === 'string' ? parts.marks[mark] : mark, made); g.spare.push(...((built?.bodies as FoeBody[] | undefined)?.splice(0) ?? [])); return OneGame.dressed(g);
  }
  /** a place whose ground comes in as he goes: it brings its own picture and its own ground */
  static async over(id: string, screen: Screen, view: Scenery, parts: PlaceParts, comes: Comes, drift: Drift, input: Input, told: Told, mark: string): Promise<OneGame> {
    return OneGame.dressed(new OneGame(id, screen, view, parts, comes.place.phys, drift, input, told, parts.marks[mark], await heroParts(), comes));
  }
  private static async dressed(game: OneGame): Promise<OneGame> {
    await Worn.on(game.him, 'ren-tao', { close: true, later: true, plays: true }).then((w) => { game.head = w; }).catch((e: unknown) => { console.warn('his finished head does not come:', e); }); return game;
  }
  /** The smith lends the 6:10 on the real city line, without attaching
   * any of this hero's mission, achievement or pay listeners to its fight.
   * Keep the original hero at the counter even if the page closes on the roof. */
  drill: Drill | null = null;
  async rehearsal(): Promise<{ game: OneGame; stop(): void }> {
    if (!this.comes || this.drill) throw Error('The line is unavailable');
    const mark = { at: { ...this.hero.pos }, facing: this.hero.facing };
    const game = await OneGame.dressed(new OneGame(this.id, this.screen, this.view, this.parts, this.phys, { ...this.drift }, this.input, this.told, mark, await heroParts(), this.comes));
    const visible = this.him.group.visible;
    this.him.group.visible = false;
    let over = false;
    return { game, stop: () => {
      if (over) return;
      over = true;
      for (const e of game.extras) e.stop();
      game.extras.clear();
      for (const foe of [...game.fight.foes]) game.fight.remove(foe);
      game.phys.removeBody(game.hero.cap.body);
      const people = [...game.foes.values(), ...game.spare].map(b => b.body.group);
      for (const part of [game.him.group, game.sight.group, game.blur.mesh, game.contact.group, ...people, ...[...game.shown].map(b => b.group)]) {
        part.removeFromParent(); ends(part);
      }
      this.him.group.visible = visible;
      this.light.film = false; this.cam.cut();
    } };
  }
  get scene(): Scenery['scene'] { return this.view.scene; }
  get camera(): Screen['camera'] { return this.screen.camera; }
  get light(): Scenery['light'] { return this.view.light; }
  movingDeck(deck: Deck | null): void {
    this.contact.deck = deck;
    this.contact.water = deck ? surfaceWater : undefined;
    this.sounds.onDeckStep = deck ? step => this.contact.step(step) : undefined;
  }
  private head: Worn | null = null;
  inRain(hat: THREE.Vector4, coat: THREE.Vector4) { return this.head?.inRain(hat, coat); }
  hat(whole: boolean): void { this.head?.hat(whole); }
  get line(): string | null { return this.told.line; }
  get saying(): string | null { return this.told.saying ?? null; }
  get hand(): FightControls { return this.input; }

  put(mark: string | Mark): void {
    const m = typeof mark === 'string' ? this.marks[mark] : mark; if (!m) throw new Error(`${this.id} has no place called ${String(mark)}`);
    if (this.hero.dead || this.fight.fighter.down) this.whole(m);
    this.hero.teleport(m.at, m.facing); this.back.placed(); Object.assign(this.was, this.hero.pos); Object.assign(this.feet, this.hero.pos); this.cam.yaw = m.facing + Math.PI; this.cam.pitch = -0.1; this.cam.cut(); this.fight.dens.breathes();
  }
  private whole(m: Mark): void { this.hero.revive(m.at, m.facing, this.fight.fighter.maxHp); this.fight.fighter.revive(); }
  /** before a beat begins again: nobody is here but him, and he is well */
  clean(): void { const at = { at: { ...this.hero.pos }, facing: this.hero.facing }; for (const f of [...this.fight.foes]) this.fight.remove(f); this.fight.revive(at.at); this.whole(at); }
  /** he is beaten, or fell to his death. (Off the car he is put back on to it, which is not losing) */
  get lost(): boolean { return this.fight.fighter.down && !this.hero.dead; }
  talk(id: string): Playing { return this.told.talk(id); }
  cue(name: string): void { this.told.cue(name); }
  said(scene: string, line?: string): boolean { return this.told.story.said(scene, line); }
  says(id: string): () => void { return this.told.says?.(id) ?? (() => undefined); }
  mark(name: string, option: string): boolean { return this.told.story.mark(name, option); }
  chose(name: string): string | null { return this.told.story.chose(name); }
  count(line: string): number | null { return this.told.story.count(line); }
  click(line: string, by?: number): number { return this.told.story.click(line, by); }
  enter(scene: string | null): void { this.told.story.enter(scene); }
  sound(id: string, at?: Vec): void { this.told.sound(id, at); }
  show(name: string, how: string): boolean { const { states } = this.parts; return !!states && states.show(name, how) !== false; }
  wears(foe: Foe, body: Parameters<Game['wears']>[1]): void { this.worn.set(foe, body); }

  /** So far under the roof he is gone (m): nobody watches him fall for eight seconds. And a fight on the roof does not find him on the platform behind
   *  the car or in its cabin: after seven seconds there he stands on the roof again, as far from the men as it goes */
  private falls(): void {
    const { deck, hero, fight } = this; if (hero.dead || this.comes) return; /* (ground that is not in yet is no abyss: there he falls until he lands) */ if (!deck) { if (offTheEdge(hero, this.lowest, this.parts.gone)) hero.die(hero.drop); return; } const y = deck.point(0, 0).y;
    if (!hero.grounded) { if (!hero.hook && hero.pos.y < y - UNDER) hero.die(hero.drop); return; }
    this.low = fight.fighting && hero.pos.y < y - 1 ? this.low + M.tick : 0; if (this.low < 7) return; this.low = 0;
    const men = fight.foes.filter((f) => f.alive), far = (z: number): number => { const p = deck.point(0, z); return Math.min(...men.map((f) => Math.hypot(f.pos.x - p.x, f.pos.z - p.z))); };
    const z = [-4.5, -2.5, 0, 2.5, 4.5].sort((a, b) => far(b) - far(a))[0], at = deck.point(0, z); at.y += 0.04; this.put({ at, facing: hero.facing });
  }
  private low = 0; /** the height of the lowest spot of the place */ private readonly lowest: number;
  /** the last picture was a film's, and not his own lens's. (A beat may have a lens and use it only at its end) */ filmed = false;
  /** may he go up now? Not in a mission's beat, with somebody on his back, on a ride or indoors */ mayFly(p: Playing | null, still: boolean): boolean { return DEV_FLIGHT && !!this.comes && (!p || !!p.roams) && !still && !this.hero.dead && !this.hero.people.length && !this.deck && !this.aboard?.() && !document.body.classList.contains('in-room'); }
  /** one tick; `p`: what is played now */
  tick(p: Playing | null, still: boolean): void {
    const { fight, input, hero, was } = this, hands = still ? 'none' : p?.hands ?? 'all'; Object.assign(was, hero.pos);
    if (input.consume('view') && hands !== 'none' && !this.filmed && !input.blocked && !hero.dead &&
      !fight.fighting && !fight.fighter.arc?.drawn) this.viewpoint.toggle();
    if (this.comes && !this.comes.tick(hero)) { fight.phys.step(); return; }
    /* (in the free city he flies whenever he likes, and nothing unseen holds him; a mission's beat has him on his feet) */ hero.roams = !!this.comes && (!p || !!p.roams); if (input.consume('fly') && this.mayFly(p, still)) hero.fly(); else if (hero.flies && !hero.roams) hero.fly(false);
    bowHands(this, input, hands, fight.fighter.arc?.signal?.()); fight.thumb = input.device === 'touch'; fight.shield = hands !== 'all' || hero.dead; // (a blow on a man who has fallen to his death would count as his defeat)
    fight.fighter.eyeLevel = this.eyeLevel && !this.filmed && !p?.duel && hands==='all';
    fight.tick(hands === 'none' ? NONE : hands === 'walk' ? this.walk : input, this.cam); bowMode(this, input); if (this.comes && !hero.dead) hero.within(N.worldSide);
    if (mayFall(still ? null : p, this.filmed)) this.falls();
    this.back.tick(M.tick / hero.pace);
    if (Math.hypot(hero.pos.x - was.x, hero.pos.y - was.y, hero.pos.z - was.z) > 3) Object.assign(was, hero.pos);
    this.parts.tick?.(M.tick); for (const e of [...this.extras]) e.tick?.(M.tick);
  }
  /** one picture, `k` of the way from the last tick to the next */
  draw(dt: number, k: number, p: Playing | null): void {
    const { hero, cam, feet, was, fight, framing, fall, camera: c } = this, world = fight.slowed(dt), gone = fight.frozen ? 0 : world;
    const free = p?.hands !== 'none';
    const finder = this.input.finder, power = finder?.power ?? 1;
    this.input.consumeLook(this.looked, free ? dt : 0); if (free) cam.turn(this.looked.x / power, this.looked.y / power);
    for (const a of ['x', 'y', 'z'] as const) feet[a] = was[a] + (hero.pos[a] - was[a]) * k;
    const duel = !!p?.duel, falling = !hero.grounded && hero.drop > 3; framing.duel = duel;
    const direct = this.viewpoint.begin(hero.st, free && !p?.film && !cam.placed && !hero.dead,
      duel || fight.fighting || !!fight.fighter.arc?.drawn, finder?.eyes);
    cam.gliding = hero.st === 'glide';
    const roof = this.deck && fight.fighting && !duel;
    if (fight.fighting && !falling && !fall.k) framing.update(dt, feet, c.aspect, roof ? p?.shot : undefined); else fall.update(dt, c.aspect);
    // (over an open roof it would look down on them from high up, and there the city behind them is what they stand out against)
    if (roof) cam.shot.tilt = Math.max(cam.shot.tilt, roofTilt(cam.pitch));
    // (a beat's own wish for the lens counts for this one picture: whoever sets the shot goes on from his own)
    const wish = p?.shot, set = wish && { ...cam.shot }; if (wish) { cam.shot.boom *= wish.boom ?? 1; cam.shot.tilt += wish.tilt ?? 0; cam.shot.rise += wish.rise ?? 0; if (wish.most) for (const [a, v] of Object.entries(wish.most) as ['boom' | 'tilt' | 'rise', number][]) cam.shot[a] = Math.min(cam.shot[a], v); }
    const follow = direct || fight.fighting || this.deck ? undefined : {
      facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z),
      onFoot: hero.grounded && hero.st === 'move' && p?.hands !== 'none'
    };
    const aiming = cam.aims;
    if (direct) cam.aims = true;
    cam.update(dt, duel ? framing.hangs(feet, dt) : feet, c.aspect, follow, fall.steers(this.input.move)); fall.over(); if (set) Object.assign(cam.shot, set);
    cam.aims = aiming;
    p?.draw?.(dt, k);
    const given = p?.lens?.(dt) ?? null; this.filmed = this.light.film = given !== null;
    if (this.viewpoint.inside && !finder && wish?.grip)
      this.viewpoint.followGrip(wish.grip,this.him.group.position,this.him.sockets.gripL.matrixWorld.elements);
    const lens: Lens = this.viewpoint.lens(bowLens(fight.fighter.arc, feet, cam, given),cam,feet,dt,hero.grounded,c.aspect,wish?.gaze);
    // (no post between the lens and him, or those he fights)
    { const { foe, also } = framing, by = fight.fighting ? foe?.pos : undefined; looksPast(dt, given === null && !this.viewpoint.inside, feet, by, by && also?.pos); }
    // (he and the car stand level in the rules; what sways is the picture, round the car's own length and breadth)
    const sway = this.parts.sways?.(dt), n = Math.sin(lens.look.yaw), m = Math.cos(lens.look.yaw), tilt = sway ? sway.pitch * m + sway.roll * n : 0, roll = sway ? sway.roll * m - sway.pitch * n : 0;
    c.position.set(lens.eye.x, lens.eye.y + (sway?.lift ?? 0), lens.eye.z); c.rotation.set(lens.look.pitch + tilt, lens.look.yaw, (lens.roll ?? 0) + roll, 'YXZ'); c.fov = finder ? finder.fov(lens.fov) : lens.fov; c.near = lens.near ?? 0.1; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    this.inside.restore();
    this.body.st.peering = this.viewpoint.inside ? this.viewpoint.eyes.bend : 0;
    this.body.st.armed = this.armed && this.hero.swordFree; this.him.lifted = this.rides.carrying !== null; const own = p?.body?.(gone); this.taught.quiet = !!own;
    if (own) this.him.update(gone, own);
    else {
      const { st } = this.body, feel = st.face;
      st.face = this.speech.face(this.scene, gone, feel ?? null, true);
      const lead = this.talkPose?.(this.speech.progress);
      st.lookAt = lead?.lookAt ?? null;
      st.gaze = lead?.gaze ?? null;
      if (lead?.face) st.face = { ...lead.face, ...st.face };
      this.body.draw(gone, feet, this.contact.deck ?? this.deck, k, this.viewpoint.bearing(hero.facing,fight.fighter.act));
      st.face = feel;
    }
    if (this.viewpoint.inside && finder) this.him.group.visible = false;
    else if (this.viewpoint.inside) this.inside.show(this.him, this.viewpoint.eyes.bend > .88);
    else this.him.group.visible = lens.hero !== false;
    this.bodies(world); for (const e of [...this.extras]) e.draw?.(world);
    const edge = this.body.edge(); this.blur.draw(gone, edge?.[0] ?? null, edge?.[1] ?? null); this.contact.update(world, edge);
    // (a man he could hook has no ring on him, until it is he whom the hook would take)
    const near = [...this.place.anchors.near(hero.eye, hero.hookReach + 9), ...hero.moreHooks(hero.eye)].filter((a) => a === hero.hook || !a.id.startsWith('foe-')); this.sight.group.visible = !finder && !fight.fighter.arc?.drawn && !given && !own && (p?.hands ?? 'all') === 'all';
    // Read the left forearm after the pose is solved, in the same interpolated world as the car.
    if (hero.zip || hero.st === 'vault') this.launcher.setFromMatrixPosition(this.him.sockets.hook.matrixWorld);
    this.sight.update(dt, hero, this.viewpoint.inside ? this.viewpoint.eyes : cam, c.aspect, this.launcher, near);
    const climb = hero.st === 'wallrun' || hero.st === 'hang' || hero.st === 'mantle';
    if (climb) {
      const { bones, rig, sockets } = this.him;
      this.holds.L.setFromMatrixPosition((hero.st === 'wallrun' ? bones[rig.id.toeL] : sockets.gripL).matrixWorld);
      this.holds.R.setFromMatrixPosition((hero.st === 'wallrun' ? bones[rig.id.toeR] : sockets.gripR).matrixWorld);
      if (hero.st === 'mantle') this.holds.lead.setFromMatrixPosition(bones[rig.id.toeR].matrixWorld);
    }
    const { umbrella, anim } = this.him;
    const folding = umbrella && anim.closing >= 0;
    if (folding) {
      this.fold.at.setFromMatrixPosition(umbrella.matrixWorld);
      this.fold.left = SASH.hooked - anim.closing;
      const { sword, sockets, body } = this.him;
      this.fold.mouth.setFromMatrixPosition(sockets.sheath.matrixWorld);
      this.fold.exposed = sword?.parent === sockets.gripR
        ? (this.hilt.setFromMatrixPosition(sword.matrixWorld).distanceTo(this.fold.mouth) + seatedGrip(body.s)) / (SWORD.blade * body.s)
        : 0;
    }
    this.sounds.update(dt, { eye: c.position, look: lens.look }, own || given ? null : this.him.anim.feet,
      hero.zip || hero.st === 'vault' ? this.launcher : undefined, climb ? this.holds : undefined, folding ? this.fold : undefined);
    this.parts.draw?.(dt, k, this); this.view.draw(dt);
  }
  /** While the place is still covered: the men who stand there already get their heads and faces from the workers, as those get who come later. Made in the middle of a picture, twelve of them kept the page still for 1.5 s */
  private early = true; private drawnEarly = 0; private readonly heads = new WeakMap<Foe, Parts | undefined>();
  private readonly asked = new WeakMap<Foe, Promise<void>>(); /** bodies of men far off, made in pieces: in one go each took a picture 25 to 33 ms */ private readonly slowly = new WeakMap<Foe, Slowly<FoeBody>>();
  /** (asked for in every picture until he has it: once is enough) */ private headed(f: Foe): Promise<void> { let is = this.asked.get(f); if (!is) this.asked.set(f, is = this.getsHead(f)); return is; }
  private async getsHead(f: Foe): Promise<void> {
    const parts = await partsOf(roleOf(f.kind.id, f.id, lookIn(f))).catch(() => undefined); if (!this.heads.has(f)) this.heads.set(f, parts); works();
    /* (whoever got one from the pool meanwhile, or has come near, needs none of this) */ if (!this.early && !this.foes.has(f) && this.fight.foes.includes(f)) { const s = new Slowly(FoeBody.making(f, 'npc', undefined, parts)); this.slowly.set(f, s); await s.soon(); works(); }
  }
  /** everybody who stands there has his head: from here on he can be drawn */
  async arrived(): Promise<void> { const bare = (): Foe[] => this.fight.foes.filter((f) => !this.worn.get(f) && !this.foes.has(f) && !this.heads.has(f)); for (let l = bare(); l.length; l = bare()) await Promise.all(l.map((f) => this.headed(f))); this.early = false; }
  private making: Promise<void> = Promise.resolve();
  /** Bodies for men who come later, by the name of their kind (foe.kind.id), made now: one after the other, their shaders between the pictures, each drawn once too small to be seen. So many lie ready then; those that do already count */
  readies(kinds: Readonly<Record<string, number>>): Promise<void> {
    const { spare, scene, camera } = this, at = new THREE.Vector3(), picture = (): Promise<void> => new Promise((r) => { if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => r()); else setTimeout(r); });
    for (const [id, n] of Object.entries(kinds)) for (let k = 0; k < n; k++) void partsOf(roleOf(id, k));
    return (this.making = this.making.catch(() => undefined).then(async () => {
      for (const [id, n] of Object.entries(kinds)) for (let k = 0; k < n; k++) {
        const have = (): number => spare.filter((x) => x.foe.kind.id === id && !lookIn(x.foe)).length; if (have() >= n) break; const parts = await partsOf(roleOf(id, k)); works(); await picture();
        const b = await between(FoeBody.making({ kind: { id }, id: k, gone: true, struck: null } as unknown as Foe, 'npc', undefined, parts)), { group } = b.body; this.light.edge?.on(group); await this.view.makes?.(group);
        group.scale.setScalar(0.001); group.position.copy(camera.getWorldDirection(at).multiplyScalar(4).add(camera.position)); scene.add(group); await picture(); await picture(); group.scale.setScalar(1); scene.remove(group); spare.push(b);
      }
    }));
  }
  waiting(): THREE.Object3D[] { return this.spare.map((b) => b.body.group); }
  private pose = 0; private readonly unposed = new WeakMap<Foe, number>();
  private bodies(world: number): void {
    const { fight, foes, spare, feet, scene, shown } = this, stand = whoStands(fight.foes, feet, this.told.phone ? STAND_PHONE : STAND), now = new Set(stand);
    // (whoever comes into sight far off stands there a moment later, once his head is painted beside the page, and one in each picture: a body made here stops it for 50 to 200 ms)
    let made = false; const off = (f: Foe): boolean => mayWait(f, feet, this.hero, (p) => fight.seesAt(p));
    /* s that he waits for since his last pose; null: not in this picture */ const { x: lx, z: lz } = this.camera.position, due = (f: Foe, dt: number): number | null => { const all = (this.unposed.get(f) ?? 0) + dt; if (!f.act && !f.struck && f.grounded && Math.hypot(f.pos.x - lx, f.pos.z - lz) > FAR_OFF && (this.pose + f.id) % (Math.hypot(f.vel.x, f.vel.z) > 0.2 ? SELDOM.goes : SELDOM.stands)) { this.unposed.set(f, all); return null; } if (all > dt) this.unposed.delete(f); return all; }; this.pose++;
    if (this.early && ++this.drawnEarly > 200) this.early = false; /* (nobody covered this place: then he is made at once, as in a fight) */
    for (const f of stand) {
      const own = this.worn.get(f), dt = fight.holds(f) ? 0 : world;
      if (own) { const is = shown.has(own); if (!is) { shown.add(own); scene.add(own.group); this.light.edge?.on(own.group); } const since = is ? due(f, dt) : dt; if (since !== null) own.draw(since, feet); continue; }
      let b = foes.get(f); const is = !!b; if (!b) { const s = this.slowly.get(f), i = s?.is ? -1 : spare.findIndex((x) => x.foe.kind.id === f.kind.id && lookIn(x.foe) === lookIn(f)); if (i >= 0) b = spare.splice(i, 1)[0].takes(f); else if (!this.heads.has(f) && (this.early || off(f))) { void this.headed(f); continue; } else if ((made || (s && !s.is)) && off(f)) continue; else { made = true; b = s?.now() ?? new FoeBody(f, 'npc', undefined, this.heads.get(f)); this.light.edge?.on(b.body.group); } foes.set(f, b); worn(b); scene.add(b.body.group); } const since = is ? due(f, dt) : dt; if (since !== null) b.draw(since, feet, fight.fighter.act?.move.id ?? '');
    }
    for (const [f, b] of foes) if (!now.has(f)) { scene.remove(b.body.group); foes.delete(f); spare.push(b); }
    /* (one in each picture, so that ten who go at once don't stop it) */ const gone = oneTooMany(spare, this.told.phone ? MOST_PHONE : MOST); if (gone) ends(gone.body.group);
    for (const own of shown) if (![...now].some((f) => this.worn.get(f) === own)) { scene.remove(own.group); shown.delete(own); }
  }
  /** its ground comes in as he goes */ get comesIn(): boolean { return !!this.comes; }
  stop(): void { for (const e of this.extras) e.stop(); this.extras.clear(); this.view.stop(); }
  /** who and what stands here now belongs to the place, and stays with it (kept.ts). Asked once, before he sees it */
  settles(): void { this.view.settles?.([this.him.group, this.sight.group, this.blur.mesh, this.contact.group, ...[...this.foes.values()].map((b) => b.body.group)]); this.people = new Set(this.extras); this.calm = this.armed; this.solid = [...this.phys.platforms.keys()].filter((b) => !this.born.has(b)); }
  private people = new Set<Extra>(); private calm = true; /** doors and cupboards the place was furnished with. What it is built of, every game makes for itself */ private solid: Solid['which'] = [];
  /** he leaves, and the place stays for his next visit, with its people and the bodies of everybody he could fight here. Who came to him alone goes */
  rests(): { people: Extra[]; armed: boolean; solid: Solid } {
    const people = [...this.people].filter((e) => this.extras.has(e)); for (const e of this.extras) if (!this.people.has(e)) e.stop(); this.extras.clear();
    (this.view.bodies as FoeBody[] | undefined)?.push(...this.spare.splice(0), ...this.foes.values()); this.foes.clear(); this.view.rests?.(); return { people, armed: this.calm, solid: { from: this.phys, which: this.solid } };
  }
  /** and he is back: they stand there already */
  finds({ people, armed, solid }: { people: readonly Extra[]; armed: boolean; solid: Solid }): void { this.phys.carries(solid.from, solid.which); for (const e of people) this.extras.add(e); this.armed = armed; this.settles(); }
}
