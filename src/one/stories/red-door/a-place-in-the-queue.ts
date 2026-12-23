// A Place in the Queue. A bag with a number on it holds a family's place under the roof. Cheung has lost it at cards to a boy who cheats: the boy's foot
// goes under the table all the time he deals, and when it stops his hand is in his sleeve. Then the bag has to get down the stairs, and somebody gets it.
import * as THREE from 'three/webgpu';
import type { Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { Rng } from '../../../core/rng';
import { OWN } from '../../../foes/kinds';
import type { GangRole } from '../../../hero/gang';
import type { Outfit, RGB } from '../../../hero/garments';
import type { HeroState } from '../../../hero/state';
import { dyed, INOX, PALE, plain } from '../../../look/things/make';
import { type Street, street } from '../../m3/folk';
import { groundAt } from '../../../look/terrace/stair';
import type { World } from '../../../side/game';
import tell, { type Tell } from '../../../side/games/tell';
import { GAMES } from '../../../side/kinds';
import { Band } from '../../../zone/stories/band';
import { GetsUp } from '../../../zone/stories/gets-up';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { bag, chair, sack, stool, table } from '../../../zone/stories/things';

const PI = Math.PI, ID = 'a-place-in-the-queue', on = (x: number, z: number): Vec => ({ x, y: groundAt(z), z });
/** the card table on the dry shelf, and the two chairs at it; the bottom of the stairs, where everybody waits for the bag */
const TABLE = on(3, 2.35), HIS = on(2.2, 2.35), NAMS = on(3.72, 2.35), ENTERS = on(1.7, 2.6), STEP = on(2.75, 11.5), FRONT = on(3.45, 2.95), WET = on(3.4, 12.1);

const HAIR: RGB = [0.014, 0.012, 0.012], SHOE: RGB = [0.02, 0.017, 0.015], INK: RGB = [0.028, 0.03, 0.036];
const wears = (coat: RGB, hem: number, legs: RGB, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.05, sleeve: 1.8, sash: null, belt: null }, trousers: legs, boots: { col: SHOE, top: 1.1, sole: 0.014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, ...more });
/** a child's face: big eyes, round cheeks, next to no nose or jaw */
const SMALL = { jawWidth: -0.7, chin: -0.6, cheek: 0.5, brow: -0.8, browTilt: 0.2, fat: 0.8, eyeSize: 0.9, noseLen: -0.7, noseWidth: -0.2 } as const;
const girl = (seed: number, age: number, height: number, coat: RGB, style: 'bun' | 'long', more: Partial<Outfit> = {}): GangRole => ({ seed, params: { sex: 1, age, height, build: -0.55, muscle: -0.5, skin: 0.38, legRatio: -0.4, headScale: 1.13 + (9 - age) * 0.03, face: SMALL }, outfit: wears(coat, 0.7, INK, { col: HAIR, style }, more) });
const GIRLS = ['eldest-girl', 'second-girl', 'smallest-girl'] as const, ALL = [...GIRLS, 'cheung', 'nam'] as const;

interface Things { forty: THREE.Group; four: THREE.Group; table: THREE.Group; his: THREE.Group; nams: THREE.Group; sacks: THREE.Group; seat: THREE.Group; low: THREE.Group; lamp: THREE.Group; hands: THREE.Group[]; street: Street | null }
const things = new WeakMap<Tools, Things>();
const at = (g: THREE.Object3D, p: Vec, yaw = 0): void => { g.visible = true; g.scale.setScalar(1); g.position.set(p.x, p.y, p.z); g.rotation.set(0, yaw, 0); };

// ---------------------------------------------------------------- three hands
const SOUNDS: Readonly<Record<string, string>> = { tap: 'table_tap', cards: 'ui_piece', slap: 'hit_armor' };
/** from beside his own shoulder, low enough to see under the table */
const LENS = { eye: { x: 1.75, y: 1.42, z: 3.75 }, look: { x: 3.25, y: 0.62, z: 2.3 } };
function cards(t: Tools): Act {
  const { o } = t, { game } = o, it = things.get(t)!, sit = { id: 'cards', at: HIS, reach: 2.2, word: 'Sit down', press: () => begins() }; let now: Tell | null = null, pressed = false;
  const lens = { eye: LENS.eye, look: { yaw: Math.atan2(LENS.eye.x - LENS.look.x, LENS.eye.z - LENS.look.z), pitch: Math.atan2(LENS.look.y - LENS.eye.y, Math.hypot(LENS.look.x - LENS.eye.x, LENS.look.z - LENS.eye.z)) }, fov: 42, near: 0.08, hero: true };
  const st: HeroState = { pos: { ...HIS }, facing: PI / 2, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'sit', seat: 0.46, armed: false };
  const begins = (): void => {
    const g = (now = tell.make(GAMES['three-hands-of-cards'].parts[0] as never, new Rng(Date.now() >>> 0)) as Tell), armed = game.armed;
    const hands = { held: () => false, hit: () => pressed }, world = { dt: 0, him: { ...HIS }, speed: 0, hands, cue: (n: string) => t.cue(n), sound: (n: string) => game.sound(SOUNDS[n] ?? n, n === 'tap' ? NAMS : TABLE) } as unknown as World;
    const up = new GetsUp(o.input), p: Playing = {
      hands: 'none', lens: () => lens, body: () => st, use: () => ({ at: TABLE, word: 'Take his wrist', press: () => { pressed = true; } }), /* (under a lens the page shows only this, and a finger can press it) */ prompt: { press: 'interact', text: 'Take his wrist' },
      tick(dt) { if (up.tick(dt)) return 'lost'; world.dt = dt; g.tick(world); pressed = false; return g.over ? 'done' : 'on'; }, stop() { up.stop(); now = null; game.armed = armed; for (const h of it.hands) h.visible = false; },
    };
    if (!o.plays(p, (how) => { t.scene(null); if (how === 'done') t.done(); })) { up.stop(); now = null; return; }
    game.armed = false; game.put({ at: { ...HIS }, facing: PI / 2 }); t.scene('hands');
  };
  return {
    offers: () => (now ? [] : [sit]), to: () => HIS,
    draw() {
      const s = now?.seen; for (const [i, h] of it.hands.entries()) { const mine = i < 3, k = i % 3; h.visible = !!s && k < s.cards; at(h, { x: TABLE.x + (mine ? -0.24 : 0.24), y: 0.745, z: TABLE.z + (k - 1) * 0.1 }, PI / 2 + (k - 1) * 0.12); h.visible = !!s && k < s.cards; }
      if (!s) return;
      // (his foot, up from the heel and down again)
      const { bones, rig: { id } } = t.cast.get('nam').body, b = bones[id.footR]; b.rotateX(-s.foot * 6); b.updateMatrixWorld(true);
    },
  };
}

// ---------------------------------------------------------------- the stairs
const BACKERS: readonly (readonly [x: number, z: number, own: keyof typeof OWN])[] = [[-0.9, 5.4, 'cleaver'], [0.9, 5.8, 'cleaver'], [0.8, 7.9, 'docker'], [-0.8, 8.3, 'cleaver'], [-0.9, 10.3, 'cleaver'], [0.9, 10.6, 'docker']];
function stairs(t: Tools): Act {
  const { fight, game } = t.o, it = things.get(t)!; let quiet = 0;
  const band = new Band(t, { foes: 'card-room-backers', den: ID, groups: [2, 2, 2], near: 3.4, out: (h) => h.z > 12.6, sends(i, as) { const [x, z, own] = BACKERS[i]; return fight.spawn('cleaver_boy', fight.fighter.level, { x, y: groundAt(z) + 0.1, z }, { own: { ...OWN[own], name: 'Nam’s man' }, facing: PI, ...as }); } });
  t.scene('backers');
  return {
    tick(dt) { band.tick(); quiet = band.left.length ? 0 : quiet + dt; if (quiet > 0.6 && t.o.near(STEP, 4.2)) t.done(); },
    to: () => band.to ?? STEP, count: () => band.count,
    // (bag forty-one is on his own back until it is down)
    draw() { const b = game.him.sockets.back, g = it.forty; if (g.parent !== b) b.add(g); g.visible = true; g.scale.setScalar(0.9); g.position.set(0, -0.3, 0); g.rotation.set(0, PI, 0); },
    end() { band.end(); t.props.group.add(it.forty); it.forty.scale.setScalar(1); },
  };
}

// ---------------------------------------------------------------- who is where
/** round the table; `up`: the game is over */
function room(t: Tools): void {
  const { cast } = t, it = things.get(t)!; for (const g of [it.table, it.his, it.nams, it.sacks, it.lamp]) g.visible = true;
  cast.put('nam', { x: NAMS.x, z: NAMS.z, y: 0, facing: -PI / 2, sits: 0.46 }); cast.put('cheung', { x: 2.3, z: 1.5, y: 0, facing: -0.5 }); cast.put('eldest-girl', { x: 1.55, z: 3.05, y: 0, facing: -PI / 2 - 0.3 });
  /* (to the right of the table by the wall: further left they hide Nam's foot from the lens, which one has to watch, and behind the table stands the stone guardian) */ cast.put('second-girl', { x: 3.34, z: 3.05, y: 0, facing: PI, sits: 0.4 }); cast.put('smallest-girl', { x: 3.72, z: 3.05, y: 0, facing: PI + 0.15, sits: 0.4 }); at(it.forty, { x: TABLE.x + 0.1, y: 0, z: TABLE.z - 0.62 }, -0.5);
}
/** at the bottom: the girls on one side, he with his own bag on the other */
function below(t: Tools): void {
  const { cast } = t, it = things.get(t)!, put = (who: string, x: number, z: number, facing: number, sits?: number): void => { cast.put(who, { x, z, y: groundAt(z), facing, sits }); };
  put('cheung', 2.55, 11.2, 0.1); put('eldest-girl', 3.2, 11.6, -0.2); put('second-girl', 3.8, 11.45, -0.6, 0.4); put('smallest-girl', 3.85, 12, -1, 0.4); put('nam', 1.25, 11.3, 0.35); at(it.low, on(3.82, 11.72), PI / 2);
}
/** afterwards: whoever has the bag sits on the dry shelf, the other at the wet end */
function later(t: Tools): void {
  const { cast, o: { visit: { streets, quests } } } = t, it = things.get(t)!, front = streets.at('queue-front'), wet = streets.at('queue-wet-end'), late = quests.late(ID), put = (who: string, p: Vec, facing: number, sits?: number): void => { cast.put(who, { ...p, facing, sits }); };
  if (front.includes('three-girls-on-bag-41')) { for (const [i, g] of GIRLS.entries()) put(g, { ...FRONT, x: FRONT.x - 0.5 + i * 0.45 }, 0.1 * (1 - i), 0.4); at(it.seat, FRONT); at(it.forty, { ...FRONT, x: FRONT.x - 0.95 }, 0.2); }
  if (front.includes('nam-on-bag-41')) { put('nam', FRONT, 0, 0.4); at(it.seat, FRONT); at(it.forty, { ...FRONT, x: FRONT.x - 0.5, z: FRONT.z + 0.05 }, 0.2); }
  if (wet.includes('nam-under-his-bag')) { put('nam', WET, -0.6, 0.4); at(it.low, WET, -0.6); at(it.four, { x: WET.x - 0.45, y: groundAt(WET.z + 0.2), z: WET.z + 0.2 }, -0.3); }
  if (wet.includes('cheung-holds-the-coat') || late) { for (const [i, g] of GIRLS.entries()) put(g, { ...on(WET.x - 0.35 + i * 0.4, WET.z) }, 0.15 * (1 - i), 0.4); at(it.low, WET); put('cheung', on(2.5, 12), 0.9); if (late) at(it.forty, on(2.7, 12.4), 0.1); else at(it.four, on(2.55, 12.5), 0.2); }
}
function after(t: Tools, fresh: boolean): Act {
  const { o, cast } = t, { quests } = o.visit, won = quests.chose(ID, 'bag'), says = won === 'nam' ? 'nam-has-it' : 'cheung-has-it'; let parts = fresh, clock = 0, told = false;
  if (parts) t.scene(says); else t.scene('week-later');
  return {
    tick(dt) {
      clock += dt; const { hero } = o.game;
      if (parts) {
        if (clock > 0.4) t.cue(won === 'nam' ? 'the-girls' : 'shoulders-his-bag'); if (clock > 1.2 && cast.has('nam') && !cast.get('nam').walking) { const n = cast.get('nam'); if (n.pos.z > 5) n.goes(-1.2, 4, PI, 1.7); }
        // (they part when nobody looks)
        if (t.quiet && clock > 4 && Math.hypot(hero.pos.x - STEP.x, hero.pos.z - STEP.z) > 9) { parts = false; cast.hide(...ALL); hides(t); later(t); t.scene('week-later'); }
      } else if (!told) for (const who of won === 'nam' ? ['nam', 'cheung'] : ['eldest-girl']) if (cast.has(who) && cast.far(who) < 3) { told = true; t.cue('passing-by'); }
    },
    offers: () => [],
  };
}
const hides = (t: Tools): void => { const it = things.get(t)!; t.props.group.add(it.forty, it.four); for (const g of [it.forty, it.four, it.table, it.his, it.nams, it.sacks, it.seat, it.low, it.lamp, ...it.hands]) g.visible = false; };
/** his own bag, over his shoulder */
const shoulders = (t: Tools): void => { const g = things.get(t)!.four; t.cast.get('nam').body.sockets.back.add(g); g.visible = true; g.scale.setScalar(0.9); g.position.set(0, -0.3, 0); g.rotation.set(0, PI, 0); };

export const story: Story = {
  inside: false, quest: ID, giver: 'eldest-girl', apart: ['seven-doors'], kept: 'She’ll be back when the stairs are clear',
  roles: {
    'eldest-girl': { face: 'eldest-girl', ...girl(4011, 9, 1.29, [0.2, 0.05, 0.045], 'long') }, 'second-girl': { face: 'second-girl', ...girl(4037, 7, 1.2, [0.05, 0.1, 0.15], 'long', { hair: { col: HAIR, style: 'long', cut: 'parted' }, scarf: { col: [0.16, 0.05, 0.04], tail: 0.12 } }) }, 'smallest-girl': { face: 'smallest-girl', ...girl(4053, 5, 1.06, [0.2, 0.14, 0.04], 'long', { hood: [0.17, 0.05, 0.025] }) },
    // (he carries rice: broad, a short belted jacket, cloth round his arms)
    cheung: { face: 'cheung', seed: 4074, params: { height: 1.71, build: 0.45, muscle: 0.6, sex: 0, age: 44, skin: 0.55, headScale: 1.03, face: { cheek: 0.2, jawWidth: 0.6, fat: 0.4, brow: 0.5, chin: 0.2, noseWidth: 0.6, eyeSize: -0.3 } }, outfit: wears([0.13, 0.085, 0.045], 0.3, INK, { col: [0.03, 0.028, 0.027], style: 'short', cut: 'brushed' }, { coat: { col: [0.13, 0.085, 0.045], trim: [0.07, 0.045, 0.025], hem: 0.3, flare: 0.05, sleeve: 0.95, sash: null, belt: [0.1, 0.05, 0.028] }, wraps: [0.26, 0.23, 0.17] }) },
    // (thin, in somebody else's cap)
    nam: { face: 'nam', seed: 4095, params: { height: 1.65, build: -0.75, muscle: -0.2, sex: 0, age: 17, skin: 0.36, headScale: 1.05, face: { jawWidth: -0.5, chin: -0.1, cheek: 0.3, brow: -0.4, browTilt: 0.3, fat: 0, eyeSize: 0.6, noseLen: -0.4 } }, outfit: wears([0.03, 0.1, 0.095], 0.22, [0.07, 0.068, 0.075], { col: HAIR, style: 'short' }, { cap: { col: [0.09, 0.085, 0.08], band: INK }, scarf: { col: [0.24, 0.13, 0.03], tail: 0.2 } }) },
  },
  places: { 'rice-shop-table': TABLE, 'rice-shop-step': STEP },
  stands: { [`${ID}/step`]: { at: { x: 0.75, y: 0.02, z: 2.45 }, facing: PI / 2 }, [`${ID}/caught`]: { at: { x: 2.05, y: 0.02, z: 2.6 }, facing: PI / 2 }, [`${ID}/bag`]: { at: on(2.3, 12.95), facing: PI } },
  follows: ['caught', 'bag'],
  async begin(t) {
    const { props } = t, card = (back: boolean) => props.add((s) => s.box([-0.032, 0, -0.045], [0.032, 0.002, 0.045], back ? dyed([0.4, 0.03, 0.03]) : PALE));
    things.set(t, {
      forty: props.add((s) => bag(s, 41, [0.16, 0.13, 0.09])), four: props.add((s) => bag(s, 412, [0.07, 0.1, 0.12])), table: props.add((s) => table(s), TABLE), his: props.add((s) => chair(s), HIS, PI / 2), nams: props.add((s) => chair(s), NAMS, -PI / 2),
      // (rice, stacked along the edge of the shelf: two of the girls sit on it)
      /* (two, one on the other: as high as they sit) */ sacks: props.add((s) => { sack(s); s.at([0.02, 0.2, 0], 4, () => sack(s)); }, on(3.53, 2.95)), seat: props.add((s) => { sack(s); }, FRONT), low: props.add((s) => stool(s)),
      lamp: props.add((s) => { s.tube([[0, 0, 0], [0, 0.03, 0]], 0.05, INOX, 10, true); s.tube([[0, 0.03, 0], [0, 0.13, 0]], 0.032, plain([1, 0.72, 0.36], { glow: 0.9 }), 10, true); s.tube([[0, 0.13, 0], [0, 0.16, 0]], 0.02, INOX, 8, true); }, { x: TABLE.x + 0.3, y: 0.74, z: TABLE.z - 0.3 }),
      hands: [0, 1, 2, 3, 4, 5].map((i) => card(i > 2)), street: await street(t.o.game),
    });
  },
  sets(t, step) {
    const it = things.get(t)!, { cast, o } = t, { quests } = o.visit, waits = step === null && quests.open(t.quest) && !quests.on('seven-doors'), table = waits || step === 'step' || step === 'hands' || step === 'caught', low = step === 'stairs' || step === 'bag', over = step === null && (quests.done(ID) || quests.late(ID));
    // (it has just ended: they stand there still)
    if (over && quests.done(ID) && cast.has('nam')) { return; }
    cast.hide(...ALL); hides(t); if (table) room(t); if (low) { below(t); shoulders(t); if (step === 'bag') at(it.forty, on(2.3, 11.95), 0); } if (over) later(t);
    const clear = step === 'stairs' || step === 'bag'; it.street?.room(ID, clear ? [on(0, 2), on(0, 6.5), on(0, 11)] : table ? [TABLE, ENTERS] : over ? [FRONT, WET] : [], clear ? 5 : table ? 1.9 : 1.3); if (step === null && !over) t.scene(null);
  },
  acts: { hands: cards, stairs }, after,
  end(t) { const it = things.get(t); it?.street?.room(ID, []); things.delete(t); },
};
