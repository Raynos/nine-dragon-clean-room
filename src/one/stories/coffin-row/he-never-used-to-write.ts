// He Never Used to Write. Everybody's family sends home the same printed card, and Mrs Ko gets letters. Who writes them? He runs after the postman for one
// round: along the upper road, down the stair in the rock, back along the lower one, four rows of letterboxes. Nobody fights. Then he says whether she is told.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import type { GangRole } from '../../../hero/gang';
import type { Outfit, RGB } from '../../../hero/garments';
import type { Shape } from '../../../look/parts/shape';
import { dyed, PALE, plain, turned } from '../../../look/things/make';
import { Sounds } from '../../../side/sounds';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import { Way } from '../../../zone/stories/way';
import { stool } from '../../../zone/stories/things';

const PI = Math.PI, ID = 'he-never-used-to-write', HIGH = 158.59, LOW = 150.05;
/** which way one looks: at the homes, over the gorge, along the road */
const ROCK = -PI / 2, GORGE = PI / 2, NORTH = PI, SOUTH = 0;
const at = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** on the letter landing: she on her stool, he before her, and the mat where the postman stops */
const KO = at(-88.2, HIGH, -83.13), ASKS = at(-86.75, HIGH, -83.35), MAT = at(-87.15, HIGH, -84.6);

// ---------------------------------------------------------------- the round
/** m/s (story/games.json: he doesn't run, he just doesn't stop); farther behind than this along the way, for so long, and he is lost */
const PACE = 4.6, LOST = 14, GONE = 2.5;
/** the corners of his way; `box`: he puts something through there, and that takes him so long (s) */
const WAY: readonly { at: Vec; box?: number }[] = [
  { at: at(-86, HIGH, -89) }, { at: at(-85.05, HIGH, -97.5), box: 1.6 }, { at: at(-84.7, HIGH + 0.4, -109.5) }, { at: at(-84.25, HIGH, -113.9), box: 1.6 }, { at: at(-84.5, HIGH, -121.9) }, { at: at(-90, HIGH, -122.5) },
  { at: at(-101, HIGH, -122.5) }, { at: at(-101, 156.41, -117.5) }, { at: at(-99.5, 156.4, -117.5) }, { at: at(-99.5, 154.27, -122.5) }, { at: at(-101, 154.27, -122.5) }, { at: at(-101, 152.14, -117.5) }, { at: at(-99.5, 152.14, -117.5) }, { at: at(-99.5, LOW, -122.5) },
  { at: at(-84.5, LOW, -122.4) }, { at: at(-83.7, LOW, -117) }, { at: at(-83.9, LOW, -112.4), box: 1.4 }, { at: at(-84.45, LOW, -103.5) }, { at: at(-84.95, LOW, -95) }, { at: at(-85.1, LOW, -90) }, { at: at(-85.85, LOW, -84.6), box: 1 },
];
const START = WAY[0].at, END = WAY[WAY.length - 1].at, BOXES = WAY.filter((w) => w.box).length, gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** how far along each corner lies (m), and how far along somebody is who stands there */
const LEGS = new Way(WAY.map((w) => w.at)), ALONG = LEGS.at; export const along = (p: Vec): number => LEGS.along(p);
const nextBox = (i: number): number => WAY.findIndex((w, k) => k > i && !!w.box);
export const ROUND = { way: WAY, pace: PACE, long: ALONG[ALONG.length - 1] } as const;

// ---------------------------------------------------------------- who
const HAIR: RGB = [0.014, 0.012, 0.012], GREY: RGB = [0.24, 0.23, 0.22], WHITE: RGB = [0.42, 0.41, 0.39], INK: RGB = [0.028, 0.03, 0.036], SHOE: RGB = [0.03, 0.022, 0.016];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.1, sole: 0.014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const home = (seed: number, sex: 0 | 1, age: number, height: number, coat: RGB, hair: Outfit['hair'], params: GangRole['params'] = {}): Role => ({ seed, params: { sex, age, height, build: 0, muscle: -0.1, skin: 0.42, ...params }, outfit: wears(coat, 0.5, 1.7, hair) });
const HEARS = ['landing-1', 'landing-2', 'landing-3'] as const;
const ROLES: Readonly<Record<string, Role>> = {
  'mrs-ko': { seed: 8012, params: { sex: 1, age: 66, height: 1.55, build: 0.15, muscle: -0.1, skin: 0.43, headScale: 1.04, face: { jawWidth: -0.4, fat: 0.3, brow: -0.5, browTilt: -0.3, eyeSize: 0.1, lips: 0.1, chin: -0.2 } }, outfit: wears([0.12, 0.05, 0.06], 0.6, 1.6, { col: GREY, style: 'bun' }) },
  // (he hasn't stood still since he was 38)
  'postman-hui': { seed: 8033, params: { sex: 0, age: 68, height: 1.67, build: -0.65, muscle: 0.15, skin: 0.5, headScale: 1.02, face: { cheek: -0.4, jawWidth: -0.2, fat: -0.4, brow: 0.1, noseLen: 0.2 } }, outfit: wears([0.035, 0.075, 0.05], 0.5, 1.8, { col: WHITE, style: 'short' }, { cap: { col: [0.035, 0.075, 0.05], band: [0.16, 0.12, 0.04] } }) },
  'landing-1': home(8054, 0, 58, 1.68, [0.075, 0.07, 0.06], { col: GREY, style: 'short' }, { build: 0.4, skin: 0.47 }), 'landing-2': home(8075, 1, 34, 1.6, [0.04, 0.07, 0.1], { col: HAIR, style: 'long' }), 'landing-3': home(8096, 1, 49, 1.57, [0.1, 0.08, 0.04], { col: HAIR, style: 'bun' }, { build: 0.35 }),
};

// ---------------------------------------------------------------- what lies about
const BLUE = plain([0.16, 0.27, 0.5]), CANVAS = dyed([0.13, 0.1, 0.055], { grime: 0.6 });
/** his bag: on the hip, by a strap over the shoulder; from the middle of the chest */
const bag = (s: Shape): void => { s.box([-0.29, -0.42, -0.13], [-0.18, -0.14, 0.15], CANVAS, { bevel: 0.02 }); s.box([-0.3, -0.26, -0.135], [-0.285, -0.13, 0.155], dyed([0.1, 0.075, 0.04]), { bevel: 0.006 }); s.tube([[-0.21, -0.15, 0.1], [-0.08, 0.06, 0.15], [0.1, 0.2, 0.05], [0.09, 0.17, -0.1], [-0.08, 0.02, -0.15], [-0.21, -0.15, -0.1]], 0.012, CANVAS, 6); for (let i = 0; i < 4; i++) s.box([-0.275 + i * 0.02, -0.16, -0.08], [-0.265 + i * 0.02, -0.1 - i * 0.008, 0.1], BLUE); };
/** forty or fifty of them, every one in a different hand, all over the boards */
const spilt = (s: Shape): void => { for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.35 + 0.33 * Math.sqrt(i), x = Math.max(-1.5, Math.min(0.9, Math.cos(a) * r)), z = Math.sin(a) * r * 1.25; s.at([x, 0.006 + (i % 5) * 0.003, z], i * 47, () => { s.box([-0.085, 0, -0.055], [0.085, 0.003, 0.055], i % 7 ? BLUE : PALE); s.box([-0.05, 0.003, -0.012], [0.035, 0.0036, -0.006], INKED); s.box([-0.05, 0.003, 0.008], [0.01, 0.0036, 0.014], INKED); }); } };
const INKED = plain([0.02, 0.03, 0.09]);
const suitcase = (s: Shape): void => { s.box([-0.3, 0, -0.1], [0.3, 0.4, 0.1], dyed([0.17, 0.07, 0.035], { grime: 0.5 }), { bevel: 0.03 }); for (const x of [-0.18, 0.18]) s.box([x - 0.02, -0.002, -0.106], [x + 0.02, 0.402, 0.106], dyed([0.06, 0.035, 0.02])); s.tube([[-0.07, 0.4, 0], [-0.06, 0.445, 0], [0.06, 0.445, 0], [0.07, 0.4, 0]], 0.011, dyed([0.05, 0.03, 0.02]), 6); };
const cup = (s: Shape): void => turned(s, [0, 0, 0], [[0.022, 0], [0.034, 0.03], [0.037, 0.07], [0.033, 0.07], [0.03, 0.02]], plain([0.6, 0.6, 0.56], { wet: 0.8 }), 12);

interface Things { stool: THREE.Group; bag: THREE.Group; spilt: THREE.Group; suitcase: THREE.Group; cup: THREE.Group; own: Sounds | null; busy: boolean }
const things = new WeakMap<Tools, Things>(), /** he has just chosen, down there */ fresh = new WeakSet<Tools>();
function hear(t: Tools, name: string, from: Vec, loud = 1): void { const it = things.get(t), { game, audio } = t.o; if (!it) return; if (!it.own) { const e = audio?.into('sfx'); if (!e) return; it.own = new Sounds(e.ctx, e.to); } it.own.play(name, from, loud, game.camera.position, game.cam.yaw); }
/** it gets dark, and he is there */
function moves(t: Tools, to: { at: Vec; facing: number }, work: () => void = () => undefined): void {
  const it = things.get(t)!, { o } = t; if (it.busy) return; it.busy = true; const all = (): void => { o.game.put({ at: { ...to.at }, facing: to.facing }); work(); };
  void (o.covered?.(all) ?? Promise.resolve(all())).finally(() => { it.busy = false; });
}

// ---------------------------------------------------------------- the acts
function round(t: Tools): Act {
  const { o } = t, { hero } = o.game, it = things.get(t)!, hui = t.cast.get('postman-hui'), { dens } = o.fight, was = dens.quiet;
  let going = false, n = 1, /** the last box he himself has come by, and the last that has been served */ safe = 0, served = 0, rest = 0, gone = 0, step = 0;
  // (whoever runs after the postman is no thief: the patrol on the lower road lets both of them by)
  const lets = (p: Vec): boolean => going || !!was?.(p); dens.quiet = lets;
  const toward = (i: number): number => { const a = WAY[Math.max(0, i - 1)].at, b = WAY[i].at; return Math.atan2(b.x - a.x, b.z - a.z); };
  const again = (): void => { const s = WAY[safe].at, on = toward(safe + 1); moves(t, { at: at(s.x - Math.sin(on) * 2.4, s.y, s.z - Math.cos(on) * 2.4), facing: on }, () => { hui.put(s.x, s.z, on); hui.pos.y = s.y; n = safe + 1; served = safe; rest = 1.2; gone = 0; }); };
  return {
    tick(dt) {
      if (it.busy) return; if (!going) { if (!o.near(hui.pos, 9)) return; going = true; t.scene('round'); t.cue('on-the-run'); }
      const mine = along(hero.pos), his = along(hui.pos); while (safe < served && ALONG[nextBox(safe)] < mine + 2.5) safe = nextBox(safe); if ((gone = his - mine > LOST ? gone + dt : 0) > GONE) { again(); return; }
      if (rest > 0) { rest -= dt; return; }
      if (hui.walking) { if ((step += dt) > 0.36) { step = 0; hear(t, 'step', hui.pos, 0.7); } return; }
      const w = WAY[n].at; if (Math.hypot(hui.pos.x - w.x, hui.pos.z - w.z) > 0.1) { hui.goes(w.x, w.z, toward(n), PACE); return; }
      if (WAY[n].box && served !== n) { served = n; rest = WAY[n].box!; hear(t, 'flap', hui.pos); hui.goes(w.x, w.z, GORGE); }
      if (n === WAY.length - 1) { if (gap(hero.pos, hui.pos) < 5 && rest <= 0) t.done(); } else if (rest <= 0) n++;
    },
    count: () => ({ have: WAY.slice(1, safe + 1).filter((w) => w.box).length, of: BOXES }), /** (round a corner or a floor down he isn't seen: then the corner before him) */ to: () => { const mine = along(hero.pos), next = LEGS.next(hero.pos); return !going || along(hui.pos) <= mine + 1.6 || ALONG[WAY.findIndex((w) => w.at === next)] >= along(hui.pos) ? hui.pos : next; },
    end() { if (dens.quiet === lets) dens.quiet = was; },
  };
}
/** up on her mat, the bag held with both arms */
function tell(t: Tools): Act {
  const { o } = t, it = things.get(t)!; let on = false; const says = (): void => { on ||= t.talks(`${ID}/tell`, () => { if (o.visit.quests.step(ID)?.id === 'tell') t.done(); }); };
  const word = { id: `${ID} tell`, at: KO, reach: 2.4, word: 'Talk', press: says };
  return { tick() { if (on || it.busy || !o.calm) return; if (fresh.has(t)) { if (o.near(ASKS, 3)) { fresh.delete(t); says(); } else moves(t, { at: ASKS, facing: ROCK }); } }, offers: () => (on ? [] : [word]), to: () => KO };
}

export const story: Story = {
  /* (her son is at the long tables of the First Station: ../city/mrs-kos-son.ts) */ quest: ID, giver: 'mrs-ko', early: { at: { ...KO, facing: GORGE }, says: 'I’m waiting for the post. Come back another day.' }, tells: (step) => step !== 'boy', roles: ROLES, places: { 'letter-landing': KO, 'fourth-letterbox': END },
  stands: { [`${ID}/landing`]: { at: ASKS, facing: ROCK }, [`${ID}/tell`]: { at: ASKS, facing: ROCK }, [`${ID}/real-letter`]: { at: ASKS, facing: ROCK }, [`${ID}/thumb`]: { at: at(END.x - 0.3, LOW, END.z - 1.7), facing: SOUTH } },
  acts: { round, tell },
  begin(t) { const { props } = t; things.set(t, { stool: props.add((s) => stool(s), { ...KO }, GORGE), bag: props.add(bag), spilt: props.add(spilt, { x: END.x - 0.35, y: LOW + 0.005, z: END.z - 0.4 }), suitcase: props.add(suitcase, { x: KO.x + 0.1, y: HIGH, z: KO.z + 0.62 }, GORGE), cup: props.add(cup), own: null, busy: false }); },
  sets(t, step) {
    const it = things.get(t)!, { cast, o } = t, { quests, streets } = o.visit, looks = streets.at('letter-landing'), waits = quests.open(t.quest) || quests.on(ID), sat = looks.includes('hui-sits-down');
    for (const g of [it.stool, it.bag, it.spilt, it.suitcase, it.cup]) g.visible = false; for (const who of Object.keys(ROLES)) cast.hide(who); if (!waits && !quests.done(ID) && !quests.late(ID)) return;
    const hui = (p: Vec, facing: number, sits?: number): void => { const s = cast.put('postman-hui', { ...p, facing, sits }), b = s.body; b.bones[b.rig.id.chest].add(it.bag); it.bag.visible = true; s.bears = null; };
    it.stool.visible = true;
    // the landing comes out to listen, and goes in again when there is nothing more to hear
    if (looks.includes('landing-listens') && step !== 'tell') for (const [i, [x, z, turn]] of ([[-86.95, -81.75, -2.3], [-86.05, -82.2, -1.95], [-86.15, -85.75, -0.75]] as const).entries()) { const s = cast.put(HEARS[i], { x, y: HIGH, z, facing: turn }); s.looks = () => at(KO.x, HIGH - 0.35, KO.z); s.bears = i === 1 ? 'before' : 'folded'; }
    // her stool is his when he sits down at last; and in the end it is nobody's
    if (sat) { hui(KO, GORGE, 0.44); cast.put('mrs-ko', { x: KO.x + 0.75, y: HIGH, z: KO.z + 1.05, facing: PI * 0.75 }).bears = 'before'; it.cup.visible = true; it.cup.position.set(KO.x + 0.3, HIGH, KO.z - 0.42); return; }
    if (!looks.includes('empty-stool') && !looks.includes('hui-on-the-mat')) cast.put('mrs-ko', { ...KO, facing: GORGE, sits: 0.44 });
    it.suitcase.visible = looks.includes('suitcase') && !looks.includes('empty-stool');
    if (step === 'round') hui(START, NORTH); if (step === 'hui') { hui(END, NORTH); it.spilt.visible = true; } if (step === 'tell') { hui(MAT, ROCK + 0.5); fresh.add(t); } if (looks.includes('hui-on-the-mat')) hui(MAT, ROCK);
  },
  after(t, now) {
    const { o, cast } = t, it = things.get(t)!; let up = !now || o.visit.quests.chose(ID, 'hui') !== 'write', leaves = 0;
    // she is not told: one more letter, and she takes down the suitcase
    if (!up) cast.put('postman-hui', { ...END, facing: NORTH });
    return { offers: () => [], tick(dt) {
      if (it.busy) return; if (!up) { if (!o.calm) return; up = true; leaves = 0.01; moves(t, { at: ASKS, facing: ROCK }, () => { const s = cast.put('postman-hui', { ...MAT, facing: ROCK + 0.5 }); s.pos.y = MAT.y; t.scene('writes'); t.cue('thick-one'); }); return; }
      if (!leaves || (leaves += dt) < 4) return; const h = cast.get('postman-hui'); if (leaves < 100) { leaves = 100; h.goes(START.x, START.z - 3, NORTH, 1.9); } else if (!h.walking) { leaves = 0; cast.hide('postman-hui'); }
    } };
  },
  end(t) { things.delete(t); },
};
