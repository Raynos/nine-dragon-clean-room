// Twelve a Minute. A whole street on the public stair up the cliff has said yes to the night without power, and one woman says no: her son breathes by a machine. Tao breathes for him by hand,
// half a minute long, and then somebody knocks. Open, and the man from downstairs has the bag, exactly in time; shut, and it takes a battery from under somebody else's bed in the White Wards.
// It is told in two districts, so it runs with the city and not with one of them. The door, the sheet of paper and the flat are src/districts/kite-stair/tam-flat.ts.
import * as THREE from 'three/webgpu';
import type { Extra, Lens, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { bag, BAG, battery, bellows, before, cabbage, collar, door, DOORS, END, FLAT, HER_STREET, HIS_STREET, INWARD, lastTick, lever, MACHINE, newNote, notes, OUTWARD, sheet, SHEET_AT, SITS, sixNames, SWITCH, tape, TOP, tube } from '../../../districts/kite-stair/tam-flat';
import { wears } from '../../../districts/sunken-court/folk';
import { mark } from '../../../districts/white-wards/where';
import type { RGB } from '../../../hero/garments';
import type { HeroState } from '../../../hero/state';
import { BLACK, INOX, p, plain } from '../../../look/things/make';
import type { Shape, V3 } from '../../../look/parts/shape';
import { Sounds } from '../../../side/sounds';
import { indoors } from '../../../zone/city/now';
import type { Offer } from '../../../zone/open';
import { Within } from '../../../zone/open/rooms';
import { comesIn, DOORWAY, goesOut, holds, into, placeIn, type Bulb } from '../../../zone/rooms/card';
import { RoomLens } from '../../../zone/rooms/lens';
import { finishOf, shadeOf, wall } from '../../../zone/rooms/shell';
import { Props } from '../../../zone/stories/props';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import { bears, type Bearing } from '../../bearing';

const ID = 'twelve-a-minute', RAD = Math.PI / 180, MAN = 'man-downstairs', SHE = 'mrs-tam', HATTED = 'mrs-tam in her hat', HIN = 'hin', NURSE = 'clinic-nurse', FIVE = [0, 1, 2, 3, 4].map((n) => `on the stair ${n}`);
/** a place in the flat, and a way to face in it: 0 looks to its door */ const at = (x: number, z: number, up = 0): Vec => placeIn(FLAT, x, z, up), way = (turn: number): number => FLAT.door.out + turn * RAD;
const stood = (x: number, z: number, turn: number): { x: number; y: number; z: number; facing: number } => ({ ...at(x, z), facing: way(turn) });

// ---------------------------------------------------------------- who
const DARK = { col: [.02, .017, .015] as RGB, style: 'short' as const }, BUN = { col: [.045, .04, .038] as RGB, style: 'bun' as const }, TAM: Role = { seed: 9411, params: { sex: 1, age: 46, height: 1.58, build: -.15, muscle: .15, skin: .41, face: { cheek: .15, fat: -.15, brow: -.05 } }, outfit: wears([.12, .15, .17], .55, 1.35, BUN) };
const COATS: readonly RGB[] = [[.17, .07, .05], [.06, .1, .13], [.15, .13, .08], [.07, .12, .09], [.13, .08, .13]];
const ROLES: Readonly<Record<string, Role>> = {
  // (a vest that was white, over an old man's arms)
  [MAN]: { seed: 9433, params: { sex: 0, age: 60, height: 1.68, build: .3, muscle: .15, skin: .43, face: { fat: .2, jawWidth: .2, brow: .1, noseLen: .1 } }, outfit: wears([.36, .35, .31], .9, .32, { col: [.24, .235, .23], style: 'short' }) },
  [SHE]: TAM, [HATTED]: { ...TAM, outfit: { ...wears([.2, .07, .06], .62, 1.8, { ...BUN, under: true }), hat: { col: [.3, .22, .12], radius: .2, height: .1, tilt: .04 } } },
  [HIN]: { seed: 9457, params: { sex: 0, age: 14, height: 1.5, build: -.55, muscle: -.3, skin: .39, headScale: 1.05, face: { fat: -.15, eyeSize: .1 } }, outfit: wears([.22, .3, .36], .45, 1.8, { ...DARK, cut: 'brushed' }) },
  [NURSE]: { seed: 9473, params: { sex: 1, age: 38, height: 1.61, build: -.05, muscle: 0, skin: .4, face: { cheek: .1 } }, outfit: wears([.46, .5, .47], .6, 1.5, { col: [.02, .018, .016], style: 'bun' }) },
  ...Object.fromEntries(FIVE.map((who, i) => [who, { seed: 9490 + i * 23, params: { sex: i % 2 ? 0 : 1, age: 27 + (i * 17) % 44, height: (i % 2 ? 1.71 : 1.57) + (i % 3) * .02, build: -.2 + (i % 3) * .2, muscle: 0, skin: .4 + (i % 3) * .02 }, outfit: wears(COATS[i]!, .5, 1.7, i % 2 ? DARK : BUN) } satisfies Role])),
};

// ---------------------------------------------------------------- the open door, and what is behind it
const LANDING = p('concrete-stained', [.62, .58, .54], { grime: .7 }), SIDES = p('plaster-teal', [.7, .72, .66], { grime: .8 }), RAIL = p('metal-flaking', [.6, .62, .6], { grime: .6 });
/** the room's wall with a hole in it where the door was; the landing before it, and the stair that goes down from there to the left. In the flat's own metres */
function landing(s: Shape): void {
  const [w, d, h] = FLAT.size, e = DOORWAY / 2, f = finishOf(FLAT), z = d / 2; for (const left of [w / 2, -e]) s.at([left, 0, z], 180, () => { wall(s, f, w / 2 - e, h, 0); }); s.box([-e, 2.16, z + .001], [e, h, z + .1], SIDES);
  for (const x of [-e - .08, e]) s.box([x, 0, z - .06], [x + .08, 2.18, z + .14], f.band); s.box([-e - .08, 2.1, z - .06], [e + .08, 2.18, z + .14], f.band); s.at([-e, 0, z - .02], 82, () => { s.box([-.98, 0, -.04], [0, 2.08, 0], { scan: 'wood-dark', tint: [1.5, 1, .75], grime: .6 }); });
  const far = z + 2.5; s.box([-e - .5, -.12, z], [w / 2 + .4, 0, far], LANDING); s.box([-w / 2 - 3, -2.6, far], [w / 2 + .5, h + .4, far + .1], SIDES); s.box([w / 2 + .4, 0, z], [w / 2 + .5, h + .4, far], SIDES); s.box([-w / 2 - 3, h, z], [w / 2 + .5, h + .1, far], SIDES); s.box([-w / 2 - 3, -2.6, z + .02], [-e - .5, h, z + .08], SIDES);
  for (let i = 0; i < 9; i++) s.box([-e - .5 - (i + 1) * .3, -.2 * (i + 1) - .14, z + .1], [-e - .5 - i * .3, -.2 * (i + 1), far], LANDING); s.tube([[-e - .5, .95, far - .1], [-e - 3.2, -.87, far - .1]], .025, RAIL, 8); for (let i = 0; i < 5; i++) s.tube([[-e - .5 - i * .66, -.45 * i, far - .1], [-e - .5 - i * .66, .95 - .45 * i, far - .1]], .012, RAIL, 5);
}
/** how low a step lies there */ const STEPS = (n: number): number => -.2 * n;
/** where the five stand: on the landing, and down the stair */ const BEHIND: readonly (readonly [number, number, number, number])[] = [[.42, 3.1, 0, 190], [-.42, 3.15, 0, 170], [.02, 3.8, 0, 180], [-1.35, 3.5, 2, 158], [-1.95, 3.1, 4, 146]];
const shoes = (s: Shape): void => { for (const x of [-.07, .07]) { s.box([x - .04, 0, -.12], [x + .04, .022, .13], BLACK, { bevel: .01 }); s.box([x - .037, .02, -.12], [x + .037, .07, .02], plain([.05, .035, .025], { wet: .3 }), { bevel: .015 }); s.box([x - .037, .02, .02], [x + .037, .05, .12], plain([.05, .035, .025], { wet: .3 }), { bevel: .015 }); } };
/** her door as far as the chain: the dark behind it, the leaf swung out a hand's breadth */
const ajar = (s: Shape): void => { door(true)(s); s.quad([-.5, .06, .092], [.5, .06, .092], [.5, 2.08, .092], [-.5, 2.08, .092], plain([.012, .01, .009])); s.at([-.5, 0, .1], -24, () => { s.box([0, .06, 0], [.98, 2.06, .045], p('metal-green', [.55, .62, .58], { grime: .8 }), { bevel: .008 }); }); s.tube(Array.from({ length: 9 }, (_, i): V3 => { const u = i / 8; return [.36 + u * .13, 1.18 - Math.sin(Math.PI * u) * .05, .48 - u * .36]; }), .006, INOX, 5); };

// ---------------------------------------------------------------- what stands how
type Name = 'his' | 'hers' | 'ajar' | 'sheet' | 'tick' | 'six' | 'notes' | 'new' | 'cabbage' | 'battery' | 'bellows' | 'lever' | 'tape' | 'hose' | 'collar' | 'line' | 'bag' | 'landing' | 'shoes';
interface Things {
  all: Record<Name, THREE.Group>; lens: RoomLens; extra: Extra; sounds: Sounds | null; /** he is in there */ room: Within | null; busy: boolean; /** the machine breathes */ runs: boolean; /** who has the bag: it hangs on the bed, or lies in his hands, or in the man's */ has: 'bed' | 'tao' | 'man'; /** the door stands open */ open: boolean;
  /** s since air went in; and s until the bag is round again */ since: number; press: number; /** he shakes his head (s) */ shakes: number; /** m his chest is up */ time: number; /** the battery: under the bed, before it, in his arms, on the floor of the flat */ battery: 'none' | 'bed' | 'slides' | 'lies' | 'arms' | 'home'; slides: number; /** what comes in so many seconds of the game */ soon: { s: number; does(): void }[];
}
const things = new WeakMap<Tools, Things>(), CYCLE = 5;
const chose = (t: Tools): string | null => t.o.visit.quests.chose(ID, 'door') ?? null, dark = (t: Tools): boolean => t.o.visit.quests.on('m20'), over = (t: Tools): boolean => t.o.visit.quests.done(ID), lays = (g: THREE.Object3D, q: Vec, yaw = 0): void => { g.visible = true; g.position.set(q.x, q.y, q.z); g.rotation.set(0, yaw, 0); };
/** how full his chest is so many seconds after a breath went in: up in under a second, held, and slowly down */
const chest = (s: number): number => (s < .85 ? Math.sin(s / .85 * Math.PI / 2) : s < 1.2 ? 1 : s < 3.3 ? .5 + .5 * Math.cos((s - 1.2) / 2.1 * Math.PI) : 0);
/** the end of the hose, before his throat */ const NECK: V3 = [SITS.x - .135, 1.07, SITS.z + .01];
/** the bed in the ward, the place before it, and where the nurse stands; the battery comes out from under it */
const WARD = mark(5, -.98, -1.85, 180, .05), LIES = mark(5, -1.05, -2.2, 8, .05), UNDER = mark(5, -1.75, -2.3, 8, .05), STANDS = mark(5, -.45, -2.75, -40, .05);
const HER_DOOR = before(HER_STREET, DOORS, .95), WINDOW = before(HER_STREET + 1.4, .7, -.4);

/** who is there now, and what lies there. In the flat, or on the street */
function sets(t: Tools, step: string | null): void {
  const it = things.get(t)!, { all } = it, { cast, o: { visit: { quests } } } = t, late = quests.late(ID), done = over(t), way = chose(t);
  if (it.room) { inside(t, step); return; }
  cast.hide(...Object.keys(ROLES)); for (const g of Object.values(all)) g.visible = false;
  lays(all.his, before(HIS_STREET, DOORS, 0), OUTWARD); lays(all.sheet, before(HIS_STREET + SHEET_AT.up, SHEET_AT.a, .02), OUTWARD); lays(all.hers, before(HER_STREET, DOORS, 0), OUTWARD); lays(all.notes, before(HER_STREET, DOORS, 0), OUTWARD);
  if (done || late) lays(all.tick, before(HIS_STREET + SHEET_AT.up, SHEET_AT.a, .02), OUTWARD); if (late || (done && way === 'open')) lays(all.six, before(HIS_STREET + SHEET_AT.up, SHEET_AT.a, .02), OUTWARD); if (done && way === 'shut') lays(all.new, before(HER_STREET, DOORS, 0), OUTWARD);
  if (late) return;
  if (!done) { if (step === null || step === 'sheet' || step === 'flat') { const s = cast.put(MAN, { ...before(HIS_STREET, 1.2, .75), y: HIS_STREET, facing: OUTWARD - .25 }); s.bears = 'hip'; } ward(t, step); return; }
  if (way !== 'open') return;
  // the dark night: the stair is full of people, and the bag goes from one to the next
  if (dark(t)) { const m = cast.put(MAN, { ...before(HER_STREET, .35, .8), y: HER_STREET, facing: OUTWARD + .5 }); m.bears = 'shows'; m.looks = null; it.has = 'man'; FIVE.forEach((who, i) => { const s = cast.put(who, { ...before(HER_STREET, 1.15 + i * .62, .85 + (i % 2) * .45), y: HER_STREET, facing: OUTWARD - 1.2 + (i % 3) * .2 }); s.bears = i % 2 ? 'folded' : 'before'; s.looks = () => m.pos; }); }
}
/** the bed in the ward, for as long as it matters */
function ward(t: Tools, step: string | null): void {
  const it = things.get(t)!;
  // (she stays there while he goes off with it)
  if (step === 'clinic' || step === 'battery') t.cast.put(NURSE, { ...STANDS.at, facing: STANDS.facing }).bears = 'before'; it.battery = step === 'clinic' ? 'bed' : step === 'battery' ? 'arms' : 'none';
}
/** and in the flat */
function inside(t: Tools, step: string | null): void {
  // (it is over: who is in there stays as he stands, and what they do now is `after`)
  const it = things.get(t)!, { cast } = t, { all } = it; if (!it.room || (step === null && over(t))) return;
  for (const g of Object.values(all)) g.visible = false; const h = cast.put(HIN, { ...stood(SITS.x, SITS.z, -90), sits: .54 }); h.bears = null;
  lays(all.lever, at(...XZ(SWITCH)), FLAT.door.out); lays(all.collar, at(0, 0), way(-90)); lays(all.bellows, at(...XZ(TOP)), FLAT.door.out);
  if (step === 'flat' || step === null) cast.put(SHE, stood(-1.15, -.55, 25)).bears = 'folded'; if (step === 'bag') { it.runs = false; it.has = 'tao'; const s = cast.put(SHE, { ...stood(END.x, END.z, 15), sits: .52 }); s.bears = null; }
  if (step === 'door' || step === 'open' || step === 'shut') { it.runs = false; it.has = 'tao'; cast.put(SHE, stood(-1.1, -.5, 60)).bears = 'nurses'; }
  if (step === 'clinic') { it.runs = true; it.has = 'bed'; cast.put(SHE, stood(-1.1, -.5, 40)).bears = 'folded'; }
  if (step === 'battery') { it.runs = true; it.has = 'bed'; cast.put(SHE, stood(-.75, .1, 10)).bears = 'before'; }
  opens(t, step === 'open'); it.battery = 'none'; ward(t, step === 'clinic' ? step : null); if (step === 'battery') { it.battery = 'home'; if (has(t)) t.o.game.hero.empty(); }
}
const has = (t: Tools): boolean => t.o.game.hero.people.some((x) => x.id === 'battery');
const XZ = (v: V3): [number, number, number] => [v[0], v[2], v[1]];
/** the door of the flat, open or shut; and the lamp out on the landing burns only then */
function opens(t: Tools, on: boolean): void {
  const it = things.get(t)!, { cast } = t; it.open = on; if (on) it.room!.without.add('door'); else it.room!.without.delete('door'); if (on) lays(it.all.landing, at(0, 0), FLAT.door.out); else it.all.landing.visible = false;
  burns(on ? [...FLAT.lamps.slice(0, 3), { at: [.3, 2.4, 2.75], colour: [1, .78, .5], power: 9, bare: true }] : FLAT.lamps); if (!on) { cast.hide(MAN, ...FIVE); return; }
  cast.put(MAN, stood(0, 2.35, 180)).bears = 'before'; FIVE.forEach((who, i) => { const [x, z, n, turn] = BEHIND[i]!, s = cast.put(who, { ...stood(x, z, turn), y: at(0, 0, STEPS(n)).y, hangs: true }); s.bears = i % 2 ? 'before' : 'loose'; });
}
const burns = (all: readonly Bulb[]): void => { indoors(all.map((l) => { const q = at(l.at[0], l.at[2], l.at[1]); return { at: [q.x, q.y, q.z] as const, colour: l.colour, power: l.power, shade: shadeOf(FLAT, l) }; })); };

// ---------------------------------------------------------------- in and out
/** under the dark: he is in the flat, and all is there as at this step */
function enters(t: Tools, step: string, then?: () => void): void {
  const it = things.get(t)!, { o } = t; if (it.busy || it.room) return; it.busy = true;
  const work = async (): Promise<void> => { const props = new Props(o.game); try { it.room = new Within(o, 'kite-stair', FLAT, props); } catch (e) { props.stop(); throw e; } t.cast.hide(...Object.keys(ROLES)); inside(t, step); o.game.put(comesIn(FLAT)); await Promise.race([props.readies(), new Promise((r) => { setTimeout(r, 4000); })]); };
  void (o.covered?.(work) ?? work()).then(() => then?.()).catch((e: unknown) => { console.warn('her door:', e); leaves(t); }).finally(() => { it.busy = false; o.input.consume('interact', 9); });
}
/** the flat is gone, whoever took him out of it */
function leaves(t: Tools): void { const it = things.get(t)!; if (!it.room) return; it.room.end(); it.room = null; it.lens.update(0, null); it.open = false; if (it.has !== 'man') it.has = 'bed'; it.runs = true; sets(t, t.o.visit.quests.step(ID)?.id ?? null); }
function goes(t: Tools): void { const it = things.get(t)!, { o } = t; if (it.busy) return; it.busy = true; const work = (): void => { leaves(t); o.game.put(goesOut(FLAT)); }; void (o.covered?.(work) ?? Promise.resolve(work())).finally(() => { it.busy = false; o.input.consume('interact', 9); }); }
const out = (t: Tools): Offer => ({ id: `${ID} out`, at: at(0, FLAT.size[1] / 2 - .3), reach: 1.2, word: 'Go out', press: () => { goes(t); } });
const soon = (t: Tools, s: number, does: () => void): void => { things.get(t)!.soon.push({ s, does }); };
const sound = (t: Tools, name: string, from: Vec, loud = 1): void => { const { hero, cam } = t.o.game; things.get(t)?.sounds?.play(name, from, loud, { ...hero.pos, y: hero.pos.y + 1.6 }, cam.yaw); };
/** two, and then one more */ const KNOCK = [0, .24, .85] as const;
/** He is before her door and knocks; then he is in, and `then` */
function knocks(t: Tools, step: string, then?: () => void, word = 'Knock'): Offer {
  const it = things.get(t)!; return { id: `${ID} knock`, at: before(HER_STREET, DOORS, .3), reach: 1.7, word, press() { if (it.busy) return; KNOCK.slice(0, 2).forEach((s) => { soon(t, s, () => { sound(t, 'knock', before(HER_STREET + 1.2, DOORS, .1), 1.4); }); }); soon(t, .62, () => { enters(t, step, then); }); } };
}

// ---------------------------------------------------------------- the lens
const from = (eye: Vec, to: Vec, fov = 46): Lens => ({ eye, look: { yaw: Math.atan2(eye.x - to.x, eye.z - to.z), pitch: Math.atan2(to.y - eye.y, Math.hypot(eye.x - to.x, eye.z - to.z)) }, fov });
const cut = (x: number, y: number, z: number, u: number, v: number, w: number, fov: number): Lens => from(at(x, z, y), at(u, w, v), fov);
/** Over the whole room, from beside the door; her; the boy, from the foot of his bed, for that is where he looks; Tao; Tao with the bag, and the door behind him; the door */
const WIDE = cut(1.45, 1.95, 1.75, -.15, .85, -1.5, 58), HER = cut(.55, 1.5, .3, -1.15, 1.32, -.55, 36), BOY = cut(-1.15, 1.4, -.75, .08, 1.02, -1.6, 38), HIM = cut(-.85, 1.5, -.85, .32, 1.42, .85, 42), BAGS = cut(-.98, 1.42, -.98, .3, .98, -1.36, 56), HOLDS = cut(-1.05, 1.5, -1.45, .2, 1.28, -.55, 50), TO_DOOR = cut(.95, 1.5, -.55, -.1, 1.3, 2.15, 46), OUTSIDE = cut(.35, 1.55, -.1, -.12, 1.32, 2.5, 50), GIVES = cut(.55, 1.5, -.4, -.8, 1.34, .12, 40), AT_DOOR = cut(-.35, 1.5, 1.0, -1.12, 1.36, -.5, 42);
const upright = (t: Tools): boolean => t.o.game.camera.aspect < 1, shown = (t: Tools, l: Lens): Lens => (upright(t) ? { ...l, fov: Math.min(74, l.fov + 15) } : l);
/** which cut belongs to which line of the talks. Without a line: the choice, or the breath before the first word */
const CUTS: Readonly<Record<string, Readonly<Record<string, Lens>>>> = {
  flat: { '': WIDE, tell: HER, long: HER, know: HIM, minutes: HER, hundred: BOY, doesnt: HER, show: HIM }, knock: { '': HOLDS, stopped: TO_DOOR, tell: HER }, open: { '': OUTSIDE, twelve: AT_DOOR, listened: OUTSIDE },
  shut: { '': TO_DOOR, plug: HER, goodnight: TO_DOOR, still: BOY, late: HER }, battery: { '': WIDE, did: GIVES, no: HIM },
};
/** Tao as he stands there, with the bag before his chest or without */
function him(place: { x: number; y: number; z: number; facing: number }, how: Bearing | null): () => HeroState { const st: HeroState = { pos: { x: place.x, y: place.y, z: place.z }, facing: place.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false }; return () => { bears(st, how, 3); return st; }; }
const WITH_BAG = stood(BAG.x + .02, BAG.z - .15, 180), ASIDE = stood(.95, -.35, 215), GUEST = stood(.38, .92, 205);
/** One of the talks, told by the flat's own cuts. (The stories' own lens goes beside whoever speaks, and one of these speaks through a door) */
function says(t: Tools, talk: string, body: () => HeroState, then: () => void, tick?: (line: string | null) => void): boolean {
  const { o, cast } = t, id = `${ID}/${talk}`, said = o.game.talk(id), { armed } = o.game, cuts = CUTS[talk]!; let last = cuts['']!;
  const play: Playing = { hands: 'none', body, tick: (dt) => { tick?.(o.game.line); return said.tick(dt); }, stop: () => { said.stop(); }, lens: () => { const { line } = o.game; last = cuts[line ?? ''] ?? last; return shown(t, last); } };
  if (!o.plays(play, (how) => { cast.talks(null); o.game.armed = armed; if (how === 'done') then(); })) { said.stop(); return false; } cast.talks(id); o.game.armed = false; return true;
}

// ---------------------------------------------------------------- step by step
/** in the flat: it begins by itself; and before the door, where he may be again after a reload, he knocks first */
function there(t: Tools, step: string, begins: () => boolean, more: Partial<Act> = {}): Act {
  const it = things.get(t)!, { o } = t; let begun = false, wait = .5; const knock = knocks(t, step);
  return { ...more, tick(dt) { more.tick?.(dt); if (!it.room || it.busy) { wait = .5; begun = false; return; } if (!begun && o.calm && (wait -= dt) < 0) begun = begins(); }, offers: () => (it.room ? [] : [knock]), to: () => (it.room ? null : HER_DOOR) };
}
const next = (t: Tools, step: string) => (): void => { if (t.o.visit.quests.step(ID)?.id === step) t.done(); };
/** the notes on her door are read as he comes near it; and then she says no */
function flat(t: Tools): Act {
  const { o } = t; let read = false; const act = there(t, 'flat', () => says(t, 'flat', him(GUEST, null), next(t, 'flat')));
  return { ...act, tick(dt) { act.tick!(dt); if (!read && !things.get(t)!.room && o.near(HER_DOOR, 4)) { read = true; t.scene('door-notes'); } } };
}
/** m the bag gives; s from a squeeze: before the first he is too quick, after the second her hand does it */ const SOON = 2.9, LATE = 6.6, SIX = 6;
/** Six squeezes, when his chest has fallen. Too quick, and he shakes his head; too slow, and her hand comes over Tao's and goes away again. Nothing is counted on the screen, and it cannot go wrong */
function bags(t: Tools): Act {
  const it = things.get(t)!, { o } = t, body = him(WITH_BAG, 'shows');
  const begins = (): boolean => {
    let n = 0, rest = 0, told = false; t.scene('bag'); it.since = 1; sound(t, 'click', at(...XZ(SWITCH)), 1); const { armed } = o.game, she = t.cast.get(SHE);
    const gives = (): void => { it.since = 0; it.press = .55; sound(t, 'wind', at(SITS.x, SITS.z, 1), .35); };
    const play: Playing = {
      speaks: true, hands: 'none', body, lens: () => shown(t, BAGS), get prompt() { return n < SIX ? { press: 'interact' as const, text: 'Squeeze' } : null; }, stop() { o.game.armed = armed; },
      tick(dt) {
        if (n >= SIX) { if (!told && it.since > 1.1) { told = true; t.cue('six-squeezes'); } return (rest += dt) > 2.2 && (t.quiet || rest > 9) ? 'done' : 'on'; }
        if (o.input.consume('interact')) { if (it.since < SOON) { it.shakes = 1; t.cue('squeezes-too-fast'); } else { n++; gives(); } } else if (it.since > LATE) { gives(); sound(t, 'rustle', at(BAG.x, BAG.z, 1), .6); }
        she.feels = null; return 'on';
      },
    };
    if (!o.plays(play, (how) => { if (how === 'done') next(t, 'bag')(); })) return false; o.game.armed = false; return true;
  };
  return there(t, 'bag', begins);
}
/** somebody knocks, and she can't send him to the door: he has the bag */
function knocked(t: Tools): Act {
  let first = true; const begins = (): boolean => { if (first) { first = false; KNOCK.forEach((s) => { soon(t, s, () => { sound(t, 'knock', at(0, 2.1, 1.3), 1.6); }); }); t.cast.put(SHE, stood(-1.1, -.5, 60)).bears = 'nurses'; } return says(t, 'knock', him(WITH_BAG, 'shows'), next(t, 'door')); };
  return there(t, 'door', begins);
}
const opened = (t: Tools): Act => { const act = there(t, 'open', () => says(t, 'open', him(WITH_BAG, 'shows'), next(t, 'open'))); return { ...act }; };
/** his feet go down four steps, and stop. Then the machine runs again */
function stays(t: Tools): Act {
  const it = things.get(t)!; let walked = false; const FEET = [0, .55, 1.1, 1.65] as const;
  return there(t, 'shut', () => says(t, 'shut', () => (it.has === 'tao' ? held : free)(), next(t, 'shut'), (line) => { if (line === 'goodnight') walked = true; if (walked && line !== 'goodnight' && line !== null) { walked = false; FEET.forEach((s) => { soon(t, s, () => { sound(t, 'step', at(-1, 3, -.6), 1.3); }); }); it.has = 'bed'; it.runs = true; it.since = CYCLE; sound(t, 'click', at(...XZ(SWITCH)), 1); } }));
}
const held = him(WITH_BAG, 'shows'), free = him(WITH_BAG, null);
/** the ward: she looks at the number on his hand, and reaches under a bed with somebody in it */
function clinic(t: Tools): Act {
  const it = things.get(t)!, { o, cast } = t, lift: Offer = { id: `${ID} lift`, at: LIES.at, reach: 1.7, word: 'Lift', press() { if (o.game.hero.take({ id: 'battery', kilos: 28, how: 'front' })) { it.battery = 'arms'; o.game.armed = false; t.done(); } } }; let said = false;
  return {
    tick(dt) { if (it.battery === 'bed' && o.calm && o.near(STANDS.at, 3.2)) { it.battery = 'slides'; it.slides = 0; cast.get(NURSE).bears = 'reaches'; sound(t, 'drag', UNDER.at, 1.5); } if (it.battery === 'slides' && (it.slides += dt / 1.3) >= 1) { it.battery = 'lies'; cast.get(NURSE).bears = 'before'; } if (it.battery === 'lies' && !said) { said = true; t.scene('clinic'); t.cue('under-the-bed'); } },
    offers: () => (it.room ? [out(t)] : it.battery === 'lies' ? [lift] : []), to: () => (it.room ? at(0, FLAT.size[1] / 2) : WARD.at),
  };
}
/** up the stair with it, as heavy as a child */
function brings(t: Tools): Act {
  const it = things.get(t)!, { hero } = t.o.game, knock = knocks(t, 'battery'); const act = there(t, 'battery', () => says(t, 'battery', him(GUEST, null), next(t, 'battery')));
  return { ...act, tick(dt) { if (!it.room && !hero.how && !hero.busy && hero.grounded && t.o.calm) hero.take({ id: 'battery', kilos: 28, how: 'front' }, true); act.tick!(dt); }, offers: () => (it.room ? [] : [knock]), end() { if (has(t)) hero.empty(); } };
}
/** he puts his shoes down, wipes his hands, and holds them out: the bag is his, exactly in time */
function takes(t: Tools): Act {
  const it = things.get(t)!, { o, cast } = t; let s = 0, done = false, begun = false;
  const begin = (): void => {
    const man = cast.get(MAN), { armed } = o.game; let given = false, cued = false; const TO = at(BAG.x + .04, BAG.z); lays(it.all.shoes, at(-.72, 1.75), way(200)); man.looks = null;
    const with0 = him(WITH_BAG, 'shows'), aside = him(ASIDE, 'loose'), play: Playing = {
      speaks: true, hands: 'none', body: () => (given ? aside : with0)(), lens: () => shown(t, given ? BAGS : s < 1.6 ? OUTSIDE : HOLDS), stop() { o.game.armed = armed; o.game.put({ at: ASIDE, facing: ASIDE.facing }); it.has = 'man'; },
      tick(dt) { s += dt; if (s > .9 && s - dt <= .9) { man.bears = 'reaches'; const w = at(.1, .15); man.goes(w.x, w.z, way(180), 1.15); } if (!given && s > 3.6) { given = true; it.has = 'man'; it.since = CYCLE; man.goes(TO.x, TO.z, way(180), 1.6); man.bears = 'shows'; t.scene('in-time'); } if (given && !cued && s > 6.4) { cued = true; t.cue('takes-the-bag'); } return (cued && s > 10.5 && t.quiet) || s > 18 ? 'done' : 'on'; },
    }; if (o.plays(play, () => { done = true; })) { begun = true; o.game.armed = false; }
  };
  return { tick() { if (!begun && o.calm && it.room && !it.busy) begin(); }, offers: () => (done && it.room ? [out(t)] : []) };
}
/** a week later, as he comes by */
function week(t: Tools): Act {
  const it = things.get(t)!, { cast, o } = t, open = chose(t) === 'open', FROM = before(HER_STREET, 3.9, 2), TO = before(HER_STREET, 1.15, 1.15); let phase = 0, s = 0;
  if (dark(t)) return { tick() { if (open && phase === 0 && o.near(HER_DOOR, 9)) { phase = 1; t.scene('in-time'); t.cue('dark-stair'); } }, offers: () => [] };
  return {
    tick(dt) {
      if (it.room || !o.calm) return; if (phase === 0) { if (!o.near(HER_DOOR, 7.5)) return; phase = 1; s = 0; if (open) { cast.changes(SHE, HATTED); const w = cast.put(HATTED, { ...FROM, y: HER_STREET, facing: Math.atan2(TO.x - FROM.x, TO.z - FROM.z) }); w.bears = 'load'; w.goes(TO.x, TO.z, OUTWARD + .2, 1.05); } else { it.all.hers.visible = false; lays(it.all.ajar, before(HER_STREET, DOORS, 0), OUTWARD); cast.put(SHE, { ...before(HER_STREET, DOORS + .24, .02), y: HER_STREET + .06, facing: OUTWARD, hangs: true }).bears = 'before'; sound(t, 'lock', HER_DOOR, 1); } return; }
      s += dt; if (phase === 1 && s > (open ? 1.4 : .5)) { phase = 2; t.scene('week-later'); t.cue('passing-by'); } if (!open && phase === 2 && s > 5 && t.quiet) { phase = 3; it.all.ajar.visible = false; it.all.hers.visible = true; cast.hide(SHE); sound(t, 'door', HER_DOOR, 1.2); }
    }, offers: () => [],
  };
}

// ---------------------------------------------------------------- always
const A = new THREE.Vector3(), B = new THREE.Vector3();
function ticks(t: Tools, dt: number): void {
  const it = things.get(t)!, { o } = t, { pos } = o.game.hero, near = Math.hypot(pos.x - WINDOW.x, (pos.y - WINDOW.y) * .7, pos.z - WINDOW.z) < 34, { quests } = o.visit; it.time += dt; it.since += dt; it.press = Math.max(0, it.press - dt); it.shakes = Math.max(0, it.shakes - dt);
  for (const x of [...it.soon]) if ((x.s -= dt) <= 0) { it.soon.splice(it.soon.indexOf(x), 1); x.does(); }
  if (it.room && !it.busy && !holds(FLAT, pos, .6)) leaves(t); it.room?.tick(dt); it.lens.update(dt, it.room && holds(FLAT, pos, .6) ? { card: FLAT, him: pos } : null);
  // (twelve a minute: the machine, or whoever has the bag and has listened to it for six years)
  if ((it.runs || it.has === 'man') && it.since >= CYCLE) {
    it.since = 0; const hand = it.has === 'man'; if (hand) it.press = .55; if (!near && !it.room) return; const by = it.room ? at(MACHINE.x, MACHINE.z, .8) : WINDOW, loud = it.room ? 1.5 : dark(t) ? 4.5 : 2.6; if (quests.late(ID)) return;
    if (hand) { if (it.room) sound(t, 'wind', by, .3); } else { sound(t, 'thud', by, loud); sound(t, 'bang', by, loud * .22); soon(t, .9, () => { if (it.runs) sound(t, 'wind', by, loud * .3); }); }
  }
}
function draws(t: Tools, dt: number): void {
  const it = things.get(t)!, { all } = it, { cast, o: { game } } = t; it.room?.draw(dt); const hands = (s: Readonly<Record<string, THREE.Object3D>> | undefined): boolean => { const l = s?.gripL, r = s?.gripR; if (!l || !r) return false; l.updateWorldMatrix(true, false); r.updateWorldMatrix(true, false); l.getWorldPosition(A); r.getWorldPosition(B); return true; }, own = (game.him as unknown as { sockets?: Record<string, THREE.Object3D> } | undefined)?.sockets;
  const k = chest(it.since); if (it.open) { const out = into(FLAT, game.camera.position).z > FLAT.size[1] / 2 - .1; all.landing.visible = !out; for (const who of FIVE) if (cast.has(who)) cast.get(who).body.group.visible = !out; }
  if (it.room) {
    const h = cast.get(HIN); h.pos.y = at(0, 0).y + k * .012; const bone = (h.body.sockets as Record<string, THREE.Object3D>).back?.parent; if (bone) bone.scale.set(1 + k * .02, 1, 1 + k * .07);
    // (he shakes his head: his eyes go from one side of Tao to the other)
    const turn = it.shakes > 0 ? Math.sin(it.shakes * 13) * .9 : 0, q = it.has === 'man' && cast.has(MAN) ? cast.get(MAN).pos : it.has === 'tao' ? at(BAG.x, BAG.z, -.45) : game.hero.pos; h.looks = () => ({ x: q.x + turn, y: q.y, z: q.z + turn * .6 });
    const f = h.facing, throat = at(NECK[0] + .07, NECK[2], NECK[1] + .02); lays(all.collar, throat, f); all.hose.visible = it.runs; if (it.runs) lays(all.hose, at(0, 0), FLAT.door.out); all.line.visible = !it.runs; if (!it.runs) lays(all.line, at(0, 0), FLAT.door.out);
    // the bellows go up while it draws breath, and come down with the thump
    const s = it.since, up = it.runs ? (s < .5 ? 1 - s / .5 : Math.min(1, (s - .5) / 3.6)) : .05; all.bellows.scale.set(1, .16 + up * .3, 1); all.lever.rotation.x = it.runs ? 0 : -2.2; all.tape.visible = it.runs; if (it.runs) lays(all.tape, at(...XZ(SWITCH)), FLAT.door.out);
  }
  const b = all.bag, of = it.has === 'tao' ? own : it.has === 'man' && cast.has(MAN) ? (cast.get(MAN).body.sockets as Record<string, THREE.Object3D>) : undefined, shown = it.room ? true : dark(t) && over(t) && chose(t) === 'open'; b.visible = shown;
  if (shown) { const sq = it.press > 0 ? Math.sin(it.press / .55 * Math.PI) * .5 : 0; if (it.has !== 'bed' && hands(of)) { b.position.set((A.x + B.x) / 2, (A.y + B.y) / 2 + .01, (A.z + B.z) / 2); b.rotation.set(0, Math.atan2(-(A.z - B.z), A.x - B.x), 0); b.scale.set(1, 1 - sq, 1 - sq * .5); } else if (it.room) { lays(b, at(.42, -1.12, .82), way(0)); b.rotation.z = -Math.PI / 2; b.scale.set(1, 1, 1); } else b.visible = false; }
  const c = all.battery; if (it.battery === 'none') c.visible = false; else if (it.battery === 'home') lays(c, at(.62, -.95), way(20)); else if (it.battery === 'arms') { c.visible = hands(own); if (c.visible) { c.position.set((A.x + B.x) / 2 + Math.sin(game.hero.facing) * .06, (A.y + B.y) / 2 - .08, (A.z + B.z) / 2 + Math.cos(game.hero.facing) * .06); c.rotation.set(0, game.hero.facing, 0); } }
  else { const u = it.battery === 'bed' ? 0 : it.battery === 'slides' ? Math.min(1, it.slides) : 1; lays(c, { x: UNDER.at.x + (LIES.at.x - UNDER.at.x) * u, y: LIES.at.y, z: UNDER.at.z + (LIES.at.z - UNDER.at.z) * u }, LIES.facing); }
  if (cast.has(HATTED) && !it.room) { const s = cast.get(HATTED); if (hands(s.body.sockets as Record<string, THREE.Object3D>)) { lays(all.cabbage, { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 - .09, z: (A.z + B.z) / 2 }, s.facing); } } else all.cabbage.visible = false;
}

export const story: Story = {
  quest: ID, giver: MAN, roles: ROLES, early: { at: { ...before(HIS_STREET, 1.2, .75), y: HIS_STREET, facing: OUTWARD - .25 }, says: 'Not now. Come back another evening, would you?' }, places: { 'tam-flat': HER_DOOR, 'hin-bed': HER_DOOR, 'clinic-last-bed': WARD.at },
  stands: { [`${ID}/sheet`]: { at: before(HIS_STREET, .75, 2.05), facing: INWARD } },
  acts: { flat, bag: bags, door: knocked, open: opened, shut: stays, clinic, battery: brings },
  shot: (t) => { const it = things.get(t); return it?.room ? it.lens.shot(t.o.game.camera.aspect) : undefined; },
  begin(t) {
    const { props, o } = t, e = o.audio?.into('sfx'), all: Things['all'] = { his: props.add(door(false)), hers: props.add(door(true)), ajar: props.add(ajar), sheet: props.add(sheet), tick: props.add(lastTick), six: props.add(sixNames), notes: props.add(notes), new: props.add(newNote), cabbage: props.add(cabbage), battery: props.add(battery), bellows: props.add(bellows), lever: props.add(lever), tape: props.add(tape), collar: props.add(collar), bag: props.add(bag), landing: props.add(landing), shoes: props.add(shoes), hose: props.add(tube([MACHINE.x - .3, .9, MACHINE.z + .12], NECK, [.12, .74, -1.02])), line: props.add(tube([BAG.x + .05, 1.12, BAG.z - .42], NECK)) };
    const extra: Extra = { tick: (dt) => { ticks(t, dt); }, draw: (dt) => { draws(t, dt); }, stop() {} };
    things.set(t, { all, lens: new RoomLens(o.game.cam), extra, sounds: e ? new Sounds(e.ctx, e.to) : null, room: null, busy: false, runs: true, has: 'bed', open: false, since: 0, press: 0, shakes: 0, time: 0, battery: 'none', slides: 0, soon: [] }); o.game.extras.add(extra);
  },
  sets,
  after(t, fresh) { return fresh && things.get(t)!.room ? (chose(t) === 'open' ? takes(t) : { offers: () => (things.get(t)!.room ? [out(t)] : []) }) : week(t); },
  end(t) { const it = things.get(t); if (!it) return; it.room?.end(); it.room = null; it.lens.update(0, null); t.o.game.extras.delete(it.extra); if (has(t)) t.o.game.hero.empty(); things.delete(t); },
};
