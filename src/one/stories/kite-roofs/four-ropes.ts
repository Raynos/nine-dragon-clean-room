// Four Ropes. Three riggers have fallen from the tower since spring, each with his rope cut, and tonight it is Wing's turn. His wife asks at the rope store; he
// sits at the top with a knife and four matches. Either he comes down, and three families are on the stair by morning; or he cuts it, and somebody stands
// underneath and holds out an arm. The boards and the ropes are the district's (riggers.ts); what is here is what hangs and lies on them. Nobody fights.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import { BALCONY, BOARDS, DOWNSTAIRS, RINGS, ROUND } from '../../../districts/kite-roofs/riggers';
import { STREET } from '../../../districts/kite-roofs/where';
import type { Outfit, RGB } from '../../../hero/garments';
import type { HeroState } from '../../../hero/state';
import type { Shape, V3 } from '../../../look/parts/shape';
import { ROOMS } from '../../../look/parts/panes';
import { BARE, BLACK, can, dyed, INOX, plain, turned, WOOD } from '../../../look/things/make';
import { shot } from '../../standing';
import { Side } from '../../../zone/stories/side';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import type { Corner } from '../../../zone/stories/way';

const PI = Math.PI, ID = 'four-ropes', WING = 'wing', WIFE = 'wings-wife', WIDOW = 'riggers-widow', BOY = 'wings-boy', THIRD = 'third-wife', EAST = PI / 2, WEST = -PI / 2, NORTH = PI, SOUTH = 0;
const [STORE, ONE, TWO, THREE_, FOUR] = BOARDS, WALL = STORE.x0, MID = (ONE.x0 + ONE.x1) / 2, at = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** he sits over the edge of the highest board, and what lies beside him */ const LEDGE = at(MID, FOUR.y, -185.5), SITS = { x: FOUR.x1 - .2, y: FOUR.y - .46, z: -186.4, facing: EAST, sits: .46 } as const;
/** the flat two floors under it, with a balcony: whose window lights that night, and who lives there afterwards */ const FLAT = { x: 163.3, y: DOWNSTAIRS.y, z: -193.2 } as const;

// ---------------------------------------------------------------- who
const HAIR: RGB = [.016, .013, .013], INK: RGB = [.028, .03, .036], SHOE: RGB = [.03, .024, .018];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * .6) as RGB, hem, flare: .05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.1, sole: .012 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const ROLES: Story['roles'] = {
  [WING]: { seed: 9811, params: { sex: 0, age: 33, height: 1.71, build: -.25, muscle: .55, skin: .49, face: { cheek: .5, jawWidth: .1, brow: -.1, browTilt: .3, fat: -.4, eyeSize: .2 } }, outfit: wears([.2, .13, .07], .82, 1.2, { col: HAIR, style: 'short' }, { wraps: [.3, .27, .2] }) },
  [WIFE]: { seed: 9824, params: { sex: 1, age: 31, height: 1.59, build: -.15, muscle: -.1, skin: .42, headScale: 1.03, face: { fat: .15, cheek: .3, jawWidth: -.4, brow: -.4, eyeSize: .35 } }, outfit: wears([.09, .2, .22], .6, 1.5, { col: HAIR, style: 'bun' }) },
  [WIDOW]: { seed: 9837, params: { sex: 1, age: 41, height: 1.62, build: 0, muscle: .15, skin: .46, headScale: 1.02, face: { cheek: .5, jawWidth: .1, brow: .1, fat: -.3, noseLen: .1 } }, outfit: wears([.4, .37, .31], .58, 1.6, { col: [.05, .045, .045], style: 'bun' }) },
  [THIRD]: { seed: 9848, params: { sex: 1, age: 36, height: 1.55, build: .3, muscle: .05, skin: .4, headScale: 1.03, face: { fat: .5, jawWidth: -.1, brow: -.3, lips: .2 } }, outfit: wears([.24, .08, .09], .62, 1.4, { col: HAIR, style: 'short' }) },
  [BOY]: { seed: 9859, params: { sex: 0, age: 6, height: 1.13, build: -.5, muscle: -.5, skin: .43, legRatio: -.4, headScale: 1.2, face: { jawWidth: -.7, chin: -.6, cheek: .5, brow: -.8, fat: .7, eyeSize: .8, noseLen: -.6 } }, outfit: wears([.42, .3, .1], .6, 1.8, { col: HAIR, style: 'short' }) },
};

// ---------------------------------------------------------------- what hangs and lies there
const HEMP = plain([.52, .42, .26], { grime: .4 }), NEW = plain([.78, .68, .46], { grime: .1 }), PAINTED = plain([.5, .1, .06], { wet: .5 });
const STEEL = plain([.5, .52, .54], { metal: 1, wet: .7 });
/** a coil of rope on a peg: rings that lie on each other, the lowest hang longer */
function coil(s: Shape, x: number, y: number, paint = HEMP): void {
  s.tube([[x, y, 0], [x, y + .03, .2]], .022, WOOD, 7, true); for (let k = 0; k < 6; k++) { const z = .05 + k * .024, w = .13 + (k % 2) * .012, high = .3 + (k % 3) * .035; s.tube(Array.from({ length: 15 }, (_, i): V3 => { const a = i / 14 * PI * 2; return [x + Math.sin(a) * w, y - high + Math.cos(a) * high, z]; }), .013, paint, 5); }
}
/** the wall of the store: boards, a little roof, five pegs, and under some of them a tag with a name nobody can read any more from here */
function store(s: Shape): void {
  for (let i = 0; i < 7; i++) s.box([-1.05 + i * .3, .12, -.03], [-.762 + i * .3, 2.02 + (i % 3) * .02, .02], BARE, { bevel: .008 }); s.box([-1.12, 1.98, -.04], [1.12, 2.06, .5], WOOD, { bevel: .01 }); for (const x of [-1.02, 1.02]) s.tube([[x, 1.5, .02], [x, 1.98, .44]], .025, WOOD, 6);
  coil(s, -.75, 1.62); coil(s, 0, 1.6); coil(s, .38, 1.63); s.tube([[-.38, 1.62, 0], [-.38, 1.65, .2]], .022, WOOD, 7, true); s.tube([[.76, 1.62, 0], [.76, 1.65, .2]], .022, WOOD, 7, true);
  // a chest of wedges and rings under them
  s.box([-.8, .12, .06], [.1, .5, .46], WOOD, { bevel: .015 }); s.box([-.83, .5, .04], [.13, .55, .48], BARE, { bevel: .01 }); for (let i = 0; i < 3; i++) s.tube([[-.6 + i * .2, .57, .2], [-.52 + i * .2, .57, .27], [-.44 + i * .2, .57, .2], [-.52 + i * .2, .57, .13], [-.6 + i * .2, .57, .2]], .012, STEEL, 5);
}
/** `n` of the tags have a black ribbon over them */
const tags = (n: number) => (s: Shape): void => { [-.75, 0, .38, .76].slice(0, n).forEach((x, i) => { s.box([x - .07, 1.7, .012], [x + .07, 1.88, .03], plain([.72, .66, .52]), { bevel: .004 }); for (let k = 0; k < 3; k++) s.box([x - .03 + (k % 2) * .012, 1.835 - k * .045, .03], [x + .025 + (k % 2) * .01, 1.846 - k * .045, .032], BLACK); s.tube([[x - .085, 1.9 - i * .004, .03], [x + .085, 1.68, .036]], .009, BLACK, 5); }); };
/** two hands of rope that is left on a ring, and its end, cut clean across */
const cut = (s: Shape): void => { s.tube([[0, 0, 0], [.03, -.16, .02], [.02, -.42, .03], [.035, -.6, .025]], .02, HEMP, 7); s.tube([[.035, -.6, .025], [.036, -.612, .025]], .021, plain([.86, .78, .58]), 7, true); s.tube([[-.02, .02, -.03], [.05, .0, .01], [.02, -.05, .04], [-.03, -.02, 0]], .02, HEMP, 6); };
/** the knife, and a flat tin with four matches in it, one of them short */
function matches(s: Shape): void {
  s.box([-.02, .012, -.11], [.02, .03, .02], WOOD, { bevel: .006 }); s.box([-.014, .016, .02], [.014, .024, .2], STEEL, { bevel: .004 });
  s.box([.14, 0, -.06], [.28, .012, .06], INOX); for (const [a, b] of [[.14, .146], [.274, .28]] as const) s.box([a, 0, -.06], [b, .03, .06], INOX); for (const [a, b] of [[-.06, -.054], [.054, .06]] as const) s.box([.14, 0, a], [.28, .03, b], INOX); for (let i = 0; i < 4; i++) { const z = -.036 + i * .024, end = i === 2 ? .195 : .245; s.box([.16, .014, z], [end, .018, z + .005], BARE); s.box([end, .012, z - .001], [end + .008, .02, z + .006], PAINTED); }
}
/** a window with somebody at home: its frame, and the room behind it */
const home = (s: Shape): void => { s.pane({ at: [-.85, .95, .02], wide: 1.7, tall: 1.45, room: ROOMS.living, lit: 1.25 }); for (const x of [-.88, 0, .88]) s.box([x - .03, .9, .02], [x + .03, 2.44, .07], WOOD); for (const y of [.92, 2.42]) s.box([-.92, y - .035, .02], [.92, y + .035, .08], WOOD); };
/** rolled bedding with a rope round it, and kettles */
function bedding(s: Shape): void {
  for (const [x, z, y, c] of [[0, 0, .17, [.34, .1, .08]], [.06, .36, .16, [.12, .2, .3]], [.02, .17, .45, [.44, .36, .2]]] as const) { s.tube([[x - .46, y, z], [x + .46, y, z]], .165, dyed(c), 12, true); for (const e of [-.24, .24]) s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = i / 8 * PI * 2; return [x + e, y + Math.sin(a) * .172, z + Math.cos(a) * .172]; }), .01, HEMP, 5); }
  for (const [x, z] of [[.72, .1], [.95, .34]] as const) { turned(s, [x, 0, z], [[0, 0], [.1, 0], [.12, .06], [.09, .14], [.04, .165], [0, .17]], INOX, 14); s.tube([[x - .09, .13, z], [x - .07, .25, z], [x + .07, .25, z], [x + .09, .13, z]], .008, BLACK, 5); s.tube([[x + .1, .06, z], [x + .17, .13, z]], .013, INOX, 6); }
}
/** what stands on their new balcony: a rubber plant, and a kettle that still shines */
function plant(s: Shape): void {
  turned(s, [0, 0, 0], [[0, 0], [.13, 0], [.17, .26], [.15, .26], [0, .24]], plain([.42, .16, .09], { grime: .3 }), 14); s.tube([[0, .24, 0], [.02, .7, .01], [-.02, 1.15, 0]], .014, WOOD, 6);
  const leaf = plain([.03, .13, .05], { wet: .8 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = .45 + i * .085, c = Math.cos(a), d = Math.sin(a), l = .3 - i * .012, tip: V3 = [c * l, y + .1, d * l], b: V3 = [c * l * .5 - d * .07, y + .09, d * l * .5 + c * .07], e: V3 = [c * l * .5 + d * .07, y + .09, d * l * .5 - c * .07], o: V3 = [0, y, 0]; s.quad(o, b, tip, e, leaf); s.quad(o, e, tip, b, leaf); }
  s.box([.3, 0, -.16], [.62, .4, .16], BARE, { bevel: .01 }); turned(s, [.46, .4, 0], [[0, 0], [.1, 0], [.12, .06], [.09, .14], [.04, .165], [0, .17]], INOX, 14); s.tube([[.37, .53, 0], [.39, .65, 0], [.53, .65, 0], [.55, .53, 0]], .008, BLACK, 5);
}
/** the board they have painted themselves; its words are drawn with a brush */
function sign(): THREE.Object3D {
  const g = new THREE.Group(); if (typeof document === 'undefined') return g; const c = document.createElement('canvas'); c.width = 640; c.height = 170; const q = c.getContext('2d'); if (!q) return g;
  q.fillStyle = '#7c2417'; q.fillRect(0, 0, 640, 170); q.strokeStyle = '#e2b765'; q.lineWidth = 7; q.strokeRect(12, 12, 616, 146); q.fillStyle = '#f1dcae'; q.font = '700 104px "Songti SC", "Noto Serif CJK TC", serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('四人繩索', 320, 90, 560);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, .56), new THREE.MeshStandardNodeMaterial({ map, roughness: .7, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .12 })); m.position.z = .035; g.add(m); return g;
}
const testRope = (s: Shape): void => s.tube([[0, 0, 0], [.35, -2.4, .12], [.72, -5.1, .3]], .02, NEW, 7);

// ---------------------------------------------------------------- the catch, on the dark side
/** The rules have him nine metres over their zero, and Wing coming down on his left. Here he stands on the last board's end, his face to the drop */
const RULES = 9, DARK = ROUND[1], EDGE = DARK.x0, Z = (DARK.z0 + DARK.z1) / 2, ZERO = at(EDGE - .25, DARK.y - RULES, Z - .75), ME = at(EDGE + .22, DARK.y, Z), GRIP = at(EDGE - .24, DARK.y + .66, Z);
/** how far above him Wing is, and whether they have hold of each other */ const fall = new WeakMap<Tools, { above: number; held: boolean }>();
function body(t: Tools): HeroState {
  const { above, held } = fall.get(t)!, near = held || above < 5; return { pos: { ...ME }, facing: WEST, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false, action: null, clip: null, blow: null, lookAt: held ? { ...GRIP } : at(EDGE - .9, DARK.y + Math.min(9, Math.max(1, above + 1.2)), Z), contact: { weight: near ? 1 : .55, right: held ? { ...GRIP } : at(EDGE - .34, DARK.y + 1.25, Z + .05), lean: held ? .5 : .25, bow: held ? .34 : .12, steady: 1 } } as HeroState;
}
const ALONG = new THREE.Vector3(), ACROSS = new THREE.Vector3(1, 0, 0);
/** a rope of one metre along x, laid from a to b */
function lay(g: THREE.Group, a: Vec, b: Vec): void { ALONG.set(b.x - a.x, b.y - a.y, b.z - a.z); const long = Math.max(.01, ALONG.length()); g.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); g.scale.set(long, 1, 1); g.quaternion.setFromUnitVectors(ACROSS, ALONG.divideScalar(long)); g.visible = true; }

interface Things { side: Side; store: THREE.Group; three: THREE.Group; four: THREE.Group; cuts: THREE.Group[]; tin: THREE.Group; home: THREE.Group; bedding: THREE.Group; plant: THREE.Group; board: THREE.Group; line: THREE.Group; mine: THREE.Group; his: THREE.Group }
const things = new WeakMap<Tools, Things>();
function caught(t: Tools): Act {
  const it = things.get(t)!, act = it.side.act(); return { ...act, end() { act.end?.(); it.mine.visible = it.his.visible = false; if (t.cast.made(WING)) t.cast.get(WING).st.contact = undefined; } };
}

// ---------------------------------------------------------------- who stands where
const chose = (t: Tools): string | null => t.o.visit.quests.chose(ID, 'wing'), ended = (t: Tools): boolean => t.o.visit.quests.done('m20');
const stand = (t: Tools, who: string, p: Vec, facing: number, sits?: number): ReturnType<Tools['cast']['put']> => t.cast.put(who, { ...p, facing, ...(sits !== undefined && { sits }) });
const all = [WING, WIFE, WIDOW, THIRD, BOY] as const;
/** three women with kettles and bedding at the foot of the tower, and the boy on top of it */
function foot(t: Tools): void {
  stand(t, WIFE, at(165.7, STREET, -176.9), -2.2).bears = 'folded'; stand(t, WIDOW, at(164.9, STREET, -178.1), .9).bears = 'before'; stand(t, THIRD, at(166.2, STREET, -178.2), -.9); stand(t, BOY, at(165.05, STREET, -180.05), .5, .6);
}
function sets(t: Tools, step: string | null): void {
  const it = things.get(t)!, { cast, o } = t, { quests } = o.visit, late = quests.late(ID), over = quests.done(ID), down = over && chose(t) === 'down', fell = over && chose(t) === 'fall', open = quests.open(t.quest) || quests.on(ID); cast.hide(...all); for (const who of all) if (cast.made(who)) { const s = cast.get(who); s.bears = null; s.st.contact = undefined; }
  it.store.visible = true; it.four.visible = late || fell; it.three.visible = !it.four.visible; for (const g of it.cuts) g.visible = !down; it.tin.visible = step === 'climb' || step === 'wing'; it.home.visible = step === 'wing' || step === 'catch' || fell; it.bedding.visible = down && !ended(t); it.board.visible = it.line.visible = down && ended(t); it.plant.visible = fell; it.mine.visible = it.his.visible = false;
  if (late) return;
  if (!over) { if (!open) return; if (step !== 'catch') { stand(t, WIFE, at(164.6, STREET, -176.95), EAST + .15).bears = 'folded'; const w = stand(t, WING, SITS, EAST, SITS.sits); w.looks = () => (step === 'wing' && cast.far(WING) < 5 ? o.game.hero.pos : null); } return; }
  if (down && !ended(t)) { foot(t); return; }
  if (down) { const w = stand(t, WIDOW, at(164.55, STREET, -178.55), WEST - .3); w.st.contact = { weight: 1, left: at(164.12, STREET + 1.05, -178.6), right: at(164.07, STREET + 1.22, -178.64), bow: -.26, steady: 1 }; stand(t, WIFE, at(165.8, STREET, -177.1), WEST).bears = 'before'; return; }
  const y = FLAT.y; if (ended(t)) { stand(t, WING, at(163.25, THREE_.y, -190.1), NORTH).bears = 'before'; stand(t, BOY, at(163.3, y, -191.55), SOUTH); return; }
  stand(t, WIFE, at(FLAT.x - .1, y, FLAT.z - .4), SOUTH + .5).bears = 'folded'; stand(t, BOY, at(FLAT.x + .55, y, -192), EAST - .4);
}
/** By the words of the play: told, he goes with him to the foot of the tower; caught, he is beside him until he goes. And a week later, and after the ending */
function after(t: Tools, fresh: boolean): Act {
  const { cast, o } = t, down = chose(t) === 'down', hero = o.game.hero, foot = at(165.2, STREET, -178), door = at(163.3, FLAT.y, -191); let said = false, up = fresh;
  if (fresh) { if (down) stand(t, WING, at(MID + .4, FOUR.y, -186.6), SOUTH); else stand(t, WING, at(EDGE + 1.25, DARK.y, Z), WEST + .4).looks = () => hero.pos; }
  const says = (scene: string, cue: string, sign?: string): void => { said = true; if (sign) o.mmo.note({ type: 'say', text: sign }); t.scene(scene); t.cue(cue); };
  // (a week later he is on the wall, low down, and three of them look up at his knots)
  const works = down && !fresh && !ended(t); if (works) { cast.hide(BOY); things.get(t)!.bedding.visible = false; stand(t, WIFE, at(164.5, STREET, -177.5), PI + .5).bears = 'hip'; stand(t, WIDOW, at(165.2, STREET, -178.5), PI + .9).bears = 'folded'; stand(t, THIRD, at(163.4, STREET, -177.3), PI); const w = stand(t, WING, at(MID, STREET + 1.7, ONE.z1 + .3), NORTH); w.st.mode = 'climb'; for (const who of [WIFE, WIDOW, THIRD]) cast.get(who).looks = () => cast.get(WING).pos; }
  return {
    tick() {
      if (works) cast.get(WING).pos.y = STREET + 1.7;
      if (up && hero.pos.y < FOUR.y - 6) { up = false; if (down) stand(t, WING, at(164.1, STREET, -177.2), EAST - .3); else cast.hide(WING); }
      if (said) return;
      if (down) { if (o.near(foot, 5) && !up) { if (fresh) says('told', 'foot-of-the-tower'); else if (ended(t)) says('after-the-ending', 'tests-the-line', 'Four Ropes'); else says('week-later', 'passing-by'); } }
      else if (!fresh && o.near(door, 4.5)) { if (ended(t)) says('after-the-ending', 'the-door-opens'); else says('week-later', 'passing-by'); }
    },
    offers: () => [], to: () => null,
  };
}

// ---------------------------------------------------------------- the ways
const on = (y: number, z: number, x = MID): Vec => at(x, y, z), UP: readonly Corner[] = [on(STREET, -177.2, 166), on(STREET, -179.1), on(ONE.y, -180.4), on(ONE.y, -184.9), on(TWO.y, -183.6), on(TWO.y, -179.7), on(THREE_.y, -181), on(FOUR.y, -183.6), LEDGE];
const DARKWARD: readonly Corner[] = [LEDGE, on(BALCONY.y, -194.4, 163.5), on(DARK.y, -198.5, 163.7), on(DARK.y, Z, EDGE + 1)];
export const story: Story = {
  untried: true, quest: ID, giver: WIFE, roles: ROLES,
  places: { 'rope-store': on(STREET, -177.6, 165), 'riggers-ledge': LEDGE, 'ninth-floor-window': FLAT },
  stands: { [`${ID}/store`]: { at: at(166, STREET, -177), facing: WEST }, [`${ID}/ledge`]: { at: at(MID, FOUR.y, -185.3), facing: Math.atan2(SITS.x - MID, SITS.z + 185.3) } },
  acts: { catch: caught }, ways: { climb: UP, wing: UP, catch: DARKWARD },
  async begin(t) {
    const { props } = t, thin = (paint: typeof HEMP) => props.add((s) => s.tube([[-.5, 0, 0], [.5, 0, 0]], .02, paint, 7)), wall = (y: number, z: number): Vec => at(WALL + .12, y, z);
    fall.set(t, { above: 14, held: false }); const it = {
      store: props.add(store, wall(STREET, -177.35), EAST), three: props.add(tags(3), wall(STREET, -177.35), EAST), four: props.add(tags(4), wall(STREET, -177.35), EAST), cuts: RINGS.map((r) => props.add(cut, at(r.x + .06, r.y - .18, r.z), EAST)),
      tin: props.add(matches, at(FOUR.x1 - .42, FOUR.y, -185.85), .3), home: props.add(home, at(162.66, FLAT.y, -193.6), EAST), bedding: props.add(bedding, at(165.05, STREET, -180.3), .12), plant: props.add(plant, at(163, FLAT.y, -194.9), .5), line: props.add(testRope, at(163.38, STREET + 6.25, -178.95)),
      board: props.add((s) => s.box([-1.08, -.31, -.03], [1.08, .31, .03], WOOD, { bevel: .012 }), at(WALL + .5, STREET + 2.62, -177.35), EAST), mine: thin(HEMP), his: thin(HEMP),
    }; it.board.add(sign());
    const side = await Side.make(t, {
      game: 'one-long-catch', at: ZERO, turn: PI, press: 'Hold out an arm', pins: { lens: () => shot(at(EDGE + 1.9, DARK.y + 2.15, Z - 2.5), at(EDGE - .35, DARK.y + 1.15, Z), 50, t.o.game.camera.aspect), body: () => body(t) },
      shows(show) {
        const m = show.men[0]; if (!m || !t.cast.made(WING)) return; const now = fall.get(t)!, w = t.cast.get(WING), hangs = m.stance === 'climb', { x, y, z } = w.pos; now.above = m.at.y - RULES; now.held = !hangs && now.above < -1.3 && Math.abs(m.at.x - .15) < .01; w.facing = EAST;
        // (his arms: up on the rope, then out for whatever comes)
        w.st.contact = now.held ? { weight: 1, left: at(GRIP.x - .02, GRIP.y - .04, GRIP.z - .05), right: at(GRIP.x - .04, GRIP.y + .02, GRIP.z + .04) } : { weight: 1, left: at(x + .1, y + 1.95, z - .1), right: at(x + (hangs ? .1 : .35), y + (hangs ? 2.05 : 1.8), z + .08) };
        lay(it.mine, at(EDGE + .3, DARK.y + 1.02, Z + .16), at(EDGE + .75, DARK.y + 4.4, DARK.z1 + .35)); const hand = at(x + .05, y + (now.held ? 1.1 : 2), z); lay(it.his, hand, hangs ? at(x + .05, y + 13, z + .1) : at(x + .25, y + (now.held ? -.9 : 4.2), z + .12));
      },
    });
    things.set(t, { ...it, side });
  },
  sets, after,
  end(t) { things.get(t)?.side.stop(); },
};
