// Mission 1, the roof of the cable car (missions/m01-m05.md): three who clip on and come one at a time; five over the plank, the
// first with a full second of warning; ten from the pylon, the second with a red wool band; and Ho, who has no line.
// One function for each beat, as pages/one/README.md wants them. The man at the brake is move/gap.ts's; `dressed` gives him his body.
//
// One rule holds for all but Ho: every man is on the rail before he fights, so nobody whom he throws dies of it (kit/lines.ts).
import * as THREE from 'three/webgpu';
import type { Beat, Cue, Game, Playing } from '../../pages/one/types';
import { Slowly } from '../core/breath';
import type { Vec } from '../core/hook';
import { fromCar, toCar, type Pose } from '../core/rides';
import type { GangRole } from '../hero/gang';
import { LINES, Rail, type Roof } from '../kit/lines';
import { M } from '../metrics';
import { HANDRAIL, linkHeight, PYLON } from '../move/cars';
import { Deck } from '../move/deck';
import { PLANK, twoCars } from '../move/gap';
import { FoeBody } from '../yard/bodies';
import { partsOf, readyParts } from '../yard/parts';
import { surfaceWater } from '../zone/city/now';
import { Wire } from '../one/wire';
import { carryPail } from './clips/bail';
import { BAND, BRAKE, bucketIn, CREW, cutOn, HO, ringOf } from './clips/crew';
import type { Foe } from './foe';
import { OWN } from './kinds';
import { looksAt } from '../move/turns';
import { landings, Pylon, TEN, type Post } from './m1-ten';
import { firstJump, Lines } from './m1-view';
import type { Grip, Mind, OwnKind, Shown } from './mind';

const DT = M.tick, PI = Math.PI;
export const ROOF = {
  /** s from one to the next: up the end of the car, over the plank, off the pylon */
  apart: { three: 1.1, five: 1.5, ten: 0.24 },
  /** nobody stands nearer to the edge than this, from his middle (m) */
  edge: 0.42,
  /** s he stands at the rail until his hook is on it */
  clips: 0.55,
  /** their health, against a plain guard's: four or five cuts; and at the end he is to feel unbeatable */
  hp: { three: 1, five: 0.9, ten: 1.45 },
  /** with so much of his health a man comes back up his line */
  back: 0.6,
  /** what a blow of one of the ten takes, against a plain guard's: ten men, and he feels unbeatable */
  soft: 0.45,
  /** the very first man's swing takes so much longer, and leaves him open so much longer */
  slow: 1.4,
  ...TEN,
  /** over the plank (m/s), and off the pylon (m) */
  walk: 3.8, drop: PYLON.high,
  /** Ho: s he stands there and says that he can't, how fast he runs, and how far at most (m), and how fast the wet roof takes him to its edge */
  says: 5.6, runs: 3.7, most: 3, slips: 5.5,
} as const;

// ---------------------------------------------------------------- how somebody gets on to the roof
/** where he is `t` seconds after he set out, and whether his feet are on something; null: he is there */
type Way = (t: number) => { p: Vec; walks: boolean; /** something carries him: he stands */ rides?: boolean; landsIn?: number; chain?: Shown['chain'] } | null;
const mix = (a: Vec, b: Vec, k: number): Vec => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });
const ease = (k: number): number => k * k * (3 - 2 * k);
/** hand over hand up the end of the car, and a step in */
const climbs = (d: Deck, x: number, end: number): Way => {
  // From the first handhold, even while waiting his turn, he travels
  // with the car. By the third hook it can have moved half a roof length.
  const high = linkHeight(x), endAt = 1.25, peak = high + .18;
  const release = endAt - Math.sqrt(2 * peak / M.gravityDown);
  const chain = { x, y: d.y + high, z: end * (d.hz - HANDRAIL.in), over: 0 };
  return t => {
    // Pull against the chain before swinging a knee over it, then let
    // go. Only the last part is a free fall, with a real impact.
    t = Math.min(t, endAt);
    const across = ease(Math.max(0, (t - .6) / (endAt - .6)));
    const up = ease(Math.min(1, Math.max(0, (t - .08) / .8)));
    const h = peak - 2.04 * (1 - up) - .5 * M.gravityDown * Math.max(0, t - release) ** 2;
    const p = fromCar(d.pose, { x, y: d.y + h + M.bodySkin, z: end * (d.hz + .38 - 1.38 * across) });
    chain.over = Math.min(1, t / release);
    return t < release ? { p, walks: false, chain } : { p, walks: false, landsIn: endAt - t };
  };
};
const walks = (from: Vec, to: Vec, speed: number): Way => { const all = Math.hypot(to.x - from.x, to.z - from.z) / speed; return (t) => (t < all ? { p: mix(from, to, t / all), walks: true } : null); };
/** from point to point, on foot */
const along = (pts: readonly Vec[], speed: number): Way => {
  const ends = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.z - pts[i].z) / speed);
  return (t) => { for (let i = 0; i < ends.length; i++) { if (t < ends[i]) return { p: mix(pts[i], pts[i + 1], t / ends[i]), walks: true }; t -= ends[i]; } return null; };
};
/** he stands where he is carried until it is time, and only then is it known which way he goes */
const waits = (at: () => Vec, ready: () => boolean, then: () => Way): Way => {
  let way: Way | null = null, t0 = 0;
  return (t) => { if (!way && ready()) { way = then(); t0 = t; } return way ? way(t - t0) : { p: at(), walks: true, rides: true }; };
};
/** round him, if he stands in the way, and not through him */
const past = (him: () => Vec, way: Way): Way => (t) => {
  const at = way(t); if (!at) return at;
  const h = him(), dx = at.p.x - h.x, dz = at.p.z - h.z, d = Math.hypot(dx, dz);
  if (d >= ROUND || Math.abs(at.p.y - h.y) > 1.2) return at;
  const k = ROUND / Math.max(d, 1e-3); return { ...at, p: d > 1e-3 ? { ...at.p, x: h.x + dx * k, z: h.z + dz * k } : { ...at.p, x: h.x + ROUND } };
};
const ROUND = 0.95;
/** Each guard waits on a fixed service walk. Choose his station from
 *  where the car will be at take-off. His boots must reach their panel
 *  even if it starts moving a little late or checks during the fight. */
const drops = (deck: Deck, at: Vec, delay: number): Way => {
  const { high, up, mark } = PYLON, g = M.gravityDown;
  const all = (up + Math.sqrt(up * up + 2 * g * high)) / g;
  // Begin the push a little early to keep his hook on the same beat.
  const wait = delay + Math.sqrt(2 * high / g) - all;
  const { speed } = deck.ride.spec, accel = M.railAccel;
  const ramp = Math.min(wait, (typeof speed === 'function' ? speed() : speed ?? 0) / accel);
  const ahead = accel * ramp * (wait - .5 * ramp);
  const from = deck.point(Math.sign(at.x) * mark, at.z + ahead);
  from.y += high + M.bodySkin;
  let launch: Vec | undefined;
  return (t) => {
    t -= wait;
    if (t <= 0) return { p: from, walks: true, landsIn: all - t };
    launch ??= toCar(deck.pose, from);
    const k = Math.min(1, t / all);
    const p = deck.point(launch.x + (at.x - launch.x) * k, launch.z + (at.z - launch.z) * k);
    p.y += Math.max(0, high + up * t - g * t * t / 2) + M.bodySkin;
    return { p, walks: t >= all, landsIn: Math.max(0, all - t) };
  };
};
const after = (secs: number, way: Way): Way => (t) => way(Math.max(0, t - secs));
/** a mind whose moves know it, whoever calls them: kit/lines.ts puts another in front of it, and what it notes has to stay in one place */
function whole(m: Mind): Mind {
  const of = m as unknown as Record<string, unknown>;
  for (let p: object | null = Object.getPrototypeOf(m); p && p !== Object.prototype; p = Object.getPrototypeOf(p)) for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(p)))
    if (k !== 'constructor' && typeof d.value === 'function' && !Object.hasOwn(m, k)) of[k] = d.value.bind(m);
  return m;
}
// Keep all ten in the objective. The reserve still moves and clips on in
// full view. His overhead name and direction arrow wait for his turn.
function reserve(f: Foe): void { f.hidden = true; f.hold(Infinity); }

/** The pylon supplies his first descent. After a throw, gravity
 * supplies the one from the rail. Catch both before his feet stop. */
function touchdown(f: Foe, speed: number): void {
  const deck = f.nav;
  if (speed < 4 || !(deck instanceof Deck)) return;
  const at = deck.surface(f.pos);
  if (at) f.fight.emit({ type: 'deck_impact', at, foe: f, speed, wet: surfaceWater(at, deck) });
}

/** His kind, who first has to get here. Until he is on the roof and clipped nobody can hurt him, and he hurts nobody */
function arrives(kind: OwnKind, way: Way, there: (f: Foe) => void, first?: (b: Grip) => void, post?: Post): OwnKind {
  return { ...kind, mind: (f, b) => {
    const own = whole(kind.mind(f, b)), { move, blow: hurt, fight, land } = own;
    let t = 0, on = false, was: Vec | null = null, panel: Pose | undefined, ready = 0;
    own.fight = () => post?.moves(f, b) || fight?.() || false;
    own.land = fall => {
      if (on && f.line && !f.line.held && fall > .35) touchdown(f, -f.vel.y);
      land?.(fall);
    };
    own.move = () => {
      if (on) {
        if (own.look?.landsIn !== undefined) {
          const left = ready - ROOF.clips - f.fight.time;
          own.look.landsIn = left > -.36 ? left : undefined;
        }
        // While held he can still take a step along the rail. The blade, hook and
        // camera have no reason to pick him until he steps out of line.
        if (post && f.waits && !f.line?.held && f.fight.time >= ready && !post.waits(f, b)) {
          f.hidden = false;
          f.hold(0);
        }
        return move?.() ?? false;
      }
      const at = way(t); t += DT;
      if (own.look) own.look.chain = at?.chain;
      if (at?.landsIn !== undefined && own.look) own.look.landsIn = at.landsIn;
      if (!at || at.landsIn === 0) {
        // On the last tick the previous sample can still be a third of a
        // metre above the deck. Finish the step before the hook clicks.
        if (at) {
          const speed = -f.vel.y;
          b.put(at.p);
          f.grounded = true;
          touchdown(f, speed);
        }
        on = true;
        if (f.st === 'air') b.enter('fight');
        ready = f.fight.time + ROOF.clips;
        if (!post) f.hold(ROOF.clips);
        f.vel.x = f.vel.y = f.vel.z = 0;
        first?.(b); there(f); return false;
      }
      // A step against a moving car still covers a full stride. Compare
      // the previous print on this panel, never one left on the pylon.
      const now = at.walks && at.landsIn === undefined && f.nav instanceof Deck && f.nav.on(at.p, false, .3) ? f.nav.pose : undefined;
      const from = now && panel && now !== panel && was ? fromCar(now, toCar(panel, was)) : was ?? at.p;
      b.put(at.p); was = at.p; panel = now;
      if (at.chain || at.landsIn !== undefined) f.vel.y = (at.p.y - from.y) / DT;
      // (he strides as fast as he goes, and has his face to where he goes)
      f.vel.x = at.rides ? 0 : (at.p.x - from.x) / DT; f.vel.z = at.rides ? 0 : (at.p.z - from.z) / DT;
      f.grounded = at.walks;
      if (!post) f.hold(0.2);
      b.face(f.fight.hero.pos, 9);
      return true;
    };
    own.blow = (blow) => {
      if (!on) return { amount: 0, poise: 0, knock: 0, blocked: true };
      if (!post?.blocks(f, blow)) return hurt?.(blow) ?? null;
      f.fight.emit({ type: 'clang' });
      return { amount: 0, poise: 0, knock: 0, blocked: true, weak: { word: 'Baton', way: 'heavy', line: 'Heavy cut or step round his baton.' } };
    };
    // The pylon crew take turns coming forward. Nobody still in line can keep
    // the baton guard at the front from asking the director for his own swing.
    if (post) Object.defineProperty(own, 'turn', { value: { by: null, since: 0, free: 0 } });
    // (on this roof nobody sits down with his hands up: he goes off it)
    Object.defineProperty(own, 'were', { get: () => 0, set: () => { /* never */ } });
    return own;
  } };
}

// ---------------------------------------------------------------- the crew of one car
const roofOf = (d: Deck): Roof => ({ hx: d.hx, hz: d.hz, rail: HANDRAIL, point: (x, z) => d.point(x, z), local: (p) => { const l = toCar(d.pose, p); return { x: l.x, z: l.z }; } });
/** out of the fight for good: down, or hanging on his line and staying there */
const out = (f: Foe): boolean => !f.alive || f.gone || f.yielded || (!!f.line?.held && !f.line.climbs);

export class Crew {
  readonly rail: Rail; readonly men: Foe[] = [];
  readonly lines = new Lines(); private told = false; private readonly again = new WeakMap<Foe, number>();
  private readonly pylon = new WeakSet<Foe>();
  private readonly hauling = new WeakMap<Foe, boolean>();
  constructor(readonly game: Game, readonly deck: Deck) {
    this.rail = new Rail(game.fight, roofOf(deck)); game.scene.add(this.lines.mesh);
    // (his arms fly open, and over the edge he goes)
    game.fight.on((e) => { if (e.type === 'parry' && e.precise && this.flies.has(e.tell.foe)) this.blocked = e.tell.foe; });
    this.rail.onEvent((e) => {
      if (e.type === 'taut') { game.sound('line-tight', e.at); if (!this.told) { this.told = true; game.cue('first-on-his-line'); } }
      if (e.type === 'over' && e.foe) this.beside(e.foe, e.at);
      // he is up again, as often as he has it in him: after that he stays there
      if (e.type === 'up' && e.foe?.line) {
        const m = e.foe, back = this.hauling.get(m);
        if (back !== undefined) {
          e.foe.line.climbs = back;
          this.hauling.delete(m);
          return;
        }
        const left = (this.again.get(m) ?? 1) - 1;
        this.again.set(m, left); e.foe.line.climbs = left > 0;
        m.hp = Math.round(m.maxHp * ROOF.back);
      }
    });
  }
  /** one more of them: who he is, how he comes, and how often he climbs back up his line */
  comes(o: { role: GangRole; way: Way; hp: number; climbs?: number; first?: (b: Grip) => void; post?: Post; slow?: boolean;
    /** his blows take so much of a plain guard's */ mul?: number; /** a last-moment block sends him over the edge */ flies?: boolean }): Foe {
    const { game, deck } = this, { baton } = OWN, kind = arrives({ ...baton, hp: baton.hp * o.hp, attacks: baton.attacks.map((a) => ({ ...a, mul: a.mul * (o.mul ?? 1), wind: a.wind * (o.slow ? ROOF.slow : 1), recover: a.recover * (o.slow ? ROOF.slow : 1) })) }, o.way, (f) => {
      this.again.set(f, o.climbs ?? 0); this.rail.clip(f, !!o.climbs); game.sound('clack', f.pos);
    }, o.first, o.post);
    // Fight.spawn adds the same skin clearance as the jump path.
    const start = o.way(0)!;
    const at = start.landsIn === undefined ? start.p : { ...start.p, y: start.p.y - M.bodySkin };
    const f = guard(game, deck, at, this.rail.wants(kind));
    if (o.post) { this.pylon.add(f); reserve(f); }
    this.men.push(f); if (o.flies) this.flies.add(f);
    const ring = ringOf(dressed(game, f, o.role).body);
    if (ring) this.lines.rings.set(f, ring);
    return f;
  }
  get left(): number { return this.men.filter((f) => !out(f)).length; }
  /** whom a block at the last moment throws off the roof; and who has just run into one */
  private readonly flies = new Set<Foe>(); private blocked: Foe | null = null;
  tick(): void {
    this.rail.tick(); const f = this.blocked; this.blocked = null;
    // (and who has come to lie beyond the edge after all, on the plank, goes off that too)
    for (const m of this.men) if (m.alive && m.line && !m.line.held && m.st !== 'air' && Math.abs(toCar(this.deck.pose, m.pos).x) > this.deck.hx + 0.3) m.hurl(0, 0, LINES.lift);
    // (whoever is on his feet has both of them on the roof: at the very edge, half of him would be over the drop)
    for (const m of this.men) if (m.alive && m.st === 'fight' && m.line && !m.line.held) {
      const l = toCar(this.deck.pose, m.pos), wood = this.wood(), beside = wood !== null && l.x > 0 && Math.abs(l.z - wood) < CLEAR, over = beside ? 0 : Math.abs(l.x) - (this.deck.hx - ROOF.edge), beyond = Math.abs(l.z) - this.deck.hz, end = beyond < 0.8 && m.pos.y > this.deck.point(l.x, l.z).y - 0.8 ? beyond + ROOF.edge : 0; if (over <= 0 && end <= 0) continue;
      // (at the car's two ends too, since a railing holds the hero there: a man stood outside it, half a metre further out than he can go)
      const in_ = (much: number): number => much <= 0 ? 0 : Math.min(much, (0.8 + much * 26) * DT), to = this.deck.point(l.x - Math.sign(l.x) * in_(over), l.z - Math.sign(l.z) * in_(end)), x = to.x - m.pos.x, z = to.z - m.pos.z; m.carry((p) => ({ x: p.x + x, y: p.y, z: p.z + z }), 0);
      // (nor does he run on the spot there)
      const d = Math.hypot(x, z) || 1, off = (m.vel.x * x + m.vel.z * z) / d; if (off < 0) { m.vel.x -= (off * x) / d; m.vel.z -= (off * z) / d; }
    }
    // (who hangs there for good is out of it: else the fight would go on for him, and the view would turn to him)
    for (const m of this.men) if (m.awake && m.line?.held && !m.line.climbs) { m.yielded = true; m.awake = false; }
    if (f?.alive && f.line && !f.line.held && f.st !== 'air') f.hurl(0, 0, LINES.lift);
    // (and whoever is off the roof and doesn't come back to it, under it, at the car's end, on a line he can't get up, counts as beaten: nobody can reach him, and the fight would never end)
    for (const m of this.men) {
      if (!m.line || out(m)) { this.lost.delete(m); continue; }
      const l = toCar(this.deck.pose, m.pos), y = m.pos.y - this.deck.point(l.x, l.z).y, here = !m.line.held && y > -0.8 && Math.abs(l.x) < this.deck.hx + 0.8 && Math.abs(l.z) < this.deck.hz + 0.8, t = here ? 0 : (this.lost.get(m) ?? 0) + DT; this.lost.set(m, t);
      if (t <= LOST) continue;
      this.lost.delete(m);
      if (!this.pylon.has(m)) { m.yielded = true; m.awake = false; continue; }
      // A pylon guard caught under the car or on another floor must come
      // back up the line. Neither his wounds nor his turn are spent by this.
      if (!m.line.held) {
        this.hauling.set(m, m.line.climbs);
        reserve(m);
        m.line.climbs = m.line.held = true;
      }
    }
  }
  /** s each of them has been where nobody gets at him */ private readonly lost = new Map<Foe, number>();
  /** while the plank lies there: where along the roof (z, m). Nobody comes down on it, he would lie there out of reach instead of hanging */
  wood: () => number | null = () => null;
  private beside(f: Foe, at: Vec): void {
    const z = this.wood(); if (z === null) return;
    const l = toCar(this.deck.pose, at); if (l.x < 0 || Math.abs(l.z - z) > CLEAR) return;
    const to = this.deck.point(l.x, z + CLEAR * (Math.sign(l.z - z) || 1)); f.hurl(to.x - f.pos.x, to.z - f.pos.z, f.vel.y);
  }
  /** whoever is still here goes; `all`: those who lie or hang as well */
  clear(all: boolean): void { for (const f of this.men) if (!f.gone && (all || !out(f))) this.game.fight.remove(f); for (let i = this.men.length; i--;) if (this.men[i].gone) this.men.splice(i, 1); }
}
/** s off the roof until he counts as beaten. Up his line again takes much less */
const LOST = 12;
/** m from the middle of the plank, to come down beside it */
const CLEAR = 1.3;
const crews = new WeakMap<Game, Crew>();
const crewOf = (g: Game): Crew => { let c = crews.get(g); if (!c) { if (!g.deck) throw new Error('there is no roof here'); crews.set(g, c = new Crew(g, g.deck)); } return c; };

/** one of them, awake, and with his own kind's rules (`send` knows only the plain ones) */
function guard(game: Game, deck: Deck, at: Vec, own: OwnKind): Foe { const f = game.fight.spawn('cleaver_boy', 1, at, { own, nav: deck, facing: PI, committed: true }); f.falls = 'his'; f.wake(); return f; }
/** Each return to Dragon Gate wraps the same scene in a new cable line. Keep the roof bodies with that scene.
 *  A fighter still has exclusive use of his body until he is gone. */
const stock = new WeakMap<THREE.Scene, Map<GangRole, FoeBody[]>>();
/** A guard in the making belongs to the same scene and role as those already made. */
const cutting = new WeakMap<FoeBody[], Slowly<FoeBody>>();
const stockOf = ({ scene }: Game, role: GangRole): FoeBody[] => { let all = stock.get(scene); if (!all) stock.set(scene, all = new Map()); let of = all.get(role); if (!of) all.set(role, of = []); return of; };
/** His own stride across a sheet. A landing, the plank and a man
 *  hanging on a line have separate contacts. */
function steps(f: Foe, body: FoeBody): () => void {
  let planted = 3, ready = f.fight.time + .12;
  return () => {
    const { L, R } = body.body.anim.feet;
    const mask = (L.planted ? 1 : 0) | (R.planted ? 2 : 0);
    const changed = mask & ~planted;
    planted = mask;
    if (!f.grounded || f.line?.held || !f.alive) {
      ready = f.fight.time + .15;
      return;
    }
    if (!changed || f.fight.time < ready || !(f.nav instanceof Deck)) return;
    const speed = Math.hypot(body.st.vel.x, body.st.vel.z);
    if (speed < .7) return;
    const side = changed === 1 ? 'L' : changed === 2 ? 'R' : L.y < R.y ? 'L' : 'R';
    const at = f.nav.surface(side === 'L' ? L : R);
    if (!at) return;
    ready = f.fight.time + .145;
    f.fight.emit({ type: 'deck_step', foe: f, at, side, speed, wet: surfaceWater(at, f.nav) });
  };
}
/** a guard in his own clothes instead of the plain body */
export function dressed(game: Game, f: Foe, role: GangRole): FoeBody {
  const all = stockOf(game, role), free = all.find((b) => b.foe.gone && b.foe.kind.id === f.kind.id);
  // (a fast restart may need a guard before the last piece of his clothes is ready)
  const work = !free && f.kind.id === OWN.baton.id && cutting.get(all);
  const body = free?.takes(f) ?? (work ? work.now().takes(f) : new FoeBody(f, 'npc', role));
  if (work) cutting.delete(all);
  if (!free) all.push(body);
  if (role === BAND) bleeds(body);
  // (a frame of his own round it: the page takes the last man's out of the picture when it notices that he has gone, and that may be after this)
  const frame = new THREE.Group(); body.body.group.scale.setScalar(1); frame.add(body.body.group);
  const plant = steps(f, body);
  game.wears(f, { group: frame, draw: (dt, him) => { body.draw(dt, him, ''); if (dt > 0) plant(); } });
  return body;
}
/** The second man of the ten: the first cut he takes goes across the hand with the red wool band. Somebody will know him by it later */
const cut = new WeakSet<FoeBody>();
function bleeds(body: FoeBody): void {
  if (cut.has(body)) return; cut.add(body);
  const wound = cutOn(body.body), draw = body.draw.bind(body);
  // (to be seen until he first moves: `readies` draws him before that, and the graphics card has it ready)
  wound.visible = true;
  body.draw = (dt, him, move) => { wound.visible = !!body.foe.struck; draw(dt, him, move); };
}
/** All thirteen of the roof, made beforehand, one a picture: making one in the middle of a fight is a jolt. Each is drawn once, too
 *  small to be seen, so that what the graphics card has to do for him is done as well */
export async function readies(game: Game): Promise<void> {
  const picture = (): Promise<void> => new Promise((r) => { if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => r()); else setTimeout(r); });
  const nobody = { kind: OWN.baton, id: 0, gone: true, struck: null } as unknown as Foe, eye = game.camera, at = new THREE.Vector3();
  // (the workers begin on all of them at once)
  for (const role of [...CREW, BAND, BRAKE, HO]) if (!stockOf(game, role).length) readyParts(role);
  for (const role of [...CREW, BAND, BRAKE, HO, ...CREW]) {
    const all = stockOf(game, role), most = CREW.includes(role) ? 2 : 1;
    if (all.length >= most) continue;
    const parts = await partsOf(role);
    // (the fight may have had to make one meanwhile)
    if (all.length >= most || cutting.has(all)) continue;
    const work = new Slowly(FoeBody.making(nobody, 'npc', role, parts)); cutting.set(all, work);
    let body: FoeBody;
    try { body = await work.soon(); }
    finally { if (cutting.get(all) === work) cutting.delete(all); }
    if (body.foe !== nobody) continue;
    const { group } = body.body; all.push(body);
    // (the light's cold edge round him changes his shaders: before he is drawn for the first time)
    game.light?.edge?.on(group);
    if (role === BAND) bleeds(body);
    // (his shaders between the pictures, a few milliseconds at a time: all in the one that first shows him, they are a jolt)
    await (game as { view?: { makes?(o: THREE.Object3D): Promise<void> } }).view?.makes?.(group); if (body.foe !== nobody) continue;
    group.scale.setScalar(0.001); group.position.copy(eye.getWorldDirection(at).multiplyScalar(4).add(eye.position)); game.scene.add(group);
    await picture(); await picture();
    // (somebody may have him on by now)
    if (body.foe === nobody) { group.scale.setScalar(1); game.scene.remove(group); }
  }
}

/** The man at the brake of the other car, for move/gap.ts: he takes twice the cuts, swings sooner, and lifts it over his head as
 *  often as not. He waits for nobody's turn. Asleep until somebody wakes him; his line is gap.ts's */
export function brakeGuard(game: Game, deck: Deck, at: Vec, facing: number): Foe {
  const { baton } = OWN, own: OwnKind = { ...baton, name: 'Brake guard', hp: baton.hp * 2, poise: baton.poise + 1, attacks: baton.attacks.map((a) => (a.id === 'high' ? { ...a, wind: 0.95, cd: 2.2 } : { ...a, wind: 0.72, recover: 0.75, cd: 1.1 })) };
  const f = game.fight.spawn('cleaver_boy', 1, at, { own, nav: deck, facing, committed: true }); f.falls = 'his'; dressed(game, f, BRAKE); return f;
}

// ---------------------------------------------------------------- the beats
/** (over the edge he only falls: the page puts him back on the roof, and that is not losing) */
const beaten = (g: Game): boolean => g.fight.fighter.down && !g.hero.dead;
/** a fight: over when nobody is left, lost when he is down */
function wave(c: Cue, start: (crew: Crew) => void, alone = false, each?: (dt: number) => void, rest = 1): Playing {
  const { game } = c, crew = crewOf(game); let quiet = 0;
  crew.clear(c.fresh || alone); start(crew);
  return {
    tick(dt) { crew.tick(); each?.(dt); if (beaten(game)) return 'lost'; quiet = crew.left ? 0 : quiet + dt; return quiet > rest ? 'done' : 'on'; },
    // (they stand small on so wide a roof: nearer to the blades, and lower, than a fight on the ground is seen from)
    shot: { boom: 0.74, rise: -0.2 },
    draw() { crew.lines.draw(crew.men); },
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
    for (const [i, x] of [0, -1.3, 1.3].entries()) crew.comes({ role: CREW[i], hp: ROOF.hp.three, climbs: i === 1 ? 1 : 0, slow: i === 0, way: after(i * ROOF.apart.three, past(() => c.game.hero.pos, climbs(crew.deck, x, end))), first: (b) => { if (i === 0) b.rest('high', 1e4); if (!told) { told = true; c.game.cue('clip'); } } });
    // (and hardly a breath before the next car is to be heard)
  }, false, undefined, 0.3);
};

export const five: Beat = (c) => {
  if (c.fresh) c.game.put('roof');
  // the line stops; out of the haze beside it comes the other car, with five on its roof and one at its brake; and a plank goes over
  const two = twoCars(c.game), crew = crewOf(c.game); two.sends = (at, facing) => brakeGuard(c.game, two.far, at, facing);
  crew.wood = () => (two.plank ? PLANK.z : null); let started = false;
  // he hears it, the lens shows him where it comes from, the cars jerk, and the plank falls over with a bang; then their boots on it
  const { game } = c, { hero, cam } = game; let step = 0, jolt = false;
  // (to where the plank will lie, and the car comes into the picture by itself; until the first of them is over)
  const side = () => crew.deck.point(crew.deck.hx + 7, PLANK.z), shows = looksAt(cam, () => (two.state === 'brakes' || !crew.men.some((f) => f.alive && !f.line?.held && crew.deck.on(f.pos)) ? side() : null), hero.pos, () => Math.hypot(hero.vel.x, hero.vel.z) < 1.5);
  two.on = (e) => { if (e === 'stopped') { jolt = true; cam.shake(0.4); } if (e === 'plank' && jolt) { game.sound('plank', two.plank!.a); cam.shake(0.3); } };
  if (!c.fresh) game.sound('car-stop', side());
  two.five(c.fresh, () => started && crew.left === 0);
  return wave(c, () => {
    const { deck } = crew; started = true;
    for (let i = 0; i < 5; i++) {
      // (in a row along its edge, the first at the plank's end: the far car faces the other way)
      const stands = (): Vec => two.far.point(two.far.hx - 1.1 - (i % 2) * 0.7, -PLANK.z + (i - 1) * 1.05);
      crew.comes({
        role: CREW[(i + 2) % CREW.length], hp: ROOF.hp.five, flies: true,
        way: waits(stands, () => two.plank !== null || two.state === 'apart', () => after(0.2 + i * ROOF.apart.five, along([stands(), two.plank?.b ?? stands(), two.plank?.a ?? deck.point(deck.hx - 0.5, PLANK.z), deck.point(deck.hx - 1.3, PLANK.z)], ROOF.walk))),
        // the first one only knows the one with both hands, and takes a second about it
        first: i === 0 ? (b) => b.rest('swing', 1e4) : undefined,
      });
    }
  }, false, (dt) => {
    two.tick(); shows(dt);
    // (their boots are heard: on the other roof while it still rolls in beside him, and then on the wood)
    if ((step -= dt) > 0) return;
    const first = crew.men.find((f) => f.alive && !f.line && !crew.deck.on(f.pos, false, 0.05)), near = two.state === 'brakes' && Math.abs(two.far.pose.z - crew.deck.pose.z) < 14;
    if (first && (near || (two.plank && !two.far.on(first.pos, false, 0.05)))) { step = 0.42; game.sound('boots', first.pos); }
  });
};

export const ten: Beat = (c) => {
  if (c.fresh) c.game.put('roof');
  const pylon = new Pylon(crewOf(c.game).deck, out, p => c.game.sound('boots', p));
  const beat = wave(c, (crew) => {
    const { deck } = crew, spots = landings(deck, c.game.hero.pos);
    c.game.sound('pylon', deck.point(0, deck.hz));
    let i = 0;
    for (const [group, count] of ROOF.waves.entries()) for (let k = 0; k < count; k++, i++) {
      pylon.groups[group].push(crew.comes({
        role: i === 1 ? BAND : CREW[i % CREW.length],
        hp: ROOF.hp.ten * (i >= 8 ? ROOF.pair : 1), mul: ROOF.soft,
        // The rear guard of each middle group stays on his line after a throw.
        climbs: (group === 1 || group === 2) && k === count - 1 ? 0 : 1,
        post: pylon.post(group, k, i),
        way: drops(deck, spots[i], .4 + i * ROOF.apart.ten),
      }));
    }
  }, true, dt => { pylon.tick(dt); arrival.tick(dt); });
  const arrival = firstJump(c.game.cam, c.game.hero.pos, pylon.groups[0][0].pos);
  return { ...beat, shot: arrival.shot };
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
/** the bucket hangs in his left hand, and the stick in his right one shakes. Once for each body */
const shaky = new WeakSet<FoeBody>();
function shaking(body: FoeBody, game: Game): void {
  if (shaky.has(body)) return; shaky.add(body);
  const actor = body.body, stick = actor.sockets.gripR, rest = stick.rotation.z, draw = body.draw.bind(body), pail = bucketIn(actor);
  const carry = carryPail(actor, pail), wire = new Wire(), hand = new THREE.Vector3(), lip = new THREE.Vector3();
  let t = 0, last = body.foe;
  body.draw = (dt, him, move) => {
    if (last !== body.foe) { last = body.foe; t = 0; }
    draw(dt, him, move);
    t += dt;
    stick.rotation.z = rest + Math.sin(t * 41) * .045 + Math.sin(t * 27) * .03;
    carry(dt);
    hand.setFromMatrixPosition(pail.matrixWorld);
    lip.set(0, -.175 * actor.body.s, 0).applyMatrix4(pail.matrixWorld);
    const id = wire.step(dt, hand, lip, pail.userData.strike);
    if (id) game.sound(id, id === 'pail-wire' ? hand : lip);
  };
}
export const ho: Beat = (c) => {
  const { game } = c, crew = crewOf(game), { deck } = crew; if (c.fresh) game.put('roof');
  crew.clear(c.fresh);
  // out of the hatch (rides/cable-look.ts, LID), and to the edge of the roof, which is where he should not be
  const hatch = deck.point(0, -4.6), stands = deck.point(1.5, 0.9), up: Way = (t) => (t < 0.9 ? { p: { ...hatch, y: hatch.y - 1.5 + 1.55 * ease(t / 0.9) }, walks: false } : walks(hatch, stands, 2.2)(t - 0.9));
  let mind: Afraid | null = null, said = false, t = 0; game.sound('hatch', hatch);
  const kind = arrives({ ...OWN.baton, name: 'Ho', mind: (f, b) => (mind = new Afraid(f, b, deck)) }, past(() => game.hero.pos, up), () => { said = true; });
  const f = guard(game, deck, up(0)!.p, kind);
  shaking(dressed(game, f, HO), game);
  return {
    tick(dt) { crew.tick(); if (t < 1 && (t += dt) >= 1) game.cue('ho-out'); if (mind?.off) mind.since += dt; if (beaten(game)) return 'lost'; return said && mind?.gone ? 'done' : 'on'; },
    stop() { if (!f.gone) game.fight.remove(f); },
  };
};
