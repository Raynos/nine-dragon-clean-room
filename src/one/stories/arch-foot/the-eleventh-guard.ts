// The Eleventh Guard. Cheuk was the eleventh of twenty on the cable car that Tao dropped, and his hand won't close any more. If he misses a shift, his family is out of the
// flat: so Tao walks the yard of the medicine store for him from ten till two, in his jacket. Five men with knives come over the wall. And after them a nurse, with a pram
// and two boys, whom Cheuk has never seen in his life. (The yard, its wall and its crates are the district's: src/districts/arch-foot. The rules of the round: src/side/games/guard.ts.)
import * as THREE from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import { BACK, BALCONY, BLOCKS, GATE, LANDING, RIM, ROUND, STORE, TOP, YARD, ZERO } from '../../../districts/arch-foot/where';
import { send } from '../../../foes/kinds';
import type { Outfit, RGB } from '../../../hero/garments';
import type { Shape } from '../../../look/parts/shape';
import { can, dyed, hung, p, plain, STEEL, turned, WOOD } from '../../../look/things/make';
import type { Offer } from '../../../zone/open';
import { clothesOf, dye } from '../../../zone/shops/clothes';
import { Side } from '../../../zone/stories/side';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import { shownLevel } from '../../../zone/quest';

const ID = 'the-eleventh-guard', NORTH = Math.PI, SOUTH = 0, WEST = -Math.PI / 2, EAST = Math.PI / 2, at = (x: number, z: number, y: number = YARD): Vec => ({ x, y: y + .02, z });
/** a point of the round (its own metres) in the city, and back */ const yard = (x: number, z: number, y = 0): Vec => ({ x: ZERO[0] + x, y: YARD + y, z: ZERO[1] + z });
/** the fourth step from below: he sits on it with his feet on the second, close to the outer rail, so that one gets by */
const STEP = (LANDING - TOP) / BACK.steps, SITS = { x: BACK.landing.west - (BACK.steps - 5 + .5) * BACK.run, z: BACK.south - .42, y: TOP + STEP * 2 }, SEAT = STEP * 2;
const FOOT = at(BACK.landing.west - BACK.steps * BACK.run - 1.1, BACK.north + .75, TOP), WAITS = { ...at(FOOT.x - .5, BACK.south - .1, TOP), facing: WEST - .35 }, HIS_GATE = { ...at(GATE.x + .55, GATE.south - .75), facing: NORTH + .5 };
/** over the wall where the spikes are bent, down by the two crates. And where they stand then, she with the pram before her */
const WALL: readonly Vec[] = [at(-125.9, RIM.north - .7, TOP), at(-125.9, -68.5, YARD + 2), at(-127.35, -68.5, YARD + 1), at(-128.5, -67.5)], PRAM = { top: at(-129.05, RIM.north + .42, TOP + .15), foot: at(-129.05, RIM.north + 1.25) };
const HERS = at(-128.35, -66.7), BOYS = [at(-129.9, -67.1), at(-127.2, -66.9)] as const, DOOR = at(STORE.west - 1, STORE.door), LACE = at(-129.3, -64.2), STALL = at(-135.6, -42.6, TOP), HAT = { x: GATE.x + .2, y: YARD + 1.66, z: GATE.north + .06 };

// ---------------------------------------------------------------- who
const SHOE: RGB = [.02, .017, .015], INK: RGB = [.028, .03, .036], NAVY: RGB = [.032, .05, .078], BADGE: RGB = [.32, .33, .34], DARK = { col: [.016, .014, .014] as RGB, style: 'short' } as const;
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * .6) as RGB, hem, flare: .05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.05, sole: .014 }, bracers: null, scarf: null, pads: null, hat: null, hair, sword: false, ...more } as Outfit);
const guard = (more: Partial<Outfit> = {}): Outfit => wears(NAVY, .3, 1.75, DARK, { cap: { col: NAVY, band: INK, peak: SHOE }, buttons: BADGE, ...more });
const CHEUK = { seed: 8311, params: { sex: 0, age: 35, height: 1.73, build: .05, muscle: .15, skin: .42, face: { cheek: .1, jawWidth: .1, brow: .1 } } } as const;
const ROLES: Readonly<Record<string, Role>> = {
  // (twice the same man: in the vest of his uniform, and in the jacket. A coat is part of a body)
  cheuk: { ...CHEUK, outfit: wears([.36, .35, .31], .16, .25, DARK) }, 'cheuk-on-duty': { ...CHEUK, outfit: guard() },
  sergeant: { seed: 8329, params: { sex: 0, age: 52, height: 1.75, build: .55, muscle: .3, skin: .46, face: { fat: .35, jawWidth: .3 } }, outfit: guard({ hair: { col: [.09, .085, .08], style: 'short' } }) },
  'pram-nurse': { seed: 8353, params: { sex: 1, age: 44, height: 1.62, build: .1, muscle: 0, skin: .38, face: { cheek: .15, fat: .1 } }, outfit: wears([.4, .42, .42], .62, 1.55, { col: [.03, .026, .024], style: 'bun' }, { apron: { col: [.5, .5, .47], edge: [.3, .32, .33] } }) },
  'boy-1': { seed: 8369, params: { sex: 0, age: 10, neck: .008, height: 1.38, build: -.6, muscle: 0, skin: .4, legRatio: .1, headScale: 1.12 }, outfit: wears([.16, .09, .04], .4, 1.6, DARK) },
  'boy-2': { seed: 8377, params: { sex: 0, age: 8, neck: .008, height: 1.24, build: -.7, muscle: 0, skin: .42, legRatio: .08, headScale: 1.15 }, outfit: wears([.05, .1, .09], .5, 1.8, DARK) },
  wife: { seed: 8387, params: { sex: 1, age: 33, height: 1.6, build: -.1, muscle: 0, skin: .4 }, outfit: wears([.12, .05, .045], .55, 1.5, { col: [.02, .017, .015], style: 'bun' }) },
  girl: { seed: 8389, params: { sex: 1, age: 8, neck: .008, height: 1.22, build: -.6, muscle: 0, skin: .4, legRatio: .08, headScale: 1.14 }, outfit: wears([.3, .24, .12], .7, 1.6, { col: [.02, .017, .015], style: 'bun' }) },
  stranger: { seed: 8419, params: { sex: 0, age: 41, height: 1.79, build: .2, muscle: .35, skin: .48, face: { jawWidth: .35, brow: .3 } }, outfit: guard({ hair: { col: [.03, .028, .026], style: 'short' } }) },
};
const KIN = ['boy-1', 'boy-2'] as const, porter: Role = { seed: 8431, params: { sex: 0, age: 58, height: 1.64, build: -.2, muscle: .2, skin: .5 }, outfit: wears([.11, .085, .05], .35, 1.2, { col: [.16, .15, .14], style: 'short' }) };

// ---------------------------------------------------------------- what is brought and left
const WOOL = dyed([.42, .03, .03], { grime: .2 }), CLOTH = dyed(NAVY, { grime: .4 }), TICK = dyed([.32, .31, .27]), STRIPE = dyed([.12, .13, .2]), CANVAS = dyed([.12, .14, .13], { grime: .5 }), IRON = p('metal-flaking', [.4, .38, .36], { grime: .7 }), GLOW = { scan: 'plain', tint: [1, .72, .36] as RGB, glow: 1 };
/** the band his daughter knitted, round a wrist */ const band = (s: Shape): void => { s.tube(Array.from({ length: 11 }, (_, i): [number, number, number] => [Math.cos(i / 10 * Math.PI * 2) * .034, 0, Math.sin(i / 10 * Math.PI * 2) * .034]), .013, WOOL, 7); };
const folded = (s: Shape): void => { s.box([-.17, 0, -.14], [.17, .035, .14], CLOTH, { bevel: .015 }); s.box([-.16, .035, -.13], [.165, .065, .135], CLOTH, { bevel: .014 }); s.box([-.05, .065, -.13], [.05, .08, .05], CLOTH, { bevel: .007 }); for (const z of [-.08, .0, .08]) s.box([.05, .064, z - .008], [.066, .071, z + .008], STEEL); };
/** Tao's own hat, by its cord on the nail: a cone of straw seen from its inside edge */
const straw = (s: Shape): void => { turned(s, [0, 0, 0], [[.33, 0], [.31, .015], [.2, .09], [.07, .17], [0, .185]], p('wood-planks', [.42, .34, .2], { grime: .5 }), 24); turned(s, [0, -.004, 0], [[0, .17], [.19, .08], [.33, 0]], plain([.03, .026, .02]), 24); };
const lantern = (s: Shape): void => { s.tube([[0, 0, 0], [0, .05, 0]], .07, IRON, 14, true); s.tube([[0, .05, 0], [0, .19, 0]], .052, GLOW, 12); s.tube([[0, .19, 0], [0, .25, 0]], .06, IRON, 14, true); s.tube([[-.05, .24, 0], [-.05, .34, 0], [.05, .34, 0], [.05, .24, 0]], .006, STEEL, 5); };
/** its middle over the ground at the origin, its handle to +z */
function pram(s: Shape, full: boolean): void {
  for (const x of [-.24, .24]) for (const z of [-.3, .3]) s.at([x, .15, z], 90, () => { s.tube(Array.from({ length: 17 }, (_, i): [number, number, number] => [Math.cos(i / 8 * Math.PI) * .14, Math.sin(i / 8 * Math.PI) * .14, 0]), .012, plain([.02, .02, .02]), 5); for (const a of [0, 1, 2, 3]) s.tube([[0, 0, 0], [Math.cos(a * 1.571) * .13, Math.sin(a * 1.571) * .13, 0]], .004, STEEL, 3); });
  for (const z of [-.3, .3]) s.tube([[-.24, .15, z], [.24, .15, z]], .009, STEEL, 5); for (const x of [-.2, .2]) s.tube([[x, .15, -.3], [x, .32, -.12], [x, .32, .12], [x, .15, .3]], .009, STEEL, 5);
  s.box([-.22, .36, -.42], [.22, .4, .4], CANVAS, { bevel: .015 }); for (const x of [-1, 1]) s.box([x * .22 - .015, .38, -.42], [x * .22 + .015, .66, .4], CANVAS, { bevel: .012 }); for (const z of [-.42, .4]) s.box([-.22, .38, z - .015], [.22, .66, z + .015], CANVAS, { bevel: .012 });
  for (let i = 0; i < 6; i++) { const a = i / 5 * 1.35, r = .3; s.box([-.235, .64 + Math.sin(a) * r - .02, -.42 + (1 - Math.cos(a)) * r - .02], [.235, .64 + Math.sin(a) * r + .03, -.42 + (1 - Math.cos(a)) * r + .07], CANVAS, { bevel: .012 }); }
  for (const x of [-.2, .2]) s.tube([[x, .6, .38], [x, .86, .62], [x, .9, .7]], .01, STEEL, 6); s.tube([[-.2, .9, .7], [.2, .9, .7]], .014, WOOD, 7);
  if (!full) { s.box([-.19, .4, -.38], [.19, .46, .37], TICK, { bevel: .03 }); return; }
  for (const [x, z, h] of [[-.1, -.2, .72], [.1, -.22, .69], [-.09, .05, .7], [.1, .06, .73], [0, .25, .68]] as const) { s.box([x - .085, .4, z - .11], [x + .085, h, z + .11], p('wood-planks', [.8, .66, .48]), { bevel: .008 }); s.box([x - .04, h, z - .012], [x + .04, h + .003, z + .012], plain([.03, .3, .16])); s.box([x - .012, h, z - .04], [x + .012, h + .0035, z + .04], plain([.03, .3, .16])); }
}
const cart = (s: Shape): void => { s.box([-.45, .42, -.8], [.45, .47, .8], WOOD, { bevel: .012 }); for (const x of [-.47, .47]) { s.box([x - .02, .47, -.8], [x + .02, .68, .8], WOOD, { bevel: .008 }); s.at([x + Math.sign(x) * .05, .34, .1], 90, () => { s.tube(Array.from({ length: 21 }, (_, i): [number, number, number] => [Math.cos(i / 10 * Math.PI) * .32, Math.sin(i / 10 * Math.PI) * .32, 0]), .022, IRON, 6); for (let a = 0; a < 6; a++) s.tube([[0, 0, 0], [Math.cos(a * 1.047) * .31, Math.sin(a * 1.047) * .31, 0]], .012, WOOD, 4); }); s.tube([[x * .8, .45, .8], [x * .8, .62, 1.5]], .02, WOOD, 6); } };
/** a black cat, sitting by the origin, who goes to -x */
const cat = (s: Shape): void => { const fur = plain([.012, .011, .012], { grime: .2 }); s.box([-.2, .12, -.06], [.16, .25, .06], fur, { bevel: .05 }); s.box([-.33, .2, -.05], [-.2, .31, .05], fur, { bevel: .04 }); for (const z of [-.035, .035]) { s.box([-.29, .29, z - .014], [-.26, .345, z + .014], fur, { bevel: .01 }); for (const x of [-.16, .11]) s.box([x - .018, 0, z - .016], [x + .018, .15, z + .016], fur, { bevel: .01 }); } s.tube([[.15, .21, 0], [.27, .28, 0], [.31, .42, .01], [.28, .5, .02]], .016, fur, 6); };
const mattress = (s: Shape): void => { s.tube([[-.42, .24, 0], [.42, .24, 0]], .23, TICK, 16, true); for (const x of [-.25, .22]) s.tube([[x - .015, .24, 0], [x + .015, .24, 0]], .238, STRIPE, 16, true); };
const suitcase = (s: Shape): void => { s.box([-.3, 0, -.17], [.3, .4, .17], dyed([.16, .08, .04]), { bevel: .025 }); for (const x of [-.2, .2]) s.box([x - .02, -.002, -.175], [x + .02, .404, .175], dyed([.07, .035, .02]), { bevel: .006 }); s.box([-.07, .16, .17], [.07, .2, .19], STEEL, { bevel: .006 }); };
/** one pot, one ladle: a plank on two crates, a brazier, a row of bowls. Its keeper stands behind it, at -z */
function soup(s: Shape): void {
  for (const x of [-.72, .72]) s.box([x - .24, 0, -.24], [x + .24, .74, .24], p('wood-planks', [.72, .56, .4], { grime: .6 }), { bevel: .01 }); s.box([-1.1, .74, -.3], [1.1, .79, .3], WOOD, { bevel: .012 }); hung(s, [-.48, .48], .74, .6, .27, dyed([.3, .07, .05]), { seed: 4, folds: 4 });
  can(s, [-.3, .79, 0], .23, .3, IRON, 18, plain([.16, .09, .03], { wet: 1 })); s.tube([[-.24, 1.05, .04], [-.02, 1.28, .1]], .008, STEEL, 5); for (let i = 0; i < 5; i++) turned(s, [.35 + i % 3 * .2, .79 + (i > 2 ? .055 : 0), i > 2 ? .02 : -.02], [[.03, 0], [.045, .01], [.085, .065], [.08, .066], [.03, .015]], plain([.5, .5, .46], { wet: .8 }), 14);
  for (const x of [-1.02, 1.02]) s.tube([[x, .79, -.24], [x, 2.05, -.24]], .018, WOOD, 6); s.box([-1.15, 2.03, -.5], [1.15, 2.05, .5], dyed([.08, .1, .09]), { bevel: .008 }); s.at([.7, 1.62, -.1], 0, () => lantern(s));
}
const knitting = (s: Shape): void => { s.box([-.07, -.09, -.01], [.07, .02, .01], WOOL, { bevel: .008 }); s.tube([[-.13, .06, .01], [.09, -.01, 0]], .004, STEEL, 4); s.tube([[.13, .06, .01], [-.09, -.01, 0]], .004, STEEL, 4); };

type Name = 'folded' | 'straw' | 'lantern' | 'empty' | 'full' | 'rope' | 'cart' | 'cat' | 'mattress' | 'suitcase' | 'soup' | 'knitting' | 'coat';
interface Things { all: Record<Name, THREE.Group>; bands: THREE.Group[]; side: Side | null; /** for whoever comes too late: the story never begins, and she is at the stall all the same */ hears: { tick(): void; stop(): void } | null }
const things = new WeakMap<Tools, Things>();
const shows = (g: THREE.Object3D, q: Vec, yaw = 0): void => { g.visible = true; g.position.set(q.x, q.y, q.z); g.rotation.set(0, yaw, 0); };

// ---------------------------------------------------------------- in his jacket
/** the coat that is his for four hours: grey cloth over his own, and his hat on the nail */
function jacket(t: Tools, on: boolean): void { const { him } = t.o.game, hat = him?.group?.getObjectByName?.('hat'); if (hat) hat.visible = !on; if (him?.costume) dye(him, on ? 'slate' : clothesOf(t.o.visit).on); const it = things.get(t); if (!it) return; it.all.straw.visible = on; if (on) { const g = it.all.straw; g.position.set(HAT.x, HAT.y, HAT.z); g.rotation.set(0, 0, -Math.PI / 2 + .25); } }
/** the sergeant and his lamp, which goes to and fro over the yard. Still: he looks at the wall */
function watches(t: Tools, time: number, still: boolean): void { const { cast } = t, it = things.get(t)!; if (!cast.has('sergeant')) return; const s = cast.get('sergeant'), f = still ? NORTH + .75 : WEST + Math.sin(time * .4) * .5; s.facing += (f - s.facing) * .03; shows(it.all.lantern, { x: s.pos.x + Math.sin(s.facing) * .34, y: s.pos.y + .82, z: s.pos.z + Math.cos(s.facing) * .34 }, s.facing); }
const POST = { x: BALCONY.west + .55, y: STORE.floor + .02, z: -61.9 }, posts = (t: Tools): void => { t.cast.put('sergeant', { ...POST, facing: WEST }).bears = 'before'; };

/** these are the round's numbers on this yard, in its own metres */
export const NUMBERS = {
  round: ROUND, blocks: BLOCKS, post: [POST.x - ZERO[0], POST.z - ZERO[1], POST.y - YARD, WEST],
  // a porter behind the drums, a cat by the wall, and then nobody: only the crates at the wall have moved
  moves: [{ point: 2, at: [6.2, .1], is: 'man', dress: 'docker' }, { point: 4, at: [.9, -6.6], is: 'cat' }, { point: 6, at: [2.6, -6.2], is: 'nobody' }],
  foes: [{ kind: 'runner', at: [-4.6, -6.7] }, { kind: 'runner', at: [-2.4, -6.8] }, { kind: 'cleaver', at: [-.4, -6.7] }, { kind: 'runner', at: [-6.4, -6.4] }, { kind: 'cleaver', at: [.9, -6.5] }],
} as const;
function round(t: Tools): Act {
  const it = things.get(t)!, one = it.side!.act(); let time = 0; posts(t); jacket(t, true);
  return { ...one, tick: (dt) => { time += dt; one.tick?.(dt); }, draw: (dt) => { one.draw?.(dt); watches(t, time, false); }, end: () => { one.end?.(); it.all.cat.visible = it.all.cart.visible = false; jacket(t, false); } };
}

// ---------------------------------------------------------------- over the wall
/** m/s on the way over, and s between one and the next */ const PACE = 1.5, AFTER = 1.7;
/** Down: from the ledge by both crates to the ground, and each to his place. Up: the same way back, and gone. True once all are there */
class Climbers {
  private readonly at = new Map<string, number>(); private time = 0; private readonly who = [...KIN, 'pram-nurse'];
  constructor(private readonly t: Tools, private readonly up: boolean) {}
  private way(who: string): readonly Vec[] { const own = who === 'pram-nurse' ? HERS : BOYS[KIN.indexOf(who as 'boy-1')]!, all = [...WALL, own]; return this.up ? all.reverse() : all; }
  tick(dt: number): boolean {
    this.time += dt; const { cast } = this.t; let all = true;
    for (const [i, who] of this.who.entries()) {
      if (this.time < i * AFTER) { all = false; continue; } const way = this.way(who); let n = this.at.get(who);
      if (n === undefined) { n = 0; this.at.set(who, 0); if (!this.up) cast.put(who, { ...way[0]!, facing: SOUTH }); } if (n >= way.length) continue; all = false; const s = cast.get(who), to = way[n]!;
      // (a metre up on to a crate is a climb, not a step: his feet go up with him)
      if (this.up && to.y > s.pos.y + .3 && Math.hypot(to.x - s.pos.x, to.z - s.pos.z) < 1.15) s.pos.y = Math.min(to.y, s.pos.y + dt * 2.4);
      if (!s.walking) { if (Math.hypot(to.x - s.pos.x, to.z - s.pos.z) > .08) s.goes(to.x, to.z, NORTH, PACE); else { this.at.set(who, n + 1); if (n + 1 === way.length) { if (this.up) cast.hide(who); else { s.facing = SOUTH; } } } }
    }
    return all;
  }
}
const ROPE = 2.6, /** and s from before her to its rope */ ROLLS = .9;
/** the pram on its rope; `k` 0: on the wall, 1: on the ground */
function hangs(t: Tools, k: number, of: 'empty' | 'full' = 'empty'): void { const { all } = things.get(t)!, e = Math.min(1, Math.max(0, k)), y = PRAM.top.y + (PRAM.foot.y - PRAM.top.y) * e, z = PRAM.top.z + (PRAM.foot.z - PRAM.top.z) * Math.min(1, e * 2.5); shows(all[of], { x: PRAM.foot.x, y, z }, .12 * Math.sin(e * 9) * (1 - e)); const r = all.rope, long = TOP + .5 - (y + .85); r.visible = e < 1 && long > .05; r.position.set(PRAM.foot.x, y + .85, z); r.scale.set(1, long, 1); }
function wall(t: Tools): Act {
  const { o } = t; let time = 0, on = false, there = false, said = false; const down = new Climbers(t, false); posts(t); jacket(t, true);
  return {
    tick(dt) { time += dt; if (!on) { if (!o.calm || !o.near(HERS, 15)) return; on = true; time = 0; o.game.sound('cloth', PRAM.top); } if (time > ROPE * .6 && !there) there = down.tick(dt); if (there && !said && o.near(HERS, 5.5)) said = t.talks(`${ID}/wall`, /* (his answer is given in the middle of the talk, and has moved the story on: the next step is not over with its last line) */ () => { if (o.visit.quests.step(ID)?.id === 'nurse') t.done(); }); },
    draw() { if (on) hangs(t, time / ROPE); watches(t, time, there); }, offers: () => [], to: () => HERS, end() { jacket(t, false); things.get(t)!.all.rope.visible = false; },
  };
}
/** "My lace has come undone": he kneels with his back to them, and hears the wheels go to the store and come back */
function lace(t: Tools): Act {
  const { cast, o } = t, it = things.get(t)!, nurse = cast.get('pram-nurse'); let time = 0, tied = false, asked = false, leg = 0, /** s since the wheels came back and his lace is done up: the pram goes to its rope, and up */ lift = 0, late = 0; const up = new Climbers(t, true), from = { x: HERS.x, y: YARD, z: HERS.z, f: 0 }; let gone = false; const ready = (): boolean => tied && leg >= PATH.length && !nurse.walking; posts(t); jacket(t, true); t.scene('lace');
  const ties: Offer = { id: `${ID} lace`, at: LACE, reach: 2.4, word: 'Do up the bootlace', hold: 6, press() { tied = true; } }, PATH: readonly Vec[] = [at(-123.9, -65.6), at(-123.9, -61.2), DOOR, at(-123.9, -61.2), at(-123.9, -65.6), HERS];
  const walks = (): void => { const to = PATH[leg]; if (!to || nurse.walking || (leg === 3 && time < 9)) return; nurse.goes(to.x, to.z, EAST, leg < 3 ? 1.3 : .8); leg++; };
  return {
    tick(dt) { if (!o.near(LACE, 14)) return; time += dt; if (leg < PATH.length) walks(); if (time > 4 && !asked) { asked = true; t.cue('doing-up-the-lace'); } if (tied) late += dt; if (ready() || lift) { lift += dt; if (!gone) gone = up.tick(dt); }
      // (whatever keeps one of them on the way: it ends by itself)
      if ((gone && lift > ROLLS + ROPE && t.quiet) || late > 70) t.done(); },
    draw() { const full = leg > 3, g = it.all[full ? 'full' : 'empty'], f = nurse.facing; it.all[full ? 'empty' : 'full'].visible = false; if (lift > ROLLS + ROPE) { g.visible = it.all.rope.visible = false; } else if (lift > ROLLS) hangs(t, 1 - (lift - ROLLS) / ROPE, 'full');
      else if (lift) { const k = Math.min(1, lift / ROLLS), turn = Math.atan2(Math.sin(from.f), Math.cos(from.f)); shows(g, { x: from.x + (PRAM.foot.x - from.x) * k, y: PRAM.foot.y, z: from.z + (PRAM.foot.z - from.z) * k }, turn * (1 - k)); }
      else { from.x = nurse.pos.x + Math.sin(f) * .95; from.z = nurse.pos.z + Math.cos(f) * .95; from.f = f + Math.PI; shows(g, { x: from.x, y: YARD + .012, z: from.z }, from.f); } watches(t, time, time > 3); },
    offers: () => (tied ? [] : [ties]), to: () => LACE, end() { jacket(t, false); it.all.rope.visible = false; },
  };
}
/** "They came.": his jacket is on him again, where he stands */
function dresses({ cast }: Tools): void { if (cast.has('cheuk-on-duty')) return; const { pos: { x, y, z }, facing } = cast.get('cheuk'), at = { x, y, z, facing }; cast.hide('cheuk'); cast.put('cheuk-on-duty', at); }
/** "All right. Up we go." He is on his way to the back stair meanwhile */
function back(t: Tools): Act {
  const { o } = t, up = new Climbers(t, true); let gone = false, asked = false, time = 0; const near = o.near(HERS, 18); if (near) { posts(t); t.scene('goes-back'); } else gone = true;
  return { tick(dt) { if (o.game.line === 'came') dresses(t); if (gone) return; time += dt; if (!asked) { asked = true; t.cue('over-the-wall-again'); } if (time > 1.4) gone = up.tick(dt); }, draw() { if (near) { if (gone) things.get(t)!.all.empty.visible = false; else hangs(t, 1 - (time - 2.5) / ROPE); watches(t, time, !gone); } } };
}

export const story: Story = {
  quest: ID, giver: 'cheuk', roles: ROLES, early: { at: { ...SITS, facing: WEST, sits: SEAT }, says: 'Not today. Come back another evening.' },
  places: { 'cheuk-back-stair': { x: SITS.x, y: SITS.y, z: SITS.z }, 'medicine-yard': yard(.2, 6.2), 'cold-corner-stall': STALL },
  stands: { [`${ID}/back-stair`]: { at: FOOT, facing: EAST }, [`${ID}/wall`]: { at: LACE, facing: NORTH + .3 }, [`${ID}/they-came`]: { at: at(WAITS.x - 1.5, WAITS.z - .5, TOP), facing: EAST }, [`${ID}/keep-it`]: { at: at(WAITS.x - 1.5, WAITS.z - .5, TOP), facing: EAST } },
  // the two stairs and the gate: from the landing to the forecourt, round to the way down, and in at the gate. And the same back
  ways: { yard: [at(-125.6, -43, TOP), at(-136.7, -50.6, TOP), at(-136.7, -53.6, TOP), at(GATE.x + .4, -53.7)], 'they-came': [at(GATE.x + .6, -54.2), at(-136.7, -53.6, TOP), at(-136.7, -50.6, TOP)], 'keep-it': [at(GATE.x + .6, -54.2), at(-136.7, -53.6, TOP), at(-136.7, -50.6, TOP)] },
  acts: { yard: round, nurse: wall, lace, 'they-came': back },
  async begin(t) {
    const { props, cast, o } = t, { fight, visit: { quests } } = o, all: Things['all'] = {
      folded: props.add(folded), straw: props.add(straw), lantern: props.add(lantern), empty: props.add((s) => pram(s, false)), full: props.add((s) => pram(s, true)), rope: props.add((s) => s.tube([[0, 0, 0], [0, 1, 0]], .012, dyed([.3, .24, .14]), 6)), cart: props.add(cart), cat: props.add(cat),
      mattress: props.add(mattress), suitcase: props.add(suitcase), soup: props.add(soup), knitting: props.add(knitting), coat: props.add(folded),
    };
    const bands = ['cheuk', 'cheuk-on-duty'].map((who) => { const g = props.add(band), { body } = cast.get(who); body.bones[body.rig.id.handR]!.add(g); g.position.set(0, 0, 0); g.visible = true; return g; }); things.set(t, { all, bands, side: null, hears: null }); cast.changes('cheuk', 'cheuk-on-duty');
    if (quests.late(ID)) { const hears = { tick() { if (cast.has('pram-nurse') && o.near(cast.get('pram-nurse').pos, 3.6)) { t.scene('late'); t.cue('at-the-stall'); } }, stop() {} }; things.get(t)!.hears = hears; o.game.extras.add(hears); }
    if (quests.done(ID) || quests.past(ID, 'yard') || quests.late(ID)) return;
    const side = await Side.make(t, {
      game: 'cheuks-night-shift', at: yard(0, 0), data: NUMBERS, near: 3.4, wears: () => porter,
      // (over the wall: each comes down off it, and not out of the air)
      sends({ kind, at: to, n }, as) { const f = send(fight, kind, shownLevel(t.quest), to, { ...as, facing: SOUTH }); f.dropIn(to, TOP - YARD + n % 2 * .5); if (!n) shows(all.cart, at(-132.4, RIM.north - 1.1, TOP), EAST); return f; },
      shows(show) { const box = show.things.find((x) => x.size[0] === .4); all.cat.visible = !!box; if (box) { const w = side.world(box.at); shows(all.cat, { x: w.x, y: YARD + .012, z: w.z }); } },
    }); things.get(t)!.side = side;
  },
  sets(t, step) {
    const it = things.get(t)!, { cast, o: { visit: { quests } } } = t, over = step === null && quests.done(ID), late = step === null && quests.late(ID), sacked = late || quests.chose(ID, 'nurse') === 'through'; cast.hide(...Object.keys(ROLES)); for (const g of Object.values(it.all)) g.visible = false;
    if (over || late) {
      if (!sacked) { cast.put('cheuk-on-duty', HIS_GATE); return; }
      // one pot, one ladle, on a cold corner; and a stranger on the gate
      cast.put('stranger', HIS_GATE); cast.put('cheuk', { ...STALL, x: STALL.x, z: STALL.z + .75, facing: NORTH }); shows(it.all.soup, STALL, NORTH); if (late) { cast.put('pram-nurse', { ...STALL, x: STALL.x - .2, z: STALL.z - 1.05, facing: SOUTH }); return; }
      shows(it.all.suitcase, { ...STALL, x: STALL.x + 1.7, z: STALL.z + .5 }, NORTH); cast.put('girl', { x: STALL.x + 1.7, y: STALL.y, z: STALL.z + .5, facing: NORTH, sits: .4 }); shows(it.all.knitting, { x: STALL.x + 1.7, y: STALL.y + .66, z: STALL.z + .2 }, NORTH); return;
    }
    if (step === 'they-came') { cast.put('cheuk', WAITS); for (const [i, who] of KIN.entries()) cast.put(who, { ...BOYS[i]!, facing: SOUTH }); cast.put('pram-nurse', { ...HERS, facing: SOUTH }); return; }
    if (step === 'keep-it') { cast.put('cheuk', WAITS); cast.put('wife', { ...at(-128.7, -44.6, TOP), facing: EAST - .5 }); shows(it.all.mattress, at(-128, -44.2, TOP), .4); shows(it.all.suitcase, at(-129.8, -45.6, TOP), WEST); cast.put('girl', { ...at(-129.8, -45.6, TOP), facing: WEST, sits: .4 }); return; }
    // before, and all through the shift: on his step, the jacket beside him until Tao has it on
    cast.put('cheuk', { ...SITS, facing: WEST, sits: SEAT }); if (step === null || step === 'stair') shows(it.all.folded, { x: SITS.x, y: SITS.y + SEAT + .005, z: SITS.z - .42 }, .3);
    if (step === 'lace') { for (const [i, who] of KIN.entries()) cast.put(who, { ...BOYS[i]!, facing: SOUTH }); cast.put('pram-nurse', { ...HERS, facing: SOUTH }); }
  },
  after(t, fresh) {
    const { cast, o } = t, sacked = o.visit.quests.chose(ID, 'nurse') === 'through';
    // (he has only just put it on, or given it away: they stay as they were, and what became of them is there when he comes back)
    if (fresh) { cast.hide('stranger', 'girl', 'pram-nurse', 'cheuk', 'cheuk-on-duty'); for (const g of Object.values(things.get(t)!.all)) g.visible = false; if (sacked) story.sets(t, 'keep-it'); else cast.put('cheuk-on-duty', WAITS); return {}; }
    t.scene('week-later'); const who = sacked ? 'cheuk' : 'cheuk-on-duty'; return { tick() { if (o.near(cast.get(who).pos, 3.6)) t.cue('passing-by'); }, offers: () => [] };
  },
  end(t) { const it = things.get(t); if (!it) return; jacket(t, false); if (it.hears) t.o.game.extras.delete(it.hears); it.side?.stop(); for (const b of it.bands) b.removeFromParent(); things.delete(t); },
};
