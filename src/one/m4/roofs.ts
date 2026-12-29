// The fourth mission's beginning: the table on the roof beside the theatre, Fei and her lamp, the glide down the gorge into the Drowned Market, and the queue on the hall's stair.
import { Euler, Quaternion } from 'three/webgpu';
import type { Beat, Game, Playing } from '../../../pages/one/types';
import addresses from '../../../story/talks/m4/addresses.json';
import type { Vec } from '../../core/hook';
import { clamp, hash2 } from '../../core/rng';
import type { BoxCol } from '../../core/physics';
import cut from '../../look/hall/drum.json';
import type { Paint, Shape } from '../../look/hall/paints';
import { CREW } from '../../foes/clips/crew';
import { Cast, atHim, pictured, speaks, type Views } from './cast';
import type { Goes } from '../plain';
import { Crowd4, type Sits } from './crowd';
import { Party } from './fights';
import { FEI, FONG, YUN } from './folk';
import { BOARDS, DOWN, HALL_DOOR, onBridge, OUT, SEATS, STAIR, TABLE } from './where';
import { nearestOf, stillMen, type Waits } from '../../zone/stories/beats';

const PI = Math.PI, BOARD: Paint = { scan: 'wood-planks', tint: [0.6, 0.48, 0.34], wet: 0.5, grime: 0.6 }, RUN = BOARDS.from - BOARDS.to, LONG = Math.hypot(RUN, BOARDS.high), LEAN = Math.atan2(BOARDS.high, RUN);
/** three boards from the roof's floor up to the rail of its wall, and two blocks under them (the table's metres; drawn along +x, and turned) */
export function boards(s: Shape): void {
  const { x, from, high: up, half } = BOARDS, w = half * 2 / 3; s.at([x, 0, from], 90, () => {
    for (let i = 0; i < 3; i++) { const a = -half + i * w; for (let k = 0; k < 8; k++) { const u = k / 8, v = (k + 1) / 8, shift = 0.03 * ((i * 3) % 4); s.box([RUN * u - shift, up * u - 0.05 + up / 16, a + 0.01], [RUN * v + 0.02 - shift, up * u + up / 16, a + w - 0.01], BOARD, { shift: i }); } }
    for (const u of [0.45, 0.85]) s.box([RUN * u - 0.1, 0, -half + 0.08], [RUN * u + 0.1, up * u - 0.06, half - 0.08], { ...BOARD, tint: [0.3, 0.23, 0.17] }, { bevel: 0.01 });
  });
}
/** in the city: one slope, without a step in it */
export const boardSolids = (): BoxCol[] => { const { x, from, to, high: up, half } = BOARDS, m = TABLE.to(x, up / 2 - 0.05, (from + to) / 2), q = new Quaternion().setFromEuler(new Euler(0, TABLE.out + PI / 2, LEAN, 'YXZ')); return [{ ...m, hx: LONG / 2, hy: 0.05, hz: half, rot: { x: q.x, y: q.y, z: q.z, w: q.w } }]; };
/** which lines of a talk are whose */
export const linesOf = (talk: { steps: readonly object[] }): Record<string, string[]> => { const out: Record<string, string[]> = {}; for (const s of talk.steps as { who?: string; id?: string }[]) if (s.who && s.id) (out[s.who] ??= []).push(s.id); return out; };

/** round the table in the yard, each on a stool */
export function table(game: Game, /** nobody speaks: they sit there and wait for him */ waits = false): Cast {
  const c = Cast.in(game), lines = linesOf(addresses);
  for (const [name, role] of [['fong', FONG], ['fei', FEI], ['yun', YUN]] as const) { const q = SEATS[name], s = c.has(name) ?? c.put(name, role, { x: q.x, y: 0, z: q.z, facing: q.facing }); s.st.mode = 'sit'; s.st.seat = q.seat; s.looks = atHim(game); s.speaks = waits ? null : speaks(game, lines, name); }
  return c;
}
/** all four first, then whoever speaks, across the bowls. (From behind his back the hat stood before old Mrs Fong, who speaks first) */
const VIEWS: Views = { all: [-1.25, 2.35, -4.4, 0.5, 0.95, 0.1, 34], fong: [-0.6, 1.5, -0.85, 0.2, 1.08, 1.02, 32], fei: [-0.5, 1.42, -0.75, 1.55, 1.05, 0.1, 32], yun: [0.5, 1.42, -0.85, -1.55, 1.05, -0.1, 32], tao: [0.5, 1.2, 0.25, 0, 1.45, -1.4, 36] };
export const talkAtTable: Beat = ({ game }) => { game.hero.umbrella = true; game.put('table'); table(game); return pictured(game, 'addresses', linesOf(addresses), VIEWS); };

/** The air between the walls is cold and falls. It draws him down faster than the umbrella alone would let him, or he would hang over the market for a minute: from the roof to it
 *  it is 120 m down and as far across. `range` includes the bend around the theatre. */
const FALLS = 9;
export function wind(hero: Pick<Game['hero'], 'pos' | 'vel' | 'st'>, to: typeof DOWN[number], range: number, dt: number): void {
  const { pos, vel } = hero, drop = pos.y - to.at.y;
  if (hero.st !== 'glide' || drop < 0.3) return;
  const v = Math.max(4, Math.hypot(vel.x, vel.z)), long = Math.max(2, range - to.r * 0.5);
  const sink = clamp(drop * v / long, 1.2, FALLS), most = 26 * dt;
  vel.y += clamp(-sink - vel.y, -most, most);
  // Under the lee of the eaves the wind slackens. Give the umbrella room to turn
  // above a narrow street. Drag takes speed off both axes, without aiming for him.
  const lee = clamp((8 - range) / 5, 0, 1) * clamp((27 - drop) / 10, 0, 1);
  const drag = Math.exp(-9 * lee * dt);
  vel.x *= drag; vel.z *= drag;
}
const level = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** From the boards at the roof's rim, under the umbrella: down on the bare end of a street over the gorge, and from there on to the market's bridge. `city`: he is in the
 *  city's metres from the first step over the rim on */
export const glide = (city: Game): Beat => ({ game, fresh }) => {
  const { hero } = city, c = table(game), fei = c.has('fei')!; hero.umbrella = true; if (fresh) game.put('start'); const [first, last] = DOWN as [typeof DOWN[0], typeof DOWN[0]];
  // (she is at the window with the lamp before him)
  fei.speaks = null; fei.st.mode = 'move'; const L = game.marks.lamp!.at; if (fresh) fei.put(L.x, L.z, -PI / 2); else fei.goes(L.x, L.z, -PI / 2, 4.6);
  const rides = city.aboard; /* (over the gorge no district's edge sends him back) */ city.aboard = () => true; let air = 0, off = false, past = false, out = false; const roof = (p: Vec): boolean => p.y > TABLE.at.y - 3, over = (p: Vec): boolean => level(p, first.at) < first.r + 5 && Math.abs(p.y - first.at.y) < 1.5, high = (p: Vec): boolean => TABLE.from(p).y > BOARDS.high - 0.35, next = (): Vec => (past ? last.at : out ? first.at : OUT);
  // A full bar carries the umbrella for twenty seconds. The two descents together
  // take longer. A breath on the street leaves time to turn on the way to the bridge.
  const onStreet = () => hero.grounded && over(hero.pos), ready = () => hero.stamina >= 65;
  const playing: Goes = {
    get count() { return onStreet() && !ready() ? 'Catch your breath here' : null; },
    /** (in the city's own metres: this beat is not told in the roof's) */
    get to() { const p = hero.pos; if (roof(p) && hero.grounded && !high(p)) { const q = TABLE.from(p); return Math.abs(q.x - BOARDS.x) < BOARDS.half && q.z < BOARDS.from + 1 ? TABLE.to(BOARDS.x, BOARDS.high, BOARDS.to + 0.3) : TABLE.to(BOARDS.x, 0, BOARDS.from + 0.7); } return /* (he flies there: the arrow showed the way on foot) */ { ...next(), sees: true } as Vec; },
    hands: 'walk', tick(dt) {
      const p = hero.pos; if (!out && p.z > OUT.z - 9 && p.y < TABLE.at.y + 4) out = true; if (!past && ((hero.grounded && over(p)) || p.y < first.at.y - 1.5)) past = out = true; const to = past ? last : first;
      wind(hero, to, out ? level(p, to.at) : level(p, OUT) + level(OUT, to.at), dt); air = hero.grounded || hero.st === 'glide' ? 0 : air + dt; if (hero.st === 'glide') off = true; return hero.grounded && onBridge(p) ? 'done' : 'on';
    },
    get prompt() {
      if (air > 0.25) return { press: 'jump' as const, text: 'Hold: the umbrella' };
      if (onStreet()) return ready() ? { press: 'jump' as const, text: 'Jump and hold to the bridge' } : null;
      const p = hero.pos;
      return !off && hero.grounded && roof(p) && high(p) ? { press: 'jump' as const, text: 'Jump, and hold: the umbrella' } : null;
    },
    stop() { city.aboard = rides; },
  };
  return playing;
};

/** the flights of the stair from the ring down to the hall, from the top one to the foot: where each begins below and ends above (the hall's metres) */
export const FLIGHTS: readonly { from: Vec; to: Vec }[] = (cut.flights as unknown as number[][]).slice(17, 34).map(([ax, ay, az, bx, by, bz]) => ({ from: { x: ax!, y: ay!, z: az! }, to: { x: bx!, y: by!, z: bz! } })).reverse();
/** who sits on the stair: one to a step on their luggage, on its outer side, and a way beside them; and whoever stands about on the ring at its head */
const queues = new WeakMap<Game, Crowd4>();
export function queue(game: Game): Crowd4 {
  const was = queues.get(game); if (was) return was;
  const sits = Array.from({ length: 20 }, (_, i): Sits => { const f = FLIGHTS[Math.floor(i / 5)]!, k = 0.9 - (i % 5) * 0.2, dx = f.to.x - f.from.x, dz = f.to.z - f.from.z, l = Math.hypot(dx, dz) || 1, m = { x: f.from.x + dx * k, z: f.from.z + dz * k }, r = Math.hypot(m.x, m.z), out = 0.86; return { at: { x: m.x + m.x / r * out, y: f.from.y + Math.round((f.to.y - f.from.y) * k / 0.16) * 0.16, z: m.z + m.z / r * out }, facing: Math.atan2(-dx / l, -dz / l) - 0.5 + hash2(i, 2), seat: 0.36, holds: i % 3 ? [] : ['bag'] }; });
  const stands = Array.from({ length: 9 }, (_, i): Sits => { const a = -0.62 + 0.085 * i + 0.03 * hash2(i, 3), r = 29.3 - 0.5 * (i % 2); return { at: { x: Math.sin(a) * r, y: STAIR.head.y, z: Math.cos(a) * r }, facing: a + PI + (hash2(i, 6) - 0.5), pose: (['fold', 'bag', 'talk', 'pockets', 'listen', 'hip'] as const)[i % 6], holds: i % 6 === 1 ? ['bag'] : i % 4 === 0 ? ['pack'] : [], child: i % 7 === 5 }; });
  const q = new Crowd4(game, [...sits, ...stands], false); queues.set(game, q); game.extras.add(q); return q;
}
export function noQueueThere(game: Game): void { const q = queues.get(game); if (!q) return; q.stop(); game.extras.delete(q); queues.delete(game); }
/** on the stair, or right at its head, a fight treads off the chalk; so long of it, and the queue has lost its places (s) */
const TRODDEN = 5;
/** He has gone by the men, or never met them: he fell off the ring, or came down under the umbrella. After so long in the hall they are down the stair too, and nothing of it holds him up there any more (s) */
const PAST = 3;
/** at the head of the stair, or on it (the hall's metres) */
const on = (p: Vec): boolean => p.y < STAIR.head.y - 0.5 || (Math.hypot(p.x - STAIR.head.x, p.z - STAIR.head.z) < 2.4);
/** Four of them come along the ring. Then down the stair, past the queue, into the hall's middle */
export const stairs: Beat = ({ game, fresh }) => {
  const { hero } = game; if (fresh) game.put('ward'); queue(game);
  const party = new Party(game, HALL_DOOR), { head, foot } = STAIR; let came = false, trod = 0, done = false, t = 0, past = 0;
  const next = nearestOf(() => party.up, () => hero.pos, (p) => HALL_DOOR.from(p)), playing: Goes & Pick<Waits, 'still'> = {
    get still() { return came && !done ? stillMen(party.up.length, 4, 'Beat the guards on the ring', 'Beat the last guard on the ring') : null; }, get to() { const p = hero.pos; return party.up.length ? next() : /* (in at the gap of the ring's railing, and round on to the first step) */ !came || (p.y > head.y - 0.6 && p.z > 23.2) ? { ...STAIR.gap } : p.y > 1.2 ? { .../* (from landing to landing: seventeen flights) */ (FLIGHTS.find((f) => f.from.y < p.y - 0.45)?.from ?? foot) } : /* (round the noodle bar) */ p.z < -11.6 ? (p.x > 3.7 ? { x: 4.3, y: 0, z: -10.8 } : { x: 4.3, y: 0, z: -15 }) : game.marks.mid!.at; },
    tick(dt) {
      t += dt; if (game.fight.fighter.down || hero.dead) return 'lost'; const h = hero.pos;
      if (!came && h.y > head.y - 2 && (Math.hypot(h.x - head.x, h.z - head.z) < 8 || t > 40)) { came = true; for (const [i, k] of ['shield', 'baton', 'shield', 'baton'].entries()) { const a = -0.86 - 0.05 * i, r = 26 + 1.2 * (i % 2); party.comes(k, { x: Math.sin(a) * r, y: head.y, z: Math.cos(a) * r }, a + PI / 2, k === 'baton' ? CREW[i] : undefined); } }
      party.tick(dt); const { up } = party, at = up.map((f) => HALL_DOOR.from(f.pos));
      if (at.some((p) => Math.hypot(p.x - h.x, p.z - h.z) < 4) && (on(h) || at.some(on))) trod += dt;
      past = !done && h.y < 1.5 ? past + dt : 0; if (past > PAST) { came = done = true; party.clear(); game.mark('stair', 'lost'); }
      if (came && !done && !up.length) { done = true; game.mark('stair', trod > TRODDEN ? 'lost' : 'kept'); }
      return done && h.y < 1 && Math.hypot(h.x, h.z - 9.4) < 4 ? 'done' : 'on';
    },
    get count() { return came && !done ? `${4 - party.up.length} of 4` : null; },
    stop() { party.clear(); },
  };
  return Object.assign(playing, { party, trod: () => trod });
};
