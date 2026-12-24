// The Windows Still Dark, its last part, after the ending: nothing is charged for any more, and in four homes the lamp has never been on. Mr Chiu knows whose they are, and doesn't like to
// knock. Three doors, and one thing to do behind each: a meter, a bulb, a chair. The fourth is his own. It leads from the bottom of the city to its rim, so it runs with the city and not with
// one district. (What stands in the homes is windows/homes.ts; the parts before it are ../west-market/the-windows-still-dark.ts and chius-book.ts.)
import type * as THREE from 'three/webgpu';
import type { Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import type { Outfit, RGB } from '../../../hero/garments';
import type { Offer } from '../../../zone/open';
import { placeIn } from '../../../zone/rooms/card';
import { StoryRoom } from '../../../zone/rooms/story-room';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import type { Standing } from '../../standing';
import { aims } from '../riverside/wall/who';
import { CHIU, open } from '../west-market/the-windows-still-dark';
import { BED, CARDS, CHAIR, DESK, furnishes, HOMES, LAMPS, METER, type Moves, pane, STALL, stall, type Which, windowAt } from './windows/homes';

const ID = 'the-windows-still-dark', GAME = 'three-front-doors', HIM = 'mr-chiu', HER = 'drawer-woman', FATHER = 'bulbs-father', MOTHER = 'bulbs-mother', GIRL = 'bulbs-girl', BOY = 'bulbs-boy', STICK = 'stick-man', PI = Math.PI, RAD = PI / 180, ALL = [0, 1, 2, 3] as const, DOORS = [0, 1, 2] as const;

// ---------------------------------------------------------------- who
const INK: RGB = [.028, .03, .036], SHOE: RGB = [.02, .017, .015];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * .6) as RGB, hem, flare: .05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.05, sole: .014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const ROLES: Readonly<Record<string, Role>> = {
  [HIM]: CHIU,
  [HER]: { seed: 5301, params: { sex: 1, age: 78, height: 1.5, build: -.1, muscle: -.4, skin: .44, headScale: 1.04, face: { cheek: .15, brow: .2, jawWidth: -.1 } }, outfit: wears([.07, .05, .08], .6, 1.85, { col: [.46, .45, .43], style: 'bun' }) },
  [FATHER]: { seed: 5317, params: { sex: 0, age: 36, height: 1.72, build: -.3, muscle: .2, skin: .42 }, outfit: wears([.06, .08, .075], .4, 1.4, { col: [.02, .018, .017], style: 'short' }) },
  [MOTHER]: { seed: 5332, params: { sex: 1, age: 33, height: 1.58, build: -.2, muscle: 0, skin: .37 }, outfit: wears([.15, .06, .05], .5, 1.6, { col: [.018, .015, .014], style: 'bun' }) },
  [GIRL]: { seed: 5348, params: { sex: 1, age: 6, height: 1.16, build: -.5, muscle: -.4, skin: .36, headScale: 1.2 }, outfit: wears([.3, .2, .07], .55, 1.6, { col: [.016, .014, .013], style: 'short' }) },
  [BOY]: { seed: 5361, params: { sex: 0, age: 9, neck: .008, height: 1.28, build: -.6, muscle: -.2, skin: .4, legRatio: .06, headScale: 1.14 }, outfit: wears([.05, .09, .13], .4, 1.6, { col: [.018, .016, .015], style: 'short' }) },
  [STICK]: { seed: 5377, params: { sex: 0, age: 73, height: 1.67, build: .1, muscle: -.1, skin: .47, headScale: 1.02, face: { brow: .4, noseLen: .3, jawWidth: .15 } }, outfit: wears([.1, .07, .035], .55, 1.8, { col: [.38, .37, .35], style: 'short', cut: 'brushed' }) },
};

// ---------------------------------------------------------------- what is kept, and what moves
interface Home { room: StoryRoom; m: Moves; dark: THREE.Group; lit: THREE.Group }
interface Things {
  homes: readonly Home[]; stall: THREE.Group; book: THREE.Group;
  /** what has happened behind the door he is in: nothing yet, she or he has said it, he has the thing, s since he gave it */ said: boolean; has: boolean; time: number;
  /** he has a bulb for them, and they have told him that they need one */ bulb: boolean; asked: boolean;
  /** Mr Chiu looks at his own hands: how far, now and soon */ hands: number; looks: boolean;
}
const place = (n: Which, x: number, z: number): Vec => placeIn(CARDS[n]!, x, z), turn = (n: Which, deg: number): number => CARDS[n]!.door.out + deg * RAD;
const ends = new WeakMap<Tools, () => void>(), things = new WeakMap<Tools, Things>(), over = (t: Tools): boolean => t.o.visit.quests.done(ID), step = (t: Tools): string | null => (t.o.visit.quests.on(ID) ? t.o.visit.quests.step(ID)?.id ?? null : null), chose = (t: Tools): string | null => t.o.visit.quests.chose(ID, 'window') ?? null;
const seen = (t: Tools, n: Which): boolean => !!t.o.visit.won.fallen[GAME]?.includes(n), lit = (t: Tools, n: Which): boolean => (n === 3 ? chose(t) === 'on' : over(t) || step(t) === 'own' || step(t) === 'window' || seen(t, n));
const inside = (t: Tools): Which | null => ALL.find((n) => things.get(t)!.homes[n]!.room.on) ?? null;
const at = (t: Tools, n: Which, x: number, z: number, turn: number, up = 0): Vec & { facing: number } => { const { room } = things.get(t)!.homes[n]!; return { ...room.spot(x, z, up), facing: room.way(turn * RAD) }; };
const waits = (n: Which): Vec & { facing: number } => { const { at: [x, y, z], out } = CARDS[n]!.door, a = 1.25, b = .75; return { x: x + Math.cos(out) * a + Math.sin(out) * b, y, z: z - Math.sin(out) * a + Math.cos(out) * b, facing: out - PI / 2 }; };

/** whose lamp burns, inside and as one sees it from the street */
function lamps(t: Tools): void { for (const n of ALL) { const { room, m, dark, lit: bright } = things.get(t)!.homes[n]!, on = lit(t, n); room.burns(on ? LAMPS[n]!.lit : LAMPS[n]!.dark); m.on.visible = on; m.off.visible = !on && !LAMPS[n]!.none; bright.visible = on; dark.visible = !on; } }
/** Who is where now: called as he goes in and out, and with every step */
function dress(t: Tools): void {
  const it = things.get(t); if (!it) return; const { cast, o } = t, now = step(t), n = inside(t), next = DOORS.find((i) => !seen(t, i)); it.said = it.has = it.looks = false; it.time = -1; cast.hide(...Object.keys(ROLES)); lamps(t); it.book.visible = false; it.stall.visible = !over(t) && now === 'doors' && !seen(t, 1);
  // (he goes ahead, and stands beside the next door, for he doesn't like to knock)
  const chiu = (p: Vec & { facing: number; sits?: number }): Standing => cast.put(HIM, p); if (n === null) { const door = now === 'doors' ? next : now === 'own' ? 3 : undefined; if (door !== undefined) chiu(waits(door)).bears = 'before'; return; }
  if (n === 0) { const done = lit(t, 0); cast.put(HER, { ...at(t, 0, 1.6, -.62, -50), sits: .45 }).bears = null; const { m } = it.homes[0]!; m.meter!.visible = !done; m.meter!.position.set(...METER); m.meter!.rotation.set(0, 0, 0); m.drawer!.position.z = DESK.front + (done ? 0 : .2); }
  if (n === 1) { cast.put(FATHER, at(t, 1, .05, -.75, 5)).bears = null; cast.put(GIRL, at(t, 1, .62, -.5, -10)).bears = null; cast.put(MOTHER, at(t, 1, -.75, -1.2, 25)).bears = 'before'; cast.put(BOY, at(t, 1, -1, .1, 60)).bears = 'folded'; }
  if (n === 2) { const done = lit(t, 2), s = cast.put(STICK, done ? { ...at(t, 2, CHAIR.x, CHAIR.z, 0), sits: CHAIR.up } : at(t, 2, -1.05, -.5, 65)); s.bears = null; if (done) looksUp(t, s); }
  if (n === 3) {
    const on = chose(t) === 'on'; if (over(t) && on) { const s = chiu({ ...at(t, 3, .55, -.78, 180), sits: .45 }); s.bears = null; s.looks = () => at(t, 3, .55, -1.25, 0, .76); it.book.visible = true; it.book.position.copy(v(at(t, 3, .55, -1.22, 0, .79))); it.book.rotation.set(-PI / 2, things.get(t)!.homes[3]!.room.way(0), 0, 'YXZ'); }
    else { const s = chiu({ ...at(t, 3, BED.x, BED.his, 90), sits: BED.up }); s.bears = null; s.looks = over(t) ? () => at(t, 3, 2, -.35, 0, 1.2) : null; } o.knows({ 'chiu-own-room': at(t, 3, 0, .4, 0) });
  } else o.knows({ 'chiu-own-room': HOMES[3]!.outside.at });
}
const v = (p: Vec): THREE.Vector3 => p as unknown as THREE.Vector3;
const looksUp = (t: Tools, s: Standing): void => { s.looks = () => at(t, 2, CHAIR.x + .02, CHAIR.z + .12, 0, 2.4); };

// ---------------------------------------------------------------- going in and out
const knocks = (t: Tools, n: Which, word = 'Knock'): Offer => ({ id: `${ID} door ${n}`, at: HOMES[n]!.outside.at, reach: 1.7, word, shut: 'Not with them behind you', press: () => { t.o.game.sound('table_tap', HOMES[n]!.outside.at); things.get(t)!.homes[n]!.room.enters(); } });
const goesOut = (t: Tools, n: Which): Offer => ({ id: `${ID} out ${n}`, at: at(t, n, 0, CARDS[n]!.size[1] / 2 - .45, 0), reach: 1, word: 'Go out', press: () => { things.get(t)!.homes[n]!.room.leaves(); } });
const once = (time: number, dt: number, s: number): boolean => time - dt < s && time >= s;
/** its lamp comes on, and one can see it from the street from now on */
function comesOn(t: Tools, n: Which): void { if (n !== 3) t.o.visit.fell(GAME, n); t.o.game.sound('lever', at(t, n, 0, 0, 0, 1.5)); lamps(t); t.o.soon(); }
/** He sits there and looks. `up`: from when on he may get up again */
function sits(t: Tools, p: Vec & { facing: number }, seat: number, tick: (time: number, dt: number) => void, up: () => boolean, then: () => void): boolean {
  const { o } = t, { input } = o; let time = 0; const may = (): boolean => time > .6 && up();
  const play: Playing = {
    hands: 'none', speaks: true, use: () => null, get prompt() { return may() ? { press: 'interact' as const, text: 'Get up' } : null; },
    tick(dt) { time += dt; tick(time, dt); const { x, y } = input.move, asks = input.consume('interact'); return may() && (asks || Math.hypot(x, y) > .3) ? 'done' : 'on'; },
    body: () => ({ pos: { x: p.x, y: p.y, z: p.z }, facing: p.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'sit', seat, armed: false, action: null, clip: null, blow: null }), stop() { input.letGo(); input.consume('interact', 9); },
  };
  return o.plays(play, (how) => { if (how === 'done') then(); });
}

// ---------------------------------------------------------------- the three doors
/** what goes on in each, once a tick; and what he can do there now */
interface Door { tick(dt: number): void; offers(): readonly Offer[]; to(): Vec | null }
/** She thinks a bill will follow. He takes the meter off the wall and gives it to her; she shuts it in a drawer, holds the drawer shut, and tries the switch */
function first(t: Tools): Door {
  const it = things.get(t)!, { o, cast } = t, { m } = it.homes[0]!, wall = at(t, 0, METER[0], METER[2] + .55, 0), her = at(t, 0, 1.15, -.35, 0);
  const takes: Offer = { id: `${ID} meter`, at: wall, reach: 1.15, word: 'Unscrew the meter', hold: 3, press: () => { it.has = true; m.meter!.visible = false; o.game.sound('steel_snap', wall); } }, gives: Offer = { id: `${ID} gives meter`, at: her, reach: 1.5, word: 'Give it to her', press: () => { it.time = 0; } };
  return {
    tick(dt) {
      if (lit(t, 0) && it.time < 0) return; if (!it.said) { if (o.near(her, 1.5) || o.near(wall, 1.2)) t.talks(`${ID}/drawer`, () => { it.said = true; }); return; } if (it.time < 0) return;
      // (she turns it over, in her lap)
      const was = it.time; it.time += dt; const { time } = it, g = m.meter!; if (was === 0) { it.has = false; g.visible = true; } if (time < 2.4) { g.position.set(1.42, .66 + Math.min(1, time) * .06, -.4); g.rotation.set(-1, .9, Math.min(PI, Math.max(0, time - .7) * 2.4)); }
      if (once(time, dt, 2.4)) { g.visible = false; cast.put(HER, { ...at(t, 0, 1.6, -.62, -115), sits: .45 }); o.game.sound('cloth', her); } if (time > 2.8) m.drawer!.position.z = DESK.front + .2 * Math.max(0, 1 - (time - 2.8) / .35); if (once(time, dt, 3.1)) o.game.sound('plank', at(t, 0, DESK.x, DESK.z, 0, .6)); if (once(time, dt, 4.8)) comesOn(t, 0);
    },
    offers: () => (lit(t, 0) || !it.said || it.time >= 0 ? [] : [it.has ? gives : takes]), to: () => (lit(t, 0) ? null : it.has || !it.said ? her : wall),
  };
}
/** They have sold them. There is a stall on the corner; he lifts the girl up to screw it in */
function secondDoor(t: Tools): Door {
  const it = things.get(t)!, { o, cast } = t, him = at(t, 1, .05, 0, 0), [x, y, z] = LAMPS[1]!.at;
  // (half a step before him: from where one comes to a halt in here the door is no farther than he is, and the nearest offer is the one that counts)
  const gives: Offer = { id: `${ID} gives bulb`, at: at(t, 1, .05, .45, 0), reach: 1.7, word: 'Give him the bulb', press: () => { it.time = 0; it.bulb = false; } };
  return {
    tick(dt) {
      if (lit(t, 1) && it.time < 0) return; if (!it.said) { if (!o.near(him, 2.2) || !o.calm) return; it.said = true; if (!it.bulb) { t.scene(null); t.scene('bulb'); t.cue('four-empty-sockets'); it.asked = true; } return; } if (it.time < 0) return;
      const was = it.time; it.time += dt; const { time } = it, k = Math.min(1, Math.max(0, time - .4) / .9) - Math.min(1, Math.max(0, time - 6.2) / .8), foot = at(t, 1, x + .04, z + .12, 180, Math.max(0, k) * .84);
      if (was === 0) { const s = cast.put(FATHER, at(t, 1, x, z - .24, 0)); s.bears = null; } if (time < 7.2) { const s = cast.put(GIRL, { ...foot, hangs: true }); s.bears = null; s.looks = () => at(t, 1, x, z, 0, y); }
      if (once(time, dt, 1.6)) o.game.sound('rattle', at(t, 1, x, z, 0, y)); if (once(time, dt, 3)) comesOn(t, 1); if (once(time, dt, 3.5)) { t.scene('bulb'); t.cue('bulb-goes-in'); } if (once(time, dt, 7.2)) cast.put(GIRL, at(t, 1, .5, .1, 0));
    },
    offers: () => (!lit(t, 1) && it.said && it.bulb && it.time < 0 ? [gives] : []), to: () => (lit(t, 1) ? null : him),
  };
}
/** He wants to see somebody else sit under it first */
function third(t: Tools): Door {
  const it = things.get(t)!, { o, cast } = t, { m } = it.homes[2]!, chair = at(t, 2, CHAIR.x, CHAIR.z, 0), before = at(t, 2, CHAIR.x, CHAIR.z + .5, 0); let asks = false, down = false;
  const sit: Offer = {
    id: `${ID} chair`, at: before, reach: 1.3, word: 'Sit down', press: () => {
      asks = false; down = sits(t, chair, CHAIR.up, (time, dt) => { if (once(time, dt, .7)) { m.on.visible = true; m.off.visible = false; it.homes[2]!.room.burns(LAMPS[2]!.lit); o.game.sound('lever', chair); } if (once(time, dt, 5.7)) { asks = true; t.scene('chair'); t.cue('sits-under-it'); } }, () => asks && t.quiet, () => {
        // (he waits till the chair is free)
        down = false; o.game.put({ at: at(t, 2, .75, .65, 0, .02), facing: at(t, 2, 0, 0, -140).facing }); comesOn(t, 2); it.time = 0; const s = cast.get(STICK), q = at(t, 2, CHAIR.x - .1, CHAIR.z + .42, 0); s.goes(q.x, q.z, q.facing, .7);
      });
    },
  };
  return {
    tick(dt) {
      if (it.time >= 0) { it.time += dt; if (it.time > 1 && !cast.get(STICK).walking && cast.get(STICK).st.mode !== 'sit') { const s = cast.put(STICK, { ...chair, sits: CHAIR.up }); looksUp(t, s); } return; }
      if (lit(t, 2) || it.said || !o.near(before, 2) || !o.calm) return; it.said = true; t.scene(null); t.scene('chair'); t.cue('a-chair-under-it');
    },
    offers: () => (!lit(t, 2) && it.said && !down && t.quiet ? [sit] : []), to: () => (lit(t, 2) ? null : before),
  };
}
function doors(t: Tools): Act {
  const it = things.get(t)!, all = [first(t), secondDoor(t), third(t)], knock = DOORS.map((n) => knocks(t, n)), left = (): Which[] => DOORS.filter((n) => !seen(t, n));
  const takes: Offer = { id: `${ID} bulb`, at: STALL.before, reach: 1.5, word: 'Take a bulb', press: () => { it.bulb = true; t.o.game.sound('pickup', STALL.at); } }, needs = (): boolean => it.asked && !it.bulb && !seen(t, 1), busy = (n: Which): boolean => it.time >= 0 && it.time < [5.4, 7.6, 1.2, 0][n]!;
  return {
    tick(dt) { const n = inside(t); if (n !== null && n !== 3) { if (!it.homes[n]!.room.busy) all[n]!.tick(dt); return; } if (n === null && !left().length && t.quiet) t.done(); },
    offers() { const n = inside(t); if (n === null) return [...left().map((i) => knock[i]!), ...(needs() ? [takes] : [])]; if (n === 3 || it.homes[n]!.room.busy) return []; return [...all[n]!.offers(), ...(busy(n) ? [] : [goesOut(t, n)])]; },
    // (the nearest of those that are still dark, but first the bulb, if they wait for one)
    to() { const n = inside(t); if (n !== null && n !== 3) return all[n]!.to() ?? at(t, n, 0, CARDS[n]!.size[1] / 2 - .5, 0); if (needs()) return STALL.before; const h = t.o.game.hero.pos, far = (i: Which): number => { const { at: p } = HOMES[i]!.outside; return Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z); }; if (it.bulb) return HOMES[1]!.outside.at; return left().sort((a, b) => far(a) - far(b)).map((i) => HOMES[i]!.outside.at)[0] ?? null; },
    count: () => ({ have: 3 - left().length, of: 3 }),
  };
}

// ---------------------------------------------------------------- the fourth
/** He has the key. He sits on his bed, and doesn't do anything about the dark */
function fourth(t: Tools): Act {
  const { room } = things.get(t)!.homes[3]!, in_ = knocks(t, 3, 'Go in'), him = at(t, 3, BED.x, BED.his, 0); let time = 0, begun = false; const says = (): boolean => t.talks(`${ID}/fourth`), again: Offer = { id: `${ID} fourth`, at: him, reach: 2.4, word: 'Talk', press: () => { says(); } };
  return { tick(dt) { if (!room.on || room.busy) { time = 0; begun = false; return; } time += dt; if (!begun && time > .8 && t.o.near(him, 2.3)) begun = says(); }, offers: () => (!room.on ? [in_] : room.busy ? [] : [...(begun ? [again] : []), goesOut(t, 3)]), to: () => (room.on ? him : HOMES[3]!.outside.at) };
}
/** What he has answered: the lamp, and Mr Chiu looks at his own hands; or the two of them in the dark, and all the way down the windows are on */
function answered(t: Tools): Act {
  const it = things.get(t)!, { room } = it.homes[3]!, on = chose(t) === 'on', out = goesOut(t, 3); let time = 0, sat = false;
  return {
    tick(dt) {
      if (!room.on) return; const was = time; time += dt; if (on) { if (was === 0) { const s = t.cast.put(HIM, { ...at(t, 3, BED.x, BED.his, 90), sits: BED.up }); s.bears = null; s.looks = null; it.book.visible = false; comesOn(t, 3); it.homes[3]!.m.on.visible = true; } if (once(time, dt, 1)) it.looks = true; if (once(time, dt, 1.8)) { t.scene('on'); t.cue('looks-at-his-hands'); } return; }
      if (!sat && time > .3) sat = sits(t, at(t, 3, BED.x, BED.tao, 90), BED.up, (s, d) => { if (once(s, d, 2)) { t.scene('dark'); t.cue('all-the-way-down'); } }, () => t.o.game.said?.(`${ID}/dark`) !== false && t.quiet, () => { t.o.game.put({ at: at(t, 3, -.2, .55, 0, .02), facing: room.way(0) }); });
    },
    offers: () => (room.on && !room.busy && (on ? time > 3 : sat) ? [out] : []), to: () => null,
  };
}
/** a week later: at his table with the right numbers, or on his bed, and two cups on the sill */
function after(t: Tools, fresh: boolean): Act {
  const it = things.get(t)!, { room } = it.homes[3]!, now = fresh && room.on ? answered(t) : null, in_ = knocks(t, 3), out = goesOut(t, 3); let said = false, away = !fresh;
  return {
    tick(dt) { if (room.on) { if (!away) { now?.tick!(dt); return; } if (!said && !room.busy && t.o.calm) { said = true; t.scene(null); t.scene('week-later'); t.cue('passing-by'); } return; } if (!away && !t.o.near(HOMES[3]!.outside.at, 60)) { away = true; t.scene(null); } if (away && !t.o.near(HOMES[3]!.outside.at, 60)) said = false; },
    offers: () => (!room.on ? (away ? [in_] : []) : !away && now ? now.offers!() : room.busy ? [] : [out]), to: () => null,
  };
}

// ---------------------------------------------------------------- once a picture
function moves(t: Tools, dt: number): void {
  const it = things.get(t)!, n = inside(t); if (n === null) return; const { room, m } = it.homes[n]!, { cast } = t; room.draw(); const arms = (s: Standing, k: number, x: number, y: number, z: number): void => { const f = s.facing, fx = Math.sin(f) * z, fz = Math.cos(f) * z; for (const [side, e] of [['L', 1], ['R', -1]] as const) { const ax = Math.cos(f) * e * x + fx, az = -Math.sin(f) * e * x + fz; aims(s, `arm${side}`, `fore${side}`, ax * .7, y - .5, az * .7, k); aims(s, `fore${side}`, `hand${side}`, ax, y, az, k); } };
  if (n === 1 && it.time > .4 && it.time < 6.8 && cast.has(GIRL)) { arms(cast.get(FATHER), 1, .1, .45, 1); if (it.time > 1.2) arms(cast.get(GIRL), Math.min(1, (it.time - 1.2) * 2), -.12, 1.6, .25); }
  if (n === 2 && cast.has(STICK)) { const s = cast.get(STICK), g = m.stick!, r = at(t, 2, 0, 0, 0), c = Math.cos(s.facing), d = Math.sin(s.facing), wx = s.pos.x - c * .3 + d * .22, wz = s.pos.z + d * .3 + c * .22, dx = wx - r.x, dz = wz - r.z, o = room.way(0); g.position.set(dx * Math.cos(o) - dz * Math.sin(o), 0, dx * Math.sin(o) + dz * Math.cos(o)); g.rotation.y = s.facing - o + PI / 2; }
  it.hands += Math.max(-dt, Math.min(dt, (it.looks ? 1 : 0) - it.hands)); if (n === 3 && it.hands > .01 && cast.has(HIM) && cast.get(HIM).st.mode === 'sit') { const s = cast.get(HIM); arms(s, it.hands, .12, .12, 1); s.looks = () => ({ x: s.pos.x + Math.sin(s.facing) * .4, y: s.pos.y + .75, z: s.pos.z + Math.cos(s.facing) * .4 }); }
}

export const story: Story = {
  quest: ID, giver: HIM, tells: (now, done) => (now === null ? !!done : ['doors', 'own', 'window'].includes(now)), roles: ROLES, places: { 'chiu-own-room': HOMES[3]!.outside.at },
  acts: { doors, own: fourth, window: fourth }, after, shot: (t) => things.get(t)?.homes.map((h) => h.room.shot).find((s) => s),
  stands: { [`${ID}/drawer`]: { at: place(0, .75, .1), facing: turn(0, 135) }, [`${ID}/fourth`]: { at: place(3, .25, -.1), facing: turn(3, -120) } },
  begin(t) {
    const { props, o } = t, { extras } = o.game, rooms = HOMES.map((h) => new StoryRoom(o, props, h, () => { dress(t); }));
    things.set(t, { homes: ALL.map((n) => { const { out } = CARDS[n]!.door, w = windowAt(n); return { room: rooms[n]!, m: furnishes(rooms[n]!, n), dark: props.add(pane(n, false), w, out), lit: props.add(pane(n, true), w, out) }; }), stall: props.add(stall, STALL.at, STALL.turn), book: props.add(open), said: false, has: false, time: -1, bulb: false, asked: false, hands: 0, looks: false });
    const extra = { tick: (dt: number) => { for (const r of rooms) r.tick(dt); }, draw: (dt: number) => { moves(t, dt); }, stop() {} }; extras.add(extra); ends.set(t, () => { extras.delete(extra); for (const r of rooms) r.stop(); });
  },
  sets(t) { if (inside(t) === null || !over(t)) dress(t); },
  end(t) { ends.get(t)?.(); ends.delete(t); things.delete(t); },
};
