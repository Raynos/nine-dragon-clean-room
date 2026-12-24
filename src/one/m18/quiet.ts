// Mission 18, fight four: outside the sixth door on floor forty, both of them trying not to wake anybody (rules: src/duel/zhen.ts, WAYS.softly, bottles, edge).
//
//   she never cuts towards a door: with one close behind him he gets short, careful blows, and never the long thrust
//   something heavy on the rail booms, and both of them stand still for a second and listen
//   softly   with the flat. She drives him along the landing, away from the door
//   bottles  one goes over: she catches it on the flat and sets it down, and his button does nothing. A second one rolls for the rail, on his side
//   edge     she stops hiding how tired the arm is. At her last quarter the knot slips, and four fingers come out of the sash
//   tassel   her sword falls, point first; he has one press
import * as THREE from 'three/webgpu';
import { breathes } from '../../duel/breathes';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { angDiff, clamp, lerp } from '../../core/rng';
import { OneOnOne } from '../../duel/one';
import type { DuelEvent, OneHand } from '../../duel/zhen';
import type { HeroState } from '../../hero/state';
import { M } from '../../metrics';
import type { Todo } from '../../mmo/page';
import { Moves } from '../../moves/moves';
import { once } from '../m2/talks';
import { shot } from '../standing';
import { bodyOf, Hers, rests, swordLike } from './her';
import { bottleThing } from './small';
import { along, landing } from './landings';
import { at, degOf, DOOR, doorAt, facing, RAD, RING, rOf, up } from './where';

export const QUIET = {
  /** all twelve lessons work on her; these are the ones that end in a blow */ knows: ['stop', 'listen', 'slide', 'wrap', 'false-cut', 'break', 'change', 'drop', 'draw'],
  /** she stands so many degrees before the sixth door as it begins, and he so many before her */ she: doorAt(DOOR.sixth) - 3.5, he: 8.5,
  /** a heavy blow this near the rail booms (m), and they listen so long (s) */ rail: 1.15, listens: 1,
  /** his back is to a door: so near the wall (m), and so near the door's middle (m) */ wall: 1.1, door: 0.95,
  /** the first bottle: s into the second part; how long it takes her. The second: after so many cuts, or so many s; s that it rolls; so near he can catch it (m) */ first: 1.2, sets: 2.2, cuts: 1, waits: 16, rolls: 2.1, near: 1.7,
  /** her side is open so long after the second bottle: he caught it, or she did (s) */ thanks: 1.9, else: 1.1,
  /** the knot slips: so long she looks down (s) */ slips: 2,
  /** after a cut she gives ground along the landing, away from him: so many metres, and she stands there so long (s) */ ground: 5.5, stands: 2.6,
  /** her sword: s that it falls, and until his press counts; and the picture after it (s) */ falls: 0.95, lies: 2.4,
} as const;
export type QuietPart = 'softly' | 'bottles' | 'edge';

/** Is a door close behind him, seen from her? */
export function doorBehind(him: Vec, her: Vec): boolean {
  const deg = degOf(him); if (RING.wall - rOf(him) > QUIET.wall) return false; const n = Math.round((deg - DOOR.first) / DOOR.step), off = Math.abs(deg - DOOR.first - n * DOOR.step) * RAD * RING.wall; if (n < 0 || n >= DOOR.many || off > QUIET.door) return false;
  return Math.abs(angDiff(Math.atan2(him.x - her.x, him.z - her.z), facing(deg, 'doors'))) < 1.25;
}
/** m along the landing until it ends, either way. The rail and the wall hold him: they are no edge */
const spare = (p: Vec): number => { const d = degOf(p); return Math.min(d - RING.from, RING.to - d) * RAD * RING.mid - 0.8; };
/** how he got through last in the first part: she goes into the second one knowing it */
let last: 'dash' | 'sweep' | 'thrust' | null = null;
/** where they stand as one part ends and the next begins */
const stood = new WeakMap<Game, { her: Vec; facing: number }>();
/** the bottles of these two minutes, made with the place */
export const milk = once((game: Game) => { const all = [bottleThing(), bottleThing()]; for (const b of all) { b.visible = false; game.scene.add(b); } return all; });

const duel = (part: QuietPart): Beat => ({ game, fresh, tries }) => {
  if (part !== 'softly') breathes({ game, fresh, tries });
  const { fight, scene, hero } = game, from = part === 'softly' || fresh || tries ? null : stood.get(game) ?? null; game.light.reset(); landing(game); if (!from) game.put({ at: along(QUIET.she - QUIET.he), facing: facing(QUIET.she - QUIET.he, 'on') });
  const was = fight.moves, moves = (fight.moves = new Moves(fight, { does: (id) => (QUIET.knows as readonly string[]).includes(id) })), floor = new THREE.Group(), starts = from ?? { her: along(QUIET.she), facing: facing(QUIET.she, 'back') }; scene.add(floor);
  let gives = 0, over = 0, t = 0, listens = 0, booms = 0, slips = -1, bottle: { n: 0 | 1; t: number; from: Vec; to: Vec; got: 'he' | 'she' | null; done: number } | null = null, rolled = 0, cuts = 0; const [one1, one2] = milk(game);
  const hears = (e: DuelEvent | { type: 'opens' }): void => {
    if (e.type === 'lifts') game.sound('duel_point', one.foe.chest); else if (e.type === 'cut') { cuts++; if (part === 'softly') last = e.by; game.sound('jian_hit', one.foe.chest); if (e.left > 0) gives = 0.35; if (part === 'edge' && e.left === 1) { slips = 0; her.listens(QUIET.slips); game.sound('rustle', one.foe.chest); } } else if (e.type === 'rolls') game.sound('duel_roll', one.foe.chest);
  };
  const one: OneOnOne = new OneOnOne(fight, part, { start: () => ({ at: { ...starts.her }, facing: starts.facing }), floor, y: up(), ...(game.ways ? { nav: game.ways } : {}), spare, edge: (him, she) => { const d = degOf(him), way = Math.sign(d - degOf(she)) || -1; return facing(d, way > 0 ? 'on' : 'back'); } }, hears, game.him, bodyOf(game)), her: OneHand = one.her;
  if (part === 'softly') last = null; else if (part === 'bottles' && last) her.remembers(last);
  her.careful = () => doorBehind(hero.pos, one.foe.pos); /* the landing has no room to walk round him */ her.walks = () => {}; game.wears(one.foe, { group: new THREE.Group(), draw: () => { /* `one` draws her */ } }); scene.add(one.group); if (one.body.body) one.body.body.group.visible = true;
  let gone = false; moves.on((e) => { if (e.type === 'did' && e.id === 'change') her.changed(); });
  /** something heavy at the rail */
  fight.on((e) => { if (gone || e.type !== 'swing' || !e.heavy || listens > 0 || rOf(hero.pos) - RING.rail > QUIET.rail || one.over) return; booms++; listens = QUIET.listens; her.listens(QUIET.listens); game.sound('boss_slam', at(degOf(hero.pos), RING.rail, 1)); });
  const rolls = (dt: number): void => {
    const b = bottle!, thing = b.n ? one2! : one1!, p = one.foe.pos; b.t += dt; thing.visible = true;
    if (b.n === 0) { // it goes over, she has it on the flat before it touches the stone, and sets it down
      const k = clamp(b.t / 0.55, 0, 1), s = clamp((b.t - 0.9) / 0.9, 0, 1); thing.position.set(lerp(b.from.x, b.to.x, k), up(b.t < 0.55 ? 0.03 : lerp(0.34, 0.02, s) * (b.t < 0.8 ? clamp((b.t - 0.55) / 0.25, 0, 1) : 1)), lerp(b.from.z, b.to.z, k)); thing.rotation.set(0, facing(degOf(b.from), 'well'), (1 - s) * (b.t < 0.55 ? 1.45 : 1.45 * (1 - clamp((b.t - 0.55) / 0.5, 0, 1)))); if (b.t - dt < 0.55 && b.t >= 0.55) game.sound('duel_touch', b.to); if (b.t >= QUIET.sets) bottle = null; return;
    }
    if (b.got) { b.done += dt; const k = clamp(b.done / 0.5, 0, 1); if (b.got === 'he') { const { gripL } = game.him.sockets ?? {}; if (gripL && k < 1) { gripL.updateWorldMatrix(true, false); thing.position.setFromMatrixPosition(gripL.matrixWorld); } else thing.position.set(b.to.x, up(0.02), b.to.z); } else thing.position.lerp(new THREE.Vector3(b.to.x, up(0.02), b.to.z), k); thing.rotation.set(0, 0, 0); if (b.done > 0.9) bottle = null; return; }
    const k = clamp(b.t / QUIET.rolls, 0, 1); thing.position.set(lerp(b.from.x, b.to.x, k), up(0.035), lerp(b.from.z, b.to.z, k)); thing.rotation.set(0, facing(degOf(b.from), 'on'), Math.PI / 2); thing.rotateY(b.t * 9);
    if (hero.grounded && Math.hypot(hero.pos.x - thing.position.x, hero.pos.z - thing.position.z) < QUIET.near && game.hand.consume('interact')) { b.got = 'he'; game.sound('pickup', hero.pos); her.guard.opened(QUIET.thanks); her.gives(p, QUIET.thanks); } else if (k >= 1) { b.got = 'she'; game.sound('duel_touch', b.to); her.guard.opened(QUIET.else); her.gives(p, QUIET.else); }
  };
  const playing: Playing & { readonly todo: Todo | null; one: OneOnOne; readonly booms: number; readonly bottle: { n: 0 | 1; got: 'he' | 'she' | null } | null } = {
    one, get booms() { return booms; }, get bottle() { return bottle; }, duel: true, get hands() { return bottle?.n === 0 || slips >= 0 && slips < QUIET.slips ? 'none' as const : 'all' as const; }, skip() { /* there is nothing to skip in it */ },
    // (the oldest goal in the game, for as long as four fingers are out: it blinks, and stops)
    get todo() { return slips >= 0 && slips < QUIET.slips && Math.floor(slips * 4) % 2 === 0 ? { text: 'Make her use both hands' } : null; },
    get prompt() { return bottle?.n === 1 && !bottle.got ? { text: 'Catch it', press: 'interact' as const } : null; },
    draw(dt, between) { one.draw(dt, between); },
    tick(dt) {
      t += dt; one.tick(); if (listens > 0) { listens -= dt; hero.rooted = listens > 0; } if (slips >= 0) slips += dt;
      if (gives > 0 && (gives -= dt) <= 0 && !one.over && slips < 0) { const p = degOf(one.foe.pos), h = degOf(hero.pos), step = QUIET.ground / RING.mid / RAD, way = Math.sign(p - h) || 1, free = (w: number): number => clamp(p + w * step, RING.from + 5, RING.to - 5), to = Math.abs(free(way) - p) > step * 0.6 ? free(way) : free(-way); her.gives(at(to, RING.mid), QUIET.stands); }
      if (part === 'bottles' && !bottle && !one.over && !one.foe.act) {
        const p = one.foe.pos, d = degOf(p);
        if (rolled === 0 && t > QUIET.first) { rolled = 1; her.listens(QUIET.sets); bottle = { n: 0, t: 0, from: at(d + 1.2, RING.wall - 0.25), to: at(d - 1.2, RING.wall - 0.8), got: null, done: 0 }; }
        // (on his side, and not under his feet)
        else if (rolled === 1 && t > QUIET.first + QUIET.sets && (cuts >= QUIET.cuts || t > QUIET.waits) && !fight.fighter.floored) { rolled = 2; const h = degOf(hero.pos), way = Math.sign(h - d) || -1, to = clamp(h + way * 2.6, RING.from + 2, RING.to - 2); her.listens(QUIET.rolls + 0.4); bottle = { n: 1, t: 0, from: at(to, RING.wall - 0.3), to: at(to + way * 0.8, RING.rail + 0.2), got: null, done: 0 }; }
      }
      if (bottle) rolls(dt); if (fight.fighter.down || !fight.fighter.alive) return 'lost'; if (!one.over) return 'on'; over += dt; return over > 0.8 ? 'done' : 'on';
    },
    stop() { hero.rooted = false; stood.set(game, { her: { ...one.foe.pos }, facing: one.foe.facing }); gone = true; one.end(); if (one.foe && !one.foe.gone) fight.remove(one.foe); scene.remove(floor); fight.moves = was; for (const b of [one1!, one2!]) if (part !== 'bottles') b.visible = false; rests(game); },
  };
  return playing;
};
export const softly = duel('softly'), bottles = duel('bottles'), edge = duel('edge');

/** Her sword is out of her hand. He catches it by the tassel, a finger off the floor, or her boot is under it */
export const tassel: Beat = ({ game, fresh, tries }) => {
  const from = fresh || tries ? null : stood.get(game) ?? null; if (!from) game.put({ at: along(QUIET.she - 2.6), facing: facing(QUIET.she - 2.6, 'on') }); const { hero } = game, she = from?.her ?? along(QUIET.she), her = new Hers(game, she, Math.atan2(hero.pos.x - she.x, hero.pos.z - she.z)); her.looks = () => hero.pos; her.bare = true;
  const sword = swordOf(game), mid = { x: (she.x + hero.pos.x) / 2, z: (she.z + hero.pos.z) / 2 }, d = Math.hypot(hero.pos.x - she.x, hero.pos.z - she.z) || 1; let t = 0, by: 'he' | 'she' | null = null, down = 0, left = false; sword.visible = true; hero.rooted = true; game.sound('duel_roll', she);
  // (how far its point is under its middle: it must stop a finger over the floor and not go through it; and its flat is turned to the lens)
  const tip = -((sword.userData.low as number | undefined) ?? -0.75), flat = facing(degOf(mid), 'doors') + Math.PI / 2; sword.rotation.set(0, flat, 0);
  const playing: Playing & { readonly by: 'he' | 'she' | null } = {
    get by() { return by; }, hands: 'walk', get prompt() { return by ? null : { text: 'Catch it', press: 'interact' as const }; }, skip() { by ??= 'she'; left = true; },
    // (from inside the rail, or its bars stand across the one thing one has to see; low, and so near that the sword falls through the whole picture)
    lens(): Lens { const k = clamp(t / 2.4, 0, 1), from = at(degOf(mid), RING.rail + 0.17, 0.8 - 0.25 * k); return shot(from, { x: mid.x, y: up(0.82 - 0.26 * k), z: mid.z }, 66, game.camera.aspect); },
    body(): HeroState | null { if (!by) return null; const k = Math.min(1, down / 0.4); return { pos: { ...hero.pos, y: hero.pos.y - M.bodySkin }, facing: hero.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', /* (his own is put away: that hand catches hers) */ armed: by !== 'he', action: null, clip: null, blow: null, ...(by === 'he' ? { contact: { weight: k, right: { x: sword.position.x, y: sword.position.y + 0.1, z: sword.position.z, curl: 1 }, lean: 0.4 * k } } : {}) } as HeroState; },
    tick(dt) {
      t += dt; const k = clamp(t / QUIET.falls, 0, 1), y = up(tip + 0.025 + 0.8 * (1 - k * k)); if (!by) { sword.position.set(mid.x, y, mid.z); if (game.hand.consume('interact')) by = 'he'; else if (k >= 1) by = 'she'; if (by) game.sound('duel_touch', sword.position); }
      else { down += dt; const u = clamp((down - 0.5) / 0.8, 0, 1); sword.position.y = up() + lerp(tip + 0.025, 0.03, u * u * (3 - 2 * u)); /* (over along the landing, and onto its flat) */ sword.rotation.set(0, flat, 0); sword.rotateX(u * Math.PI / 2); sword.rotateY(u * Math.PI / 2); } return left || down > QUIET.lies ? 'done' : 'on';
    }, stop() { hero.rooted = false; her.stop(); lays(game); },
  };
  return playing;
};
/** her sword when nobody holds it: blade down from its middle, the tassel up */
export const swordOf = once((game: Game) => { const own = bodyOf(game)?.sword, g = new THREE.Group(); if (own) { const c = swordLike(own); c.position.set(0, 0.2, 0); c.rotation.set(Math.PI, 0, 0); g.add(c); g.updateMatrixWorld(true); g.userData.low = new THREE.Box3().setFromObject(g).min.y; } g.visible = false; g.name = 'her sword, on its own'; game.scene.add(g); return g; });
/** and where it lies from then on: outside the sixth door, along the wall */
export function lays(game: Game): void { const s = swordOf(game), p = at(doorAt(DOOR.sixth) - 3.2, RING.wall - 0.75, 0.03); s.visible = true; s.position.set(p.x, p.y, p.z); s.rotation.set(0, facing(doorAt(DOOR.sixth) - 3.2, 'on') + Math.PI / 2, 0); s.rotateX(Math.PI / 2); }
