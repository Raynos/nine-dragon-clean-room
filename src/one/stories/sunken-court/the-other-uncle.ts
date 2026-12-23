// The Other Uncle. On the night of the storm a crowd has Mr Tai by his gold jacket: he does Uncle Shing's wave outside the station, and they think he is him. Tao gets him
// through them and hurts nobody. In the court beside the street old people sit before a dead screen with their feet in the water, and get up for nobody but Uncle Shing.
// Either Mr Tai does the voice, or he does his own. The last of them can't do steps: Tao carries her up to the tower's porch.
import * as THREE from 'three/webgpu';
import type { Extra } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { BENCHES, LAMPS, LOW, MID, RISE, SCREEN, SEAT, STAIR, X, Z } from '../../../districts/sunken-court/plan';
import { HIS, INK, OLD_WOMAN, wears } from '../../../districts/sunken-court/folk';
import { LAMPS as STREET } from '../../../districts/new-tower/foot';
import { BRIDGE, Y } from '../../../districts/new-tower/plan';
import type { RGB } from '../../../hero/garments';
import { weather } from '../../../zone/city/now';
import { HAPPENS } from '../../../zone/open/happens';
import { stillWater } from '../../../look/water';
import type { Lamp, Shape } from '../../../look/parts/shape';
import { plain, WOOD } from '../../../look/things/make';
import type { Show } from '../../../side/game';
import type { Offer } from '../../../zone/open';
import { Carries } from '../../../zone/stories/carries';
import { Side } from '../../../zone/stories/side';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import { burst, type Burst, HOLE } from '../../../districts/sunken-court/burst';

const PI = Math.PI, ID = 'the-other-uncle', TAI = 'mr-tai', BARE = 'mr-tai-bare', SHE = 'court-old-woman', ROPE = 'rope-man', WOMAN = 'woman', EAST = PI / 2, WEST = -PI / 2, SOUTH = 0, NORTH = PI;
const p3 = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** the crowd stands on the bridge, 24 m of it from its west end, and he comes in there; the rules look along -z, that is east here */
const ZERO = p3(47.4, Y, 143.6), LONG = 24, COMES = ['hand', 'stick', 'light', 'hand', 'stick', 'light', 'hand', 'stick', 'light'].map((is, i) => ({ at: 2.5 * (i + 1), is }));
/** at the rail beside the stair, two steps down and five steps down, and where he waits for the last one */
const RAIL = p3(/* (beyond the stair: on this side of it stands a lamp) */ MID + 2.4, Y, BRIDGE.z[1] - .85), stepAt = (n: number): Vec => p3(MID, Y - RISE * n, STAIR.z + (n - .5) * STAIR.deep), TWO = stepAt(2), FIVE = stepAt(5);
const PORCH = p3(76.2, Y, 143.4), ROW = (i: number): Vec => p3(78.2 + i * .92, Y, 146.05);

// ---------------------------------------------------------------- who
const GREY: RGB = [.44, .43, .42], BLACK: RGB = [.016, .013, .013], GOLD: RGB = [.36, .22, .045];
const COATS: readonly RGB[] = [[.2, .06, .07], [.07, .1, .15], [.13, .14, .1], [.24, .2, .14], [.1, .06, .13], [.05, .13, .12], [.3, .26, .22], [.16, .09, .05]];
/** one of those on the benches: small, old, in a good coat */
const old = (i: number): Role => ({ seed: 9200 + i * 37, params: { sex: i % 2 ? 0 : 1, age: 74 + (i * 5) % 14, height: (i % 2 ? 1.58 : 1.48) + (i % 3) * .025, build: -.25 + (i % 4) * .13, muscle: -.4, skin: .38 + (i % 3) * .03, headScale: 1.06, face: { fat: -.2 + (i % 3) * .15, jawWidth: -.2 + (i % 2) * .2, cheek: .1, brow: -.1, noseLen: (i % 3) * .1 } }, outfit: wears(COATS[i % COATS.length]!, .62, 1.75, { col: i % 3 ? GREY : [.6, .59, .57], style: i % 2 ? (i % 5 === 1 ? 'bald' : 'short') : 'bun' }) });
const OLD = Array.from({ length: 11 }, (_, i) => `court-old ${i}`), SEATED = [SHE, ...OLD];
const ROLES: Readonly<Record<string, Role>> = {
  [TAI]: { seed: 9155, params: HIS, outfit: wears(GOLD, .6, 1.9, { col: [.3, .32, .35], style: 'short', cut: 'brushed' }) },
  // (the same man with the wig off)
  [BARE]: { seed: 9155, params: HIS, outfit: wears(GOLD, .6, 1.9, { col: [.05, .044, .04], style: 'short' }) },
  [SHE]: OLD_WOMAN,
  [ROPE]: { seed: 9166, params: { sex: 0, age: 44, height: 1.75, build: .2, muscle: .4, skin: .46, face: { jawWidth: .3, brow: .3 } }, outfit: wears([.12, .09, .06], .6, 1.4, { col: BLACK, style: 'short' }) },
  [WOMAN]: { seed: 9172, params: { sex: 1, age: 49, height: 1.6, build: .1, muscle: 0, skin: .42, face: { cheek: .2, brow: .2 } }, outfit: wears([.06, .12, .1], .66, 1.8, { col: BLACK, style: 'bun' }) },
  ...Object.fromEntries(OLD.map((who, i) => [who, old(i)])),
};
const DRESS: Readonly<Record<string, RGB>> = { docker: [.1, .11, .13], runner: [.17, .13, .09], cleaver: [.07, .12, .11], tollgun: [.2, .19, .17] };
/** one of the crowd: anybody from the street */
const one = (m: { id: string; dress: string }): Role => { const i = Number(m.id.split(' ')[1] ?? 40), woman = i % 3 === 1; return { seed: 9300 + i * 13, params: { sex: woman ? 1 : 0, age: 24 + (i * 11) % 40, height: (woman ? 1.58 : 1.7) + ((i * 7) % 5) * .02, build: -.2 + ((i * 3) % 5) * .12, muscle: woman ? -.1 : .2, skin: .38 + ((i * 5) % 4) * .03 }, outfit: wears(DRESS[m.dress] ?? INK, .55 + (i % 3) * .05, 1.6 + (i % 2) * .3, { col: i % 7 === 0 ? GREY : BLACK, style: woman ? (i % 2 ? 'bun' : 'long') : 'short' }) }; };

/** and the one of them who takes hold of him: he has a posture of his own */
const HE = 'one', CAST: Readonly<Record<string, Role>> = { ...ROLES, [HE]: one({ id: HE, dress: 'docker' }) }, ALL = Object.keys(CAST);

// ---------------------------------------------------------------- where they sit: she beside the aisle in the first row, the others behind her and across
const SEATS: readonly Vec[] = [[1, 0], [0, 4], [0, 3], [1, 2], [3, 0], [2, 4], [2, 2], [3, 3], [5, 0], [4, 4], [4, 2], [5, 2]].map(([b, k]) => { const [a, , z] = BENCHES[b!]!; return p3(a + .55 + k! * 1.05, LOW, z + .02); });
/** out of his row to the aisle, up the steps, along the street and in at the gate */
const wayOut = (i: number): readonly Vec[] => { const s = SEATS[i]!, side = s.x < MID ? -.45 : .45; return [p3(s.x, LOW, s.z - .62), p3(MID + side, LOW, s.z - .62), p3(MID + side, LOW, STAIR.z + STAIR.steps * STAIR.deep), p3(MID + side, Y, STAIR.z - .3), p3(MID + 1 + side, Y, 145.8 + side), p3(74.5, Y, 142.6 + side), p3(ROW(i).x, Y, 145.4), ROW(i)]; };
/** ten of them stand down the stair in a line, one to a step, on the side where the rail is */
const HELPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const, helpAt = (n: number): Vec => { const s = Math.min(STAIR.steps, n); return p3(STAIR.x[0] + .42, Y - RISE * s, STAIR.z + (n - .5) * STAIR.deep); };

// ---------------------------------------------------------------- what is there
const CLOTHS: readonly RGB[] = [[.05, .05, .06], [.24, .04, .05], [.05, .11, .2], [.06, .15, .1], [.3, .22, .08], [.12, .07, .14]];
/** an open umbrella: eight ribs, the cloth hangs a little between them. Its stick stands in a lap */
const umbrella = (i: number) => (s: Shape): void => {
  const cloth = plain(CLOTHS[i % CLOTHS.length]!, { wet: .8 }), R = .56, N = 8, rib = (k: number): readonly [number, number, number] => [Math.sin(k / N * 2 * PI) * R, -.2, Math.cos(k / N * 2 * PI) * R], mid = (k: number): readonly [number, number, number] => [Math.sin(k / N * 2 * PI) * R * .55, -.055, Math.cos(k / N * 2 * PI) * R * .55];
  for (let k = 0; k < N; k++) { const a = rib(k), b = rib(k + 1), c = mid(k), d = mid(k + 1), t = [0, .02, 0] as const; s.quad([...a], [...b], [...d], [...c], cloth); s.quad([...b], [...a], [...c], [...d], cloth); s.quad([...c], [...d], [...t], [...t], cloth); s.quad([...d], [...c], [...t], [...t], cloth); s.tube([[0, .015, 0], [...c], [...a]], .004, plain([.3, .3, .3], { metal: 1 }), 5); }
  s.tube([[0, .07, 0], [0, -.82, 0]], .008, plain([.25, .24, .22], { metal: 1 }), 6); s.tube([[0, -.82, 0], [0, -.9, 0], [.03, -.93, 0], [.055, -.9, 0]], .012, WOOD, 6);
};
const wig = (s: Shape): void => { s.tube([[0, 0, 0], [0, .05, 0], [0, .085, 0]], .085, plain([.46, .45, .43], { grime: .1 }), 12, true); s.tube([[0, .085, 0], [0, .11, 0]], .055, plain([.46, .45, .43]), 12, true); };
/** the gold coat over the railing */
const coat = (s: Shape): void => { const g = plain([...GOLD], { wet: .5, metal: .4 }); s.box([-.3, -.52, .03], [.3, .03, .06], g, { bevel: .012 }); s.box([-.3, .0, -.06], [.3, .035, .06], g, { bevel: .012 }); s.box([-.27, -.38, -.07], [.27, .02, -.04], g, { bevel: .012 }); for (const x of [-.36, .36]) s.box([x - .07, -.55, .02], [x + .07, .0, .07], g, { bevel: .02 }); };
/** an old man's walking stick, along z from its middle */
const cane = (s: Shape): void => { s.tube([[0, 0, -.42], [0, 0, .38]], .013, WOOD, 7, true); s.tube([[0, 0, .38], [0, .03, .43], [0, .08, .43], [0, .1, .39]], .014, WOOD, 7, true); };
const blanket = (i: number) => (s: Shape): void => { const c = plain([[.2, .19, .17], [.15, .07, .06], [.09, .12, .14]][i % 3] as unknown as RGB, { grime: .3 }); s.box([-.27, .16, -.2], [.27, .22, .24], c, { bevel: .025 }); s.box([-.27, .02, .2], [.27, .2, .26], c, { bevel: .025 }); };
/** a hawker's cart that the water has brought: on its side, across half the street */
const cart = (s: Shape): void => { s.box([-.45, .1, -.95], [.42, .16, .95], WOOD, { bevel: .01 }); s.box([-.45, .16, -.95], [-.39, .78, .95], WOOD, { bevel: .01 }); s.box([-.39, .7, -.95], [.42, .76, .95], WOOD, { bevel: .01 }); for (const z of [-.7, .7]) for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI, b = (k + 1) / 10 * 2 * PI; s.tube([[-.5, .42 + Math.sin(a) * .36, z + Math.cos(a) * .36], [-.5, .42 + Math.sin(b) * .36, z + Math.cos(b) * .36]], .025, plain([.05, .05, .055]), 6); if (k % 2) s.tube([[-.5, .42, z], [-.5, .42 + Math.sin(a) * .36, z + Math.cos(a) * .36]], .012, plain([.05, .05, .055]), 5); }
  // its two shafts stick out, one on the ground; the striped cloth of its roof lies half under it, and a pot has rolled to its side
  for (const [y, up] of [[.16, .02], [.7, .22]] as const) s.tube([[.0, y, .95], [.02, y + up * .4, 1.4], [.0, y + up, 1.85]], .028, WOOD, 7, true); for (let i = 0; i < 6; i++) s.box([.42, .02 + (i % 2) * .004, -.9 + i * .28], [.98 - (i % 3) * .06, .05, -.62 + i * .28], plain(i % 2 ? [.5, .47, .4] : [.3, .05, .045], { wet: .8 }));
  s.tube([[.7, .15, -1.25], [.7, .15, -1.02]], .15, plain([.2, .2, .21], { metal: .8, wet: .6 }), 12, true); };
const CART = { x: 68.4, z: 145.6 } as const;

interface Goes { who: string; way: readonly Vec[]; n: number; wait: number; there?(): void }
interface Things { side: Side; without: string[]; back: Carries; water: THREE.Mesh; /** where the water stands, and where it is going */ high: number; to: number; umbrellas: readonly THREE.Group[]; /** 1 open, 0 down */ open: number; opens: number; blankets: readonly THREE.Group[]; wig: THREE.Group; cane: THREE.Group; /** all the lights are on for so many seconds more */ lit: number; coat: THREE.Group; cart: THREE.Group; block: ReturnType<Tools['o']['fight']['phys']['addStatic']> | null; /** gives the lamp back */ dark(): void; walks: Goes[]; flood: Extra; last: string | null; /** s since the wall of the court gave way; -1: it stands */ broke: number; /** how deep the river is on the street, and where it goes */ river: number; runs: number; burst: Burst; /** it pours: on the night, near the court */ pours: number }
const things = new WeakMap<Tools, Things>();
/** What comes at him in the crowd, to be seen: a hand on his coat, a stick over his head, the lights */
function shows(t: Tools, show: Show, world: (p: Vec) => Vec): void {
  const it = things.get(t); if (!it) return; const l = show.lines[0], stick = !!l && l.hue === STICK; t.cast.get(HE).bears = l ? 'reaches' : null; it.cane.visible = stick; if (show.light === 1) it.lit = Math.max(it.lit, .12);
  if (l && stick) { const a = world(l.from), b = world(l.to); it.cane.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); it.cane.lookAt(b.x, b.y, b.z); }
}
/** as the rules draw a stick (src/side/games/crowd.ts) */ const STICK = 0x7a5230;
/** The street's lights come on and go. It is the one lamp every place has for the flash of his steel; nobody draws steel here, and it is set right before the picture is taken */
function lights(t: Tools): () => void {
  const { scene, hero } = t.o.game, lamp = scene.children.find((o): o is THREE.PointLight => (o as THREE.PointLight).isPointLight === true), was = scene.onBeforeRender, reach = lamp?.distance ?? 0; if (!lamp) return () => undefined; let on = 0;
  scene.onBeforeRender = (...a) => { was.apply(scene, a); const lit = (things.get(t)?.lit ?? 0) > 0; on += ((lit ? 1 : 0) - on) * (lit ? .5 : .12); if (on < .02) { if (lamp.distance !== reach) lamp.distance = reach; return; } lamp.distance = 17; lamp.color.setRGB(1, .93, .8); lamp.position.set(hero.pos.x + 1.5, Y + 4.6, 142.4); lamp.intensity = 130 * on; };
  return () => { scene.onBeforeRender = was; lamp.distance = reach; };
}
/** over the court's floor: at the third step, over the fourth, at his chest, up to the street; and dry */
const HIGH = { dry: -.4, third: RISE * 3 - .03, fourth: RISE * 4 + .05, /** (with her on his back he stoops: at 1.18 his hat swam) */ chest: .98, full: 1.42, /** and over the rim */ over: 1.555 } as const;
/** The wall goes so many s after he has her on his back; how fast the pool rises then (m/s); how deep the river gets, and how fast; s until the cart lies where it stays */
const GOES = { after: 1.8, rises: .2, river: .075, fills: .022, cart: 7 } as const;
/** how far off one hears and feels the storm (m), and how it is asked for: again and again for a few seconds, so that it ends by itself when he goes */
const STORM = { near: 60, secs: 9, every: 4 } as const;
const chose = (t: Tools): string | null => t.o.visit.quests.chose(ID, 'voice') ?? null, morning = (t: Tools): boolean => t.o.visit.quests.done('m20');
/** the night of the storm: from when the crowd stands there until the last mission is over */
const night = (t: Tools): boolean => { const { quests } = t.o.visit; return !morning(t) && !quests.late(ID) && (quests.done(ID) || !!quests.on(ID) || quests.open(t.quest)); };
const blocks = (t: Tools, on: boolean): void => { const it = things.get(t)!, { phys } = t.o.fight; it.cart.visible = on; it.cart.position.set(CART.x, Y, CART.z); it.cart.rotation.y = 0; if (on && !it.block) it.block = phys.addStatic([{ x: CART.x, y: Y + .39, z: CART.z, hx: .45, hy: .39, hz: .95 }]); else if (!on && it.block) { phys.world.removeRigidBody(it.block); it.block = null; } };
const sits = (t: Tools, i: number): void => { const s = t.cast.put(SEATED[i]!, { ...SEATS[i]!, facing: SOUTH, sits: SEAT }); s.bears = null; s.looks = () => p3(MID, SCREEN.from + 1.5, SCREEN.z); };
const inRow = (t: Tools, i: number): void => { const s = t.cast.put(SEATED[i]!, { ...ROW(i), facing: NORTH, sits: .2 }); s.looks = null; things.get(t)!.blankets[i]!.visible = true; };
const looksAtHim = (t: Tools, who: string): void => { t.cast.get(who).looks = () => (t.cast.far(who) < 7 ? t.o.game.hero.pos : null); };
/** one after the other along his way; whoever is there stays */
function strolls(t: Tools, dt: number): void {
  const { walks } = things.get(t)!; for (const g of [...walks]) {
    if ((g.wait -= dt) > 0) continue; const s = t.cast.get(g.who); if (s.walking) continue;
    if (g.n >= g.way.length) { walks.splice(walks.indexOf(g), 1); g.there?.(); continue; } const p = g.way[g.n]!, q = g.way[g.n + 1]; if (g.n === 0) { const { pos } = s; t.cast.put(g.who, { x: pos.x, z: pos.z, facing: s.facing }); s.looks = null; }
    s.goes(p.x, p.z, q ? Math.atan2(q.x - p.x, q.z - p.z) : s.facing, .95); g.n++;
  }
}
/** everything as it is at the beginning of that step */
function sets(t: Tools, step: string | null): void {
  const it = things.get(t)!, { cast, o: { visit: { quests } } } = t, over = step === null && quests.done(ID), late = step === null && quests.late(ID), after = morning(t), voice = chose(t) === 'shing', was = it.last; it.last = step;
  // (his answer changes nothing that stands there: it goes on from there)
  if (step === 'porch' && was === 'voice') { it.to = HIGH.fourth; it.without.length = 0; return; }
  if (over && was === 'porch') return;
  it.back.off(); it.walks.length = 0; cast.hide(...ALL); for (const who of ALL) { looksAtHim(t, who); cast.get(who).bears = null; } it.wig.visible = it.coat.visible = it.cane.visible = false; for (const g of it.blankets) g.visible = false; blocks(t, false); it.open = it.opens = 1; it.without.splice(0, 9, TAI); it.broke = over && !after ? 99 : -1; it.river = it.runs = over && !after ? GOES.river : 0; if (over && !after) blocks(t, true);
  const before = step === null && !over && !late && t.o.visit.quests.open(t.quest), sit = before || step === 'jacket' || step === 'rope' || step === 'crowd' || step === 'court' || step === 'voice' || step === 'porch';
  it.high = it.to = over && !after ? HIGH.over : late ? HIGH.full : over ? HIGH.dry : step === 'voice' || step === 'court' ? HIGH.third : step === 'porch' ? HIGH.fourth : sit ? HIGH.third : HIGH.dry;
  if (sit) SEATED.forEach((_, i) => sits(t, i)); else it.open = it.opens = 0;
  if (before || step === 'jacket' || step === 'rope') { const s = cast.put(TAI, { x: ZERO.x + .5, y: Y, z: ZERO.z + .5, facing: WEST }); s.bears = 'nurses'; cast.put(ROPE, { x: ZERO.x + 1.1, y: Y, z: ZERO.z - .75, facing: WEST - .5 }).bears = 'sack'; cast.put(WOMAN, { x: ZERO.x + 1.5, y: Y, z: ZERO.z + 1.35, facing: WEST - 1 }).bears = 'hip'; for (const who of [ROPE, WOMAN]) cast.get(who).looks = () => cast.get(TAI).pos; }
  if (step === 'crowd') it.without.length = 0;
  if (step === 'court') cast.put(TAI, { x: ZERO.x + LONG + .4, y: Y, z: ZERO.z + .5, facing: SOUTH });
  if (step === 'voice') cast.put(TAI, { ...RAIL, facing: SOUTH });
  // (come back to in the middle of it: the others are up, and she waits)
  if (step === 'porch') { it.open = it.opens = 0; SEATED.forEach((_, i) => { if (i) inRow(t, i); }); cast.put(voice ? TAI : BARE, { ...(voice ? TWO : FIVE), x: MID + .9, facing: SOUTH }); }
  if (late) { it.coat.visible = it.wig.visible = true; return; }
  if (!over) return;
  if (!after) { SEATED.forEach((_, i) => inRow(t, i)); if (!voice) it.wig.visible = true; return; }
  if (voice) { SEATED.forEach((_, i) => sits(t, i)); cast.put(TAI, { x: MID, y: LOW, z: 157.6, facing: NORTH }).bears = 'before'; }
}

// ---------------------------------------------------------------- step by step
/** A step that asks him to be somewhere is over as soon as he stands six metres off: at the porch without her too. So its place gets its name only when it is over */
const PLACES = { jacket: { 'gold-jacket-crowd': ZERO }, court: { 'sunken-court': RAIL }, porch: { 'tower-front-porch': PORCH } } as const, arrives = (t: Tools, step: keyof typeof PLACES): void => { t.o.knows(PLACES[step]); };
/** the crowd stands round him on the bridge, and hears nothing yet */
function round(t: Tools, tick: () => void): Act { const { side } = things.get(t)!, act = side.act(); return { tick, draw: (dt) => act.draw?.(dt), offers: () => [], to: () => ({ ...ZERO }), count: () => null, end: () => act.end?.() }; }
const before = (t: Tools): Act => round(t, () => { if (t.o.calm && t.o.near(ZERO, 12)) t.begins(); });
const jacket = (t: Tools): Act => { let seen = false; return round(t, () => { t.scene('crowd'); if (!seen) { seen = true; things.get(t)!.lit = 1.1; t.o.game.sound('click', ZERO); } t.cue('round-the-coat'); if (t.o.calm && t.o.near(ZERO, 3.2)) { t.scene(null); arrives(t, 'jacket'); } }); };
const rope = (t: Tools): Act => { const act = round(t, () => { if (t.o.calm && t.o.near(ZERO, 4.5)) t.talks(`${ID}/rope`, () => { t.done(); }); }), again: Offer = { id: `${ID} rope`, at: ZERO, reach: 3, word: 'Talk', press: () => { t.talks(`${ID}/rope`, () => { t.done(); }); } }; return { ...act, offers: () => [again] }; };
/** he goes ahead to the rail and points down: with him there, the talk begins */
function court(t: Tools): Act { const { cast } = t; let off = false; return { tick() { const s = cast.get(TAI); if (!off) { off = true; s.goes(RAIL.x, RAIL.z, SOUTH, 1.5); } if (!s.walking && t.o.calm && t.o.near(RAIL, 3.2)) arrives(t, 'court'); }, offers: () => [], to: () => cast.get(TAI).pos }; }
function voice(t: Tools): Act { const says = (): boolean => t.talks(`${ID}/court`, () => { t.done(); }), again: Offer = { id: `${ID} court`, at: RAIL, reach: 3.4, word: 'Talk', press: () => { says(); } }; let begun = false; return { tick() { if (!begun && t.o.calm && t.o.near(RAIL, 3.4)) begun = says(); }, offers: () => [again], to: () => RAIL }; }

/** a piece of the wall beside the stair comes out, and all the water that stood behind it */
function breaks(t: Tools): void { const it = things.get(t)!, { game } = t.o, at = p3(HOLE.x, HOLE.from + .4, HOLE.z + .4); it.broke = 0; it.to = HIGH.over; it.runs = GOES.river; game.sound('wall_fall', at); game.sound('water_comes', at); game.cam.kick(0, .03); }
/** they come up, for him or for the man himself; and the last one on Tao's back */
function porch(t: Tools): Act {
  const it = things.get(t)!, { cast, o } = t, { game } = o, shing = chose(t) === 'shing', me = shing ? TAI : BARE; let s = 0, takes = -1, beat = cast.has(SHE) && cast.get(OLD[0]!).pos.y < Y - .5 ? 0 : 9, landed = false;
  const goes = (from: number, every: number, whom: readonly number[]): void => whom.forEach((i, k) => it.walks.push({ who: SEATED[i]!, way: wayOut(i), n: 0, wait: from + Math.floor(k / 2) * every + (k % 2) * .35, there: () => inRow(t, i) })), rest = OLD.map((_, i) => i + 1);
  if (beat === 0) t.scene(shing ? 'as-shing' : 'as-himself');
  const take: Offer = { id: `${ID} back`, at: { ...SEATS[0]!, y: LOW + .4 }, reach: 1.9, word: 'Take her on your back', press: () => { if (it.back.up(SHE, 41)) { it.umbrellas[0]!.visible = false; it.to = HIGH.chest; takes = 0; game.sound('water_heavy'); t.scene('carried'); landed = true; } } };
  const step = (dt: number): void => {
    if (takes >= 0 && it.broke < 0 && (takes += dt) > GOES.after) breaks(t);
    s += dt; const next = (): void => { beat++; s = 0; };
    if (beat === 0 && s > .8) { if (shing) { cast.get(TAI).goes(MID, TWO.z, SOUTH, .9); } else { const { pos, facing } = cast.get(TAI); cast.hide(TAI); cast.put(BARE, { x: pos.x, z: pos.z, facing }); it.wig.visible = true; t.cue('takes-off-the-wig'); } next(); }
    else if (beat === 1 && s > (shing ? 0 : 1.2) && !cast.get(me).walking) { if (!shing) cast.get(BARE).goes(MID, STAIR.z - .2, SOUTH, .8); next(); }
    else if (beat === 2 && !cast.get(me).walking) { cast.get(me).goes(MID, (shing ? TWO : FIVE).z, SOUTH, .55); next(); }
    else if (beat === 3 && !cast.get(me).walking) { if (shing) { cast.get(TAI).bears = 'calls'; t.cue('lifts-one-hand'); } next(); }
    else if (beat === 4 && s > 1.5 && (t.quiet || s > 14)) { it.opens = 0; game.sound('cloth', SEATS[3]!); if (!shing) cast.get(BARE).goes(MID + .95, FIVE.z, WEST, .6); else cast.get(TAI).goes(MID + .95, TWO.z, WEST, .6); next(); }
    else if (beat === 5 && s > 1.2) {
      if (shing) goes(0, 1.7, rest); /* ten get up and stand down the stair with their arms out; the last looks at the screen a while longer, and then they all go up */
      else HELPS.forEach((n, k) => { const i = n, w = wayOut(i), h = helpAt(n); it.walks.push({ who: SEATED[i]!, way: [w[0]!, w[1]!, p3(MID - .5, LOW, STAIR.z + 3.2), ...(n < 9 ? [p3(MID - .4, LOW, STAIR.z + 2.9)] : []), h], n: 0, wait: k * .55, there: () => { const q = cast.get(SEATED[i]!); q.put(q.pos.x, q.pos.z, EAST); q.bears = 'load'; } }); });
      next();
    }
    else if (beat === 6 && !shing && !it.walks.length && landed) { goes(0, 1.1, rest); next(); }
  };
  return {
    tick(dt) { step(dt); if (it.back.who) { t.cue('on-his-back'); if (o.near(PORCH, 2.6) && game.hero.grounded && !it.back.busy) { it.back.off(); for (const g of it.walks.splice(0)) inRow(t, SEATED.indexOf(g.who)); inRow(t, 0); game.sound('cloth', ROW(0)); arrives(t, 'porch'); } } },
    draw: (dt) => { it.back.draw(dt); }, offers: () => (it.back.who || beat < 6 ? [] : [take]), to: () => (it.back.who ? PORCH : SEATS[0]!), end: () => { it.back.off(); },
    says: () => (it.back.who || beat >= 6 ? null : 'Wait for them on the steps'),
  };
}
export const story: Story = {
  quest: ID, giver: TAI, roles: CAST, before, acts: { jacket, rope, crowd: (t) => things.get(t)!.side.act(), court, voice, porch },
  places: {}, stands: { [`${ID}/rope`]: { at: p3(ZERO.x - .9, Y, ZERO.z + .3), facing: EAST }, [`${ID}/court`]: { at: p3(RAIL.x - 1.1, Y, RAIL.z - .3), facing: SOUTH + .5 } },
  async begin(t) {
    const { props, o: { game } } = t, phone = (game as { screen?: { phone?: boolean } }).screen?.phone ?? false, lamps = [...LAMPS.map(([x, z]) => ({ at: [x + (x < MID ? .7 : -.7), LOW + 1.5, z], colour: [1, .64, .32], power: 34, reach: 8, kind: 'lamp' })), { at: [MID, SCREEN.to + .6, SCREEN.z], colour: [1, .7, .3], power: 20, reach: 9, kind: 'sign' }] as unknown as Lamp[];
    const water = stillWater(new THREE.PlaneGeometry(X[1] - X[0], Z[1] - Z[0]).rotateX(-PI / 2), lamps, { phone }); water.position.set(MID, LOW + HIGH.dry, (Z[0] + Z[1]) / 2); water.visible = false; props.group.add(water);
    const without = [TAI], it = {
      without, back: new Carries(t), water, high: HIGH.dry as number, to: HIGH.dry as number, umbrellas: SEATS.map((p, i) => props.add(umbrella(i), p3(p.x + (i % 2 ? .1 : -.1), LOW + 1.62, p.z + .16), i)), open: 1, opens: 1, blankets: SEATS.map((_, i) => props.add(blanket(i), ROW(i), NORTH)),
      wig: props.add(wig, p3(MID + 1.75, Y + 1.0, BRIDGE.z[1] - .17)), cane: props.add(cane), lit: 0, coat: props.add(coat, p3(MID + 2.4, Y + 1.0, BRIDGE.z[1] - .17)), cart: props.add(cart, p3(CART.x, Y, CART.z), 0), block: null, walks: [], last: null, broke: -1, river: 0, runs: 0, pours: 0, burst: burst(props, [...lamps, ...STREET.flatMap((a) => [BRIDGE.z[0] + .55, BRIDGE.z[1] - .55].map((z) => ({ at: [BRIDGE.x[0] + a, Y + 3.34, z], colour: [1, .64, .32], power: 52, reach: 9, kind: 'lamp' })))] as unknown as Lamp[], phone),
    };
    const side = await Side.make(t, { game: 'through-a-crowd-unhurt', at: ZERO, turn: WEST, near: 3.5, most: phone ? 9 : 16, without, wears: one, data: { long: LONG, comes: COMES }, shows: (show, by) => { shows(t, show, (p) => by.world(p)); } });
    /** the water, the umbrellas and whoever is on his way go on whatever the step is; and it slows him down */
    let asks = 0, wetted = false; const low = (): boolean => { const { x, y, z } = game.hero.pos; return x > X[0] && x < X[1] && z > Z[0] && z < Z[1] && y < LOW + .5; };
    const flood: Extra = {
      tick(dt) {
        const is = things.get(t)!; /* (as long as he is down there it stays at his chest: it comes up the steps behind him) */ const goal = is.broke >= 0 && low() ? Math.max(HIGH.chest, Math.min(is.high, HIGH.over)) : is.to; is.high += Math.sign(goal - is.high) * Math.min(Math.abs(goal - is.high), dt * (goal < is.high ? 9 : is.broke >= 0 ? GOES.rises : is.to === HIGH.chest ? .24 : .11));
        // (it comes over the rim first, and then down the street)
        if (is.broke >= 0) is.broke += dt; if (is.high > HIGH.full || is.runs < is.river) is.river += Math.sign(is.runs - is.river) * Math.min(Math.abs(is.runs - is.river), dt * GOES.fills);
        if (is.broke >= 0 && !is.block) { const k = Math.min(1, is.broke / GOES.cart), left = (1 - k) * (1 - k); is.cart.visible = true; is.cart.position.set(CART.x + left * 5.2, Y + Math.sin(is.broke * 3) * .03 * left, CART.z - left * 1.3); is.cart.rotation.y = left * 2.1; if (k === 1 && Math.hypot(game.hero.pos.x - CART.x, game.hero.pos.z - CART.z) > 1.7) blocks(t, true); }
        is.pours = night(t) && Math.hypot(game.hero.pos.x - MID, game.hero.pos.z - 146) < STORM.near && Math.abs(game.hero.pos.y - Y) < 14 ? 1 : 0; const sky = weather(); if (is.pours && (asks -= dt) <= 0) { asks = STORM.every; wetted = true; sky?.begins(STORM.secs); }
        if (wetted) { const hard = Math.min(1, sky?.now ?? 0), under = !!sky?.dry(game.hero.pos), { loud } = HAPPENS; t.o.audio?.loop('rain', (under ? loud.far : loud.open) * hard); t.o.audio?.loop('rain_roof', under ? loud.roof * hard : 0); if (!is.pours && !hard) wetted = false; } is.open += Math.sign(is.opens - is.open) * Math.min(Math.abs(is.opens - is.open), dt * 1.6); strolls(t, dt); is.lit = Math.max(0, is.lit - dt);
        const { hero } = game, h = hero.pos, deep = h.x > X[0] && h.x < X[1] && h.z > Z[0] && h.z < Z[1] ? LOW + is.high - h.y : 0; if (deep > .05) { wet = true; (hero as { wade?: number }).wade = Math.max(.42, 1 - deep * .55); } else if (is.river > .03 && Math.abs(h.y - Y) < .3 && h.x > BRIDGE.x[0] && h.x < BRIDGE.x[1] && h.z > BRIDGE.z[0] && h.z < BRIDGE.z[1]) { wet = true; (hero as { wade?: number }).wade = .82; } else if (wet) { wet = false; (hero as { wade?: number }).wade = 1; }
      },
      draw(dt) { const is = things.get(t)!; is.burst.set({ leaks: is.high > HIGH.third && is.broke < 0 && night(t), out: is.broke >= 0, river: is.river, high: LOW + is.high }); is.burst.draw(dt); water.visible = is.high > 0; water.position.y = LOW + is.high; is.umbrellas.forEach((g, i) => { const k = is.open; g.visible = k > .02 && t.cast.has(SEATED[i]!) && is.back.who !== SEATED[i]; g.scale.set(.1 + .9 * k, 1, .1 + .9 * k); g.position.y = LOW + 1.02 + .6 * k; }); }, stop() { if (wet) (game.hero as { wade?: number }).wade = 1; if (wetted) for (const l of ['rain', 'rain_roof'] as const) t.o.audio?.loop(l, 0); },
    }; let wet = false;
    things.set(t, { ...it, side, flood, dark: lights(t) }); game.extras.add(flood);
  },
  sets,
  /** they sit along the wall in blankets; when he comes by in the morning one of them still does. And a week later, as he answered */
  after(t) {
    const { cast, o } = t, shing = chose(t) === 'shing', it = things.get(t)!; let said = false, gone = false;
    if (!morning(t)) return { tick() { if (!gone && !o.near(PORCH, 40)) { gone = true; for (const [i, who] of SEATED.entries()) if (i !== 2) { cast.hide(who); it.blankets[i]!.visible = false; } cast.hide(TAI, BARE); const s = cast.put(SEATED[2]!, { ...ROW(11), facing: NORTH, sits: .2 }); s.looks = null; } }, offers: () => [] };
    if (!shing) return { offers: () => [] };
    return { tick() { if (!said && cast.has(TAI) && o.near(cast.get(TAI).pos, 9)) { said = true; t.scene('week-later'); t.cue('passing-by'); } }, offers: () => [] };
  },
  end(t) { const it = things.get(t); if (!it) return; it.dark(); it.back.off(); it.side.stop(); blocks(t, false); it.flood.stop?.(); it.burst.end(); t.o.game.extras.delete(it.flood); it.water.geometry.dispose(); (it.water.material as THREE.Material).dispose(); things.delete(t); },
};
