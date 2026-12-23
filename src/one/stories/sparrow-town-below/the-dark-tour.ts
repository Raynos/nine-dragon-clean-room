// The Dark Tour. The rich pay for ten minutes in the dark, and old people live on what they drop. Guards come for it and break arms: he takes them from the beams
// over the stair, the last one first, one lamp at a time. Then one of the guests won't run. She is looking for the man who held the car's door for her for eleven
// years, and he stands three metres behind her and shakes his head. (The ground, the beams and the dark are the district's: src/districts/sparrow-town-below.)
import * as THREE from 'three/webgpu';
import type { Extra } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { NORTH, OUT, ROCK, SOUTH } from '../../../districts/sparrow-town/where';
import { rise, spot } from '../../../districts/sparrow-town-below/where';
import type { Outfit, RGB } from '../../../hero/garments';
import type { Shape } from '../../../look/parts/shape';
import { BRASS, dyed, PALE, PAPER, plain, WOOD } from '../../../look/things/make';
import { Side } from '../../../zone/stories/side';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';

const ID = 'the-dark-tour', RAD = Math.PI / 180;
/** s metres up the stair, q out to the drop: on the step there */
const at = (s: number, q: number, up = .02): Vec => { const [x, y, z] = spot(s, q, rise(s) + up); return { x, y, z }; };
/** the rules' way ahead begins at z 6 and ends at z -26: that is from the first step to the last */
const ZERO = 16, AHEAD = Math.PI + SOUTH * RAD;
const CORD = 8.6, TABLE = at(7.45, -1.75), DOOR = at(45.2, -1.75), HIS = at(44.2, -1.2), HERS = at(26.8, .1), WALL = at(29.7, -1.9), /** by the first of the old people, a week later */ SOUP = at(16.1, -1.25);

/** from the first street's north gate down the city's stairwell, flight by flight, to the stair's foot */
const DOWN: readonly Vec[] = ([[189.4, 103.1, 190.4], [189.5, 104, 183], [195.5, 103.5, 178.5], [200, 100.7, 179.5], [198.5, 100, 181.5], [194.5, 97.3, 180.5], [194.5, 97.3, 178.5], [200, 94, 179], [199, 93.7, 181], [194, 90.7, 181], [195, 90.5, 178.5], [200, 87.3, 179], [198.5, 86.6, 181.5], [192.5, 84, 182], [189, 84.1, 184], [189.5, 87.1, 189.5]] as const).map(([x, y, z]) => ({ x, y, z }));

// ---------------------------------------------------------------- who
const SHOE: RGB = [.02, .017, .015], INK: RGB = [.028, .03, .036], GREY: RGB = [.09, .092, .098];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * .6) as RGB, hem, flare: .05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.05, sole: .014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const ROLES: Readonly<Record<string, Role>> = {
  'guide-ting': { seed: 7301, params: { sex: 0, age: 30, height: 1.73, build: -.3, muscle: -.1, skin: .4 }, outfit: wears([.12, .03, .035], .5, 1.8, { col: [.014, .012, .012], style: 'short', cut: 'parted' }, { scarf: { col: [.3, .22, .08], tail: .2 } }) },
  // upright and pressed: he has opened doors all his life
  'grey-driver': { seed: 7327, params: { sex: 0, age: 67, height: 1.7, build: -.35, muscle: -.3, skin: .4, face: { cheek: -.2, fat: -.25, noseLen: .2 } }, outfit: wears(GREY, .4, 1.85, { col: [.42, .41, .4], style: 'short', cut: 'brushed' }) },
  // the coat is her mother's, and too wide
  'lone-visitor': { seed: 7349, params: { sex: 1, age: 26, height: 1.63, build: -.3, muscle: -.2, skin: .34 }, outfit: wears([.1, .066, .04], .95, 1.95, { col: [.02, .016, .014], style: 'bun' }) },
  'guest-1': { seed: 7363, params: { sex: 1, age: 48, height: 1.62, build: .3, muscle: -.2, skin: .33 }, outfit: wears([.14, .03, .06], .9, 1.8, { col: [.03, .02, .016], style: 'bun' }) },
  'guest-2': { seed: 7381, params: { sex: 0, age: 55, height: 1.75, build: .6, muscle: 0, skin: .35 }, outfit: wears([.03, .035, .06], .75, 1.9, { col: [.12, .115, .11], style: 'short', cut: 'parted' }) },
  'sits-1': { seed: 7393, params: { sex: 1, age: 74, height: 1.5, build: -.2, muscle: -.4, skin: .45 }, outfit: wears([.06, .055, .05], .7, 1.6, { col: [.45, .44, .42], style: 'bun' }) },
  'sits-2': { seed: 7411, params: { sex: 0, age: 71, height: 1.6, build: -.4, muscle: -.3, skin: .5 }, outfit: wears([.045, .06, .055], .5, 1.5, { col: [.4, .39, .37], style: 'short' }) },
};
/** the guards: one uniform, seven faces */
const guard = (id: string): Role => { const n = Number(id.split(' ').at(-1)) || 0; return { seed: 7450 + n * 13, params: { sex: 0, age: 26 + (n * 7) % 22, height: 1.72 + (n * 5 % 4) * .03, build: .1 + (n % 3) * .2, muscle: .3, skin: .36 + (n % 4) * .04 }, outfit: wears([.022, .026, .04], .35, 1.8, { col: [.016, .014, .014], style: 'short' }, { cap: { col: [.02, .024, .036], band: [.2, .15, .05] } }) }; };
const GUESTS = ['guest-1', 'guest-2'] as const, OLD = [['sits-1', 14.9], ['sits-2', 35.1]] as const, SEAT = .3;

// ---------------------------------------------------------------- what lies and hangs there
const RED = dyed([.42, .03, .025]);
/** a cord at hip's height from the wall to the posts, and the table with tickets beside it */
const cord = (s: Shape): void => { s.tube(Array.from({ length: 13 }, (_, i): [number, number, number] => { const k = i / 12; return [0, .95 - Math.sin(k * Math.PI) * .16, -2.4 + k * 4.7]; }), .02, RED, 7); };
const table = (s: Shape): void => { s.box([-.5, .7, -.3], [.5, .74, .3], WOOD, { bevel: .008 }); for (const x of [-.44, .44]) for (const z of [-.25, .25]) s.box([x - .025, 0, z - .025], [x + .025, .7, z + .025], WOOD); for (let i = 0; i < 4; i++) s.box([-.36 + i * .2, .74, -.12 + i % 2 * .1], [-.24 + i * .2, .755 + i * .004, .02 + i % 2 * .1], PAPER, { bevel: .002 }); };
/** a door in its frame, half open. Behind it there is only the wall */
const door = (s: Shape): void => { const w = dyed([.16, .035, .03]); for (const x of [-.52, .52]) s.box([x - .06, 0, -.08], [x + .06, 2.2, .08], WOOD, { bevel: .01 }); s.box([-.62, 2.2, -.09], [.62, 2.34, .09], WOOD, { bevel: .01 }); s.at([-.46, 0, .04], -62, () => { s.box([0, .03, -.022], [.92, 2.18, .022], w, { bevel: .006 }); s.box([.12, 1.2, .022], [.8, 2, .034], w, { bevel: .01 }); s.box([.12, .25, .022], [.8, 1, .034], w, { bevel: .01 }); s.box([.82, 1.02, .02], [.87, 1.12, .07], BRASS, { bevel: .01 }); }); };
const bag = (s: Shape): void => { s.box([-.16, 0, -.11], [.16, .3, .11], dyed([.12, .1, .07]), { bevel: .05 }); s.tube([[-.08, .28, 0], [0, .42, 0], [.08, .28, 0]], .012, WOOD, 5); };
const step = (s: Shape): void => s.box([-.3, 0, -.18], [.3, SEAT, .18], WOOD, { bevel: .015 });
const glove = (s: Shape): void => { s.box([-.045, 0, -.08], [.045, .025, .05], dyed([.3, .27, .22]), { bevel: .01 }); for (let i = 0; i < 4; i++) s.box([-.043 + i * .023, 0, .045], [-.025 + i * .023, .02, .12], dyed([.3, .27, .22]), { bevel: .006 }); };
const bun = (s: Shape): void => { s.box([-.09, 0, -.09], [.09, .006, .09], PAPER); s.box([-.05, .005, -.05], [.05, .065, .05], PALE, { bevel: .025 }); };
/** a man's picture, upright: a white rim, a brown ground, his face and his shoulders */
const photo = (s: Shape): void => { const glow = .06; s.box([-.042, 0, -.056], [.042, .003, .056], plain([.8, .77, .68], { glow })); s.box([-.035, .003, -.043], [.035, .004, .049], plain([.2, .15, .1], { glow })); s.tube([[0, .004, .012], [0, .0048, .012]], .016, plain([.62, .47, .34], { glow }), 14, true); s.box([-.024, .004, -.043], [.024, .0046, -.008], plain([.07, .07, .08])); s.box([-.016, .0048, .02], [.016, .0054, .031], plain([.03, .026, .024])); };
const match = (s: Shape): void => { s.tube([[0, -.05, 0], [0, .01, 0]], .003, WOOD, 4); s.box([-.009, .01, -.009], [.009, .042, .009], { scan: 'plain', tint: [1, .62, .2], glow: 1 }, { bevel: .008 }); };
const pot = (s: Shape): void => { s.tube([[0, 0, 0], [0, .24, 0]], .17, plain([.3, .3, .29], { metal: 1, wet: .5 }), 18, true); s.tube([[.06, .2, 0], [.16, .42, 0]], .01, BRASS, 5); };

/** her hand cart: a box between two wheels, and one of them leans */
const wheel = (s: Shape): void => { s.tube(Array.from({ length: 19 }, (_, i): [number, number, number] => [0, .27 + Math.sin(i / 9 * Math.PI) * .25, Math.cos(i / 9 * Math.PI) * .25]), .022, plain([.05, .045, .04]), 6); for (let i = 0; i < 3; i++) { const y = Math.sin(i / 3 * Math.PI) * .24, z = Math.cos(i / 3 * Math.PI) * .24; s.tube([[0, .27 - y, -z], [0, .27 + y, z]], .009, WOOD, 5); } s.tube([[-.05, .27, 0], [.05, .27, 0]], .032, BRASS, 8, true); };
const cart = (s: Shape): void => {
  s.box([-.3, .36, -.46], [.3, .39, .46], WOOD, { bevel: .006 }); for (const x of [-.29, .29]) s.box([x - .012, .39, -.46], [x + .012, .56, .46], WOOD, { bevel: .005 }); for (const z of [-.45, .45]) s.box([-.28, .39, z - .012], [.28, .56, z + .012], WOOD, { bevel: .005 });
  s.at([-.36, 0, 0], 0, () => wheel(s)); s.at([.38, -.01, .02], 13, () => wheel(s)); s.tube([[-.4, .27, 0], [.42, .27, 0]], .014, plain([.2, .19, .18], { metal: 1 }), 6); for (const x of [-.24, .24]) { s.tube([[x, .37, .4], [x, .62, .78], [x, .86, .98]], .017, WOOD, 6); s.box([x - .02, 0, .34], [x + .02, .37, .38], WOOD); } s.tube([[-.27, .86, .98], [.27, .86, .98]], .017, WOOD, 6);
  for (const [x, z] of [[-.12, -.24], [.13, -.27], [.02, -.1]] as const) for (let i = 0; i < 3; i++) s.tube([[x, .392 + i * .045, z], [x, .43 + i * .045, z]], .062 + i * .003, PALE, 12, true);
};

interface Things { /** the step before this one; it has just ended with those two on the stair: they stay as they stand until he is away */ was: string | null; /** the two who run, while they run */ run: Extra | null; /** the match in her right hand and the picture in her left, wherever her hands are */ hands: Extra | null; cart: THREE.Group; cord: THREE.Group; photo: THREE.Group; match: THREE.Group; pot: THREE.Group; litter: THREE.Group[]; still: THREE.Group[]; hunt: Side | null }
const things = new WeakMap<Tools, Things>(), P = new THREE.Vector3();
const shows = (g: THREE.Group, p: Vec, yaw = 0): void => { g.visible = true; g.position.set(p.x, p.y, p.z); g.rotation.set(0, yaw, 0); };

/** The lamps are out: the two guests come running down past him, and what they had falls off them */
function runs(t: Tools): void {
  const it = things.get(t)!, { cast, o: { game } } = t, end = (): void => { it.run = null; game.extras.delete(run); cast.hide(...GUESTS); };
  for (const [i, who] of GUESTS.entries()) { cast.put(who, { ...at(37 + i * 1.7, 1.45 - i * .55), facing: NORTH * RAD }); const p = at(2 - i * .5, 1.2 - i * .6); cast.get(who).goes(p.x, p.z, NORTH * RAD, 3.3 - i * .25); }
  const run: Extra = { tick() { const last = cast.get(GUESTS[1]).pos; for (const g of it.litter) if (last.z < g.position.z) g.visible = true; for (const who of GUESTS) if (cast.has(who) && !cast.get(who).walking) cast.hide(who); if (!GUESTS.some((who) => cast.has(who))) end(); }, stop: end };
  it.run = run; game.extras.add(run);
}
/** until it is his: Ting at the cord with two who have paid. Whoever comes near goes along */
const before = (t: Tools): Act => ({ tick() { if (t.o.calm && t.o.near(at(CORD, 0), 5)) t.begins(); }, offers: () => [], to: () => at(CORD - 1, 0) });
/** up the stair behind them, the hand on the rope: things fall, and are gone */
function tour(t: Tools): Act {
  const { cast, o } = t, it = things.get(t)!, all = ['guide-ting', ...GUESTS]; let off = false; t.scene('patter');
  return {
    tick() {
      t.cue('red-cord'); if (!off) { off = true; all.forEach((who, i) => { const p = at(41 - i * 1.3, .9); cast.get(who).goes(p.x, p.z, NORTH * RAD, 1.35); }); }
      // (what they have dropped lies there until he is past it)
      const last = cast.get(GUESTS[1]).pos, h = o.game.hero.pos; for (const g of it.litter) { const p = g.position; if (!g.visible && !g.userData.gone && last.z > p.z) g.visible = true; else if (g.visible && h.z > p.z + 1.5) { g.visible = false; g.userData.gone = true; } }
      if (o.near(HIS, 4)) t.done();
    },
    to: () => HIS, offers: () => [],
  };
}
export const story: Story = {
  /* the guards of the hunt are the story's: the district's own would stand among them */ rests: ['sparrow-town-below.patrol', 'sparrow-town-below.night'], quest: ID, giver: 'guide-ting', before, roles: ROLES,
  places: { 'sparrow-dark-stair': HIS },
  stands: { [`${ID}/door`]: { at: at(43, -.6), facing: SOUTH * RAD - .4 }, [`${ID}/visitor`]: { at: at(24.9, .1), facing: SOUTH * RAD }, [`${ID}/door-under-stair`]: { at: at(24.9, .5), facing: SOUTH * RAD } },
  follows: ['door', 'visitor', 'found'], ways: { giver: DOWN },
  acts: { cord: tour, hunt: (t) => { t.scene('hunt'); return things.get(t)!.hunt!.act(); } },
  async begin(t) {
    const { props } = t, still = [props.add(table, TABLE, OUT * RAD), props.add(door, DOOR, OUT * RAD), ...OLD.flatMap(([, s]) => [props.add(step, at(s, -2.15), OUT * RAD), props.add(bag, at(s + .55, -2.1), .3)])], litter = [props.add(glove, at(17.4, .5), .7), props.add(bun, at(23.2, .2), .2)];
    const it: Things = { cord: props.add(cord, at(CORD, 0, 0), OUT * RAD), photo: props.add(photo), match: props.add(match), pot: props.add(pot), cart: props.add(cart), was: null, run: null, hands: null, litter, still, hunt: null }; things.set(t, it);
    if (!t.o.visit.quests.past(ID, 'hunt')) it.hunt = await Side.make(t, { game: 'one-lamp-at-a-time', at: at(ZERO, 0, -rise(ZERO)), turn: AHEAD, rises: (_, z) => rise(ZERO - z), wears: (m) => guard(m.id), near: 3 });
  },
  sets(t, step) {
    const it = things.get(t)!, { cast, o: { visit: { quests } } } = t, stays = quests.chose(ID, 'visitor') === 'behind', over = step === null && quests.done(ID), late = step === null && quests.late(ID), face = (deg: number): number => deg * RAD, { was } = it; it.was = step;
    if (over && stays && was === 'found') return; if (it.hands) { t.o.game.extras.delete(it.hands); it.hands = null; } it.run?.stop(); cast.hide(...Object.keys(ROLES)); it.photo.visible = it.match.visible = it.pot.visible = it.cart.visible = false; for (const g of it.litter) g.visible = false;
    for (const g of it.still) g.visible = true; it.cord.visible = step === null && !(over && stays);
    // (he comes too late: the cord is across, and nobody sits on the steps any more)
    if (late) { for (const g of it.still.slice(2)) g.visible = false; return; }
    if (step !== 'hunt') for (const [who, s] of OLD) cast.put(who, { ...at(s, -2.1), facing: face(OUT), sits: SEAT });
    if (step === null && !over || step === 'cord') { for (const [i, who] of ['guide-ting', ...GUESTS].entries()) cast.put(who, { ...at(CORD + 1.1 + i * .2, [.2, 1.1, -.8][i]!), facing: face(NORTH) }); if (step === 'cord') cast.put('grey-driver', { ...HIS, facing: face(NORTH) }); return; }
    if (step === 'door') { cast.put('grey-driver', { ...HIS, facing: face(NORTH) }); return; }
    if (step === 'visitor' || step === 'found') {
      cast.put('lone-visitor', { ...HERS, facing: face(step === 'found' ? SOUTH : NORTH) }).bears = 'shows'; cast.put('grey-driver', { ...(step === 'found' ? at(28.6, -.5) : WALL), facing: face(NORTH) }); cast.put('guide-ting', { ...at(23.4, -1.9), facing: face(SOUTH + 30) });
      it.match.visible = it.photo.visible = true; const { sockets } = cast.get('lone-visitor').body, turn = cast.get('lone-visitor');
      it.hands = { draw() { sockets.gripR.getWorldPosition(P); it.match.position.set(P.x, P.y + .06, P.z); sockets.gripL.getWorldPosition(P); it.photo.position.set(P.x + Math.sin(turn.facing) * .065, P.y + .075, P.z + Math.cos(turn.facing) * .065); it.photo.rotation.set(-1.1, turn.facing + Math.PI, 0, 'YXZ'); }, stop() {} }; t.o.game.extras.add(it.hands); if (step === 'visitor' && was === 'hunt') runs(t); return;
    }
    if (!over) return;
    if (stays) { cast.put('lone-visitor', { ...SOUP, facing: face(ROCK - 35) }); shows(it.cart, at(17.6, -1.55), face(SOUTH)); shows(it.pot, at(17.75, -1.55, .39)); cast.put('guide-ting', { ...at(7.45, -1.62), facing: face(OUT), sits: .74 }); } else { cast.put('grey-driver', { ...HIS, facing: face(NORTH) }); cast.put('guide-ting', { ...at(CORD + .8, .2), facing: face(NORTH) }); for (const [i, who] of GUESTS.entries()) cast.put(who, { ...at(CORD - 1.4, i * 1.1 - .3), facing: face(SOUTH) }); }
  },
  /** at once: what she leaves behind. And whenever he comes by later: how it goes on */
  after(t, fresh) {
    const { cast, o } = t, stays = o.visit.quests.chose(ID, 'visitor') === 'behind', it = things.get(t)!; let time = 0, off = false; const later = (): Act => { t.scene('week-later'); return { tick() { if (o.near(stays ? SOUP : HIS, 5)) t.cue('passing-by'); }, offers: () => [] }; };
    if (!fresh) return later(); if (stays) { /* the two stand there until he is gone from the stair, and only then a week goes by */ let next: Act | null = null; return { tick(dt) { if (next) next.tick?.(dt); else if (!o.near(HERS, 34)) { story.sets(t, null); next = later(); } }, offers: () => [] }; }
    it.cord.visible = false; cast.hide('guide-ting', ...GUESTS); cast.put('lone-visitor', { ...HERS, facing: NORTH * RAD }); cast.put('grey-driver', { ...WALL, facing: NORTH * RAD }); shows(it.photo, at(26.6, .1, .01)); t.scene('coat');
    return { tick(dt) { time += dt; if (time > 1.4 && !off) { off = true; /* (past the crates at the foot, not through them) */ const p = at(2, -.3); cast.get('lone-visitor').goes(p.x, p.z, NORTH * RAD, 1); const g = at(27, -.1); cast.get('grey-driver').goes(g.x, g.z, NORTH * RAD, .8); } if (off && time > 5 && !cast.get('grey-driver').walking) { it.photo.visible = false; t.cue('picks-it-up'); } if (off && !cast.get('lone-visitor').walking) cast.hide('lone-visitor'); }, offers: () => [] };
  },
  end(t) { const it = things.get(t); if (it?.hands) t.o.game.extras.delete(it.hands); it?.run?.stop(); it?.hunt?.stop(); },
};
