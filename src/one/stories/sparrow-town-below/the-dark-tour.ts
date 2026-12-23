// The Dark Tour. The rich pay for ten minutes in the dark, and old people live on what they drop. Guards come for it and break arms: he takes them from the beams
// over the stair, the last one first, one lamp at a time. Then one of the guests won't run. She is looking for the man who held the car's door for her for eleven
// years, and he stands three metres behind her and shakes his head. (The ground, the beams and the dark are the district's: src/districts/sparrow-town-below.)
import type * as THREE from 'three/webgpu';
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
const CORD = 8.6, TABLE = at(7, -1.75), DOOR = at(45.2, -1.75), HIS = at(44.2, -1.2), HERS = at(26.8, .1), WALL = at(29.7, -1.9);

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
const photo = (s: Shape): void => { s.box([-.05, 0, -.035], [.05, .003, .035], PALE); s.box([-.042, .003, -.028], [.042, .004, .028], plain([.1, .09, .08])); };
const match = (s: Shape): void => { s.tube([[0, -.05, 0], [0, .01, 0]], .003, WOOD, 4); s.box([-.009, .01, -.009], [.009, .042, .009], { scan: 'plain', tint: [1, .62, .2], glow: 1 }, { bevel: .008 }); };
const pot = (s: Shape): void => { s.tube([[0, 0, 0], [0, .24, 0]], .17, plain([.3, .3, .29], { metal: 1, wet: .5 }), 18, true); s.tube([[.06, .2, 0], [.16, .42, 0]], .01, BRASS, 5); };

interface Things { cord: THREE.Group; photo: THREE.Group; match: THREE.Group; pot: THREE.Group; litter: THREE.Group[]; still: THREE.Group[]; hunt: Side | null }
const things = new WeakMap<Tools, Things>();
const shows = (g: THREE.Group, p: Vec, yaw = 0): void => { g.visible = true; g.position.set(p.x, p.y, p.z); g.rotation.set(0, yaw, 0); };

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
  untried: true, /* the guards of the hunt are the story's: the district's own would stand among them */ rests: ['sparrow-town-below.patrol', 'sparrow-town-below.night'], quest: ID, giver: 'guide-ting', before, roles: ROLES,
  places: { 'sparrow-dark-stair': HIS },
  stands: { [`${ID}/door`]: { at: at(43, -.6), facing: SOUTH * RAD - .4 }, [`${ID}/visitor`]: { at: at(24.9, .1), facing: SOUTH * RAD }, [`${ID}/door-under-stair`]: { at: at(24.9, .5), facing: SOUTH * RAD } },
  follows: ['door', 'visitor', 'found'], ways: { giver: DOWN },
  acts: { cord: tour, hunt: (t) => { t.scene('hunt'); return things.get(t)!.hunt!.act(); } },
  async begin(t) {
    const { props } = t, still = [props.add(table, TABLE, OUT * RAD), props.add(door, DOOR, OUT * RAD), ...OLD.flatMap(([, s]) => [props.add(step, at(s, -2.15), OUT * RAD), props.add(bag, at(s + .55, -2.1), .3)])], litter = [props.add(glove, at(17.4, .5), .7), props.add(bun, at(23.2, .2), .2)];
    const it: Things = { cord: props.add(cord, at(CORD, 0, 0), OUT * RAD), photo: props.add(photo), match: props.add(match), pot: props.add(pot), litter, still, hunt: null }; things.set(t, it);
    if (!t.o.visit.quests.past(ID, 'hunt')) it.hunt = await Side.make(t, { game: 'one-lamp-at-a-time', at: at(ZERO, 0, -rise(ZERO)), turn: AHEAD, rises: (_, z) => rise(ZERO - z), wears: (m) => guard(m.id), near: 3 });
  },
  sets(t, step) {
    const it = things.get(t)!, { cast, o: { visit: { quests } } } = t, stays = quests.chose(ID, 'visitor') === 'behind', over = step === null && quests.done(ID), face = (deg: number): number => deg * RAD; cast.hide(...Object.keys(ROLES)); it.photo.visible = it.match.visible = it.pot.visible = false; for (const g of it.litter) g.visible = false;
    for (const g of it.still) g.visible = true; it.cord.visible = step === null && !(over && stays);
    if (step !== 'hunt') for (const [who, s] of OLD) cast.put(who, { ...at(s, -2.1), facing: face(OUT), sits: SEAT });
    if (step === null && !over || step === 'cord') { for (const [i, who] of ['guide-ting', ...GUESTS].entries()) cast.put(who, { ...at(CORD + 1.1 + i * .2, [.2, 1.1, -.8][i]!), facing: face(NORTH) }); if (step === 'cord') cast.put('grey-driver', { ...HIS, facing: face(NORTH) }); return; }
    if (step === 'door') { cast.put('grey-driver', { ...HIS, facing: face(NORTH) }); return; }
    if (step === 'visitor' || step === 'found') {
      cast.put('lone-visitor', { ...HERS, facing: face(step === 'found' ? SOUTH : NORTH) }).bears = 'before'; cast.put('grey-driver', { ...(step === 'found' ? at(28.6, -.5) : WALL), facing: face(NORTH) }); cast.put('guide-ting', { ...at(23.4, -1.9), facing: face(SOUTH + 30) });
      shows(it.match, at(26.45, .1, 1.18)); shows(it.photo, at(26.42, -.04, 1.1)); return;
    }
    if (!over) return;
    if (stays) { cast.put('lone-visitor', { ...at(24, -1.2), facing: face(ROCK) }); shows(it.pot, at(24.5, -1.5)); cast.put('guide-ting', { ...at(7, -1.35), facing: face(OUT) }); } else { cast.put('grey-driver', { ...HIS, facing: face(NORTH) }); cast.put('guide-ting', { ...at(CORD + .8, .2), facing: face(NORTH) }); for (const [i, who] of GUESTS.entries()) cast.put(who, { ...at(CORD - 1.4, i * 1.1 - .3), facing: face(SOUTH) }); }
  },
  /** at once: what she leaves behind. And whenever he comes by later: how it goes on */
  after(t, fresh) {
    const { cast, o } = t, stays = o.visit.quests.chose(ID, 'visitor') === 'behind', it = things.get(t)!; let time = 0, off = false; if (!fresh) { t.scene('week-later'); return { tick() { if (o.near(stays ? at(24, -1.2) : HIS, 5)) t.cue('passing-by'); }, offers: () => [] }; } if (stays) return {};
    it.cord.visible = false; cast.hide('guide-ting', ...GUESTS); cast.put('lone-visitor', { ...HERS, facing: NORTH * RAD }); cast.put('grey-driver', { ...WALL, facing: NORTH * RAD }); shows(it.photo, at(26.6, .1, .01)); t.scene('coat');
    return { tick(dt) { time += dt; if (time > 1.4 && !off) { off = true; /* (past the crates at the foot, not through them) */ const p = at(2, -.3); cast.get('lone-visitor').goes(p.x, p.z, NORTH * RAD, 1); const g = at(27, -.1); cast.get('grey-driver').goes(g.x, g.z, NORTH * RAD, .8); } if (off && time > 5 && !cast.get('grey-driver').walking) { it.photo.visible = false; t.cue('picks-it-up'); } if (off && !cast.get('lone-visitor').walking) cast.hide('lone-visitor'); }, offers: () => [] };
  },
  end(t) { things.get(t)?.hunt?.stop(); },
};
