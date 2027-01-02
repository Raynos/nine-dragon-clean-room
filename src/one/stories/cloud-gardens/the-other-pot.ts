// The Other Pot. A cook means to poison a director tonight, for a sister who is alive. The boy who tastes everything sits outside on the bins; in the third
// kitchen he either cooks her sister's soup, three jars out of twenty, or lets the pot go up. Then the bodyguard walks in.
// The kitchen itself, with all that moves in it, is src/districts/cloud-gardens/kitchen.ts; here is who stands where in it, and what comes of what.
import * as THREE from 'three/webgpu';
import type { Lens } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { BLACK_POT, BLUE_POT, JARS, Kitchen, LIFT, OIL, OVEN, ROOM, SINK, spot, STOVE, SWING, TABLE, way } from '../../../districts/cloud-gardens/kitchen';
import { DOOR, Y } from '../../../districts/cloud-gardens/where';
import type { Foe } from '../../../foes/foe';
import { OWN } from '../../../foes/kinds';
import type { OwnKind } from '../../../foes/mind';
import { GridNav } from '../../../foes/nav';
import { DISHES } from '../../../life/meal';
import type { Outfit, RGB } from '../../../hero/garments';
import type { HeroState } from '../../../hero/state';
import type { Shape } from '../../../look/parts/shape';
import { CHINA, cloth, dyed, INOX, plain, turned } from '../../../look/things/make';
import { FoeBody } from '../../../yard/bodies';
import { partsOf } from '../../../yard/parts';
import type { Offer } from '../../../zone/open';
import { stall } from '../../../zone/shops/food';
import { Side } from '../../../zone/stories/side';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import { shownLevel } from '../../../zone/quest';

const PI = Math.PI, ID = 'the-other-pot', BOY = 'kitchen-boy', COOK = 'bik-ha', DEPUTY = 'deputy', BROTH = 'bik-has-broth', /** where she has gone, one bowl of it is left: he has had it */ HAD = 'the-other-pot bowl';
/** the bins beside the gardeners' door, where the boy sits; and where one stands before him */
const BINS: Vec = { x: DOOR.x - 1.3, y: Y, z: DOOR.z - .42 }, HIGH = .62, BEFORE: Vec = { x: BINS.x + .25, y: Y + .03, z: BINS.z - 1.5 }, AT_DOOR: Vec = { x: DOOR.x, y: Y + .05, z: DOOR.z - .5 };

// ---------------------------------------------------------------- who
const INK: RGB = [.02, .021, .025], WHITE: RGB = [.46, .45, .42], SHOE: RGB = [.02, .017, .015], GREY: RGB = [.24, .23, .22];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * .6) as unknown as RGB, hem, flare: .05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.1, sole: .012 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const ROLES: Readonly<Record<string, Role>> = {
  [BOY]: { seed: 9611, params: { sex: 0, age: 12, height: 1.45, build: -.4, muscle: -.4, skin: .37, headScale: 1.12, face: { eyeSize: .3, jawWidth: -.3, brow: -.4 } }, outfit: wears([.34, .33, .3], .45, 1.5, { col: [.015, .013, .013], style: 'short' }, { apron: { col: WHITE, edge: [.3, .29, .27] } }) },
  [COOK]: { seed: 9632, params: { sex: 1, age: 58, height: 1.57, build: .45, muscle: .1, skin: .41, headScale: 1.04, face: { fat: .4, jawWidth: .1, brow: .2, cheek: .1, lips: -.2 } }, outfit: wears([.42, .41, .38], .45, 1.35, { col: GREY, style: 'bun' }, { apron: { col: [.05, .075, .13], edge: [.03, .05, .09] } }) },
  [DEPUTY]: { seed: 9653, params: { sex: 0, age: 31, height: 1.77, build: -.1, muscle: 0, skin: .34, face: { jawWidth: -.1, brow: 0 } }, outfit: wears([.13, .14, .17], .64, 1.9, { col: [.015, .013, .013], style: 'short', cut: 'parted' }, { trousers: [.1, .11, .13] }) },
};
/** as wide as the door, in a dinner jacket */
const GUARD: Role = { seed: 9674, params: { sex: 0, age: 44, height: 1.94, build: .85, muscle: .8, skin: .36, face: { jawWidth: .5, fat: .4, brow: .5 } }, outfit: wears([.012, .012, .014], .62, 1.92, { col: [.02, .018, .018], style: 'short', cut: 'brushed' }, { coat: { col: [.012, .012, .014], trim: WHITE, hem: .62, flare: .04, sleeve: 1.92, sash: null, belt: null, pressed: true }, boots: { col: SHOE, top: 1.1, sole: .012, polished: true } }) };
/** he walks straight at whoever stands between him and the cook, and takes no turns */
const HARD: OwnKind = { ...OWN.cleaver!, name: 'Bodyguard', elite: true, hp: OWN.cleaver!.hp * 4 };

// ---------------------------------------------------------------- things
/** two bins of zinc with their lids on */
const bins = (s: Shape): void => { const zinc = plain([.2, .21, .215], { metal: .6, wet: .35, grime: .5 }); for (const [x, z] of [[-.26, 0], [.27, -.03]] as const) { turned(s, [x, 0, z], [[.2, 0], [.235, .56], [.25, .57], [.25, .6], [.06, HIGH], [0, HIGH]], zinc, 20); for (const y of [.2, .4]) turned(s, [x, y, z], [[.222, -.008], [.232, 0], [.226, .012]], zinc, 20); } };
const spoon = (s: Shape): void => { s.tube([[0, -.02, 0], [0, .2, 0]], .006, INOX, 6); turned(s, [0, .2, 0], [[.012, 0], [.026, .02], [.02, .045], [0, .05]], INOX, 12); };
const broth = (s: Shape): void => { turned(s, [0, 0, 0], [[.035, 0], [.04, .008], [.075, .05], [.08, .066], [.074, .066], [0, .05]], CHINA, 26); turned(s, [0, 0, 0], [[.07, .054], [0, .056]], plain([.42, .2, .05], { wet: .9 }), 22); };
/** all she takes with her */
const bag = (s: Shape): void => { const c = dyed([.09, .07, .1], { grime: .3 }); s.box([-.19, -.42, -.09], [.19, -.12, .09], c, { bevel: .06 }); s.tube([[-.1, -.14, 0], [-.05, -.02, 0], [.05, -.02, 0], [.1, -.14, 0]], .011, c, 6); };
/** black cloth tied to the ring of the door, its two ends hanging */
const ribbon = (s: Shape): void => { const black = dyed([.012, .012, .013]); for (const e of [-1, 1]) { cloth(s, (u, v) => [e * (.02 + v * .1) + (u - .5) * .09, -v * .62, .02 + Math.sin(v * 5 + e) * .015], 3, 8, black, { wide: .09, tall: .62 }); cloth(s, (u, v) => [e * (.02 + Math.sin(u * PI) * .17), (v - .5) * .09 * (1 + u * .6), .03 + Math.sin(u * PI) * .03], 8, 2, black, { wide: .3, tall: .09 }); } };

interface Things {
  room: Kitchen; side: Side; bins: THREE.Group; spoon: THREE.Group; ribbon: THREE.Group; bowl: THREE.Group; bag: THREE.Group; body: FoeBody | null; nav: GridNav | null;
  /** 0 to 1: how far each stands open now, and how far it shall */ ajar: number; wants: number; oven: number; heats: number; hatch: number; lifts: number;
  /** where the blue pot is: on the range, on its way to the sink (s since then), in the lift */ pot: 'range' | 'sink' | 'lift' | 'gone'; since: number; /** he was there when it ended, and has not gone out yet */ fresh: boolean; /** it is over and he comes by: the boy says one thing */ week: boolean; said: boolean;
}
const things = new WeakMap<Tools, Things>(), stops = new WeakMap<Tools, () => void>();
const chosen = (t: Tools): string | null => t.o.visit.quests.chose(ID, 'pot') ?? null;
const lens = (eye: Vec, to: Vec, fov: number): Lens => ({ eye, look: { yaw: Math.atan2(eye.x - to.x, eye.z - to.z), pitch: Math.atan2(to.y - eye.y, Math.hypot(to.x - eye.x, to.z - eye.z)) }, fov, near: .08, hero: false });
/** before the shelf: so far off that all twenty and the black pot are in the picture, in a tall one too */
const SHELF = { x: .12, y: 1.58, z: -2.62, half: 1.72 } as const;
function shelf(t: Tools): Lens { const { aspect } = t.o.game.camera, fov = 48, tan = Math.tan(fov * PI / 360), far = Math.max(1.95, SHELF.half / (tan * aspect)); return lens(spot(SHELF.x, SHELF.z + Math.min(far, 5), SHELF.y), spot(SHELF.x, SHELF.z, SHELF.y), fov); }
const stands = (): HeroState => ({ pos: spot(SHELF.x, -.45), facing: way(PI), vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false, action: null, clip: null, blow: null }) as unknown as HeroState;

/** who and what is there now */
function dress(t: Tools): void {
  const it = things.get(t)!, { cast } = t, { quests } = t.o.visit, { room } = it, step = quests.on(ID) ? quests.step(ID)?.id ?? null : null, over = quests.done(ID), late = quests.late(ID), cook = chosen(t) === 'cook', put = (who: string, x: number, z: number, f: number): ReturnType<typeof cast.put> => cast.put(who, { ...spot(x, z), facing: way(f) });
  cast.hide(BOY, COOK, DEPUTY); it.ribbon.visible = late || (over && !cook); it.spoon.visible = !late; it.bins.visible = true; it.bag.visible = false; it.bowl.visible = room.on && over && !cook && !quests.flag(HAD);
  // outside he sits on the bins: before it begins, and whenever it is over
  if (!room.on) { if (step === null || step === 'bins' || step === 'blue') { const s = cast.put(BOY, { x: BINS.x, y: BINS.y, z: BINS.z, facing: PI, sits: HIGH }); s.bears = null; } return; }
  const { moves } = room; moves.dining.visible = over && !cook && it.fresh;
  // (once it is over he sits outside again, and she is at her range with a bowl for whoever comes)
  if (over && cook && !it.fresh) { put(COOK, STOVE.x, STOVE.z, -.5); return; }
  if (step === 'jars' || (over && cook)) { put(COOK, 2.75, -1.3, -PI / 2 - .5); put(BOY, -1.95, -1.55, PI / 2 + .6); return; }
  if (over) { if (!it.fresh) return; const s = put(DEPUTY, TABLE.x + .72, TABLE.z - .25, -PI / 2); s.looks = null; return; }
  if (step === 'bell') { put(COOK, 2.2, -1.5, PI - .3); put(BOY, .9, -1.1, PI / 2); return; }
  if (step === 'bodyguard') { if (it.pot === 'sink') put(COOK, 2.6, SINK.z - .1, PI / 2).looks = null; else put(COOK, STOVE.x, STOVE.z, PI - .15); if (cook) put(BOY, 2.95, -1.75, -1.2); return; }
  if (step !== null && step !== 'bins') { const s = put(COOK, STOVE.x, STOVE.z, PI); s.looks = null; }
}

// ---------------------------------------------------------------- in and out
const goesIn = (t: Tools): Offer => ({ id: `${ID} in`, at: AT_DOOR, reach: 1.5, word: 'Go in', shut: 'Not with them behind you', press: () => { things.get(t)!.room.enters(); } });
const goesOut = (t: Tools, then?: () => void): Offer => ({ id: `${ID} out`, at: spot(0, ROOM.size[1] / 2 - .3), reach: 1.2, word: 'Go out', press: () => { things.get(t)!.room.leaves(then); } });
/** a talk in there that begins by itself; if it was broken off, a button takes it up again */
function speaks(t: Tools, step: string, talk: string, who: string, then: () => void = () => { t.done(); }): Act {
  const { room } = things.get(t)!, { quests } = t.o.visit, in_ = goesIn(t), out = goesOut(t); let begun = false, wait = .5;
  const says = (): boolean => t.talks(`${ID}/${talk}`, () => { if (quests.step(ID)?.id === step) then(); }), again: Offer = { id: `${ID} ${step}`, at: spot(STOVE.x, STOVE.z), reach: 2.3, word: 'Talk', press: () => { says(); } };
  return { tick(dt) { if (!begun && room.on && !room.busy && (wait -= dt) <= 0) begun = says(); }, offers: () => (!room.on ? [in_] : begun ? [again, out] : [out]), to: () => (!room.on ? AT_DOOR : t.cast.has(who) ? t.cast.get(who).pos : null) };
}

const blue = (t: Tools): Act => {
  const { room } = things.get(t)!, at = spot(BLUE_POT[0], BLUE_POT[2] + .55), in_ = goesIn(t), out = goesOut(t), look: Offer = { id: `${ID} blue`, at, reach: 1.6, word: 'Look at the blue pot', press: () => { t.done(); } };
  return { offers: () => (room.on ? [look, out] : [in_]), to: () => (room.on ? spot(BLUE_POT[0], BLUE_POT[2], 1) : AT_DOOR) };
};
/** three jars out of twenty (src/side/games/table.ts has the rules) */
const jars = (t: Tools): Act => {
  const { room, side } = things.get(t)!, act = side.act(), in_ = goesIn(t), out = goesOut(t);
  return { tick: (dt) => act.tick?.(dt), draw: (dt) => { if (room.on) act.draw?.(dt); }, offers: () => (room.on ? [...(act.offers?.() ?? []), out] : [in_]), to: () => (room.on ? spot(SHELF.x, -2, 1.2) : AT_DOOR), end: () => act.end?.() };
};
/** she sends the boy home, puts the pot into the lift and rings */
function bell(t: Tools): Act {
  const it = things.get(t)!; let time = -1;
  const act = speaks(t, 'bell', 'bell', BOY, () => { time = 0; const b = t.cast.get(BOY), q = spot(0, ROOM.size[1] / 2 - .5); b.looks = null; b.goes(q.x, q.z, way(0), 1.6); });
  return { ...act, tick(dt) {
    if (time < 0) { act.tick?.(dt); return; } if (!it.room.on) return; const was = time; time += dt; const at = (s: number): boolean => was < s && time >= s, cook = t.cast.get(COOK), { game } = t.o;
    if (at(.1)) { const q = spot(3.1, LIFT.z); cook.goes(q.x, q.z, way(PI / 2), 1.2); it.lifts = 1; game.sound('hatch', spot(3.6, LIFT.z, 1.2)); }
    if (at(2)) t.cast.hide(BOY); if (at(2.1)) it.pot = 'lift'; if (at(3)) { it.lifts = 0; game.sound('hatch', spot(3.6, LIFT.z, 1.2)); } if (at(3.7)) { it.pot = 'gone'; game.sound('bell', spot(-3.6, SWING.z, 2.3)); } if (at(4.8)) t.done();
  }, offers: () => (time < 0 ? act.offers!() : []) };
}

// ---------------------------------------------------------------- the bodyguard
/** Hot oil on the floor stops both of them, the oven's door opens at the height of a knee, and whoever gets as far as the cook is hit with a ladle */
function bodyguard(t: Tools): Act {
  const it = things.get(t)!, { room } = it, { fight, game } = t.o, { hero } = game, in_ = goesIn(t), REST = { oven: 5, ladle: 2.4, oil: 2.2 }; let f: Foe | null = null, pours = it.pot === 'sink', wait = pours ? 5 : 1.6, oven = 0, ladle = 0, slips = 0, spilt = false;
  const near = (x: number, z: number, r: number, p: Vec): boolean => { const q = spot(x, z); return Math.hypot(p.x - q.x, p.z - q.z) < r; }, gone = (): void => { if (f?.alive && fight.foes.includes(f)) fight.remove(f); f = null; wait = 1.6; spilt = false; room.moves.oil.visible = false; it.wants = 0; hero.wade = 1; };
  const comes = (): void => {
    it.nav = new GridNav(fight.phys, { min: spot(ROOM.size[0] / 2, ROOM.size[1] / 2, -.3), max: spot(-ROOM.size[0] / 2, -ROOM.size[1] / 2, 1.8) }); f = fight.spawn('cleaver_boy', shownLevel(t.quest), spot(-3.05, SWING.z, .05), { own: HARD, facing: way(PI / 2), den: ID, committed: true, nav: it.nav }); f.wake();
    const b = it.body?.takes(f); if (b) game.wears(f, { group: b.body.group, draw: (dt, him) => { b.draw(dt, him, ''); } });
  };
  const kicks: Offer = { id: `${ID} oven`, at: spot(OVEN.x, -1.75), reach: 1.15, always: true, word: 'Open the oven', press: () => { oven = REST.oven; it.heats = 1; game.sound('clang', spot(OVEN.x, -2, .4)); if (f?.alive && near(OVEN.x, -1.55, 1.35, f.pos)) f.reel(1.5, true); } };
  const tips: Offer = { id: `${ID} oil`, at: spot(2.4, -1.7), reach: 1, always: true, word: 'Tip the oil over', press: () => { spilt = true; room.moves.oil.visible = true; game.sound('splash', spot(OIL.x, OIL.z)); } };
  return {
    tick(dt) {
      if (!room.on || hero.dead || fight.fighter.down) { if (f || spilt) gone(); return; } if (room.busy) return;
      if (pours && it.pot !== 'sink') { pours = false; const q = spot(STOVE.x, STOVE.z); t.cast.get(COOK).goes(q.x, q.z, way(PI - .15), 1.5); }
      if (!f) { if ((wait -= dt) < .5 && it.wants !== 1) { it.wants = 1; game.sound('door', spot(-3.6, SWING.z, 1)); } if (wait <= 0) comes(); return; }
      if (!f.alive || f.yielded) { hero.wade = 1; t.done(); return; }
      oven -= dt; ladle -= dt; slips -= dt; if (it.heats && oven < REST.oven - 1.4) it.heats = 0; if (it.wants && !near(-3.4, SWING.z, 1.2, f.pos)) it.wants = 0;
      if (spilt) { hero.wade = near(OIL.x, OIL.z, OIL.r, hero.pos) ? .5 : 1; if (slips <= 0 && near(OIL.x, OIL.z, OIL.r * .85, f.pos)) { slips = REST.oil; f.reel(.9, true); game.sound('scrape', f.pos); } }
      if (ladle <= 0 && t.cast.has(COOK) && Math.hypot(f.pos.x - t.cast.get(COOK).pos.x, f.pos.z - t.cast.get(COOK).pos.z) < 1.15) { ladle = REST.ladle; t.cast.get(COOK).looks = () => f?.pos ?? null; f.reel(.8, true); game.sound('clang', f.pos); }
    },
    offers: () => (!room.on ? [in_] : !f ? [] : [...(oven <= 0 ? [kicks] : []), ...(spilt ? [] : [tips])]), to: () => (!room.on ? AT_DOOR : f?.pos ?? spot(-3.4, SWING.z, 1)), count: () => null, end: gone,
  };
}

/** Once a picture: doors, hatch, jars, the lid, the clock's hands, and the pot on its way */
const Q = new THREE.Vector3();
function moves(t: Tools, dt: number): void {
  const it = things.get(t)!, { room, side } = it, m = room.moves, to = (now: number, want: number, k: number): number => now + Math.max(-dt * k, Math.min(dt * k, want - now)); if (!room.on) return; room.draw();
  it.ajar = to(it.ajar, it.wants, 2.6); it.oven = to(it.oven, it.heats, 5); it.hatch = to(it.hatch, it.lifts, 2); m.leaves[0].rotation.y = -it.ajar * 1.5; m.leaves[1].rotation.y = it.ajar * 1.5; m.oven.rotation.x = it.oven * 1.45; m.hatch.position.y = LIFT.y0 + it.hatch * (LIFT.y1 - LIFT.y0) * .92;
  const table = t.o.visit.quests.step(ID)?.id === 'jars' ? side.game.table : null, open = !!table?.spots.some((s) => s.draw === 'pot open'); for (const [id, g] of m.jars) { const on = !!table?.taken.includes(id), z = JARS[id]![2] + (on ? .09 : 0); g.position.z += (z - g.position.z) * Math.min(1, dt * 10); }
  Q.set(BLACK_POT[0] + (open ? .3 : 0), BLACK_POT[1] + (open ? .16 : .295), BLACK_POT[2] + (open ? .24 : 0)); m.lid.position.lerp(Q, Math.min(1, dt * 9)); m.lid.rotation.z = -m.lid.position.distanceTo(Q.set(BLACK_POT[0], BLACK_POT[1] + .295, BLACK_POT[2])) * 2.2;
  // four minutes to eight, and three once she has tasted it
  const mins = it.pot === 'range' && !t.o.visit.quests.done(ID) ? 56 : 57; m.hands[0].rotation.x = (7 + mins / 60) / 12 * PI * 2; m.hands[1].rotation.x = mins / 60 * PI * 2;
  const { blue: b } = m; b.visible = it.pot !== 'gone'; b.rotation.set(0, 0, 0); if (it.pot === 'range') b.position.set(...BLUE_POT); else if (it.pot === 'lift') b.position.set(3.55, LIFT.y0 + .01, LIFT.z);
  else if (it.pot === 'sink') { it.since += dt; const s = it.since, k = Math.max(0, Math.min(1, s / 1.4)); if (s > 1.7 && s - dt <= 1.7) t.o.game.sound('splash', spot(SINK.x, SINK.z, 1)); b.position.set(BLUE_POT[0] + (SINK.x + .22 - BLUE_POT[0]) * k, 1.2, BLUE_POT[2] + (SINK.z - BLUE_POT[2]) * k); if (s > 1.4) b.rotation.z = -Math.min(1, (s - 1.4) / .8) * 1.9; if (s > 4) it.pot = 'gone'; }
}
/** (his signature: he leans over the table to reach the pen) */
function leans(t: Tools): void { if (!t.cast.has(DEPUTY)) return; const { bones, rig: { id } } = t.cast.get(DEPUTY).body; for (const [bone, by] of [[id.spine, .5], [id.chest, .35]] as const) { bones[bone]!.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), by)); bones[bone]!.updateMatrixWorld(true); } }

export const story: Story = {
  quest: ID, giver: BOY, roles: ROLES, early: { /* (he stands: the bins belong to the story) */ at: { ...BEFORE, facing: PI }, says: 'I can’t stop now. Come back another evening.' }, places: { 'three-kitchen-flat': AT_DOOR, 'blue-pot': spot(BLUE_POT[0], BLUE_POT[2], 1), 'bik-ha-stove': spot(STOVE.x, STOVE.z) },
  stands: { [`${ID}/bins`]: { at: BEFORE, facing: 0 }, [`${ID}/kitchen`]: { at: spot(.75, -.75, .02), facing: way(PI - .7) }, [`${ID}/shelf`]: { at: spot(.75, -.75, .02), facing: way(PI - .7) }, [`${ID}/bell`]: { at: spot(-.3, -.2, .02), facing: way(PI - .9) } },
  acts: { blue, kitchen: (t) => speaks(t, 'kitchen', 'kitchen', COOK), pot: (t) => speaks(t, 'pot', 'shelf', COOK), jars, bell, bodyguard },
  async begin(t) {
    const { props } = t, { extras } = t.o.game, it = { bins: props.add(bins, BINS, PI), spoon: props.add(spoon), ribbon: props.add(ribbon, { x: DOOR.x, y: Y + 1.5, z: DOOR.z - .09 }, PI), bowl: props.add(broth, spot(BLUE_POT[0] - .3, BLUE_POT[2] + .1, BLUE_POT[1])), bag: props.add(bag), body: null, nav: null, ajar: 0, wants: 0, oven: 0, heats: 0, hatch: 0, lifts: 0, pot: 'range', since: 0, fresh: false, week: true, said: false } as unknown as Things; things.set(t, it);
    it.room = await Kitchen.make(t.o, props, () => { dress(t); }); const hand = t.cast.get(BOY).body.sockets.gripR; if (hand) { hand.add(it.spoon); it.spoon.position.set(0, 0, 0); }
    it.side = await Side.make(t, {
      game: 'three-jars-of-twenty', at: spot(SHELF.x, -1.9), turn: ROOM.door.out, press: 'Take a pan', without: [BOY, COOK],
      pins: { lens: () => shelf(t), body: stands, picks: Object.fromEntries([...Object.entries(JARS).map(([id, q]) => [id, { at: spot(q[0], q[2] + .07, q[1] + .12), says: 'A jar' }] as const), ['black-pot', { at: spot(BLACK_POT[0], BLACK_POT[2] + .2, BLACK_POT[1] + .17), says: 'The black pot' }] as const]) },
      // (Before the shelf the lens is the story's, and a scene's lines wait until he has his own again, while the jars wait for the scene: so each line is said by itself.
      //  She tastes it, and then she pours the other one away: `bodyguard`)
      cue(name) { t.scene(null); if (name === 'wrong-soup') t.o.game.says(`${ID}/wrong-jars.anything`); if (name === 'right-soup') { t.o.game.says(`${ID}/right-jars.measure`); it.pot = 'sink'; it.since = -.9; } },
    });
    if (!t.o.visit.quests.done(ID)) { const b = new FoeBody({ kind: HARD, id: 0, struck: null } as unknown as Foe, 'npc', GUARD, await partsOf(GUARD)); await props.fighter(b.body.group); it.body = b; }
    const keep = { tick(dt: number) {
      it.room.tick(dt); const { quests } = t.o.visit; if (it.said || it.room.on || !t.o.near(BINS, 4)) return;
      if (quests.late(ID)) { it.said = true; t.scene('late'); t.cue('boy-on-the-bins'); } else if (quests.done(ID) && it.week) { it.said = true; t.scene('week-later'); t.cue('passing-by'); }
    }, draw(dt: number) { moves(t, dt); leans(t); if (it.bag.visible && t.cast.has(COOK)) { const { body, facing } = t.cast.get(COOK); body.sockets.gripL.getWorldPosition(it.bag.position); it.bag.rotation.y = facing + PI / 2; } }, stop() {} };
    extras.add(keep); stops.set(t, () => { extras.delete(keep); it.side.stop(); it.room.stop(); });
  },
  sets(t, step) {
    const it = things.get(t)!, cook = chosen(t) === 'cook'; it.heats = it.lifts = 0; if (step === null || step === 'bins' || step === 'blue' || step === 'kitchen' || step === 'pot' || step === 'bell' || step === 'jars') it.pot = 'range'; else if (it.pot === 'range') it.pot = 'gone'; if (step === null && cook) it.pot = 'gone';
    if (step !== 'bodyguard' && step !== null) it.wants = 0; dress(t);
  },
  after(t, fresh) {
    const it = things.get(t)!, { room } = it, served = chosen(t) === 'serve'; let time = 0;
    const out = goesOut(t, () => { it.fresh = false; it.wants = 0; dress(t); }), in_ = goesIn(t), { visit, mmo, soon } = t.o;
    // her broth, for nothing: from her as often as he likes, or the one bowl that she has left behind
    const eat: Offer = { id: `${ID} broth`, at: spot(STOVE.x, STOVE.z), reach: 2, word: 'Eat', press: () => { mmo.shop = stall({ id: BROTH, name: served ? DISHES[BROTH]!.name : 'Bik-ha', word: 'Helps for 30 minutes, and fills your health' }, [BROTH], visit, () => { const { fighter } = t.o.fight; mmo.shop = null; if (fighter.alive) fighter.hp = fighter.maxHp; t.o.game.sound('lid'); if (served) { visit.quests.raise(HAD); it.bowl.visible = false; } soon(); }); } }, eats = (): Offer[] => (served && visit.quests.flag(HAD) ? [] : [eat]), offers = (): Offer[] => (room.on ? [...eats(), out] : eats().length ? [in_] : []);
    if (!fresh || !room.on) { it.fresh = false; return { offers, to: () => null }; } it.week = false; it.fresh = true; it.wants = served ? 1 : 0; it.pot = 'gone'; dress(t);
    // (she has her bag already, and is gone before he has looked round)
    if (served) { const q = spot(0, ROOM.size[1] / 2 - .35), c = t.cast.put(COOK, { ...spot(1.15, .9), facing: way(-.7) }); c.looks = null; it.bag.visible = true; c.goes(q.x, q.z, way(0), 1.3); }
    return { tick(dt) { if (!room.on) return; const was = time; time += dt; if (served && was < 2.1 && time >= 2.1) { t.cast.hide(COOK); it.bag.visible = false; t.o.game.sound('door', spot(0, ROOM.size[1] / 2, 1)); } if (served && was < .4 && time >= .4) t.o.game.sound('thud', spot(TABLE.x, TABLE.z)); if (served && was < 5.5 && time >= 5.5) t.o.game.sound('gasp', spot(TABLE.x, TABLE.z)); }, offers, to: () => null };
  },
  shot: (t) => things.get(t)?.room?.shot,
  end(t) { stops.get(t)?.(); },
};
