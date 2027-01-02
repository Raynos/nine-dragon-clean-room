// Put Out That Light. In a lane without a lamp somebody takes his: a pole with a hook comes down out of the dark and drowns it in a bucket. The drains have backed
// up, and what fills the lane burns. Sau lit the lamps here for thirty years; now she and four others put them out, with wet scarves over their mouths and no breath
// to explain. Then thieves come down it with three lamps. Nothing ever catches fire. (The lane, its ledges and its dark are the district's: src/districts/lampless-lane.)
import * as THREE from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import { CRATES, HOLE, block, painted } from '../../../districts/lampless-lane/shapes';
import { CAGE, END, GREEN, HOMES, PLANKS, SCARF, spot, TIN } from '../../../districts/lampless-lane/where';
import { NORTH, OUT, ROCK, SOUTH } from '../../../districts/sparrow-town/where';
import { send } from '../../../foes/kinds';
import type { Outfit, RGB } from '../../../hero/garments';
import type { Shape, V3 } from '../../../look/parts/shape';
import { can, dyed, p, plain, STEEL, WOOD } from '../../../look/things/make';
import type { Offer } from '../../../zone/open';
import { Side } from '../../../zone/stories/side';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import { shownLevel } from '../../../zone/quest';

const ID = 'put-out-that-light', RAD = Math.PI / 180;
/** s metres down the lane, q out from its middle */
const at = (s: number, q: number, up = .02): Vec => { const [x, y, z] = spot(s, q, up); return { x, y, z }; }, facing = (deg: number): number => deg * RAD;
/** the rules' zero, and their way ahead: down the lane. Their x is q, and their z runs back to the stairwell */
const ZERO = 20, AHEAD = Math.PI + SOUTH * RAD, rules = (s: number, q: number): [number, number] => [q, ZERO - s];
/** where the lane is bricked up, how high the wall is and one of its rows; and from where he lays the last one */
const WALL = 3.2, ROW = .16, HIGH = 17 * ROW, /** as high as her chest; and the gap by the homes she still goes through */ CHEST = 8 * ROW, GAP = HOMES + 1.05, LAYS = at(1.9, 0), BUCKET = [SCARF + 1.7, -1.75] as const, LEDGE = PLANKS.high;
const LIES = at(SCARF, .1), HERS = { at: at(SCARF + 1.3, PLANKS.rows[0], LEDGE), facing: facing(NORTH + 25) }, /** she faces the stair, its light and its wind, and has the lane behind her */ CORNER = at(3.7, -.5), OUTSIDE = at(GREEN + 1.1, -1.85);

// ---------------------------------------------------------------- who
const SHOE: RGB = [.02, .017, .015], INK: RGB = [.028, .03, .036], GREY = { col: [.4, .39, .37] as RGB, style: 'bun' } as const, DARK = { col: [.016, .014, .014] as RGB, style: 'short' } as const;
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * .6) as RGB, hem, flare: .05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.05, sole: .014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const WET: Outfit['scarf'] = { col: [.07, .085, .09], tail: .16 };
const ROLES: Readonly<Record<string, Role>> = {
  sau: { seed: 8101, params: { sex: 1, age: 67, height: 1.55, build: -.15, muscle: -.2, skin: .42, face: { cheek: .1, fat: -.15 } }, outfit: wears([.055, .07, .075], .6, 1.8, GREY, { scarf: WET }) },
  'scarf-1': { seed: 8117, params: { sex: 0, age: 61, height: 1.66, build: -.3, muscle: 0, skin: .46 }, outfit: wears([.06, .05, .04], .45, 1.7, { col: [.22, .21, .2], style: 'short' }, { scarf: WET }) },
  'scarf-2': { seed: 8123, params: { sex: 1, age: 44, height: 1.6, build: .2, muscle: 0, skin: .4 }, outfit: wears([.045, .055, .05], .5, 1.8, { col: [.03, .026, .024], style: 'bun' }, { scarf: WET }) },
  'scarf-3': { seed: 8147, params: { sex: 0, age: 34, height: 1.74, build: 0, muscle: .2, skin: .44 }, outfit: wears([.04, .045, .06], .4, 1.6, DARK, { scarf: WET }) },
  'scarf-4': { seed: 8161, params: { sex: 0, age: 70, height: 1.61, build: -.4, muscle: -.3, skin: .5 }, outfit: wears([.07, .06, .055], .6, 1.8, { col: [.45, .44, .42], style: 'short' }, { scarf: WET }) },
  'mattress-man': { seed: 8179, params: { sex: 0, age: 49, height: 1.71, build: .35, muscle: .3, skin: .45 }, outfit: wears([.09, .06, .035], .4, 1.4, { col: [.06, .055, .05], style: 'short' }) },
  'moves-1': { seed: 8191, params: { sex: 1, age: 38, height: 1.61, build: 0, muscle: 0, skin: .38 }, outfit: wears([.1, .035, .035], .55, 1.7, { col: [.02, .017, .015], style: 'bun' }) },
  'moves-2': { seed: 8209, params: { sex: 0, age: 27, height: 1.76, build: -.2, muscle: .2, skin: .42 }, outfit: wears([.04, .06, .085], .35, 1.6, DARK) },
};
const FOUR = ['scarf-1', 'scarf-2', 'scarf-3', 'scarf-4'] as const, FAMILIES = ['mattress-man', 'moves-1', 'moves-2'] as const;
/** the three with lamps: rough coats, each his own face */
const thief = (id: string): Role => { const n = Number(id.split(' ').at(-1)) || 0; return { seed: 8230 + n * 17, params: { sex: 0, age: 24 + n * 8, height: 1.7 + n * .04, build: -.1 + n * .25, muscle: .2, skin: .4 + n * .03 }, outfit: wears(([[.1, .05, .025], [.05, .05, .055], [.075, .065, .04]] as const)[n % 3] as RGB, .3, 1.5, { col: [.02, .018, .016], style: 'short' }, { cap: { col: [.04, .035, .03], band: INK } }) }; };

// ---------------------------------------------------------------- what lies and hangs there
const CLOTH = dyed([.075, .09, .1], { wet: .9 }), FLAME = { scan: 'plain', tint: [1, .66, .26] as RGB, glow: 1 }, GONE = plain([.05, .05, .05], { wet: .6 }), TICK = dyed([.46, .44, .38]), WET_CLOTH = dyed([.2, .24, .25], { wet: .8 }), BRICK = p('paving-blocks', [.62, .34, .26], { grime: .5 }), LIME = plain([.42, .41, .38]);
const scarf = (s: Shape): void => { for (const [i, [x, z, w]] of ([[0, 0, .5], [.16, .12, .34], [-.2, .07, .3]] as const).entries()) s.box([x - w / 2, i * .014, z - .06], [x + w / 2, i * .014 + .02, z + .06], CLOTH, { bevel: .008 }); };
/** a cloth over mouth and nose, tied behind: in the metres of a head, whose face looks along +z */
const mask = (s: Shape): void => {
  // from under the chin up over the nose, sagging to the ears, in soft folds: [height, half as wide, as far forward]
  const N = 28, rows = [[-.1, .058, .078], [-.082, .074, .1], [-.055, .083, .113], [-.028, .086, .119], [-.004, .0865, .1225], [.014, .086, .119]] as const, of: number[][] = [];
  for (const [k, [y, wide, deep]] of rows.entries()) of.push(Array.from({ length: N + 1 }, (_, i) => { const a = (i / N - .5) * Math.PI * 1.7, back = 1 - Math.cos(a), fold = 1 + .018 * Math.sin(a * 5 + k * 1.9) * (k && k < 5 ? 1 : 0), n: V3 = [Math.sin(a) / wide, (k - 2.5) * -1.2, Math.cos(a) / deep], l = Math.hypot(...n); return s.point([Math.sin(a) * wide * fold, y + (k > 2 ? -.012 : .01) * back, Math.cos(a) * deep * fold - .004], [n[0] / l, n[1] / l, n[2] / l], a * .1, y, WET_CLOTH); }));
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < N; i++) { const [p, q, r, t] = [of[k]![i]!, of[k]![i + 1]!, of[k + 1]![i + 1]!, of[k + 1]![i]!]; s.tri(p, q, r); s.tri(p, r, t); }
  // (its knot, behind)
  s.box([-.022, -.05, -.128], [.022, -.012, -.1], WET_CLOTH, { bevel: .01 }); for (const x of [-.02, .016]) s.box([x, -.12, -.122], [x + .016, -.04, -.112], WET_CLOTH, { bevel: .004 });
};
/** a hand lamp: glass between two rims, and the ring one carries it by at its top */
const lamp = (lit: boolean) => (s: Shape): void => { s.tube([[0, 0, 0], [0, .05, 0]], .075, STEEL, 14, true); s.tube([[0, .05, 0], [0, .18, 0]], .055, lit ? FLAME : GONE, 12); for (const a of [0, 1, 2, 3]) { const x = Math.cos(a * Math.PI / 2) * .068, z = Math.sin(a * Math.PI / 2) * .068; s.tube([[x, .04, z], [x, .19, z]], .004, STEEL, 4); } s.tube([[0, .18, 0], [0, .23, 0]], .062, STEEL, 14, true); s.tube(Array.from({ length: 13 }, (_, i): [number, number, number] => [Math.cos(i / 6 * Math.PI) * .05, .27 + Math.sin(i / 6 * Math.PI) * .05, 0]), .005, STEEL, 5); };
/** the lamplighter's pole, hanging down from its upper end: 3.2 m, an iron hook at its foot */
const pole = (s: Shape): void => { s.tube([[0, 0, 0], [0, 3.05, 0]], .016, WOOD, 8, true); s.tube([[0, .1, 0], [0, -.02, 0], [.03, -.06, 0], [.06, -.03, 0], [.055, .02, 0]], .007, STEEL, 6); };
const bucket = (s: Shape): void => { can(s, [0, 0, 0], .17, .3, STEEL, 16, plain([.012, .016, .013], { wet: 1 })); s.tube(Array.from({ length: 9 }, (_, i): [number, number, number] => [Math.cos(i / 8 * Math.PI) * .17, .3 + Math.sin(i / 8 * Math.PI) * .16, 0]), .006, STEEL, 5); };
/** a bird's cage under a cloth */
const cage = (s: Shape): void => { s.tube([[0, 0, 0], [0, .34, 0]], .16, TICK, 16, true); s.tube([[0, .34, 0], [0, .42, 0]], .1, TICK, 14, true); s.tube([[0, .42, 0], [0, .52, 0], [0, .54, -.1]], .007, STEEL, 5); };
const mattress = (s: Shape): void => { s.box([-.42, -.02, -.09], [.42, 1.75, .09], TICK, { bevel: .05 }); for (const y of [.35, .85, 1.35]) s.box([-.43, y, -.095], [.43, y + .03, .095], dyed([.12, .13, .2]), { bevel: .01 }); };
const bundle = (s: Shape): void => { s.box([-.3, 0, -.2], [.3, .42, .2], dyed([.2, .06, .05]), { bevel: .1 }); s.tube([[-.18, .38, 0], [0, .52, 0], [.18, .38, 0]], .02, CLOTH, 6); };
/** courses of brick across the lane, from the floor up, its face to those who come from the stair (-s) */
function bricks(s: Shape, from: number, to: number, q0: number, q1: number, face: 1 | -1 = -1): void {
  s.box([-.1, from, q0], [.1, to, q1], LIME); for (let y = from, n = 0; y < to - .01; y += ROW, n++) for (let q = q0 - (n % 2) * .15; q < q1; q += .3) { const a = Math.max(q0, q + .006), b = Math.min(q1, q + .294); if (b - a > .03) s.box([face < 0 ? -.125 : .08, y + .006, a], [face < 0 ? -.08 : .125, Math.min(to, y + ROW - .008), b], BRICK, { bevel: .006 }); }
}
/** the street behind the far wall, as much of it as the hole shows: a floor, a dark front with doors nobody shuts any more */
function beyond(s: Shape): void {
  const x0 = END + .3, x1 = END + 3.4, dark = p('concrete-dark', [.5, .48, .46], { grime: .9 }); s.box([x0, -.06, -2.6], [x1, 0, 2.6], p('paving-slabs', [.5, .49, .46], { grime: .8 })); s.box([x1, 0, -2.6], [x1 + .1, 3.4, 2.6], dark); s.box([x0, 3.3, -2.6], [x1, 3.4, 2.6], dark); for (const q of [-2.6, 2.6]) s.box([x0, 0, q - .05], [x1, 3.4, q + .05], dark);
  for (const q of [-1.3, 1.1]) { s.box([x1 - .06, 0, q - .55], [x1, 2.2, q + .55], WOOD, { bevel: .01 }); s.box([x1 - .08, .02, q - .45], [x1 - .05, 2.1, q + .45], plain([.02, .02, .02])); }
}
const leaf = (s: Shape): void => { const g = p('wood-dark', [.32, .85, .42], { grime: .5 }); s.box([0, .02, -.025], [1.14, 2.44, .025], g, { bevel: .006 }); for (const [a, b] of [[.18, 1.05], [1.25, 2.25]] as const) s.box([.14, a, .025], [1, b, .038], g, { bevel: .01 }); s.box([1.02, 1.05, .02], [1.07, 1.2, .06], STEEL, { bevel: .01 }); };
/** her washing, from wall to wall */
const washing = (s: Shape): void => { s.tube(Array.from({ length: 11 }, (_, i): [number, number, number] => [0, 2.75 - Math.sin(i / 10 * Math.PI) * .18, HOMES + i / 10 * (TIN - HOMES)]), .007, STEEL, 4); for (const [q, w, h, c] of [[-1.5, .5, .75, [.3, .28, .24]], [-.75, .42, .6, [.1, .14, .18]], [.05, .6, .5, [.34, .3, .26]], [.95, .4, .8, [.2, .07, .06]]] as const) s.box([-.012, 2.6 - h, q - w / 2], [.012, 2.6, q + w / 2], dyed(c as unknown as RGB), { bevel: .004 }); };
const stool = (s: Shape): void => { s.box([-.2, .36, -.16], [.2, .4, .16], WOOD, { bevel: .008 }); for (const x of [-.16, .16]) for (const z of [-.12, .12]) s.box([x - .018, 0, z - .018], [x + .018, .36, z + .018], WOOD); };

type Body = ReturnType<Tools['o']['fight']['phys']['addStatic']>;
interface Things {
  scarf: THREE.Group; his: THREE.Group; out: THREE.Group; light: THREE.Mesh; pole: THREE.Group; cage: THREE.Group; wall: THREE.Group; low: THREE.Group; fills: THREE.Group[]; last: THREE.Group; sign: THREE.Group; fill: THREE.Group; beyond: THREE.Group; leaf: THREE.Group; shut: THREE.Group; washing: THREE.Group; stool: THREE.Group;
  masks: Map<string, THREE.Group>; loads: Map<string, THREE.Group>; solid: Body | null; first: Side | null; second: Side | null; /** the three, once their lamps are out: where each stood */ blind: { at: Vec; facing: number }[]; phase: 0 | 1;
}
const things = new WeakMap<Tools, Things>();
const shows = (g: THREE.Object3D, q: Vec, yaw = 0): void => { g.visible = true; g.position.set(q.x, q.y, q.z); g.rotation.set(0, yaw, 0); };
const LANE = OUT * RAD;
/** a brick wall stops him, and one that isn't there does not */
function closes(t: Tools, on: boolean): void { const it = things.get(t)!, { phys } = t.o.fight; if (on && !it.solid) it.solid = phys.addStatic([block(WALL, 0, 0, .12, HIGH / 2, 2.6)]); else if (!on && it.solid) { phys.world.removeRigidBody(it.solid); it.solid = null; } }
/** the cloth over somebody's mouth, or not */
function covers(t: Tools, who: string, on: boolean): void { const g = things.get(t)!.masks.get(who)!, { bones, rig } = t.cast.get(who).body; if (on) { bones[rig.id.head].add(g); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); } g.visible = on; }
/** over him on the ledges, two on either side; she is the one by the scarf */
function above(t: Tools): void { const { cast } = t; cast.put('sau', { ...HERS.at, facing: HERS.facing }); covers(t, 'sau', true); for (const [i, who] of FOUR.entries()) { const side = i % 2, s = [15.2, 12.4, 24.5, 19.6][i]!; cast.put(who, { ...at(s, PLANKS.rows[side]!, LEDGE), facing: facing(side ? ROCK : OUT) }); covers(t, who, true); } }

// ---------------------------------------------------------------- his lamp
const NEVER = Infinity;
/** He has come with a lamp. The scarf falls; whoever walks on loses it to the pole, and whoever ties the scarf on puts it out himself */
function dark(t: Tools): Act {
  const { o } = t, it = things.get(t)!, { hero } = o.game, runs = o.visit.quests.on(ID), hook = new THREE.Vector3(), side = new THREE.Vector3(), from = new THREE.Vector3(), top = at(BUCKET[0], PLANKS.rows[0], LEDGE + .9), drop = at(...BUCKET, .1);
  let falls = 0, takes = NEVER, lit = true, over = false; const mine = (): THREE.Vector3 => { const f = hero.facing; return side.set(hero.pos.x + Math.cos(f) * .3 + Math.sin(f) * .05, hero.pos.y + .72, hero.pos.z - Math.sin(f) * .3 + Math.cos(f) * .05); };
  const ties: Offer = { id: `${ID} scarf`, at: LIES, reach: 2, word: 'Put it on', press() { if (over) return; over = true; it.scarf.visible = it.his.visible = it.light.visible = it.pole.visible = false; o.game.sound('cloth'); t.done(); } };
  return {
    tick(dt) {
      const p = hero.pos, s = p.z - at(0, 0).z; if (!runs) { if (o.calm && o.near(LIES, 5.5)) t.begins(); return; } if (falls < 1) { falls = Math.min(1, falls + dt * 1.6); if (falls === 1) o.game.sound('step_wet', LIES); }
      if (takes === NEVER && lit && s > SCARF + 1 && s < SCARF + 6 && o.near(at(s, 0), 3)) takes = 0; else if (takes !== NEVER) { const was = takes; takes += dt; if (was < 1.5 && takes >= 1.5) { lit = false; o.game.sound('steam', drop); } }
    },
    draw() {
      it.his.visible = it.light.visible = lit; it.out.visible = !lit; if (runs) { it.scarf.visible = true; it.scarf.position.set(LIES.x, LIES.y + (1 - falls * falls) * (LEDGE - .3), LIES.z); } const q = mine(); if (lit) { it.his.position.copy(q); it.light.position.set(q.x, hero.pos.y + .05, q.z); }
      it.pole.visible = takes < 2.6; if (!it.pole.visible) return; from.set(top.x, top.y, top.z); const ring = q.clone().setY(q.y + .32), pail = from.clone().set(drop.x, drop.y + .45, drop.z);
      // down to the ring, over to the bucket with it, and up again
      if (takes < .6) hook.lerpVectors(from, ring, takes / .6); else if (takes < 1.5) hook.lerpVectors(ring, pail, THREE.MathUtils.smoothstep(takes, .6, 1.5)); else hook.lerpVectors(pail, from, Math.min(1, takes - 1.5));
      it.pole.position.copy(hook); it.pole.quaternion.setFromUnitVectors(side.set(0, 1, 0), from.set(top.x, top.y + 1.4, top.z).sub(hook).normalize()); if (takes >= .6 && lit) { it.his.position.set(hook.x, hook.y - .33, hook.z); it.light.position.set(hook.x, hero.pos.y + .05, hook.z); }
    },
    offers: () => (runs ? [ties] : []), to: () => LIES,
    end() { it.his.visible = it.light.visible = it.pole.visible = false; },
  };
}

/** She speaks by herself, from up there: nobody can walk up to her. (Whoever comes back later has to come near the scarf's place again) */
function speaks(t: Tools): Act { return { tick() { if (t.o.calm && t.o.near(LIES, 6)) t.talks(`${ID}/dark`, () => t.done()); }, offers: () => [], to: () => LIES }; }

// ---------------------------------------------------------------- three lamps, and six men in the dark
/** Each goes up the lane and down again on his own side of the drums and crates, so that whoever crouches behind one has him pass by */
const ROUNDS = [[[33, .65], [13.5, .65], [13.5, -.2], [33, -.2]], [[27, -.3], [27, .5], [15.5, .5], [15.5, -.3]], [[31, .2], [20, .2], [20, -.7], [31, -.7]]] as const;
export const NUMBERS = { start: rules(SCARF + 1.2, 0), stays: true, boxes: CRATES.map(([s, q, hs, hq, high]) => [...rules(s, q), hq, hs, high]), men: ROUNDS.map((walk) => ({ dress: 'runner', stands: .6, walk: walk.map(([s, q]) => rules(s, q)) })) };
function lamps(t: Tools): Act {
  const it = things.get(t)!; it.phase = 0; const one = it.first!.act(); let two: Act | null = null; const now = (): Act => two ?? one;
  return {
    tick(dt) { if (it.phase === 1 && !two) { it.blind = it.first!.game.show().men.map((m) => ({ at: it.first!.world(m.at), facing: it.first!.facing(m.facing) })); one.end?.(); two = it.second!.act(); } now().tick?.(dt); },
    draw: (dt) => now().draw?.(dt), offers: () => now().offers?.() ?? [], to: () => now().to?.() ?? null, count: () => null, end: () => now().end?.(),
  };
}
/** one of the four has the lamp before it lands */
function catches(t: Tools, id: string, side: Side): void { const n = Number(id.split(' ').at(-1)) || 0, who = FOUR[n]!, m = side.game.show().men[n]!; if (!m.lamp) return; (side.game as unknown as { blind(id: string): void }).blind(id); const w = side.world(m.at), f = side.facing(m.facing), { cast } = t; cast.put(who, { x: w.x + Math.cos(f) * .75, z: w.z - Math.sin(f) * .75, y: w.y, facing: f - Math.PI / 2 }).bears = 'before'; covers(t, who, true); t.o.game.sound('land', w); }

// ---------------------------------------------------------------- brick it up
/** It stands as high as her chest when she goes in once more, and comes out with nothing; then the four lay row upon row, and the last one is his */
function row(t: Tools): Act {
  const { cast, o } = t, it = things.get(t)!; let on = false, legs = 0, time = 0, up = 0, laid = false; t.scene('last-row'); it.low.visible = true;
  const goes = (s: number, q: number, deg = NORTH): void => { const w = at(s, q); cast.get('sau').goes(w.x, w.z, facing(deg), .8); }; cast.put('sau', { ...at(6.6, -1.7), facing: facing(NORTH) }); goes(4.2, -1.95);
  const lays: Offer = { id: `${ID} row`, at: LAYS, reach: 1.8, word: 'Lay the last row', hold: 3, press() { laid = true; it.last.visible = true; o.game.sound('block_fall', LAYS); } };
  return {
    // (whoever stands on the wrong side of it, from a save or the talk, is on the stair's side)
    tick(dt) {
      if (!on) { on = true; if (o.near(at(WALL + 20, 0), 20.3)) o.game.put({ at: at(1.4, .3), facing: facing(SOUTH) }); }
      if (legs < 3) { if (!cast.get('sau').walking) { legs++; if (legs === 1) goes(2.2, -1.95); else if (legs === 2) goes(1.9, -1.35, SOUTH + 40); else t.cue('comes-out-with-nothing'); } return; }
      time += dt; if (up < it.fills.length) { if (time > 1.2 + up * .5 && t.quiet) { it.fills[up++]!.visible = true; o.game.sound('block_fall', LAYS); } return; } if (laid && t.quiet) t.done();
    },
    offers: () => (laid || up < it.fills.length ? [] : [lays]), to: () => LAYS,
  };
}

// ---------------------------------------------------------------- let it out: they go by with their beds
function goBy(t: Tools): Act {
  const { cast, o } = t, it = things.get(t)!, FROM = [12.5, 14.6, 17] as const; let time = 0, asked = false, on = false; t.scene('hole');
  for (const [i, who] of FAMILIES.entries()) { cast.put(who, { ...at(FROM[i]!, .9 - i * .5), facing: facing(NORTH) }); const g = it.loads.get(who)!, { pos } = cast.get(who); g.visible = true; g.position.set(pos.x, pos.y, pos.z); }
  // (the four look at their feet, and she has a lot of breath and doesn't use it)
  const five = ['sau', ...FOUR].map((who, i) => { const [s, q] = ([[7.3, -1.75], [9, -1.8], [10.7, -1.75], [8.1, 1.95], [9.9, 1.95]] as const)[i]!, w = at(s, q), man = cast.put(who, { ...at(4.6 + i * .7, i < 3 ? -1.6 : 1.8), facing: facing(SOUTH) }); man.goes(w.x, w.z, facing(q < 0 ? OUT : ROCK), 1.1); covers(t, who, who !== 'sau'); return man; });
  const walks = (who: string, s: number, q: number, pace: number): void => { const w = at(s, q); cast.get(who).goes(w.x, w.z, facing(NORTH), pace); }; FAMILIES.forEach((who, i) => walks(who, 6.6 + i * 1.7, .9 - i * .5, 1.05));
  return {
    tick(dt) { time += dt; if (!asked && !cast.get('mattress-man').walking) { asked = true; covers(t, 'sau', true); for (const man of five.slice(1)) man.looks = () => ({ x: man.pos.x + Math.sin(man.facing) * .5, y: man.pos.y - 1.5, z: man.pos.z + Math.cos(man.facing) * .5 }); t.cue('beds-go-by'); } if (asked && !on && time > 9 && t.quiet) { on = true; FAMILIES.forEach((who, i) => walks(who, .2, .9 - i * .5, 1.05)); } if (on) for (const who of FAMILIES) if (cast.has(who) && !cast.get(who).walking) { cast.hide(who); it.loads.get(who)!.visible = false; } },
    draw() { for (const who of FAMILIES) { if (!cast.has(who)) continue; const g = it.loads.get(who)!, { pos, facing: f } = cast.get(who), back = who === 'mattress-man' ? -.24 : .34, up = who === 'mattress-man' ? .32 : .78; g.position.set(pos.x + Math.sin(f) * back, pos.y + up, pos.z + Math.cos(f) * back); g.rotation.set(0, f, 0); } },
    offers: () => [],
  };
}
/** the light his lamp throws on the floor */
function pool(): THREE.Mesh { const g = new THREE.CircleGeometry(2.4, 28).rotateX(-Math.PI / 2), n = g.attributes.position!.count, c = new Float32Array(n * 3); c.set([.5, .3, .11], 0); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.MeshBasicNodeMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.name = 'His lamp on the floor'; const o = new THREE.Mesh(g, m); o.visible = false; o.renderOrder = 2; return o; }

export const story: Story = {
  quest: ID, giver: 'sau', before: dark, roles: ROLES,
  places: { 'wet-scarf': LIES, 'sau-overhead': HERS.at, 'sau-corner': CORNER, 'last-row': LAYS },
  stands: { [`${ID}/dark`]: { at: at(SCARF - .3, .35), facing: facing(SOUTH - 20) }, [`${ID}/corner`]: { at: at(2.1, .15), facing: facing(SOUTH) } },
  acts: { scarf: dark, dark: speaks, lamps, row },
  async begin(t) {
    const { props, o } = t, { quests } = o.visit, light = pool(); props.group.add(light);
    const it: Things = {
      scarf: props.add(scarf, LIES, LANE + .5), his: props.add(lamp(true)), out: props.add(lamp(false), at(...BUCKET, .12), .4), light, pole: props.add(pole), cage: props.add(cage, at(CAGE, HOMES + .24, 1.45), LANE), wall: props.add((s) => bricks(s, 0, HIGH - ROW, HOMES, TIN), at(WALL, 0, 0), LANE), low: props.add((s) => bricks(s, 0, CHEST, GAP, TIN), at(WALL, 0, 0), LANE),
      fills: [props.add((s) => bricks(s, 0, CHEST, HOMES, GAP), at(WALL, 0, 0), LANE), ...[0, 1, 2, 3].map((n) => props.add((s) => bricks(s, CHEST + n * 2 * ROW, CHEST + (n + 1) * 2 * ROW, HOMES, TIN), at(WALL, 0, 0), LANE))], last: props.add((s) => bricks(s, HIGH - ROW, HIGH, HOMES, TIN), at(WALL, 0, 0), LANE),
      sign: props.add((s) => painted(s, .62), at(WALL - .135, 0, 1.45), facing(NORTH)), fill: props.add((s) => bricks(s, 0, HOLE.high + .02, HOLE.q0 - .02, HOLE.q1 + .02), at(END + .14, 0, 0), LANE), beyond: props.add(beyond, at(0, 0, 0), LANE), leaf: props.add(leaf, at(GREEN - .57, HOMES - .06, 0), LANE - 1.9), shut: props.add(leaf, at(GREEN - .57, HOMES - .06, 0), LANE), washing: props.add(washing, at(GREEN + 3, 0, 0), LANE), stool: props.add(stool, OUTSIDE, LANE),
      masks: new Map(['sau', ...FOUR].map((who) => [who, props.add(mask)])), loads: new Map([['mattress-man', props.add(mattress)], ['moves-1', props.add(bundle)], ['moves-2', props.add(mattress)]]), solid: null, first: null, second: null, blind: [], phase: 0,
    };
    props.add(bucket, at(...BUCKET, 0)).visible = true; things.set(t, it); if (quests.done(ID) || quests.past(ID, 'lamps') || quests.late(ID)) return;
    // (its two halves are one step: the first one's end begins the second)
    const half = Object.create(t, { done: { value: () => { it.phase = 1; } } }) as Tools, on = { game: 'put-out-that-light/lamps', at: at(ZERO, 0, 0), turn: AHEAD, wears: (m: { id: string }) => thief(m.id) };
    it.first = await Side.make(half, { ...on, data: NUMBERS, near: 4, struck: (id, side) => catches(t, id, side) });
    it.second = await Side.make(t, { ...on, part: 1, near: 60, sends: ({ kind, n }, as) => { const w = it.blind[n] ?? { at: at(33.4 + (n % 3) * .9, [.9, -.6, .1][n % 3]!), facing: facing(NORTH) }; return send(o.fight, kind, shownLevel(t.quest), w.at, { ...as, facing: w.facing }); } });
  },
  sets(t, step) {
    const it = things.get(t)!, { cast, o: { visit: { quests } } } = t, over = step === null && quests.done(ID), late = step === null && quests.late(ID), out = over && quests.chose(ID, 'gas') === 'out', brick = late || over && !out; cast.hide(...Object.keys(ROLES));
    for (const g of [it.scarf, it.his, it.light, it.pole, it.leaf, it.washing, it.stool, it.beyond, it.sign, it.wall, it.low, ...it.fills, it.last, ...it.masks.values(), ...it.loads.values()]) g.visible = false; closes(t, brick || step === 'row');
    it.fill.visible = !out; it.beyond.visible = it.leaf.visible = it.washing.visible = it.stool.visible = out; it.shut.visible = !out; it.cage.visible = !over; it.out.visible = step !== null && step !== 'scarf'; if (!over) shows(it.cage, at(CAGE, HOMES + .24, 1.45), LANE);
    if (brick) it.wall.visible = it.last.visible = it.sign.visible = true;
    if (late) return; /* (before it is his nobody is seen: the mark is where the scarf falls, and not on a ledge) */ if (step === null && !over) return; if (step === 'scarf' || step === 'dark') { above(t); return; } if (step === 'lamps') return;
    if (step === 'gas') { cast.put('sau', { ...CORNER, facing: facing(NORTH) }); for (const [i, who] of FOUR.entries()) { cast.put(who, { ...at(5 + (i % 2) * .9, [-1.6, -.9, 1.5, .8][i]!), facing: facing(NORTH) }); covers(t, who, true); } return; }
    if (step === 'row') { for (const [i, who] of FOUR.entries()) cast.put(who, { ...at([.7, .3, 1.1, .4][i]!, [-1.9, -.9, 1.7, .9][i]!), facing: facing(SOUTH) }); return; }
    // a week later: outside her door, or where the lane ends now, with the bird
    if (out) cast.put('sau', { ...OUTSIDE, facing: facing(OUT), sits: .4 }); else { cast.put('sau', { ...at(1.7, -1.5), facing: facing(SOUTH + 30) }); shows(it.cage, at(1.95, -2.05, 0), LANE); }
  },
  /** at once: the nine families, or her brush. And whenever he comes by later: how it goes on */
  after(t, fresh) {
    const out = t.o.visit.quests.chose(ID, 'gas') === 'out'; if (fresh && out) return goBy(t); if (fresh) return {};
    t.scene('week-later'); return { tick() { if (t.o.near(t.cast.get('sau').pos, 4.5)) t.cue('passing-by'); }, offers: () => [] };
  },
  end(t) { const it = things.get(t); if (!it) return; it.first?.stop(); it.second?.stop(); closes(t, false); it.light.geometry.dispose(); (it.light.material as THREE.Material).dispose(); things.delete(t); },
};
