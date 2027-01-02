// Let Him Sleep. A nanny calls from a small window on the front of the garden tower: her door is locked from outside, and she wants to go home to her own child. He
// gets her out past the parents, who hear and do not look. Then she either wakes the boy and says it to him, and they fight their way to the lift, or lets him
// sleep, and nobody stops them. What that costs one sees after the ending, on the front step. The cradles he climbs by are the district's (cradles.ts); the rooms are in flat.ts.
import * as THREE from 'three/webgpu';
import type { Lens, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { angDiff } from '../../../core/rng';
import { CRADLES, FRONT, IN, irons } from '../../../districts/four-towers/cradles';
import * as F from '../../../districts/four-towers/flat';
import { DAUGHTER, HAIR, NANNY, wears } from '../../../districts/four-towers/nanny';
import { COLUMNS_B, LOBBY, RAFT, STEPS, Y } from '../../../districts/four-towers/plan';
import { OWN } from '../../../foes/kinds';
import { GridNav } from '../../../foes/nav';
import type { Outfit, RGB } from '../../../hero/garments';
import type { Shape } from '../../../look/parts/shape';
import { takesOf } from '../../../talk/clips';
import { BLACK, BRASS, plain } from '../../../look/things/make';
import type { Offer } from '../../../zone/open';
import { Band } from '../../../zone/stories/band';
import { Inside } from '../../../zone/stories/inside';
import { Lamp, Side } from '../../../zone/stories/side';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import type { Corner } from '../../../zone/stories/way';
import { shownLevel } from '../../../zone/quest';

const PI = Math.PI, ID = 'let-him-sleep', MUI = 'mui', YAT = 'yat', NIN = 'nin', MOTHER = 'yat-mother', FATHER = 'yat-father', WATCH = 'tower-watch', GUARD = 'corridor-guard', PORTER = 'cliff-porter', EAST = PI / 2, WEST = -PI / 2, { at } = F;
/** the highest cradle, her small window over it, and the kitchen's door on to it */
const TOP = CRADLES[3], MID = (IN + FRONT - 1.45) / 2, WINDOW: Vec = { x: FRONT + .3, y: TOP.y + .02, z: -163.75 }, SILL = 1.08, KITCHEN: Vec = { x: MID + .1, y: TOP.y, z: -160.35 }, LISTENS: Vec = { x: MID - .05, y: TOP.y + .03, z: -163.5 };
/** where he stands in there, by the way he came: at the balcony's door, before her door, in the laundry, in the lift */
const COMES = { at: at(F.BALCONY.x, 1.6, .03), facing: PI }, BEFORE = { at: at(F.KEYED.x, -15.1, .03), facing: PI }, HOT = { at: at(F.LAUNDRY.in[0], F.LAUNDRY.in[1], F.DOWN + .03), facing: PI }, IN_CAR = at(-.45, -19.35, F.DOWN + .03);
/** she waits in the middle of her room; by his bed; on the floor beside it; in the lift with her hand on its lever */
const HERS = { x: 4.35, z: -18.1 } as const, BY_BED = { x: -.62, z: -19.1 } as const, FLOOR = { x: -.35, z: -18.55 } as const, LEVER = { x: .62, z: -19 } as const, HEAP = at(F.STRAP.x + .3, F.STRAP.z + .1);
/** outside: the front step before the garden tower's door, and where the lift lets them out */
const DOOR_Z = (COLUMNS_B[1] + COLUMNS_B[2]) / 2, STEP: Vec = { x: STEPS[3][0] - .16, y: STEPS[1][1], z: DOOR_Z - .75 }, HIGH = RAFT - STEPS[1][1], STREET: Vec = { x: 133.4, y: Y, z: -147.6 }, PASSES: Vec = { x: 133.6, y: Y, z: DOOR_Z };

// ---------------------------------------------------------------- who
const ROLES: Readonly<Record<string, Role>> = {
  [MUI]: NANNY,
  [YAT]: { seed: 9924, params: { sex: 0, age: 6, height: 1.12, build: -.45, muscle: -.5, skin: .37, legRatio: -.4, headScale: 1.2, face: { jawWidth: -.6, chin: -.5, cheek: .4, brow: -.6, fat: .6, eyeSize: .7, noseLen: -.6 } }, outfit: wears([.42, .45, .48], .55, 1.85, { col: HAIR, style: 'short', cut: 'parted' }, { trousers: [.36, .39, .43] }) },
  [NIN]: DAUGHTER,
  [MOTHER]: { seed: 9948, params: { sex: 1, age: 39, height: 1.63, build: -.3, muscle: -.1, skin: .35, face: { cheek: .3, jawWidth: -.2 } }, outfit: wears([.36, .33, .29], .6, 1.8, { col: HAIR, style: 'long' }) },
  [FATHER]: { seed: 9959, params: { sex: 0, age: 43, height: 1.74, build: .1, muscle: 0, skin: .36, face: { fat: .2, jawWidth: .1 } }, outfit: wears([.16, .17, .19], .68, 1.9, { col: [.04, .036, .034], style: 'short', cut: 'parted' }) },
  [WATCH]: { seed: 9963, params: { sex: 0, age: 29, height: 1.76, build: .2, muscle: .4, skin: .4, face: { jawWidth: .2 } }, outfit: wears([.05, .13, .085], .7, 1.9, { col: HAIR, style: 'short' }) },
  [GUARD]: { seed: 9968, params: { sex: 0, age: 35, height: 1.78, build: .3, muscle: .4, skin: .42, face: { jawWidth: .3, brow: .2 } }, outfit: wears([.05, .13, .085], .7, 1.9, { col: HAIR, style: 'short', cut: 'parted' }) },
  [PORTER]: { seed: 9976, params: { sex: 0, age: 52, height: 1.66, build: .15, muscle: .6, skin: .5, face: { cheek: .4, jawWidth: .15, brow: .1 } }, outfit: wears([.15, .11, .07], .8, 1.3, { col: [.12, .115, .11], style: 'short' }, { wraps: [.26, .23, .18] }) },
};
const ALL = Object.keys(ROLES);

// ---------------------------------------------------------------- what is there
/** the tower's own door, standing open: the dark behind it, and one leaf turned in */
const doorway = (s: Shape): void => { s.box([-1.24, .02, -.02], [0, 3, 0], plain([.03, .024, .02])); };
const doorLeaf = (s: Shape): void => { s.box([0, .02, -.035], [1.2, 3, .035], plain([.3, .2, .1], { metal: 1, wet: .4 }), { bevel: .012 }); for (let k = 0; k < 5; k++) s.box([.08 + k * .22, .2, .035], [.2 + k * .22, 2.84, .05], BRASS); s.tube([[1.08, .7, .1], [1.08, 2.1, .1]], .022, BRASS, 8, true); };
const phone = (s: Shape): void => { s.box([-.035, -.07, -.006], [.035, .07, .006], BLACK, { bevel: .003 }); s.box([-.031, -.06, .006], [.031, .06, .008], plain([.5, .7, 1], { glow: .8 })); };
interface Things {
  room: Inside; side: Side; nav: GridNav | null; body: Partial<Record<F.Gate, ReturnType<Tools['o']['fight']['phys']['addStatic']>>>; keyed: THREE.Group; between: THREE.Group; grille: THREE.Group; sheets: readonly THREE.Group[];
  sleeps: THREE.Group; foot: THREE.Group; left: THREE.Group; strap: THREE.Group; bag: THREE.Group; shut: THREE.Group; slippers: THREE.Group; shoes: THREE.Group; phone: THREE.Group; doorway: THREE.Group; door: THREE.Group;
  /** the well the lift goes down in, and its landings: dark, and with the light on over them */ shell: THREE.Group; well: THREE.Group; dark: readonly THREE.Group[]; lit: readonly THREE.Group[]; /** he walks to and fro before her door */ guard: Guard;
  /** how far each stands open now, and how far it shall */ now: Record<F.Gate | 'door', number>; want: Record<F.Gate | 'door', number>; /** m the lift has gone down; at that speed */ gone: number; goes: number; time: number; /** they have just come out down here (s since) */ out: number;
}
const things = new WeakMap<Tools, Things>(), stops = new WeakMap<Tools, () => void>();
const chose = (t: Tools): string | null => t.o.visit.quests.chose(ID, 'yat') ?? null, ended = (t: Tools): boolean => t.o.visit.quests.done('m20'), stepOf = (t: Tools): string | null => (t.o.visit.quests.on(ID) ? t.o.visit.quests.step(ID)?.id ?? null : null);
const ORDER = ['window', 'flat', 'room', 'bag', 'yat', 'laundry', 'lift'] as const, past = (step: string | null, of: (typeof ORDER)[number]): boolean => ORDER.indexOf(step as never) > ORDER.indexOf(of);
const put = (t: Tools, who: string, x: number, z: number, facing: number, y = 0, sits?: number) => t.cast.put(who, { ...at(x, z, y), facing, ...(sits !== undefined && { sits }) }), stand = (t: Tools, who: string, p: Vec, facing: number, sits?: number) => t.cast.put(who, { ...p, facing, ...(sits !== undefined && { sits }) });
/** a way is shut: solid too, as long as he is in there */
function gates(t: Tools): void {
  const it = things.get(t)!, { phys } = t.o.fight; for (const id of Object.keys(F.GATES) as F.Gate[]) { const shut = it.room.on && it.want[id] < .5, has = it.body[id]; if (shut && !has) it.body[id] = phys.addStatic([F.GATES[id]]); else if (!shut && has) { phys.world.removeRigidBody(has); delete it.body[id]; } }
}
/** everything as it is at the beginning of that step */
function dress(t: Tools): void {
  const it = things.get(t)!, { cast } = t, { quests } = t.o.visit, { on } = it.room, step = stepOf(t), over = quests.done(ID), late = quests.late(ID), woke = chose(t) === 'wake', before = step === null && !over && !late && quests.open(t.quest);
  cast.hide(...ALL); for (const who of ALL) { const s = cast.get(who); s.bears = null; s.looks = () => (cast.far(who) < 7 ? t.o.game.hero.pos : null); s.st.contact = undefined; s.st.down = null; }
  for (const g of [it.sleeps, it.foot, it.left, it.strap, it.bag, it.shut, it.slippers, it.shoes, it.phone, it.doorway, it.door, it.well, ...it.dark, ...it.lit]) g.visible = false; it.guard.lamp.group.visible = false; it.gone = it.goes = 0; it.want.door = 0;
  if (!on) {
    it.nav = null; if (before || step === 'window' || step === 'flat') stand(t, MUI, { ...WINDOW, z: WINDOW.z + .29 /* (behind one pane, and not behind the bar between the two) */ }, WEST);
    if (step === 'step') { if (ended(t)) { stand(t, YAT, STEP, WEST, HIGH); it.shut.visible = it.slippers.visible = true; stand(t, MUI, { x: 134, y: Y, z: DOOR_Z + .35 }, EAST).bears = 'before'; stand(t, NIN, { x: 134.05, y: Y, z: DOOR_Z + 1.15 }, EAST).bears = 'folded'; } }
    else if (step === 'door' && ended(t)) stand(t, MUI, { x: 136.6, y: RAFT, z: DOOR_Z + .55 }, EAST).bears = 'before';
    return;
  }
  // the parents sit there as long as the evening lasts, and hear nothing (while he creeps, the rules have them)
  if (step !== 'flat') for (const [who, [x, z]] of [[MOTHER, F.PARENTS.mother], [FATHER, F.PARENTS.father]] as const) put(t, who, x, z, WEST, .02, .43).looks = null;
  it.want.keyed = past(step, 'flat') ? 1 : 0; it.want.between = past(step, 'room') ? 1 : 0; it.want.grille = step === 'lift' ? 1 : 0; for (const k of ['keyed', 'between', 'grille'] as const) it.now[k] = it.want[k];
  const awake = step === 'laundry' || (step === 'lift' && woke); it.sleeps.visible = !awake; it.foot.visible = false; it.left.visible = awake; it.strap.visible = step === 'flat' || step === 'room' || step === 'bag'; it.bag.visible = step === 'yat';
  // (nobody stops them later on: he stands at the corridor's other end with his back to it)
  if (step === 'flat') it.guard.begins(); else if (!F.below(t.o.game.hero.pos)) put(t, GUARD, BEAT.x, BEAT.z[1], 0).looks = null;
  if (step === 'flat' || step === 'room') { it.sleeps.visible = false; it.foot.visible = true; const s = put(t, MUI, HERS.x, HERS.z, 0); s.bears = 'before'; it.shoes.visible = true; }
  if (step === 'bag') put(t, MUI, BY_BED.x, BY_BED.z, WEST - .6).bears = 'before'; if (step === 'yat') put(t, MUI, FLOOR.x, FLOOR.z, WEST - .9, 0, .16);
  if (step === 'laundry' || step === 'lift') { const s = put(t, MUI, LEVER.x, LEVER.z, 0, F.DOWN); s.bears = 'before'; if (step === 'lift' && !woke) { put(t, WATCH, 3.1, -12.6, PI - .5, F.DOWN).looks = null; it.phone.visible = true; } }
}

// ---------------------------------------------------------------- in, and what follows by itself
/** in over the balcony: to where the story stands */
const goesIn = (t: Tools): Offer => ({ id: `${ID} in`, at: KITCHEN, reach: 1.5, word: 'Climb in', shut: 'Not with them behind you', press: () => { const s = stepOf(t); things.get(t)!.room.moves(s === 'laundry' || s === 'lift' ? HOT : past(s, 'flat') ? BEFORE : COMES); } });
const goesOut = (t: Tools): Offer => ({ id: `${ID} out`, at: at(F.BALCONY.x, 2.1), reach: 1, word: 'Climb out', press: () => { things.get(t)!.room.leaves({ at: { ...KITCHEN, y: KITCHEN.y + .03 }, facing: WEST }); } });
type Beat = (dt: number, s: number) => boolean;
interface Goes { tick(dt: number): void; readonly over: boolean }
function goes(all: readonly Beat[]): Goes { let i = 0, s = 0; return { tick(dt) { if (i >= all.length) return; s += dt; if (all[i]!(dt, s)) { i++; s = 0; } }, get over() { return i >= all.length; } }; }
const walks = (t: Tools, who: string, x: number, z: number, facing: number, pace = 1): Beat => { let off = false; return () => { const s = t.cast.get(who); if (!off) { off = true; const p = at(x, z); s.goes(p.x, p.z, facing, pace); return false; } return !s.walking; }; };
const rests = (secs: number): Beat => (_, s) => s >= secs, does = (f: () => void): Beat => () => { f(); return true; }, quiet = (t: Tools): Beat => (_, s) => s > .4 && t.quiet;
/** a talk in there that begins by itself as soon as `ready`; a button takes it up again if it was broken off */
function speaks(t: Tools, step: string, talk: string, near: Vec, reach: number): Act {
  const { room } = things.get(t)!, in_ = goesIn(t); let begun = false;
  const says = (): boolean => t.talks(`${ID}/${talk}`, () => { if (stepOf(t) === step) t.done(); }), again: Offer = { id: `${ID} ${step}`, at: near, reach: 2.4, word: 'Talk', press: () => { says(); } };
  return { tick() { if (!begun && room.on && !room.busy && t.quiet && t.o.calm && t.o.near(near, reach)) begun = says(); }, offers: () => (!room.on ? [in_] : [again]), to: () => (room.on ? near : KITCHEN) };
}

/** The guard walks the corridor before her door, with a lamp: x, and from z to z. What he sees lies as light on the floor before him; longer than `takes` in it, and one stands at the balcony again.
 *  From behind one can lay him down on the carpet */
const BEAT = { x: 5.1, z: [-14.6, -6.3] } as const, SEES = { far: 4.4, wide: .62, takes: .5 } as const;
class Guard {
  readonly lamp = new Lamp(SEES.far, SEES.wide); private to: 0 | 1 = 1; private rests = 0; private sure = 0; down = false;
  constructor(private readonly t: Tools) { this.lamp.group.visible = false; t.props.group.add(this.lamp.group); }
  private get s() { return this.t.cast.get(GUARD); }
  begins(): void { this.down = false; this.to = 1; this.rests = 1; this.sure = 0; put(this.t, GUARD, BEAT.x, BEAT.z[0], 0).looks = null; }
  /** how far round from where he looks somebody at `h` stands (rad), and how far away */
  private of(h: Vec): { off: number; far: number } { const { pos, facing } = this.s, dx = h.x - pos.x, dz = h.z - pos.z; return { off: Math.abs(angDiff(facing, Math.atan2(dx, dz))), far: Math.hypot(dx, dz) }; }
  tick(dt: number, back: () => void): void {
    const { s, t } = this, { hero } = t.o.game; if (this.down) { s.st.down!.t += dt; return; }
    if (!s.walking && (this.rests -= dt) <= 0) { this.rests = 2.2; this.to = this.to ? 0 : 1; const p = at(BEAT.x, BEAT.z[this.to ? 1 : 0]); s.goes(p.x, p.z, this.to ? 0 : PI, .85); }
    // (the panel before the kitchen is in his way, and the backs of the sofa are not)
    const { off, far } = this.of(hero.pos), sees = far < SEES.far && off < SEES.wide && hero.pos.z < F.O.z - 5.4; this.sure = Math.max(0, Math.min(1, this.sure + (sees ? dt / SEES.takes : -dt * .8)));
    if (this.sure >= 1) { t.o.game.sound('gasp', s.pos); this.begins(); back(); }
  }
  draw(on: boolean): void { this.lamp.group.visible = on && !this.down; if (this.lamp.group.visible) { const { s } = this; this.lamp.draw(s.pos, s.facing, this.sure, s.body.sockets.gripR); } }
  /** without a sound: he must be right behind him */
  readonly lays: Offer = { id: `${ID} guard`, at: { x: 0, y: 0, z: 0 }, reach: 1.7, word: 'Take him down', press: () => { const { s, t } = this; if (this.down) return; this.down = true; put(t, GUARD, s.pos.x - F.O.x, s.pos.z - F.O.z, s.facing); s.st.mode = 'down'; s.st.down = { t: 0, up: Infinity, crumples: true }; t.o.game.sound('cloth', s.pos); } };
  get offer(): Offer | null { if (this.down) return null; const { off, far } = this.of(this.t.o.game.hero.pos); if (far > 1.6 || off < 1.9) return null; Object.assign(this.lays.at, this.s.pos); return this.lays; }
  /** her door is open: he goes to the other end and stands there with his back to them */
  leaves(): void { this.lamp.group.visible = false; if (this.down || !this.t.cast.has(GUARD)) return; const p = at(BEAT.x, BEAT.z[1]); this.s.goes(p.x, p.z, 0, .85); }
}
/** past the two of them (src/side/games/creep.ts) and past him, until the key turns */
function flat(t: Tools): Act {
  const { room, side, guard } = things.get(t)!, act = side.act(), in_ = goesIn(t), out = goesOut(t), back = (): void => { t.o.game.put({ at: COMES.at, facing: COMES.facing }); };
  return { tick: (dt) => { if (!room.on || room.busy) return; guard.tick(dt, back); act.tick?.(dt); }, draw: (dt) => { if (room.on) act.draw?.(dt); guard.draw(room.on); }, offers: () => (room.on ? [...(guard.offer ? [guard.offer] : act.offers?.() ?? []), out] : [in_]), to: () => (room.on ? at(F.KEYED.x, F.KEYED.z, 1) : KITCHEN), count: () => null, end: () => { act.end?.(); if (room.on) guard.leaves(); } };
}
/** she goes in to him, and puts his foot back; there is one thing to look at */
function bag(t: Tools): Act {
  const it = things.get(t)!, { cast, o: { game } } = t, in_ = goesIn(t); let all: Goes | null = null, looked: Goes | null = null; it.want.between = 1;
  const { x, z } = cast.has(MUI) ? { x: cast.get(MUI).pos.x - F.O.x, z: cast.get(MUI).pos.z - F.O.z } : HERS, far = Math.hypot(x - BY_BED.x, z - BY_BED.z) > .5; if (far) { it.sleeps.visible = false; it.foot.visible = true; it.shoes.visible = false; }
  const way = (): Goes => goes(far ? [rests(.4), walks(t, MUI, F.BETWEEN.x + .5, F.BETWEEN.z, WEST, 1.05), walks(t, MUI, 1.2, -18.3, WEST, 1.05), walks(t, MUI, BY_BED.x, BY_BED.z, WEST - .6, 1), rests(.5), does(() => { it.foot.visible = false; it.sleeps.visible = true; game.sound('cloth', at(F.BED.x, F.BED.z, .5)); })] : []);
  const look: Offer = { id: `${ID} bag`, at: HEAP, reach: 1.7, word: 'Look under the bed', press: () => {
    if (looked) return; it.strap.visible = false; it.bag.visible = true; game.sound('rustle', HEAP); t.scene('bag');
    looked = goes([rests(.9), does(() => t.cue('has-seen-the-bag')), quiet(t), walks(t, MUI, FLOOR.x, FLOOR.z, WEST - .9, .7), does(() => { put(t, MUI, FLOOR.x, FLOOR.z, WEST - .9, 0, .16); }), rests(.8), does(() => { t.scene(null); t.done(); })]);
  } };
  return { tick(dt) { if (!it.room.on || it.room.busy) return; (all ??= way()).tick(dt); looked?.tick(dt); }, offers: () => (!it.room.on ? [in_] : looked || !all?.over ? [] : [look]), to: () => (it.room.on ? HEAP : KITCHEN) };
}

/** She says it to him. He has his bag packed, and her slippers in it; and when she is at the door the whole tower hears him. One floor down four men come through the sheets */
function laundry(t: Tools): Act {
  const it = things.get(t)!, { cast, o } = t, { game, fight } = o, in_ = goesIn(t), upstairs = it.room.on && !F.below(game.hero.pos); let over = 0;
  const wakes = (): Goes => goes([
    rests(.6), does(() => { it.sleeps.visible = it.bag.visible = false; it.left.visible = true; put(t, YAT, F.BED.x + F.BED.half + .1, F.BED.z + .15, EAST, 0, F.BED.high + .06).looks = () => cast.get(MUI).pos; put(t, MUI, FLOOR.x + .35, F.BED.z + .3, WEST, 0, .16).looks = () => cast.get(YAT).pos; game.sound('cloth', at(F.BED.x, F.BED.z, .5)); t.scene('woken'); }),
    rests(1), does(() => t.cue('he-wakes')), rests(9), quiet(t), does(() => { it.slippers.visible = true; game.sound('cloth', at(F.BED.x, F.BED.z, .2)); put(t, MUI, FLOOR.x + .45, F.BED.z + .3, WEST); }), rests(1.1),
    walks(t, MUI, 1.2, -18.3, EAST, 1.2), walks(t, MUI, F.BETWEEN.x - .6, F.BETWEEN.z, EAST, 1.2), does(() => t.cue('she-is-at-the-door')), rests(1.6), quiet(t), does(() => { t.scene(null); it.room.moves(HOT, () => { dress(t); gates(t); }); }),
  ]), all = upstairs ? wakes() : null;
  const FROM = [[-2.6, -10.2], [2.7, -11], [-3.6, -15.2], [3.6, -15.2]] as const, band = new Band(t, {
    foes: 'laundry-guards', den: ID, groups: [2, 2], near: 30, turns: true, out: (h) => !F.holds(h),
    sends: (i, as) => { const [x, z] = FROM[i]!; return fight.spawn('cleaver_boy', shownLevel(t.quest), at(x, z, F.DOWN + .05), { own: { ...OWN[i === 2 ? 'shield' : 'baton']!, name: 'House guard', look: 'green-coats' }, facing: 0, ...as, nav: it.nav ?? undefined }); },
  });
  return {
    tick(dt) {
      const { hero } = game; if (!it.room.on || it.room.busy) return; if (!F.below(hero.pos)) { if (all) all.tick(dt); else it.room.moves(HOT); return; }
      it.nav ??= new GridNav(fight.phys, { min: at(F.LAUNDRY.x0, F.LAUNDRY.z0, F.DOWN - .4), max: at(F.LAUNDRY.x1, F.LAUNDRY.z1, F.DOWN + 1.8) }); band.tick();
      if (!band.left.length && (over += dt) > .9) t.done();
    },
    offers: () => (it.room.on ? [] : [in_]), to: () => (!it.room.on ? KITCHEN : !F.below(game.hero.pos) ? null : band.to ?? at(0, F.CAR.z1, F.DOWN + 1)), count: () => (it.room.on && F.below(game.hero.pos) ? band.count : null), end: () => band.end(),
  };
}

/** Down through nine floors that he has woken. The light goes on over their heads, floor by floor from the top, and as long as that lasts one can hear him */
const GLOW: RGB = [1, .74, .44], NINE = 9, DARK = 3, RIDE = { speed: 2.1, lights: F.DOWN + 1.75, cries: [.4, 2.2, 4.1, 6.2, 8.4] } as const, CRY = `${ID}/woken.mui`;
const landingAt = (i: number, gone: number): number => F.DOWN - (i + 1) * F.FLOOR_HIGH + gone;
/** from the car's floor, past the two of them, up through the hole in its roof */
const looksUp = (): Lens => { const eye = at(.06, -20.2, F.DOWN + .22), to = at(.04, F.WELL.z1, F.DOWN + 3.7); return { eye, look: { yaw: Math.atan2(eye.x - to.x, eye.z - to.z), pitch: Math.atan2(to.y - eye.y, Math.hypot(eye.x - to.x, eye.z - to.z)) }, fov: 66, near: .06 }; };
/** he sleeps: from the grille on to the two of them, in the light of the one lamp */
const looksIn = (upright: boolean) => (): Lens => { const eye = at(0, -17.98, F.DOWN + 1.66), to = at(0, -19.6, F.DOWN + 1.4); return { eye, look: { yaw: Math.atan2(eye.x - to.x, eye.z - to.z), pitch: Math.atan2(to.y - eye.y, Math.hypot(eye.x - to.x, eye.z - to.z)) }, fov: upright ? 72 : 52, near: .06 }; };
/** The same shout again, from ever farther up, and duller (his take of it: as long as there is none, nothing is heard) */
async function cries(t: Tools, far: number): Promise<void> {
  const [take] = await takesOf(CRY), e = take ? t.o.audio?.into('sfx') : null; if (!take || !e) return; const { ctx, to } = e, gain = ctx.createGain(), dull = ctx.createBiquadFilter(), source = ctx.createBufferSource(); gain.gain.value = .9 * (1 - far) ** 1.6; dull.type = 'lowpass'; dull.frequency.value = 5200 * (1 - far) + 380;
  source.buffer = await ctx.decodeAudioData(await (await fetch(take)).arrayBuffer()); source.connect(dull).connect(gain).connect(to); source.start();
}
/** Down in the goods lift. If he sleeps, she has put everything back as it was, and nobody stops them; and going down she counts up what they won't know */
function lift(t: Tools): Act {
  const it = things.get(t)!, { cast, o } = t, { game } = o, in_ = goesIn(t), woke = chose(t) === 'wake', upstairs = it.room.on && !F.below(game.hero.pos), CAR = at(0, -19, F.DOWN); let ride: Goes | null = null;
  const leaves = (): Goes => goes([
    rests(.9), does(() => { it.bag.visible = false; it.strap.visible = true; game.sound('rustle', HEAP); put(t, MUI, FLOOR.x, FLOOR.z, WEST - .6); }), rests(1.3), walks(t, MUI, 1.2, -18.3, EAST, .95), walks(t, MUI, F.BETWEEN.x + .6, F.BETWEEN.z, EAST, .95), walks(t, MUI, HERS.x, -17.2, 0, .95),
    does(() => { it.want.between = 0; }), walks(t, MUI, F.KEYED.x, -15.4, 0, .95), walks(t, MUI, 2.4, -14.6, WEST, 1),
  ]), all = upstairs ? leaves() : null;
  const down: Offer = { id: `${ID} down`, at: at(2.4, -15.2), reach: 1.8, word: 'Go down with her', press: () => { it.room.moves(HOT, () => { dress(t); gates(t); }); } };
  const stepsIn = (): void => { game.put({ at: woke ? IN_CAR : at(-.29, -19.72, F.DOWN + .03), facing: 0 }); /* (nearer than .95 m to the lens she would go out) */ put(t, MUI, woke ? .46 : .27, woke ? -19.12 : -19.5, -.12, F.DOWN).bears = 'before'; it.shell.visible = false; for (const g of [...it.sheets, it.keyed, it.between]) g.visible = false; it.well.visible = true; it.goes = .01; };
  const goesDown: Offer = { id: `${ID} lift`, at: at(0, -18.9, F.DOWN), reach: 1.5, word: 'Pull the lever', press: () => {
    if (ride) return; it.want.grille = 0; game.sound('lever', CAR); cast.get(MUI).looks = null;
    // (she never looks up, and stands close behind him)
    if (woke) { let over = false, n = 0; ride = goes([
      rests(.9), does(() => {
        game.sound('hatch', CAR); stepsIn();
        const p: Playing = { hands: 'none', speaks: true, lens: looksUp, tick: () => (over ? 'done' : 'on'), stop() { over = true; } }; o.plays(p);
      }), () => { const floors = it.gone / F.FLOOR_HIGH; if (n < RIDE.cries.length && floors >= RIDE.cries[n]!) void cries(t, RIDE.cries[n++]! / NINE); return floors > NINE + DARK - 1.4; },
      does(() => { over = true; it.goes = 0; }), rests(.1), does(() => { it.room.leaves({ at: { ...STREET, y: STREET.y + .05 }, facing: WEST }, () => { it.out = 0; t.done(); }); }),
    ]); return; }
    let over = false; ride = goes([
      rests(.9), does(() => { game.sound('hatch', CAR); stepsIn(); cast.hide(WATCH); it.phone.visible = false; o.plays({ hands: 'none', speaks: true, lens: looksIn(game.camera.aspect < 1), tick: () => (over ? 'done' : 'on'), stop() { over = true; } }); t.scene('lift-down'); }), rests(1.6), does(() => { t.cue('the-lift-goes-down'); }), rests(11), quiet(t),
      does(() => { over = true; it.goes = 0; t.scene(null); }), rests(.1), does(() => { it.room.leaves({ at: { ...STREET, y: STREET.y + .05 }, facing: WEST }, () => { it.out = 0; t.done(); }); }),
    ]);
  } };
  return {
    tick(dt) { if (!it.room.on || it.room.busy) return; all?.tick(dt); ride?.tick(dt); if (it.goes) it.goes = Math.min(RIDE.speed, it.goes + dt); },
    offers: () => (!it.room.on ? (ride ? [] : [in_]) : ride ? [] : !F.below(game.hero.pos) ? (all && !all.over ? [] : [down]) : [goesDown]), to: () => (!it.room.on ? KITCHEN : !F.below(game.hero.pos) ? at(2.4, -14.6) : CAR), count: () => null,
  };
}

// ---------------------------------------------------------------- weeks later
/** she has been as far as the bell; and there he sits, in a pair of slippers that are still too big */
function onTheStep(t: Tools): Act { let said = false; return { tick() { if (!said && t.o.near(PASSES, 11)) { said = true; t.scene('bell'); t.cue('foot-of-the-tower'); } } }; }
/** he opens the door himself, and shuts it as she does. Then nothing, until he walks away */
function atTheDoor(t: Tools): Act {
  const it = things.get(t)!, { cast, o } = t; let said = false, open = 0, told = 0, over = false; const IS: Vec = { x: LOBBY.x - .62, y: RAFT, z: DOOR_Z - .5 };
  const says = (): void => { if (!told && t.talks(`${ID}/at-the-door`, () => { told = 2; it.want.door = 0; })) told = 1; }, talk: Offer = { id: `${ID} door`, at: IS, reach: 2.6, word: 'Talk', press: says };
  return {
    tick(dt) {
      if (!said && o.near(PASSES, 9)) { said = true; t.scene('bell'); t.cue('foot-of-the-tower'); }
      if (said && t.quiet && !told && open < 3 && o.near(PASSES, 7)) { if (!open) { it.want.door = 1; it.doorway.visible = it.door.visible = true; o.game.sound('door', IS); } open += dt; if (open > 1.4 && !cast.has(YAT)) { stand(t, YAT, IS, WEST).looks = () => cast.get(MUI).pos; cast.get(MUI).looks = () => cast.get(YAT).pos; it.slippers.visible = true; } }
      if (open >= 3 && !told && o.calm && o.near(PASSES, 5)) says();
      if (told === 2 && it.now.door < .35 && cast.has(YAT)) { cast.hide(YAT); it.slippers.visible = false; } if (told === 2 && !it.now.door) { it.doorway.visible = it.door.visible = false; if (!over && !o.near(PASSES, 6.5)) { over = true; t.done(); } }
    },
    offers: () => (open >= 3 && !told ? [talk] : []), to: () => (told ? null : PASSES), end() { it.want.door = 0; },
  };
}
/** Most afternoons two children sit on that step, and argue. Or she sits there: by the shut door, by a door open a hand's width, and then with somebody at the step's other end */
const SEEN = [`${ID} seen once`, `${ID} seen twice`] as const;
function after(t: Tools): Act {
  const it = things.get(t)!, { cast, o } = t, { quests } = o.visit, woke = chose(t) === 'wake'; let was = false;
  const sits = (who: string, z: number, turn: number): void => { stand(t, who, { ...STEP, z }, WEST + turn, HIGH).looks = null; }, lays = (): void => {
    cast.hide(MUI, YAT, NIN); it.slippers.visible = it.shut.visible = it.door.visible = it.doorway.visible = false; it.want.door = 0;
    if (woke) { sits(YAT, STEP.z, -.35); sits(NIN, STEP.z + .75, .4); cast.get(YAT).looks = () => cast.get(NIN).pos; cast.get(NIN).looks = () => cast.get(YAT).pos; it.slippers.visible = true; return; }
    const n = SEEN.filter((s) => quests.flag(s)).length; sits(MUI, STEP.z + 1.5, 0); if (n) { it.doorway.visible = it.door.visible = true; it.want.door = it.now.door = n > 1 ? .5 : .14; } if (n > 1) { sits(YAT, STEP.z - .5, 0); it.slippers.visible = true; }
  };
  lays(); return { tick() { const near = o.near(PASSES, 12), far = !o.near(PASSES, 45); if (near) was = true; else if (was && far) { was = false; if (!woke) { quests.raise(SEEN[quests.flag(SEEN[0]) ? 1 : 0]); o.soon(); lays(); } } }, offers: () => [], to: () => null };
}

/** Once a picture: doors, sheets, the floors going by, and what hangs on a hand or a foot */
const P = new THREE.Vector3();
function moves(t: Tools, dt: number): void {
  const it = things.get(t)!, { cast } = t, { now, want } = it; it.time += dt; for (const k of ['keyed', 'between', 'grille', 'door'] as const) { const by = dt * (k === 'door' ? .42 : k === 'grille' ? 1.6 : 1.1); now[k] += Math.max(-by, Math.min(by, want[k] - now[k])); }
  it.keyed.rotation.y = now.keyed * 1.5; it.between.rotation.y = PI / 2 + now.between * 1.5; it.grille.position.x = F.O.x + now.grille * F.CAR.half * 1.9; it.door.rotation.y = PI / 2 - now.door * 1.25;
  if (it.room.on) {
    if (it.well.visible) { it.gone += it.goes * dt; it.dark.forEach((g, i) => { const y = landingAt(i, it.gone), on = chose(t) === 'wake' && i < NINE && y > RIDE.lights; g.position.y = F.O.y + y; g.visible = y > F.DOWN - 2.6 && !on; const l = it.lit[i]; if (l) { l.position.y = F.O.y + y; l.visible = on; } }); }
    it.sheets.forEach((g, i) => { const line = Math.floor(i / F.SHEETS.length), way = line % 2 ? -1 : 1, x = F.SHEETS[i % F.SHEETS.length]! + way * ((it.time * .35) % 2.4); g.position.x = F.O.x + (x > 4.8 ? x - 9.6 : x < -4.8 ? x + 9.6 : x); g.rotation.x = Math.sin(it.time * 1.3 + i) * .04; });
  }
  if (it.shoes.visible && cast.has(MUI)) { cast.get(MUI).body.sockets.gripL.getWorldPosition(P); it.shoes.position.set(P.x, P.y, P.z); it.shoes.rotation.y = cast.get(MUI).facing; }
  if (it.phone.visible && cast.has(WATCH)) { cast.get(WATCH).body.sockets.gripR.getWorldPosition(P); it.phone.position.set(P.x, P.y + .05, P.z); it.phone.rotation.set(-.7, cast.get(WATCH).facing + PI, 0); }
  if (it.slippers.visible && cast.has(YAT)) { const { pos, facing, st } = cast.get(YAT), out = st.mode === 'sit' ? .34 : 0; it.slippers.position.set(pos.x + Math.sin(facing) * out, pos.y + (it.room.on ? .06 : .01), pos.z + Math.cos(facing) * out); it.slippers.rotation.y = facing; }
}

const lands = irons.map((h): Vec => { const a = h.turn * PI / 180; return { x: h.at[0] + Math.sin(a) * (h.in ?? 0), y: h.floor, z: h.at[2] + Math.cos(a) * (h.in ?? 0) }; });
const UP: readonly Corner[] = [{ x: 133.2, y: Y, z: -157, hook: 'Hook' }, { ...lands[0]!, hook: 'Hook' }, { ...lands[1]!, hook: 'Hook' }, { ...lands[2]!, hook: 'Hook' }, lands[3]!, { x: MID, y: TOP.y, z: -163 }];
export const story: Story = {
  quest: ID, giver: MUI, roles: ROLES, rests: ['four-towers.names', 'four-towers.blades'],
  places: { 'rich-tower-face': WINDOW, 'nanny-door': at(F.KEYED.x, F.KEYED.z), 'packed-bag': HEAP, 'freight-lift': at(0, -19, F.DOWN), 'yat-front-step': PASSES, 'yat-front-door': PASSES, 'yat-bed': at(F.BED.x, F.BED.z) },
  stands: { [`${ID}/window`]: { at: LISTENS, facing: EAST }, [`${ID}/her-room`]: { at: at(4.4, -16.75, .03), facing: PI }, [`${ID}/nursery`]: { at: at(.85, -18.9, .03), facing: WEST }, [`${ID}/step`]: { at: { x: 133.5, y: Y + .03, z: DOOR_Z - .9 }, facing: EAST }, [`${ID}/at-the-door`]: { at: { x: 135.3, y: STEPS[2][1] + .03, z: DOOR_Z - .1 }, facing: EAST } },
  ways: { giver: UP, window: UP, flat: [...UP.slice(0, -1), KITCHEN] },
  acts: { flat, room: (t) => speaks(t, 'room', 'her-room', at(HERS.x, HERS.z), 3.2), bag, yat: (t) => speaks(t, 'yat', 'nursery', at(FLOOR.x, FLOOR.z), 4.5), laundry, lift, step: onTheStep, door: atTheDoor },
  async begin(t) {
    const { props } = t, { extras } = t.o.game, add = (draw: (s: Shape) => void, x: number, z: number, y = 0, yaw = 0): THREE.Group => props.add(draw, at(x, z, y), yaw), B0 = [F.BED.x, F.BED.z] as const;
    const shell = add(F.rooms, 0, 0), keyed = add(F.leaf(true), F.KEYED.x - F.KEYED.half, F.KEYED.z), between = add(F.leaf(false), F.BETWEEN.x, F.BETWEEN.z + F.BETWEEN.half), grille = add(F.grille, 0, F.CAR.z1 + .02, F.DOWN), sheets = F.LINES.flatMap((z) => F.SHEETS.map((x) => add(F.sheet, x, z, F.DOWN + 2.72)));
    const it: Things = {
      room: null!, side: null!, guard: new Guard(t), shell, well: add(F.well, 0, 0), dark: Array.from({ length: NINE + DARK }, () => add(F.landing(false), 0, F.WELL.z1 - .04, F.DOWN, PI)), lit: Array.from({ length: NINE }, () => add(F.landing(true), 0, F.WELL.z1 - .04, F.DOWN, PI)), nav: null, body: {}, keyed, between, grille, sheets,
      sleeps: add(F.asleep(false), ...B0), foot: add(F.asleep(true), ...B0), left: add(F.left, ...B0), strap: add(F.strap, F.STRAP.x, F.STRAP.z), bag: props.add(F.bag, HEAP, -.5), shut: props.add(F.shutBag, { ...STEP, z: STEP.z - .55, y: RAFT }, WEST), slippers: props.add(F.slippers), shoes: props.add(F.shoes), phone: props.add(phone),
      doorway: props.add(doorway, { x: LOBBY.x - .12, y: RAFT, z: DOOR_Z - 1.24 }, WEST), door: props.add(doorLeaf, { x: LOBBY.x - .15, y: RAFT, z: DOOR_Z }), now: { keyed: 0, between: 0, grille: 0, door: 0 }, want: { keyed: 0, between: 0, grille: 0, door: 0 }, gone: 0, goes: 0, time: 0, out: Infinity,
    }; things.set(t, it);
    it.lit.forEach((g) => { g.userData.lit = true; }); it.dark[0]!.userData.first = true;
    const small = props.add(F.smallWindow, { x: FRONT - .02, y: WINDOW.y + SILL, z: WINDOW.z }, WEST), door = props.add(F.balconyDoor, { x: FRONT - .1, y: TOP.y, z: KITCHEN.z }, WEST); small.visible = door.visible = true;
    // the lamp over his hands, and four that burn: where he is now, and into the next room
    const LAMPS: Readonly<Record<string, readonly (readonly [x: number, y: number, z: number, power: number, colour: RGB])[]>> = {
      flat: [[2.6, 2.5, -11, 15, [1, .78, .52]], [-4.6, 1.6, -10, 15, [.62, .8, 1]], [-3, 2.4, .8, 13, [1, .82, .6]], [2.6, 2.5, -3.2, 11, [1, .78, .52]]], back: [[HERS.x, 2, -18.2, 7, [1, .82, .58]], [F.TANK.x, 1.15, F.TANK.z - .5, 7, [.3, .85, .9]], [2.6, 2.5, -12.5, 13, [1, .78, .52]], [-1.2, 1.7, -19, 1.6, [.4, .6, .85]]],
      below: [[0, F.DOWN + 3, -4.4, 95, [.92, .97, 1]], [0, F.DOWN + 3, -9.6, 95, [.92, .97, 1]], [0, F.DOWN + 3, -14.6, 95, [.92, .97, 1]], [0, F.DOWN + 2.25, -19.2, 7, [1, .8, .55]]],
    }, rides = (): readonly (readonly [number, number, number, number, RGB])[] => { if (chose(t) !== 'wake') return [[-.1, F.DOWN + 2.25, -18.75, 5.5 - 2.6 * Math.max(0, Math.cos(it.gone / F.FLOOR_HIGH * 2 * PI)) ** 6, [1, .8, .55]]]; const ys = Array.from({ length: NINE }, (_, i) => landingAt(i, it.gone)).filter((y) => y > RIDE.lights).sort((a, b) => a - b).slice(0, 3); return [[0, F.DOWN + 2.2, -19.3, 1.6, [1, .8, .55]], ...ys.map((y, i) => [0, y + 1.3, F.WELL.z1 - .7, [26, 20, 15][i]!, GLOW] as const), ...Array.from({ length: 3 - ys.length }, () => [0, F.DOWN + 6, -19, 0, GLOW] as const)]; }, where = (): string => { const p = t.o.game.hero.pos; return F.below(p) ? 'below' : p.z < F.O.z - 14 ? 'back' : 'flat'; };
    it.room = new Inside(t, { door: at(F.BALCONY.x, 2.1), sunless: true, solids: F.solids, shows: [shell, keyed, between, grille, ...sheets], holds: F.holds, turned: () => { dress(t); gates(t); }, lamp: () => { const p = t.o.game.hero.pos; return { at: { x: p.x, y: p.y + 2.3, z: p.z }, power: .6, reach: 5 }; }, burns: () => (it.well.visible ? rides() : LAMPS[where()]!).map(([x, y, z, power, colour]) => ({ at: [F.O.x + x, F.O.y + y, F.O.z + z] as const, colour, power })) });
    it.side = await Side.make(t, { game: `${ID}/flat`, at: F.O, near: 4, data: F.RULES as unknown as Record<string, unknown>,
      // (they sit on the sofa, not on the lid of its solid)
      rises: () => 0, shows: () => { for (const who of [MOTHER, FATHER]) t.cast.get(who).st.seat = .35; } });
    const keep = {
      tick(dt: number) { it.room.tick(); gates(t); if (it.out < 20 && (it.out += dt) >= 16) { t.cast.hide(MUI, PORTER); it.out = Infinity; } },
      draw(dt: number) { moves(t, dt); }, stop() {},
    };
    extras.add(keep); stops.set(t, () => { extras.delete(keep); it.side.stop(); it.guard.lamp.stop(); it.room.stop(); gates(t); });
  },
  sets(t, step) {
    const it = things.get(t)!, { quests } = t.o.visit;
    // (in there it goes on from where everybody stands; only what is new comes with the step itself)
    if (it.room.on && step !== null && past(step, 'flat')) { if (step === 'room') { it.want.keyed = 1; t.o.game.sound('door', at(F.KEYED.x, F.KEYED.z, 1)); for (const [who, [x, z]] of [[MOTHER, F.PARENTS.mother], [FATHER, F.PARENTS.father]] as const) put(t, who, x, z, WEST, .02, .43).looks = null; } if (step === 'lift' && F.below(t.o.game.hero.pos)) { it.want.grille = 1; t.o.game.sound('hatch', at(0, F.CAR.z1, F.DOWN + 1)); } return; }
    dress(t); it.out = Infinity;
    // a porter from the cliff village is there to meet her, and takes her along the road to the stair
    if ((step === 'step' || step === 'door') && !ended(t) && t.o.near(STREET, 4)) { it.out = 0; const p = stand(t, PORTER, { x: 131.9, y: Y, z: -146.4 }, PI), m = stand(t, MUI, { x: 132.4, y: Y, z: -147.3 }, 0); m.bears = 'before'; p.goes(131.5, -122, 0, 1.35); m.goes(132.3, -123, 0, 1.3); }
    if (quests.late(ID) && ended(t)) stand(t, MUI, { ...STEP, z: STEP.z + 1.5 }, WEST, HIGH).looks = null;
  },
  after,
  end(t) { stops.get(t)?.(); },
};
