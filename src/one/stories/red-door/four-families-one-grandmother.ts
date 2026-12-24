// Four Families, One Grandmother. Rooms go by headcount, four families have one grandmother between them, and an inspector is going round. He takes the
// stairs with his case; she goes over the roofs on Ren Tao's back and is somebody's grandmother four times. Then there is one form, or four. The yard on the
// roof, its homes and the way over them are the district's (roof-homes.ts); what is here is who stands there, and what they leave on the tables. Nobody fights.
import type * as THREE from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import { markOn, onRoof, ROOF, ROOF_SPOTS, RUN } from '../../../districts/red-door/roof-homes';
import type { Outfit, RGB } from '../../../hero/garments';
import type { Shape } from '../../../look/parts/shape';
import { can, CHINA, dyed, INOX, plain, WOOD } from '../../../look/things/make';
import type { Show } from '../../../side/game';
import { Carries } from '../../../zone/stories/carries';
import type { Spot } from '../../../zone/stories/cast';
import { Side } from '../../../zone/stories/side';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { stool } from '../../../zone/stories/things';

const ID = 'four-families-one-grandmother', SHE = 'mrs-kwong', HE = 'inspector-hong', MOTHER = 'mother-of-five', WIDOWER = 'widower', BOY = 'widowers-boy', ALL = [SHE, HE, MOTHER, WIDOWER, BOY] as const, KILOS = 38, YAW = ROOF.turn * Math.PI / 180;
/** a place on the roof, x to the north and z to the lane as there; and somebody on it who looks at another */
const on = (x: number, z: number, up = .03): Vec => { const [a, b, c] = onRoof(x, z, up); return { x: a, y: b, z: c }; };
const spot = (x: number, z: number, tx: number, tz: number, up = .03, sits?: number): Spot => { const { at, facing } = markOn(x, z, tx, tz, up); return { ...at, facing, ...(sits !== undefined && { sits }) }; };

// ---------------------------------------------------------------- who
const SHOE: RGB = [.02, .017, .015], INK: RGB = [.028, .03, .036], BLACK: RGB = [.014, .012, .012];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], legs: RGB = INK): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * .6) as RGB, hem, flare: .05, sleeve, sash: null, belt: null }, trousers: legs, boots: { col: SHOE, top: 1.1, sole: .012 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null });

// ---------------------------------------------------------------- the race: she by the roofs, he by the doors
/** the rules put him back where he fell from below 3 m, so their floor lies under the yard's: half a man's height over it he is down */
const DROP = 1.5, FLATS = [1, 3, 5, 7] as const, CUES = ['first-flat', 'second-flat', 'third-flat'] as const, RIVAL = [9, 19, 29, 38] as const;
/** the inspector's way to each door, in the yard */
const LEGS: readonly (readonly (readonly [number, number])[])[] = [
  [[9.6, 1.6], [5.4, 1.35]], [[-1, .6], [-4.4, 1.2]], [[-2.6, .2], [-.1, -1.2], [-.1, -2.78], [-3.5, -2.78]], [[-.1, -2.78], [.2, -1.5], [5.2, -1.7]],
];
/** where she is somebody's grandmother, before the door, and he on the other side of it */
const KNOCKS: readonly Spot[] = [spot(5.1, 2.75, 5.3, 1.35), spot(-4.4, 2.95, -4.4, 1.2, 1.5), spot(-4.9, -2.8, -3.5, -2.78, 2.96)];
const WAITS = spot(4.4, 2.1, 5, .6), COMES = spot(15.4, 3, 8, 1.4);
const long = (n: number): number => { const from = n ? LEGS[n - 1]!.at(-1)! : [15.4, 3] as const; return LEGS[n]!.reduce((all, p, i) => { const a = i ? LEGS[n]![i - 1]! : from; return all + Math.hypot(p[0] - a[0], p[1] - a[1]); }, 0); };

interface Things { side: Side; back: Carries; /** at which door she is just now */ in: number | null; /** the legs he has begun, and the corners before him */ leg: number; way: (readonly [number, number])[]; next?: readonly [number, number]; pace: number; /** it has just ended here: they still stand as they stood */ was: string | null; forms: THREE.Group; coat: THREE.Group; seat: THREE.Group; feast: THREE.Group; shut: THREE.Group; brushes: THREE.Group; solid: ReturnType<Tools['o']['fight']['phys']['addStatic']> | null }
const things = new WeakMap<Tools, Things>();

/** he walks from door to door as fast as the rules' other one does; and when she has been quicker he hurries the rest */
function strolls(t: Tools, show: Show): void {
  const it = things.get(t)!, { mark } = show, p = show.men.find((m) => m.id === HE)?.at; if (!mark || !p || !t.cast.has(HE)) return; const s = t.cast.get(HE), { game } = it.side;
  const n = FLATS.findIndex((i) => Math.hypot(RUN[i]![0] - mark.x, RUN[i]![1] - mark.z) < .1); if (n < 0 || game.over) return;
  if (n < it.leg) { it.leg = -1; it.way = []; t.cast.put(HE, COMES); }
  const a = n ? RUN[FLATS[n - 1]!]! : [RUN[0]![0], RUN[0]![1] + 4], b = RUN[FLATS[n]!]!, all = Math.hypot(b[0]! - a[0]!, b[1] - a[1]!), gone = Math.hypot(p.x - 3 - a[0]!, p.z - a[1]!) / all;
  // (while she is at a door he comes to that one, in haste, and stays: he goes on when she does)
  if (it.leg < n && (it.in === null ? n === 0 || gone > .01 : it.leg < it.in)) { it.leg += 1; it.way.push(...LEGS[it.leg]!); }
  const pace = n > it.leg || it.in !== null ? 3.4 : Math.min(3.4, long(n) / ((RIVAL[n]! - (n ? RIVAL[n - 1]! : 0)) * .94)); if (s.walking && pace === it.pace) return;
  if (!s.walking && !it.way.length) return; if (!s.walking || pace !== it.pace) { it.pace = pace; if (!s.walking) it.next = it.way.shift()!; const to = on(...it.next!), her = it.in === null ? to : t.cast.get(SHE).pos; s.goes(to.x, to.z, it.in === null ? s.facing : Math.atan2(her.x - to.x, her.z - to.z), pace); }
}

/** at the second door he looks down at her slippers and then away, at the window: from there on he knows. (Her door is 1.5 m up; and a look goes to somebody's eyes, 1.5 m over what is given) */
const SLIPPERS = on(-4.4, 2.95, .1), WINDOW = on(-2.4, 3.6, 1.6), SEES = 1.5;
function race(t: Tools): Act {
  const it = things.get(t)!, { o, cast } = t, act = it.side.act(), hong = cast.get(HE), eyes = hong.looks; let begun = false, there = 0;
  hong.looks = () => (it.in === 1 && !hong.walking ? there < SEES ? SLIPPERS : WINDOW : eyes?.() ?? null); it.in = null; it.leg = -1; it.way = []; it.pace = 0;
  const waits = (): void => { it.back.off(); cast.put(SHE, WAITS); begun = false; };
  return {
    ...act,
    tick(dt) {
      if (o.game.hero.dead && it.back.who) { waits(); return; }
      if (!it.back.who && it.in === null) { if (o.calm && o.near(cast.get(SHE).pos, 3) && o.game.hero.grounded) it.back.up(SHE, KILOS); return; }
      there = it.in === 1 && !hong.walking ? there + dt : 0; act.tick?.(dt); const { game } = it.side; begun ||= o.near(it.side.start, 2);
      // (while he gets his breath she is down at the door; then she is on his back again, and nobody asks how)
      if (it.in !== null && !game.pinned && it.back.up(SHE, KILOS, true)) it.in = null;
    },
    draw(dt) { act.draw?.(dt); it.back.draw(dt); },
    to: () => { if (!it.back.who && it.in === null) return cast.get(SHE).pos; const m = act.to?.() ?? null; return m && begun && o.near(m, 30) && !it.side.game.over ? { ...m, sees: true } : m; },
    end() { act.end?.(); it.back.off(); it.in = null; hong.looks = eyes; },
  };
}

// ---------------------------------------------------------------- who stands where, and what lies there
const chosen = (t: Tools): string | null => t.o.visit.quests.chose(ID, 'forms');
/** the long table in the yard, on a week when all four forms were signed */
const LONG = { x: .9, z: .1, hx: 1.6, hz: .42, high: .74 } as const, SEATS: readonly (readonly [number, number])[] = [[-1.05, .1], [0, .85], [1.1, .85], [1.7, -.65], [.4, -.65], [2.85, .1]];
/** the widower's table, the two chairs at it, and how high both are */
const TABLE = { x: 5.5, z: -4.6, top: .86 } as const, CHAIR = .47;
function sets(t: Tools, step: string | null): void {
  const it = things.get(t)!, { cast, o } = t, { quests } = o.visit, over = quests.done(ID), gone = quests.late(ID) || quests.done('m18') || (!over && step === null && !quests.open(t.quest)), put = (who: string, at: Spot): void => { cast.put(who, at); };
  if (step === null && over && it.was === 'forms') return; it.was = step; cast.get(BOY).bears = null;
  /* (the long table is solid: it makes room for missions 4 and 5 as she does) */ const later = step === null && over && !gone && !quests.rests(t.quest), one = later && chosen(t) === 'one', four = later && chosen(t) === 'four';
  it.forms.visible = step === 'forms'; it.coat.visible = it.seat.visible = it.shut.visible = one; it.feast.visible = it.brushes.visible = four;
  const { phys } = o.fight; if (four && !it.solid) it.solid = phys.addStatic([{ ...on(LONG.x, LONG.z, LONG.high / 2), hx: LONG.hx, hy: LONG.high / 2, hz: LONG.hz, rot: { x: 0, y: Math.sin(YAW / 2), z: 0, w: Math.cos(YAW / 2) } }]); else if (!four && it.solid) { phys.world.removeRigidBody(it.solid); it.solid = null; }
  if (gone) { cast.hide(...ALL); return; }
  if (four) {
    const sits = (who: string, i: number): void => { const [x, z] = SEATS[i]!; put(who, spot(x, z, i === 0 || i === 5 ? LONG.x : x, LONG.z, .03, .42)); }; sits(SHE, 0); sits(BOY, 1); sits(MOTHER, 4); sits(WIDOWER, 2); put(HE, spot(3.7, -1.75, 1.8, 0)); return;
  }
  if (one) { cast.hide(HE, MOTHER); put(SHE, spot(5.15, -6.1, 5.2, -3, .03, .42)); put(BOY, spot(4.35, -5.75, 5.1, -5.9)); put(WIDOWER, spot(6.75, -5.35, 6.9, -6.4)); return; }
  if (step === 'fourth' || step === 'forms') {
    put(SHE, spot(4.55, -4.45, 5.6, -3.9, .03, CHAIR)); put(BOY, spot(4.45, -3.75, 4.55, -4.5)); /* (his cuffs, held out to her) */ cast.get(BOY).bears = 'load'; put(HE, spot(5.75, -3.55, 4.75, -4.5)); put(WIDOWER, spot(6.85, -5.2, 5, -4.2)); put(MOTHER, spot(4.4, -2.2, 5.2, -4.2)); return;
  }
  put(MOTHER, spot(5.7, 2.45, 5.2, .6)); put(SHE, WAITS); put(WIDOWER, spot(6.75, -5.35, 6.9, -6.4)); put(BOY, spot(4.6, -3.5, 5, -1.5)); if (step === 'race') put(HE, COMES); else cast.hide(HE);
}

/** up by the stair in the passage beside the theatre: the mark stays at its door until he is through it */
const DOOR = ROOF_SPOTS['roof-door'].at, UP = [DOOR, { ...DOOR, y: DOOR.y + 2.2 }, on(12, 2.2)] as const, YARD = on(9, 1.5), AT_TABLE = spot(6.7, -3.3, 5.1, -4.3);
const PAPER = plain([.72, .69, .6]), LINE = plain([.12, .13, .2]), LEATHER = dyed([.13, .06, .03], { grime: .4 }), BRASS = plain([.5, .33, .1], { metal: 1 }), CLOTH = dyed([.5, .46, .36], { grime: .3 });
const caseOf = (open: boolean) => (s: Shape): void => {
  s.box([-.25, 0, -.09], [.25, .32, .09], LEATHER, { bevel: .02 }); for (const x of [-.14, .14]) s.box([x - .02, .2, .085], [x + .02, .27, .1], BRASS); if (!open) { s.tube([[-.07, .32, 0], [-.06, .38, 0], [.06, .38, 0], [.07, .32, 0]], .012, LEATHER, 6); return; }
  s.box([-.25, .3, -.13], [.25, .6, -.095], LEATHER, { bevel: .012 }); for (let i = 0; i < 9; i++) { const x = -.2 + i * .05, big = i % 2; s.tube([[x, .28, (i % 3 - 1) * .03], [x + .008, .4 + big * .05, (i % 3 - 1) * .045]], .008, WOOD, 6, true); s.box([x - .016, .4 + big * .05, (i % 3 - 1) * .045 - .012], [x + .02, .47 + big * .06, (i % 3 - 1) * .045 + .012], dyed([.32, .25, .16])); }
};

export const story: Story = {
  quest: ID, giver: MOTHER, inside: true,
  roles: {
    [MOTHER]: { seed: 9611, params: { sex: 1, age: 36, height: 1.58, build: .1, muscle: 0, skin: .42, headScale: 1.03, face: { fat: .1, cheek: .2, brow: -.3, jawWidth: -.2, noseLen: -.2 } }, outfit: wears([.2, .1, .05], .62, 1.4, { col: BLACK, style: 'bun' }) },
    [SHE]: { seed: 9643, params: { sex: 1, age: 78, height: 1.46, build: -.35, muscle: -.4, skin: .43, headScale: 1.06, face: { fat: -.2, cheek: .1, jawWidth: -.3, chin: -.2, brow: -.3, noseLen: .1 } }, outfit: wears([.06, .1, .12], .58, 1.7, { col: [.42, .41, .4], style: 'bun' }) },
    [HE]: { seed: 9676, params: { sex: 0, age: 52, height: 1.72, build: -.1, muscle: -.2, skin: .42, headScale: 1.03, face: { fat: 0, jawWidth: -.1, brow: .1, cheek: -.1, noseLen: .25 } }, outfit: wears([.05, .055, .065], .5, 1.9, { col: [.09, .085, .08], style: 'short', cut: 'parted' }) },
    [WIDOWER]: { seed: 9702, params: { sex: 0, age: 38, height: 1.7, build: -.25, muscle: .1, skin: .44, headScale: 1.03, face: { fat: -.2, jawWidth: .1, brow: .1, cheek: -.2 } }, outfit: wears([.11, .12, .1], .5, 1.3, { col: BLACK, style: 'short' }) },
    [BOY]: { seed: 9731, params: { sex: 0, age: 6, height: 1.13, build: -.5, muscle: -.5, skin: .4, legRatio: -.4, headScale: 1.2, face: { jawWidth: -.7, chin: -.6, cheek: .5, brow: -.8, browTilt: .2, fat: .8, eyeSize: .9, noseLen: -.7, noseWidth: -.2 } }, outfit: wears([.05, .11, .2], .6, 2, { col: BLACK, style: 'short' }) },
  },
  places: { 'four-flats': on(5.3, 2.6), 'widowers-table': on(TABLE.x, TABLE.z) },
  stands: { [`${ID}/landing`]: markOn(5, .75, 5.1, 2.3), [`${ID}/fourth-flat`]: { at: on(6.7, -3.3, .05), facing: AT_TABLE.facing }, [`${ID}/forms`]: { at: on(6.7, -3.3, .05), facing: AT_TABLE.facing } },
  acts: { race }, ways: { giver: [...UP, YARD], landing: [...UP, YARD], race: [...UP, on(15.75, 4.6), on(15.75, 6, .95)], fourth: [...UP, YARD, on(5.8, -1.5)], forms: [...UP, YARD, on(5.8, -1.5)] },
  async begin(t) {
    const { props } = t, add = (draw: (s: Shape) => void, x: number, z: number, up = .03, turn = 0): THREE.Group => props.add(draw, on(x, z, up), YAW + turn);
    const it: Omit<Things, 'side'> = {
      back: new Carries(t), in: null, leg: -1, way: [], pace: 0, was: null, solid: null,
      // four forms in a row, each with its lines and a place for a name
      forms: add((s) => { for (let i = 0; i < 4; i++) { const x = -.32 + i * .19, z = .05 + (i % 2) * .012; s.box([x, 0, z], [x + .15, .003, z + .21], PAPER); for (let k = 0; k < 5; k++) s.box([x + .015, .003, z + .025 + k * .03], [x + (k ? .135 : .08), .0036, z + .029 + k * .03], LINE); s.box([x + .07, .003, z + .19], [x + .135, .0036, z + .193], LINE); } }, TABLE.x, TABLE.z, TABLE.top),
      seat: add((s) => stool(s), 5.15, -6.1), coat: add((s) => { s.box([-.2, .5, .08], [.2, .56, .42], CLOTH, { bevel: .025 }); s.box([-.17, .3, .39], [.15, .54, .43], CLOTH, { bevel: .015 }); for (const y of [.36, .45]) s.box([-.01, y, .43], [.012, y + .022, .437], BRASS); }, 5.15, -6.1),
      feast: add((s) => {
        const { hx, hz, high } = LONG; s.box([-hx, high - .04, -hz], [hx, high, hz], WOOD, { bevel: .01 }); for (const x of [-hx + .15, hx - .15]) for (const z of [-hz + .08, hz - .08]) s.box([x - .03, 0, z - .03], [x + .03, high - .04, z + .03], WOOD, { bevel: .004 });
        for (const [i, x] of [-1.05, -.35, .35, 1.05].entries()) { can(s, [x, high, 0], .13 + (i % 2) * .02, .13, i % 2 ? INOX : dyed([.2, .06, .03]), 16); can(s, [x, high + .122, 0], .118, .004, dyed([[.5, .3, .1], [.42, .4, .3], [.5, .14, .06], [.2, .3, .1]][i] as unknown as RGB), 14); }
        for (const [x, z] of SEATS) { const a = Math.max(-hx + .2, Math.min(hx - .2, x - LONG.x)), b = Math.max(-hz + .13, Math.min(hz - .13, z - LONG.z)); can(s, [a, high, b], .058, .055, CHINA, 12); s.tube([[a + .08, high + .006, b - .1], [a + .09, high + .006, b + .12]], .004, WOOD, 4); }
        for (const [x, z] of SEATS) s.at([x - LONG.x, 0, z - LONG.z], 0, () => stool(s));
      }, LONG.x, LONG.z),
      shut: add(caseOf(false), 4.05, -2.3, .03, 0), brushes: add(caseOf(true), 4.25, -1.75, .03, 0),
    };
    const side = await Side.make(t, {
      game: 'four-flats-race', at: { x: ROOF.at[0], y: ROOF.at[1] - DROP, z: ROOF.at[2] }, turn: YAW, near: 1.5, without: [SHE, HE],
      data: { roofs: RUN.map(([x, z, hx, hz, high]) => [x, z, hx, hz, high + DROP]), flats: FLATS.map((roof, i) => ({ roof, ...(CUES[i] && { cue: CUES[i] }) })), rival: RIVAL },
      cue(name) { const n = CUES.findIndex((c) => c === name), it = things.get(t); if (n < 0 || !it) return; it.back.off(); it.in = n; t.cast.put(SHE, KNOCKS[n]!); },
      shows(show) { strolls(t, show); },
    });
    things.set(t, { ...it, side });
  },
  sets,
  after(t, fresh) {
    const sign = chosen(t) === 'four' ? ['signs-four', 'he-signs-four-times'] as const : ['signs-one', 'he-signs'] as const; let said = t.o.visit.quests.done('m18'), first = fresh;
    return {
      tick() {
        if (first) { first = false; said = true; t.scene(sign[0]); t.cue(sign[1]); return; }
        if (said || !t.cast.has(SHE) || !t.o.near(t.cast.get(SHE).pos, 6.5)) return; said = true; t.scene('week-later'); t.cue('passing-by');
      }, to: () => null,
    };
  },
  end(t) { const it = things.get(t); if (!it) return; it.back.off(); it.side.stop(); if (it.solid) { t.o.fight.phys.world.removeRigidBody(it.solid); it.solid = null; } things.delete(t); },
};
