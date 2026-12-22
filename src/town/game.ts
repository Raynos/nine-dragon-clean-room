// What the street needs from the game, and the quests' own people as the street's view draws them. The game gives itself
// and nothing more; only what is read here is asked for, so neither has to know the other.
import { SQUARE_Y } from '../ground/atlas';
import { onStall, STALLS } from '../places/stack/counters';
import { line } from '../audio/voices/lines';
import type { Teller } from '../audio/voices/teller';
import type { Vec } from '../core/hook';
import { InSight } from '../core/levels';
import type { FacePose } from '../hero/anim/face';
import { bookFace } from './shan';
import type { Words } from '../quests/words';
import type { HeroActionName } from '../hero/state';
import type { Ball } from './crowd';
import type { Job } from './jobs';
import type { LocalEvents } from './neighbours';
import type { TownNow } from './town';
import type { Figure } from './view';

/** the part of game/game.ts that the street reads */
export interface Story {
  save?: LocalEvents;
  chapter?: { shoes?: { readonly cleared?: boolean; readonly people: readonly Passer[] }; station?: { readonly passenger: { at: Vec; caught: boolean } | null }; blackout?: { readonly people: readonly Passer[] }; escape?: { readonly people: readonly Passer[] }; contracts?: { readonly escort: Passer | null }; staged: ReadonlyMap<string, import('../scene/score').ActorPose & { talk: number }> } | null;
  riding?: unknown;
  fight: { foes: readonly { alive: boolean; awake: boolean; pos: Vec }[]; phys?: Parameters<InSight['ask']>[3] };
  /** people of something that happens on the way (game/moments.ts) */
  moments?: { people: readonly Passer[]; /** ground of theirs that the street keeps out of */ rings?: readonly Ball[] };
  folk: { bodies: readonly { person: { id: string }; pos: Vec; facing: number; walking: boolean }[] };
  log: { flag?(key:string):boolean; isDone(quest: string): boolean; tracked(): { step: { goal: { do: string } } } | null };
  target(): { at: Vec } | null;
  /** somebody in the story speaks, or a choice is open */
  speaking?: boolean;
  shop?: { who: string | null } | null;
  /** the talk on the screen: with whom, and whose line it is now */
  box?: { who: string | null; now: { who: string; id?: Words['id'] } | null; age?: number; choices?: readonly unknown[] | null } | null;
}
/** somebody in a moment on the way */
export interface Passer { person: { id: string }; pos: Vec; facing: number; walking: boolean; pace?: number; holds?: boolean; /** the pose of what carries them */ on?: (Vec & { yaw: number }) | null; look?: Vec | null; job?: Job; /** one of a crowd */ plain?: boolean; sex?: number; age?: number }
// Apprentices mind the display while the owner can still give quests on
// the street. They never replace a talking body or borrow its voice.
const CLERKS: Passer[] = STALLS.map(s=>({
  person:{id:s.id+'-apprentice'}, pos:onStall(s,-.54,-s.apron), facing:s.yaw,
  sex:s.sex, age:s.age, plain:true, walking:false, job:'sell',
}));
// On the broadcast branch the tenants come to check their numbers. Leave
// the middle of the aisle open for a player bringing an escort home.
const READERS:Passer[]=[
  [-50.51,-38.829,51,1],[-49.616,-38.951,29,0],[-48.319,-36.66,68,0],
  [-47.457,-36.031,43,1],[-47.359,-38.766,22,1],
].map(([x,z,age,sex],i)=>({
  person:{id:'covered-road-reader-'+i},pos:{x,y:SQUARE_Y,z},age,sex,
  facing:Math.atan2(-51.19-x,-37.65-z),job:i===0?'point':i===3?'parcel':'watch',
  walking:false,plain:true,look:{x:-51.19,y:SQUARE_Y+1.64,z:-37.65},
}));
/** the part of actors/mover.ts */
export interface Walker { pos: Vec; vel: Vec; grounded: boolean }
/** room round a quest person, round the place the quest points at, and round a scene's stage (m) */
const PERSON = 1.7, GOAL = 2.2, SCENE = 8;

/** Who they are, where the street may not choose: 0 man to 1 woman, years, and the height of a child. quests/lines.ts says how they sound */
const WHO: Readonly<Record<string, { sex: number; age: number; height?: number }>> = {
  shan: { sex: 0, age: 27, height: 1.76 }, qiao: { sex: 0, age: 52, height: 1.72 }, mei: { sex: 1, age: 42, height: 1.61 },
  ling: { sex: 1, age: 19, height: 1.58 },
  pole: { sex: 0, age: 45, height: 2.05 }, hawk: { sex: 0, age: 35 }, mask: { sex: 0, age: 39 },
  visor: { sex: 0, age: 29, height: 1.82 },
  guard: { sex: 0, age: 31 }, diver: { sex: 1, age: 34 }, tenant: { sex: 1, age: 65 }, boy: { sex: 0, age: 9, height: 1.16 },
  seven: { sex: 1, age: 64 }, pang: { sex: 0, age: 55 }, yee: { sex: 0, age: 74 }, ho: { sex: 0, age: 54 }, chow: { sex: 0, age: 45 }, ma: { sex: 1, age: 55 },
  porter: { sex: 0, age: 63 }, onlooker: { sex: 1, age: 56 },
  lau: { sex: 0, age: 78 }, mrs: { sex: 1, age: 74 }, ping: { sex: 1, age: 33 }, guo: { sex: 0, age: 64 }, fei: { sex: 0, age: 65 }, bo: { sex: 0, age: 56 }, jun: { sex: 0, age: 48 },
  fong: { sex: 1, age: 43 }, tam: { sex: 0, age: 44 }, lan: { sex: 1, age: 34 }, dou: { sex: 0, age: 16, height: 1.12 },
};
/** The people who first appear in a shot have no everyday standing mark.
 * Reserve their bodies while the player travels there, without placing a
 * second person on the street. */
export function witnesses(keys: readonly string[], pos: Vec): Figure[] {
  return keys.map(key => ({ key, pos, facing:0, pace:0, ...WHO[key] }));
}
/** how tall they are, where it is said (m) */
export const tallOf = (id: string, chapter = false): number | undefined =>
  !chapter && id === 'ling' ? undefined : WHO[id]?.height;
/** the scenes draw these two themselves (game/scenes.ts) */
const SCENES: ReadonlySet<string> = new Set(['yeung', 'ling']);
/** m/s they walk at (game/folk.ts), and how near the hero is looked at (m) */
const WALK = 3.6, EYES = 9;
/** a quest's person gets down when a foe is so near, and up again when none is within this (m) */
const DOWN = 9, UP = 14, down = new Set<string>();
/** what the hands do while they talk, one after the other, about every so many seconds */
/** something overhead is stared at from this far off (m, on the ground) */
const STARES = 160;
const starers = new InSight();
const HANDS: readonly HeroActionName[] = ['nod', 'shrug', 'tilt', 'beckon', 'shift', 'lean'], HAND = 1.9;

/** the street's side of a tick: `town.tick(street(game, hero))`, after the game's own */
export function street(g: Story, hero: Walker, scene: Ball | null = null): TownNow {
  const h = hero.pos, near = (p: Vec): boolean => Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z) < 80, keep: Ball[] = [];
  for (const b of g.folk.bodies) if (near(b.pos)) keep.push({ ...b.pos, r: PERSON });
  for (const b of g.chapter?.escape?.people ?? []) if (near(b.pos)) keep.push({ ...b.pos, r: PERSON });
  for (const b of g.chapter?.blackout?.people ?? []) if (near(b.pos)) keep.push({ ...b.pos, r: PERSON });
  const escort = g.chapter?.contracts?.escort;
  if (escort && near(escort.pos)) keep.push({ ...escort.pos, r: PERSON });
  const at = g.target()?.at;
  if (at && near(at)) keep.push({ ...at, r: g.log.tracked()?.step.goal.do === 'scene' ? SCENE : GOAL });
  if (scene) keep.push(scene);
  if (g.moments?.rings) keep.push(...g.moments.rings);
  return {
    hero: h, vel: hero.vel, grounded: hero.grounded || !!g.riding, keep,
    danger: g.fight.foes.filter((f) => f.alive && f.awake).map((f) => ({ ...f.pos, r: 1 })),
    events: g.chapter ? g.save : undefined, hush: !!g.speaking, done: (q) => g.log.isDone(q),
  };
}

/**
 * The quests' people to draw: `town.draw(dt, eye, cast(game, hero, teller, late))`. Who speaks moves their mouth and hands,
 * and looks at the hero, as the others near do. Whoever the hero is in talk with listens while the line is not theirs: the
 * body nods and does something with its arms (hero/anim/animator.ts, converse). `sight`: something overhead that has stopped
 * everybody (the lift, as it sticks): whoever stands within sight of it turns to it and stares.
 */
export function cast(g: Story, hero: Pick<Walker, 'pos'>, teller: Pick<Teller, 'now' | 'mouth'>, late = 0, sight: Vec | null = null): Figure[] {
  const { now } = teller, says = now && line(now.id).who, h = hero.pos, out: Figure[] = [], box = g.box, said = box?.now?.who ?? null;
  const escort = g.chapter?.contracts?.escort;
  if (!sight) starers.clear();
  // The pursuit uses Ma's existing body. Replace her old standing mark
  // while she is in the escape, so one skeleton is never drawn twice.
  const escaping = g.chapter?.escape?.people ?? [];
  const ma = escaping.some(p => p.person.id === 'ma'), yee = g.chapter?.shoes?.cleared;
  const folk = ma || yee ? g.folk.bodies.filter(p => !(ma && p.person.id === 'ma' || yee && p.person.id === 'yee')) : g.folk.bodies;
  const all: Passer[] = [...folk, ...escaping, ...(g.moments?.people ?? []), ...(escort ? [escort] : []), ...(g.chapter?.blackout?.people ?? []), ...(g.chapter?.shoes?.people ?? [])];
  if (g.chapter) for (const helper of CLERKS) {
    const p = helper.pos;
    if (Math.abs(p.y-h.y)<25 && (p.x-h.x)**2+(p.z-h.z)**2 < 48**2) all.push(helper);
  }
  if (g.chapter && Math.abs(h.y-SQUARE_Y)<19 && (h.x+50)**2+(h.z+37)**2<45**2 && g.log.flag?.('broadcast')) {
    all.push(...READERS);
  }
  const passenger = g.chapter?.station?.passenger;
  if (passenger && !all.some((p) => p.person.id === 'tenant') && !g.chapter?.staged.has('tenant')) {
    all.push({ person: { id: 'tenant' }, pos: passenger.at, facing: Math.PI, walking: false, job: passenger.caught ? 'duck' : undefined });
  }
  // A witness may appear for a single ride without a permanent street post.
  if (g.chapter) for (const [id, a] of g.chapter.staged) {
    if (id !== 'courier' && !id.startsWith('pa-') && !all.some((f) => f.person.id === id)) all.push({ person: { id }, pos: a.pos, facing: a.facing, walking: false });
  }
  for (const { person: { id }, pos, facing, walking, pace, holds, on, look, job, plain, sex, age } of all) {
    if (SCENES.has(id) && (!g.chapter || id === 'yeung')) continue;
    const a = g.chapter?.staged.get(id);
    if (a) {
      out.push({ key: id, acted: true, on: a.on, freeHands: id === 'seven', pos: a.pos, facing: a.facing, pace: Math.hypot(a.vel.x, a.vel.z),
        look: a.lookAt, gaze: a.gaze, face: a.face, talk: a.talk, action: a.action as Figure['action'],
        seat: a.seat, job: a.seat ? 'sit' : a.low ? 'duck' : null, down: a.down, contact: a.contact, ...WHO[id] });
      continue;
    }
    const f: Figure = { key: id, pos, facing, pace: walking ? pace ?? WALK : 0, ...WHO[id] };
    if (g.chapter && id === 'seven') f.freeHands = true;
    if (plain || id.startsWith('feeder-')) Object.assign(f, { plain, sex, age });
    if (on) f.on = on;
    if (job) f.job = job;
    if (holds) f.job = 'parcel';
    if (look) f.look = look;
    if (!plain && Math.hypot(pos.x - h.x, pos.y - h.y, pos.z - h.z) < EYES) f.look = { x: h.x, y: h.y + 1.6, z: h.z };
    if (!plain && !walking && !f.job && says !== id) {
      const foe = g.fight.foes.reduce((m, k) => (k.alive && k.awake ? Math.min(m, Math.hypot(k.pos.x - pos.x, (k.pos.y - pos.y) * 2, k.pos.z - pos.z)) : m), Infinity);
      if (foe < DOWN) down.add(id); else if (foe > UP) down.delete(id);
      if (down.has(id)) { f.job = 'duck'; f.look = null; }
    } else down.delete(id);
    if (now && says === id) {
      const face: FacePose = {}, n = Math.floor(now.t / HAND);
      f.talk = teller.mouth(face, late); f.face = face;
      if (!walking) f.action = { name: HANDS[(n + now.n) % HANDS.length], t: now.t - n * HAND };
    }
    // (a line of the talk with no voice has no mouth to move, and is spoken with the hands all the same)
    if (says === id || said === id) f.speak = 1; else if (said && box?.who === id && !walking) f.listen = 1;
    // The owner may be across the room speaking the greeting. The worker
    // who actually takes the order looks up without borrowing that voice.
    if (g.chapter && g.shop && !walking && id === (g.shop.who === 'seven' ? 'seven' : (g.shop.who ?? 'smith') + '-apprentice')) {
      const d = Math.sin(facing), c = Math.cos(facing);
      f.look = f.gaze = { x: pos.x + .11*c + 2*d, y: pos.y + 1.63, z: pos.z + 2*c - .11*d };
      if (!f.speak) {
        f.listen = 1;
        f.face = { ...f.face, smile: id === 'seven' ? .43 : .22, browUp: .14 };
      }
    }
    if (id === 'shan' && box?.now?.id && (f.speak || f.listen)) {
      const expression = bookFace(box.now.id, box.age ?? 0, !!box.choices);
      if (expression) f.face = { ...f.face, ...expression };
    }
    if (sight && !plain && !walking && f.job !== 'duck' && Math.hypot(sight.x - pos.x, sight.z - pos.z) < STARES && starers.ask(id, { x: pos.x, y: pos.y + 1.6, z: pos.z }, sight, g.fight.phys)) Object.assign(f, { look: sight, stare: 1, facing: Math.atan2(sight.x - pos.x, sight.z - pos.z) });
    out.push(f);
  }
  return out;
}
