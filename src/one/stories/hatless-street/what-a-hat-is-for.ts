// What a Hat Is For. On the city's last evening ten homes behind the temple hung a cut hat by the door, and whoever came with one on was let in. Now nine of them are empty, and the hats come down.
// He waits for the thief in the tenth, in the dark, for one sound among others (src/side/games/listen.ts); then over the roofs after him (follow.ts), who turns back for a pan that isn't his.
// Whether he takes the hat off down there or keeps it Tao says. Its street is districts/hatless-street, its things hats.ts there.
import * as THREE from 'three/webgpu';
import type { Extra } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import * as H from '../../../districts/hatless-street/hats';
import { DOORS, DOWNWARD, END, FIRST, FLIGHT, GORGE, HALF, LANE, DECK, N, PLANKS, RIDGE, RISE, ROCK, ROOM, STAIR, STOREY, TENTH, TERRACE, UPWARD, ground, levelOf, local, nailAt, roofAt, roofOf, spot } from '../../../districts/hatless-street/where';
import type { Outfit, RGB } from '../../../hero/garments';
import type { HeroState } from '../../../hero/state';
import { Sounds } from '../../../side/sounds';
import { Side } from '../../../zone/stories/side';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import type { Corner } from '../../../zone/stories/way';
import { shot } from '../../standing';

const ID = 'what-a-hat-is-for', TAK = 'tak', BARE = 'tak-bare', SHE = 'step-woman', PANG = 'pang', MUM = 'at-the-doors', KIDS = ['at-the-doors-1', 'at-the-doors-2'] as const, SITS = ['step-1', 'step-2', 'step-3', 'step-4'] as const;
const at = (s: number, t: number, up = ground(s)): Vec => { const [x, y, z] = spot(s, t, up); return { x, y, z }; }, vec = ([x, y, z]: readonly [number, number, number]): Vec => ({ x, y, z });
const nail = (n: number): Vec => vec(nailAt(n)), outOf = (n: number): number => (DOORS[n]!.side > 0 ? GORGE : ROCK);
/** she before her door; where he stands with her, and where the chair is behind it */
const HERS = at(TENTH.s + .7, -1.75), ASKS = at(TENTH.s - .35, -.55), CHAIR = vec(spot(ROOM.chair.s, ROOM.chair.t, ROOM.up));
/** he sits on the skylight's ridge, over the street, and Tao before him */ const SITS_UP = at(RIDGE.s, RIDGE.t, roofAt(RIDGE.s)), WITH = at(RIDGE.s + .55, RIDGE.t + 1.65, roofAt(RIDGE.s));
/** down there: the third terrace, with the sixth door */
const DOWN = 26, SIXTH = 5, THERE = { tak: at(DOWN + 1.1, .25), she: at(DOWN - .45, -.35), tao: at(DOWN - .1, 1.35) } as const, FACES = (a: Vec, b: Vec): number => Math.atan2(b.x - a.x, b.z - a.z);
/** number four's door, when the storm has broken */ const FOUR = DOORS[3]!;

// ---------------------------------------------------------------- who
const INK: RGB = [.028, .03, .036], SHOE: RGB = [.03, .024, .018], BLACK: RGB = [.016, .013, .013], GREY: RGB = [.3, .29, .28];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * .6) as RGB, hem, flare: .04, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.1, sole: .012 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const takOf = (hat: boolean): Story['roles'][string] => ({ seed: 9977, params: { sex: 0, age: 26, height: 1.7, build: -.45, muscle: -.1, skin: .42, face: { cheek: -.35, jawWidth: -.2, brow: .05, fat: -.4, eyeSize: .25, noseLen: .1 } }, outfit: wears([.17, .15, .125], .5, 1.4, { col: BLACK, style: 'short', ...(hat && { under: true }) }, { trousers: [.075, .07, .065], ...(hat && { hat: { col: [.34, .24, .12], radius: .28, height: .14, tilt: .05 } }) }) });
const ROLES: Story['roles'] = {
  [SHE]: { seed: 9971, params: { sex: 1, age: 68, height: 1.52, build: .1, muscle: -.1, skin: .43, headScale: 1.04, face: { cheek: -.1, jawWidth: -.2, fat: .1, brow: -.3, browTilt: -.2, eyeSize: -.15 } }, outfit: wears([.1, .13, .16], .62, 1.6, { col: [.36, .35, .34], style: 'bun' }, { apron: { col: [.24, .2, .14], edge: [.16, .13, .09] } }) },
  [TAK]: takOf(true), [BARE]: takOf(false),
  [PANG]: { seed: 9983, params: { sex: 0, age: 61, height: 1.64, build: .25, muscle: 0, skin: .43 }, outfit: wears([.2, .19, .17], .8, 1.85, { col: GREY, style: 'short' }) },
  [MUM]: { seed: 9989, params: { sex: 1, age: 33, height: 1.6, build: -.35, muscle: -.1, skin: .41 }, outfit: wears([.2, .08, .07], .7, 1.8, { col: BLACK, style: 'bun' }, { scarf: { col: [.22, .19, .13], tail: .1 } }) },
  [KIDS[0]]: { seed: 9991, params: { sex: 1, age: 9, neck: .008, height: 1.29, build: -.6, muscle: 0, skin: .4, legRatio: .08, headScale: 1.14 }, outfit: wears([.3, .22, .08], .5, 1.8, { col: BLACK, style: 'short' }) },
  [KIDS[1]]: { seed: 9992, params: { sex: 0, age: 7, neck: .008, height: 1.17, build: -.6, muscle: 0, skin: .4, legRatio: .04, headScale: 1.17 }, outfit: wears([.07, .14, .17], .5, 1.8, { col: BLACK, style: 'short' }) },
  [SITS[0]]: { seed: 9994, params: { sex: 0, age: 54, height: 1.67, build: .3, muscle: .1, skin: .44 }, outfit: wears([.13, .12, .11], .5, 1.3, { col: GREY, style: 'short' }) }, [SITS[1]]: { seed: 9995, params: { sex: 1, age: 41, height: 1.57, build: 0, muscle: 0, skin: .4 }, outfit: wears([.09, .16, .13], .62, 1.7, { col: BLACK, style: 'bun' }) },
  [SITS[2]]: { seed: 9996, params: { sex: 0, age: 23, height: 1.72, build: -.2, muscle: .2, skin: .42 }, outfit: wears([.24, .23, .2], .4, .6, { col: BLACK, style: 'short' }) }, [SITS[3]]: { seed: 9997, params: { sex: 1, age: 72, height: 1.5, build: .1, muscle: -.2, skin: .44, headScale: 1.04 }, outfit: wears([.12, .09, .13], .65, 1.7, { col: [.4, .39, .38], style: 'bun' }) },
};

// ---------------------------------------------------------------- what is there
type Bears = 'none' | 'sack' | 'blankets' | 'kettles' | 'hat';
interface Things {
  sits: Side; runs: Side; sounds: Sounds | null; extra: Extra; hats: THREE.Group[]; all: Readonly<Record<'sack' | 'pan' | 'pile' | 'held' | 'kettle0' | 'kettle1' | 'leaf' | 'mending' | 'dry', THREE.Group>>;
  bears: Bears; /** pictures for which the lens is still his who listens: so long the door is shut */ listens: number; /** where the one with the two children is on her way, or null: she stands */ round: number | null; last: string | null; soon: { s: number; does(): void }[];
}
const things = new WeakMap<Tools, Things>(), A = new THREE.Vector3();
const chose = (t: Tools): string | null => t.o.visit.quests.chose(ID, 'tak') ?? null, over = (t: Tools): boolean => t.o.visit.quests.done(ID), stormed = (t: Tools): boolean => t.o.visit.quests.done('m19'), week = (t: Tools): boolean => t.o.visit.quests.done('m20');
const lays = (g: THREE.Object3D, p: Vec, yaw = 0): void => { g.visible = true; g.position.set(p.x, p.y, p.z); g.rotation.set(0, yaw, 0); };
const soon = (t: Tools, s: number, does: () => void): void => { things.get(t)!.soon.push({ s, does }); };
const sound = (t: Tools, name: string, from: Vec, loud = 1): void => { const { hero, cam } = t.o.game; things.get(t)?.sounds?.play(name, from, loud, { ...hero.pos, y: hero.pos.y + 1.6 }, cam.yaw); };
const stands = (t: Tools, who: string, p: Vec, facing: number, sits?: number): ReturnType<Tools['cast']['put']> => { const s = t.cast.put(who, { ...p, facing, ...(sits !== undefined && { sits }) }); s.st.stance = null; s.bears = null; s.looks = () => (t.cast.far(who) < 6 ? t.o.game.hero.pos : null); return s; };
const hangs = (t: Tools, on: (n: number) => boolean): void => { things.get(t)!.hats.forEach((g, n) => { g.visible = on(n); }); };

/** she goes from door to door with the two of them: up one side, and down the other */
const ROUND: readonly Vec[] = [7.6, 12.6, 15.4, 20.6, 23.4, 28.6, 31.4, 36.6, 39.4].flatMap((s, i, all) => [at(s, 1.25), at(all[all.length - 1 - i]!, -1.25)]).reduce<Vec[][]>((q, v, i) => { q[i % 2]!.push(v); return q; }, [[], []]).flat();
const walks = (t: Tools, n: number): void => { const p = ROUND[n % ROUND.length]!, next = ROUND[(n + 1) % ROUND.length]!; t.cast.get(MUM).goes(p.x, p.z, FACES(p, next), 1.05); };
function family(t: Tools, n: number): void {
  const it = things.get(t)!, a = ROUND[n % ROUND.length]!, b = ROUND[(n + 1) % ROUND.length]!, f = FACES(a, b); it.round = n + 1; const mum = stands(t, MUM, a, f);
  // (they look at the nails, not at him)
  mum.looks = () => { const p = mum.pos, near = DOORS.map((_, k) => nail(k)).sort((x, y) => Math.hypot(x.x - p.x, x.z - p.z) - Math.hypot(y.x - p.x, y.z - p.z))[0]!; return near; };
  KIDS.forEach((who, i) => { stands(t, who, { ...a, x: a.x - Math.sin(f) * (.9 + i * .6), z: a.z - Math.cos(f) * (.9 + i * .6) }, f); }); walks(t, n + 1);
}
function ticks(t: Tools, dt: number): void {
  const it = things.get(t)!; if (it.listens > 0) it.listens--; for (const x of it.soon) x.s -= dt; const now = it.soon.filter((x) => x.s <= 0); it.soon = it.soon.filter((x) => x.s > 0); for (const x of now) x.does();
  if (it.round === null || !t.cast.has(MUM)) return; const mum = t.cast.get(MUM); if (!mum.walking) { it.round++; walks(t, it.round); }
  KIDS.forEach((who, i) => { const s = t.cast.get(who), f = mum.facing, x = mum.pos.x - Math.sin(f) * (.75 + i * .5) + Math.cos(f) * (i ? .3 : -.25), z = mum.pos.z - Math.cos(f) * (.75 + i * .5) - Math.sin(f) * (i ? .3 : -.25), d = Math.hypot(s.pos.x - x, s.pos.z - z); if (d > .5) s.goes(x, z, f, d > 1.4 ? 1.7 : 1.05); });
}
/** what Tak has on him, once a picture */
function draws(t: Tools): void {
  const it = things.get(t)!, { all } = it, s = t.cast.has(TAK) ? t.cast.get(TAK) : null, f = s?.facing ?? 0, b = s ? it.bears : 'none', v = !!s?.body.group.visible;
  all.leaf.rotation.y = ROCK + (it.listens > 0 ? 0 : 1.9); const put = (g: THREE.Object3D, on: boolean, side: number, ahead: number, up: number): void => { g.visible = on; if (on && s) { g.position.set(s.pos.x + Math.sin(f) * ahead + Math.cos(f) * side, s.pos.y + up, s.pos.z + Math.cos(f) * ahead - Math.sin(f) * side); g.rotation.set(0, f, 0); } };
  if (b === 'sack') put(all.sack, v, s!.st.mode === 'sit' ? 0 : -.16, s!.st.mode === 'sit' ? .33 : -.24, s!.st.mode === 'sit' ? .7 : 1.32); put(all.pile, v && b === 'blankets', 0, .36, 1.0);
  if (b === 'hat') put(all.held, v, 0, .34, 1.08);
  for (const [g, hand] of [[all.kettle0, 'gripL'], [all.kettle1, 'gripR']] as const) { g.visible = v && b === 'kettles'; if (g.visible) { s!.body.sockets[hand].getWorldPosition(A); g.position.set(A.x, A.y - .02, A.z); g.rotation.set(0, f + Math.PI / 2, 0); } }
}
/** those who sit on the steps with their backs to their own doors */
const PLACES = [[1, 1], [2, -1], [3, 1], [4, -1]] as const;
function people(t: Tools, up: boolean): void { SITS.forEach((who, i) => { const [k, side] = PLACES[i]!, s0 = FIRST + k * TERRACE; if (up) { const s = stands(t, who, at(s0 + FLIGHT + .5, side * 2), DOWNWARD - side * .4); s.looks = () => t.cast.get(TAK).pos; } else stands(t, who, at(s0 + .42, side * 2.12, k * RISE), DOWNWARD, .317); }); }

function sets(t: Tools, step: string | null): void {
  const it = things.get(t)!, { all } = it, { cast, o: { visit: { quests } } } = t, late = quests.late(ID), done = over(t), take = chose(t) === 'take', was = it.last; it.last = step;
  // (the end of it changes nothing that stands there: it goes on from there)
  if (done && step === null && was !== null) return;
  cast.hide(...Object.keys(ROLES)); for (const g of Object.values(all)) g.visible = false; it.round = null; it.bears = 'none'; it.soon = []; hangs(t, () => false);
  if (late || (done && stormed(t)) || (done && take)) hangs(t, () => true);
  if (late) { lays(all.dry, at(0, 0, 0)); return; }
  if (done) {
    if (take) { stands(t, SHE, at(TENTH.s + 1.45, -2.05), ROCK); if (stormed(t)) { stands(t, BARE, at(FIRST + 3 * TERRACE + .42, .9, 3 * RISE), DOWNWARD, .317); lays(all.mending, at(FIRST + 3 * TERRACE - 1, .9), UPWARD); } else { it.bears = 'none'; stands(t, BARE, at(TENTH.s - .9, -1.5), ROCK); } family(t, 3); return; }
    if (!stormed(t)) { stands(t, SHE, HERS, ROCK); people(t, false); return; }
    lays(all.dry, at(0, 0, 0)); stands(t, SHE, at(FOUR.s - .7, .9), FACES(at(FOUR.s - .7, .9), at(FOUR.s, FOUR.side * 1.7)));
    if (week(t)) { stands(t, TAK, at(14, .2), UPWARD); it.bears = 'kettles'; } else { const s = stands(t, TAK, at(FOUR.s, FOUR.side * 1.6), FOUR.side > 0 ? ROCK : GORGE); s.bears = 'load'; it.bears = 'blankets'; lays(all.sack, { ...at(FOUR.s + .75, FOUR.side * 1.9), y: at(FOUR.s, 0).y + .55 }, .4); }
    return;
  }
  if (step === null && !quests.open(t.quest)) return;
  lays(all.leaf, vec(spot(TENTH.s - .54, -HALF - .1, ROOM.up)), ROCK); if (step === 'tak') { family(t, 6); people(t, false); stands(t, SHE, HERS, ROCK); const s = stands(t, TAK, SITS_UP, ROCK, RIDGE.high); s.bears = null; it.bears = 'sack'; return; }
  if (step === 'soup') { down(t, was === 'tak'); return; }
  people(t, false); family(t, step === null ? 1 : 4); const s = stands(t, SHE, HERS, ROCK + .5); s.bears = 'hip'; if (step === null || step === 'step') { hangs(t, (n) => n === 9); stands(t, PANG, at(TENTH.s + .3, 1.7), DOWNWARD); }
}
/** in the middle of the street, the sack before him: they have all got up */
function down(t: Tools, /** she who knocks begins at the first door */ near: boolean): void {
  const it = things.get(t)!; people(t, true); stands(t, SHE, THERE.she, FACES(THERE.she, THERE.tak)); const s = stands(t, BARE, THERE.tak, FACES(THERE.tak, THERE.she)); s.bears = 'shows'; it.bears = 'hat'; lays(it.all.sack, { ...at(DOWN + .5, -.1), y: at(DOWN, 0).y + .54 }, 1); if (near) sound(t, 'flap', THERE.tak, 1);
  it.round = null; const m = at(12, 1.2); stands(t, MUM, m, DOWNWARD); KIDS.forEach((who, i) => { stands(t, who, at(12.8 + i * .5, .7 + i * .5), DOWNWARD); });
}

// ---------------------------------------------------------------- she takes the hat down
/** a man goes by behind Tao as they speak, down the street and out of sight */
function step(t: Tools): Act { let gone = false; return { tick() { if (gone || !t.o.game.line) return; gone = true; const p = at(10, 1.5); soon(t, 7, () => { if (t.cast.has(PANG)) t.cast.get(PANG).goes(p.x, p.z, DOWNWARD, 1.15); }); } }; }

// ---------------------------------------------------------------- one sound
const lends = (t: Tools, done: () => void): Tools => ({ o: t.o, quest: t.quest, cast: t.cast, props: t.props, begins: () => { t.begins(); }, done, talks: (id, then) => t.talks(id, then), scene: (id) => { t.scene(id); }, cue: (n) => { t.cue(n); }, get quiet() { return t.quiet; } });
const EYE = vec(spot(ROOM.chair.s + 1.25, ROOM.chair.t - .55, ROOM.up + 1.5)), DOOR = vec(spot(TENTH.s - .1, -HALF, ROOM.up + 1.1));
const listening = (t: Tools): Promise<Side> => Side.make(t, {
  game: 'one-sound', at: CHAIR, turn: ROCK + Math.PI, press: 'Sit down', without: [TAK], data: { say: 'Open the door' },
  pins: { lens: () => { things.get(t)!.listens = 3; return shot(EYE, DOOR, 52, t.o.game.camera.aspect); }, body: (): HeroState => ({ pos: { ...CHAIR }, facing: ROCK, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'sit', seat: .465, armed: false }) as HeroState },
});

// ---------------------------------------------------------------- over the black roofs
/** the rules look up the street as it begins; their zero is the stair's place in the middle of it */
const ZERO = END - .95, X = (s: number, t: number): readonly [number, number] => [t, ZERO - s], TURN = Math.atan2(.524, -.852);
/** from the top of the stair down over the rock's row, across the boards, and up the gorge's row. The pan falls as he passes the ridge */
export const RUNS: readonly (readonly [s: number, t: number])[] = [[44, 2], [44, 4.4], [39, 5], [36.4, 6.1], [33, 5.4], [28.2, 4], [24, 4.6], [20.6, 6.2], [17.4, 5.4], [PLANKS.s, 3], [PLANKS.s, -3.4], [20, -4.2], [26, -3.8], [29, -3.3], [33, -4.6], [40.5, -4.8]];
export const DROPS = 12;
/** how high what he stands on there lies over the deck */
export const under = (s: number, t: number): number => {
  if (s > STAIR.s0 - .1 && t > STAIR.t0 && t <= STAIR.t1) return levelOf(N - 1) + STOREY * (t - STAIR.t0) / (STAIR.t1 - STAIR.t0);
  return Math.abs(t) > HALF ? roofAt(s) : Math.abs(s - PLANKS.s) < PLANKS.wide / 2 ? roofOf(PLANKS.k) : ground(s);
};
const running = (t: Tools): Promise<Side> => Side.make(lends(t, () => { sound(t, 'slap', t.o.game.hero.pos, 1); t.done(); }), {
  game: 'over-black-roofs', at: vec(spot(ZERO, 0)), turn: TURN, near: 12, data: { path: RUNS.map(([s, q]) => X(s, q)), drops: DROPS, crates: [] }, rises: (x, z) => under(ZERO - z, x),
  shows(show, side) { const it = things.get(t)!, p = show.things.find((x) => x.glow); it.all.pan.visible = !!p; if (p) lays(it.all.pan, { ...side.world({ ...p.at, y: 0 }) }, 1); it.bears = 'sack'; if (t.cast.made(TAK)) t.cast.get(TAK).bears = 'sack'; },
});
/** Whoever runs along below him in the street doesn't catch him there: after a moment he is gone, and it begins again at the stair */
function chases(t: Tools): Act {
  const { runs, all } = things.get(t)!, { hero } = t.o.game; let act = runs.act(), below = 0;
  return {
    tick(dt) { const tak = t.cast.get(TAK), low = tak.body.group.visible && tak.pos.y - hero.pos.y > 2.6 && Math.hypot(tak.pos.x - hero.pos.x, tak.pos.z - hero.pos.z) < 9 && local(tak.pos.x, tak.pos.z).s < END - 8; below = low ? below + dt : 0; if (below > 2.2) { below = 0; t.scene(null); act.end?.(); act = runs.act(); return; } act.tick?.(dt); },
    draw(dt) { act.draw?.(dt); }, offers: () => [], to: () => { const to = act.to?.() ?? null, tak = t.cast.get(TAK); return tak.body.group.visible && hero.pos.y > at(END, 0).y + 1 ? tak.pos : to ? at(STAIR.s0 + .6, STAIR.t0 - .1) : null; }, end() { act.end?.(); all.pan.visible = false; },
  };
}

// ---------------------------------------------------------------- down there
/** (they come down together: from the ridge he is before them at once, behind the page's own curtain) */
function soup(t: Tools): Act {
  const { o } = t, high = o.game.hero.pos.y > THERE.tao.y + 2; if (!high) return {}; let busy = true;
  const work = (): void => { o.game.put({ at: { ...THERE.tao, y: THERE.tao.y + .03 }, facing: FACES(THERE.tao, THERE.tak) }); };
  void (Promise.resolve(o.covered?.(work) ?? work())).catch((e: unknown) => { console.warn('down there:', e); }).finally(() => { busy = false; t.talks(`${ID}/soup`, () => { t.done(); }); });
  return { ...(busy && { to: () => THERE.she }) };
}

// ---------------------------------------------------------------- what comes of it
/** she hangs it on somebody else's nail, and the one with the two children knocks at the first door */
function taken(t: Tools): Act {
  const it = things.get(t)!, she = t.cast.get(SHE), n = nail(SIXTH), d = DOORS[SIXTH]!, by = at(d.s + .85, -HALF + .75), first = DOORS[0]!, knocks = at(first.s, HALF - .7); let time = 0, step = 0;
  return {
    tick(dt) {
      time += dt;
      if (step === 0 && time > .8) { step = 1; it.bears = 'none'; it.all.held.visible = false; t.cast.get(TAK).bears = 'before'; she.looks = null; she.bears = null; she.goes(by.x, by.z, GORGE, 1.2); t.scene('name-first'); }
      if (step === 1 && !she.walking) { step = 2; she.bears = 'reaches'; soon(t, .7, () => { lays(it.hats[SIXTH]!, n, outOf(SIXTH)); sound(t, 'slap', n, .5); }); soon(t, 1.7, () => { she.bears = 'hip'; she.looks = () => t.o.game.hero.pos; }); t.cast.get(MUM).goes(knocks.x, knocks.z, ROCK, 1.3); KIDS.forEach((who, i) => { const p = at(first.s + .8 + i * .5, HALF - 1.1 - i * .3); t.cast.get(who).goes(p.x, p.z, ROCK, 1.3); }); }
      if (step === 2 && !t.cast.get(MUM).walking) { step = 3; for (const k of [0, .45, .9]) soon(t, k, () => { sound(t, 'knock', at(first.s, HALF), 2.6); }); soon(t, 1.8, () => { t.cue('knocks-at-the-first'); }); }
      if (step === 3 && Math.hypot(t.o.game.hero.pos.x - THERE.tak.x, t.o.game.hero.pos.z - THERE.tak.z) > 40) { step = 4; sets(t, null); }
    }, offers: () => [], to: () => null,
  };
}
/** He looks at him for a moment, and is gone, with the sack. When Tao is back at her door it is empty as well */
function kept(t: Tools, fresh: boolean): Act {
  const it = things.get(t)!, tak = fresh ? t.cast.get(TAK) : null, off = at(RIDGE.s + 9, -4.6, roofAt(RIDGE.s + 9)); let time = 0, step = fresh ? 0 : 2, said = false;
  return {
    tick(dt) {
      time += dt; if (step === 0 && time > 1.1) { step = 1; const p = at(RIDGE.s + 1.2, -4, roofAt(RIDGE.s)); stands(t, TAK, p, UPWARD).bears = 'sack'; tak!.looks = null; tak!.goes(off.x, off.z, UPWARD, 4.8); }
      if (step === 1 && !tak!.walking) { step = 2; t.cast.hide(TAK); it.bears = 'none'; it.all.sack.visible = false; }
      if (step === 2 && !said && (!fresh || time > 12) && t.o.calm && t.o.near(HERS, 5)) { said = true; t.scene('keeps'); t.cue('ten-minutes-later'); }
    }, offers: () => [], to: () => null,
  };
}
/** ten knocks, and everything dry; or, later, he goes up the street with a kettle in each hand */
function back(t: Tools): Act {
  const it = things.get(t)!, tak = t.cast.get(TAK), late = week(t); let said = false, n = 0; const turns = [at(38, .2), at(9, .2)];
  return {
    tick() {
      if (late && !tak.walking) { const p = turns[n++ % 2]!; tak.goes(p.x, p.z, n % 2 ? UPWARD : DOWNWARD, 1.2); it.bears = 'kettles'; }
      if (said || !t.o.calm || t.cast.far(TAK) > 4.5) return; said = true; if (late) { t.scene('week-later'); t.cue('passing-by'); return; } sound(t, 'knock', at(FOUR.s, FOUR.side * HALF), 1.6); t.scene('keeps'); soon(t, .9, () => { t.cue('storm-breaks'); });
    }, offers: () => [], to: () => null,
  };
}
function mends(t: Tools): Act { let said = false; return { tick() { if (said || !t.o.calm || t.cast.far(TAK) > 4.5) return; said = true; t.scene('week-later'); t.cue('passing-by'); }, offers: () => [], to: () => null }; }

// ---------------------------------------------------------------- the way
const ALONG: readonly Corner[] = [...LANE.map(([x, z]) => ({ x, y: DECK, z })), at(2.6, 4), at(3, 0), at(TENTH.s - 1, 0)];
export const story: Story = {
  quest: ID, giver: SHE, roles: ROLES, early: { at: { ...HERS, facing: ROCK }, says: 'Not today. Come back another evening.' }, places: { 'hatless-street': at(3, 0), 'black-ridge': SITS_UP },
  stands: { [`${ID}/step`]: { at: ASKS, facing: FACES(ASKS, HERS) }, [`${ID}/sack`]: { at: WITH, facing: FACES(WITH, SITS_UP) }, [`${ID}/soup`]: { at: THERE.tao, facing: FACES(THERE.tao, THERE.tak) } },
  ways: { giver: ALONG, step: ALONG }, acts: { step, dark: (t) => things.get(t)!.sits.act(), chase: chases, soup },
  async begin(t) {
    const { props, o, cast } = t, e = o.audio?.into('sfx'); cast.changes(TAK, BARE);
    const all: Things['all'] = { sack: props.add(H.sack), pan: props.add(H.pan), pile: props.add(H.pile(9)), held: props.add(H.held), kettle0: props.add(H.kettle), kettle1: props.add(H.kettle), leaf: props.add(H.leaf), mending: props.add(H.mending), dry: props.add((s) => { DOORS.forEach((d) => { const p = at(d.s - .85, d.side * (HALF - .3)), z = at(0, 0, 0); s.at([p.x - z.x, p.y - z.y, p.z - z.z], ROCK * 180 / Math.PI, () => { H.pile(2)(s); }); }); }) };
    const extra: Extra = { tick(dt) { if (things.has(t)) ticks(t, dt); }, draw: () => { if (things.has(t)) draws(t); }, stop() {} }, hats = DOORS.map((_, n) => props.add(H.hat, nail(n), outOf(n)));
    const it: Things = { sits: null!, runs: null!, sounds: e ? new Sounds(e.ctx, e.to) : null, extra, hats, all, bears: 'none', listens: 0, round: null, last: null, soon: [] }; things.set(t, it);
    it.sits = await listening(t); it.runs = await running(t); o.game.extras.add(extra);
  },
  sets, after: (t, fresh) => (chose(t) === 'take' ? (fresh ? taken(t) : mends(t)) : stormed(t) ? back(t) : kept(t, fresh)),
  end(t) { const it = things.get(t); if (!it) return; t.o.game.extras.delete(it.extra); it.sits.stop(); it.runs.stop(); things.delete(t); },
};
