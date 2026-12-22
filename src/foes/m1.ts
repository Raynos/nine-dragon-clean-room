// Mission 1, the roof of the cable car (missions/m01-m05.md): three who clip on and come one at a time; five over the plank, the
// first with a full second of warning; ten from the pylon, the second with a red wool band; and Ho, who has no line.
// One function for each beat, as pages/one/README.md wants them. The man at the brake is move/gap.ts's; `dressed` gives him his body.
//
// One rule holds for all but Ho: every man is on the rail before he fights, so nobody whom he throws dies of it (kit/lines.ts).
import type { Beat, Cue, Game, Playing } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import { toCar } from '../core/rides';
import { clamp } from '../core/rng';
import type { GangRole } from '../hero/gang';
import { Rail, type Roof } from '../kit/lines';
import { M } from '../metrics';
import type { Deck } from '../move/deck';
import { FoeBody } from '../yard/bodies';
import { BAND, BRAKE, bucketIn, CREW, HO } from './clips/crew';
import type { Foe } from './foe';
import { OWN } from './kinds';
import { Lines } from './m1-view';
import type { Grip, Mind, OwnKind } from './mind';

const DT = M.tick, PI = Math.PI;
export const ROOF = {
  /** s from one to the next: up the end of the car, over the plank, off the pylon */
  apart: { three: 1.1, five: 1.5, ten: 0.24 },
  /** s he stands at the rail until his hook is on it */
  clips: 0.55,
  /** their health, against a plain guard's: four or five cuts; and at the end he is to feel unbeatable */
  hp: { three: 1, five: 0.9, ten: 0.55 },
  /** the very first man's swing takes so much longer, and leaves him open so much longer */
  slow: 1.4,
  /** so many of the ten are at him at once, each with his own turn. (Blows still fall one by one: foes/director.ts) */
  press: 3,
  /** over the plank (m/s), and off the pylon (m) */
  walk: 2.7, drop: 6,
  /** Ho: s he stands there and says that he can't, how fast he runs, and how far at most (m), and how fast the wet roof takes him to its edge */
  says: 5.6, runs: 3.7, most: 3, slips: 5.5,
} as const;

// ---------------------------------------------------------------- how somebody gets on to the roof
/** where he is `t` seconds after he set out, and whether his feet are on something; null: he is there */
type Way = (t: number) => { p: Vec; walks: boolean } | null;
const mix = (a: Vec, b: Vec, k: number): Vec => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });
const ease = (k: number): number => k * k * (3 - 2 * k);
/** hand over hand up the end of the car, and a step in */
const climbs = (d: Deck, x: number, end: number): Way => {
  const on = d.point(x, end * (d.hz - 1)), under = { ...d.point(x, end * (d.hz + 0.38)), y: on.y - 1.35 }, lip = { ...d.point(x, end * (d.hz + 0.2)), y: on.y + 0.05 };
  return (t) => (t < 0.75 ? { p: mix(under, lip, ease(t / 0.75)), walks: false } : t < 1.25 ? { p: mix(lip, on, (t - 0.75) / 0.5), walks: true } : null);
};
const walks = (from: Vec, to: Vec, speed: number): Way => { const all = Math.hypot(to.x - from.x, to.z - from.z) / speed; return (t) => (t < all ? { p: mix(from, to, t / all), walks: true } : null); };
const drops = (to: Vec, high: number): Way => { const all = Math.sqrt((2 * high) / M.gravityDown); return (t) => (t < all ? { p: { ...to, y: to.y + high * (1 - (t / all) ** 2) }, walks: false } : null); };
const after = (secs: number, way: Way): Way => (t) => (t < secs ? { p: way(0)!.p, walks: way(0)!.walks } : way(t - secs));

/** whose go it is, in a group that takes turns */
interface Turn { by: Foe | null; since: number; free: number }
/** a mind whose moves know it, whoever calls them: kit/lines.ts puts another in front of it, and what it notes has to stay in one place */
function whole(m: Mind): Mind {
  const of = m as unknown as Record<string, unknown>;
  for (let p: object | null = Object.getPrototypeOf(m); p && p !== Object.prototype; p = Object.getPrototypeOf(p)) for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(p)))
    if (k !== 'constructor' && typeof d.value === 'function' && !Object.hasOwn(m, k)) of[k] = d.value.bind(m);
  return m;
}
/** His kind, who first has to get here. Until he is on the roof and clipped nobody can hurt him, and he hurts nobody */
function arrives(kind: OwnKind, way: Way, there: (f: Foe) => void, first?: (b: Grip) => void, turn?: Turn): OwnKind {
  return { ...kind, mind: (f, b) => {
    const own = whole(kind.mind(f, b)), { move, blow: hurt } = own; let t = 0, on = false, was: Vec | null = null;
    own.move = () => {
      if (on) return move?.() ?? false;
      const at = way(t); t += DT;
      if (!at) { on = true; if (f.st === 'air') b.enter('fight'); f.hold(ROOF.clips); f.vel.x = f.vel.y = f.vel.z = 0; first?.(b); there(f); return false; }
      const from = was ?? at.p; b.put(at.p); was = at.p;
      // (he strides as fast as he goes, and has his face to where he goes)
      f.vel.x = (at.p.x - from.x) / DT; f.vel.z = (at.p.z - from.z) / DT; f.grounded = at.walks; f.hold(0.2); b.face(f.fight.hero.pos, 9);
      return true;
    };
    own.blow = (blow) => (on ? hurt?.(blow) ?? null : { amount: 0, poise: 0, knock: 0, blocked: true });
    // (a turn of their own, instead of one for the whole crew: kinds/baton.ts)
    if (turn) Object.defineProperty(own, 'turn', { value: turn });
    // (on this roof nobody sits down with his hands up: he goes off it)
    Object.defineProperty(own, 'were', { get: () => 0, set: () => { /* never */ } });
    return own;
  } };
}

// ---------------------------------------------------------------- the crew of one car
const roofOf = (d: Deck): Roof => ({ hx: d.hx, hz: d.hz, point: (x, z) => d.point(x, z), local: (p) => { const l = toCar(d.pose, p); return { x: l.x, z: l.z }; } });
/** out of the fight for good: down, or hanging on his line and staying there */
const out = (f: Foe): boolean => !f.alive || f.gone || f.yielded || (!!f.line?.held && !f.line.climbs);

export class Crew {
  readonly rail: Rail; readonly men: Foe[] = [];
  readonly lines = new Lines(); private told = false;
  constructor(readonly game: Game, readonly deck: Deck) {
    this.rail = new Rail(game.fight, roofOf(deck)); game.scene.add(this.lines.mesh);
    this.rail.onEvent((e) => {
      if (e.type === 'taut') { game.sound('grapple_hit', e.at); if (!this.told) { this.told = true; game.cue('first-on-his-line'); } }
      // he is up again, and that was the once: the next time he stays there
      if (e.type === 'up' && e.foe?.line) { e.foe.line.climbs = false; e.foe.hp = Math.round(e.foe.maxHp * 0.5); }
    });
  }
  /** one more of them: who he is, how he comes, and whether he climbs back up his line once */
  comes(o: { role: GangRole; way: Way; hp: number; climbs?: boolean; first?: (b: Grip) => void; turn?: Turn; slow?: boolean }): Foe {
    const { game, deck } = this, { baton } = OWN, kind = arrives({ ...baton, hp: baton.hp * o.hp, attacks: o.slow ? baton.attacks.map((a) => ({ ...a, wind: a.wind * ROOF.slow, recover: a.recover * ROOF.slow })) : baton.attacks }, o.way, (f) => {
      this.rail.clip(f, o.climbs ?? false); game.sound('grapple_hit', f.pos);
    }, o.first, o.turn);
    const f = guard(game, deck, o.way(0)!.p, this.rail.wants(kind));
    this.men.push(f); dressed(game, f, o.role);
    return f;
  }
  get left(): number { return this.men.filter((f) => !out(f)).length; }
  tick(): void { this.rail.tick(); }
  /** whoever is still here goes; `all`: those who lie or hang as well */
  clear(all: boolean): void { for (const f of this.men) if (!f.gone && (all || !out(f))) this.game.fight.remove(f); for (let i = this.men.length; i--;) if (this.men[i].gone) this.men.splice(i, 1); }
}
const crews = new WeakMap<Game, Crew>();
const crewOf = (g: Game): Crew => { let c = crews.get(g); if (!c) { if (!g.deck) throw new Error('there is no roof here'); crews.set(g, c = new Crew(g, g.deck)); } return c; };

/** one of them, awake, and with his own kind's rules (`send` knows only the plain ones) */
function guard(game: Game, deck: Deck, at: Vec, own: OwnKind): Foe { const f = game.fight.spawn('cleaver_boy', 1, at, { own, nav: deck, facing: PI, committed: true }); f.falls = 'his'; f.wake(); return f; }
/** a guard in his own clothes instead of the plain body */
export function dressed(game: Game, f: Foe, role: GangRole): FoeBody {
  const body = new FoeBody(f, 'npc', role);
  game.wears(f, { group: body.body.group, draw: (dt, him) => body.draw(dt, him, '') });
  return body;
}

/** The man at the brake of the other car, for move/gap.ts: he takes twice the cuts, swings sooner, and lifts it over his head as
 *  often as not. He waits for nobody's turn. Asleep until somebody wakes him; his line is gap.ts's */
export function brakeGuard(game: Game, deck: Deck, at: Vec, facing: number): Foe {
  const { baton } = OWN, own: OwnKind = { ...baton, name: 'Brake guard', hp: baton.hp * 2, poise: baton.poise + 1, attacks: baton.attacks.map((a) => (a.id === 'high' ? { ...a, wind: 0.95, cd: 2.2 } : { ...a, wind: 0.72, recover: 0.75, cd: 1.1 })) };
  const f = game.fight.spawn('cleaver_boy', 1, at, { own, nav: deck, facing, committed: true }); f.falls = 'his'; dressed(game, f, BRAKE); return f;
}

// ---------------------------------------------------------------- the beats
/** a fight: over when nobody is left, lost when he is down */
function wave(c: Cue, start: (crew: Crew) => void, alone = false): Playing {
  const { game } = c, crew = crewOf(game); let quiet = 0;
  crew.clear(c.fresh || alone); start(crew);
  return {
    tick(dt) { crew.tick(); if (game.fight.fighter.down || game.hero.dead) return 'lost'; quiet = crew.left ? 0 : quiet + dt; return quiet > 1 ? 'done' : 'on'; },
    draw(dt) { crew.lines.draw(dt, crew.men); },
    stop() { crew.clear(false); },
  };
}
/** the end of the roof he is not at */
const farEnd = (g: Game): number => (toCar(g.deck!.pose, g.hero.pos).z > 0 ? -1 : 1);

export const three: Beat = (c) => {
  if (c.fresh) c.game.put('roof');
  let told = false;
  return wave(c, (crew) => {
    const end = farEnd(c.game);
    // the middle one climbs back up his line
    for (const [i, x] of [0, -1.3, 1.3].entries()) crew.comes({ role: CREW[i], hp: ROOF.hp.three, climbs: i === 1, slow: i === 0, way: after(i * ROOF.apart.three, climbs(crew.deck, x, end)), first: (b) => { if (i === 0) b.rest('high', 1e4); if (!told) { told = true; c.game.cue('clip'); } } });
  });
};

export const five: Beat = (c) => {
  if (c.fresh) c.game.put('roof');
  // the line stops, and beside it the other car
  c.game.drift.to = 0;
  return wave(c, (crew) => {
    // over the plank from the other car, 12 m off on +x (move/gap.ts, PLANK and APART)
    const { deck } = crew, to = deck.point(deck.hx - 0.8, 3), from: Vec = { ...deck.point(deck.hx + 12.5, 3), y: to.y + 0.1 };
    for (let i = 0; i < 5; i++) crew.comes({
      role: CREW[(i + 2) % CREW.length], hp: ROOF.hp.five, way: after(1.2 + i * ROOF.apart.five, walks(from, to, ROOF.walk)),
      // the first one only knows the one with both hands, and takes a second about it
      first: i === 0 ? (b) => b.rest('swing', 1e4) : undefined,
    });
  });
};

export const ten: Beat = (c) => {
  if (c.fresh) c.game.put('roof');
  return wave(c, (crew) => {
    const { deck } = crew, him = toCar(deck.pose, c.game.hero.pos);
    // along both edges from one end to the other, and nobody on his head
    const spots = Array.from({ length: 14 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (deck.hx - 0.9), z: (Math.floor(i / 2) / 6 - 0.5) * 2 * (deck.hz - 1.2) })).filter((s) => Math.hypot(s.x - him.x, s.z - him.z) > 2.6).slice(0, 10);
    const turns: Turn[] = Array.from({ length: ROOF.press }, () => ({ by: null, since: 0, free: 0 }));
    spots.forEach((s, i) => crew.comes({ role: i === 1 ? BAND : CREW[i % CREW.length], hp: ROOF.hp.ten, turn: turns[i % ROOF.press], way: after(0.4 + i * ROOF.apart.ten, drops(deck.point(s.x, s.z), ROOF.drop)) }));
    // (whoever still hung there from before has been pulled in: ten men are what a frame can carry)
  }, true);
};

// ---------------------------------------------------------------- Ho
/** where along the car the film has him go over (z, m) */
const LIP = 2.5;
/** s he has been speaking when he is there: he begins as soon as he is out of the hatch */
const AHEAD = 2.3;
/** He runs, because he has to. Whatever is done to him or not done, the roof is wet and he goes over the side */
class Afraid implements Mind {
  readonly look = { stance: 'guard' }; private t = AHEAD; private ran = 0; over = false;
  constructor(private readonly f: Foe, private readonly b: Grip, private readonly deck: Deck) {}
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, d = Math.hypot(h.x - f.pos.x, h.z - f.pos.z);
    this.t += DT; if (this.over) return true;
    b.face(h, 8);
    if (this.t < ROOF.says) return true;
    this.ran += ROOF.runs * DT;
    if (d < 1.5 || this.ran > ROOF.most) { this.goes(); return true; }
    b.step((h.x - f.pos.x) / d, (h.z - f.pos.z) / d, ROOF.runs);
    return true;
  }
  /** the roof is wet: his feet go, and he slides to the edge where the film has him, and over it */
  private goes(): void { if (this.over) return; this.over = true; this.b.drop(); this.b.enter('stagger'); }
  move(): boolean {
    const { f, b, deck } = this; if (!this.over || this.off) return false;
    const to = deck.point(deck.hx, LIP), dx = to.x - f.pos.x, dz = to.z - f.pos.z, far = Math.hypot(dx, dz), l = toCar(deck.pose, f.pos);
    if (f.st !== 'stagger') b.enter('stagger');
    if (far > 0.3) { const v = Math.min(ROOF.slips, 2 + far * 3) / far; f.vel.x = dx * v; f.vel.z = dz * v; b.put({ x: f.pos.x + dx * v * DT, y: to.y, z: f.pos.z + dz * v * DT }); f.vel.x = dx * v; f.vel.z = dz * v; return true; }
    this.off = true; const out = deck.point(l.x + 1, l.z); b.enter('air'); b.shove((out.x - f.pos.x) * 2.4, (out.z - f.pos.z) * 2.4, 2);
    return false;
  }
  off = false;
  /** he has tipped over it, or is about to */
  get gone(): boolean { return this.off && (toCar(this.deck.pose, this.f.pos).x > this.deck.hx - 0.05 || this.since > 0.6); }
  since = 0;
  slips(): undefined { return undefined; }
  blow(): { amount: number; poise: number; knock: number } { this.goes(); return { amount: 0, poise: 0, knock: 0 }; }
  last(): boolean { return true; }
}
export const ho: Beat = (c) => {
  const { game } = c, crew = crewOf(game), { deck } = crew; if (c.fresh) game.put('roof');
  crew.clear(c.fresh);
  // out of the hatch (rides/cable-look.ts, LID), and to the edge of the roof, which is where he should not be
  const hatch = deck.point(0, -4.6), stands = deck.point(1.5, 0.9), up: Way = (t) => (t < 0.9 ? { p: { ...hatch, y: hatch.y - 1.5 + 1.55 * ease(t / 0.9) }, walks: false } : walks(hatch, stands, 2.2)(t - 0.9));
  let mind: Afraid | null = null, said = false, t = 0;
  const kind = arrives({ ...OWN.baton, name: 'Ho', mind: (f, b) => (mind = new Afraid(f, b, deck)) }, up, () => { said = true; });
  const f = guard(game, deck, up(0)!.p, kind);
  const body = dressed(game, f, HO), stick = body.body.sockets.gripR, rest = stick.rotation.z, draw = body.draw.bind(body), pail = bucketIn(body.body); let shakes = 0;
  // (it shakes)
  body.draw = (dt, him, move) => { draw(dt, him, move); shakes += dt; stick.rotation.z = rest + Math.sin(shakes * 41) * 0.045 + Math.sin(shakes * 27) * 0.03; body.body.group.updateMatrixWorld(true); (pail.userData.level as () => void)(); };
  return {
    tick(dt) { crew.tick(); if (t < 1 && (t += dt) >= 1) game.cue('ho-out'); if (mind?.off) mind.since += dt; if (game.hero.dead) return 'lost'; return said && mind?.gone ? 'done' : 'on'; },
    stop() { if (!f.gone) game.fight.remove(f); },
  };
};
