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
import { amid, FLIGHT, LANDING, onRun, RUN } from '../../m3/landing';
import { Doorway } from '../../m3/where';
import type { World } from '../../../side/game';
import tell, { type Tell } from '../../../side/games/tell';
import { GAMES } from '../../../side/kinds';
import { Band } from '../../../zone/stories/band';
import { GetsUp } from '../../../zone/stories/gets-up';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { bag, chair, sack, stool, table } from '../../../zone/stories/things';
import { shownLevel } from '../../../zone/quest';

const PI = Math.PI, ID = 'a-place-in-the-queue', /** on the last flight and the landing under it: 0 looks down */ on = (x: number, z: number): Vec => RUN.to(x, onRun(z), z), turn = (f: number): number => f + RUN.out;
/** before the shut rice shop on the terrace, under its awning, the card table in the middle; and beside the foot of the flight, against its wall, where the rain comes in (at the rock stands what mission 3 needs) */
const SHOP = new Doorway(LANDING.to(7, FLIGHT.rise, 4.85), LANDING.out), ROCK = new Doorway(on(1.02, 11.6), turn(-PI / 2));
interface At { x: number; z: number; y: number; facing: number; sits?: number }
const spot = (d: Doorway) => (x: number, z: number, facing: number, sits?: number): At => ({ ...d.to(x, 0, z), facing: facing + d.out, ...(sits === undefined ? {} : { sits }) }), shop = spot(SHOP), rock = spot(ROCK);
/** the card table and the two chairs at it; the bottom of the stairs, where everybody waits for the bag */
const TABLE = SHOP.to(0, 0, 0), HIS = SHOP.to(-0.8, 0, 0), NAMS = SHOP.to(0.72, 0, 0), STEP = on(-2.75, 11.5);

const HAIR: RGB = [0.014, 0.012, 0.012], SHOE: RGB = [0.02, 0.017, 0.015], INK: RGB = [0.028, 0.03, 0.036];
const wears = (coat: RGB, hem: number, legs: RGB, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.05, sleeve: 1.8, sash: null, belt: null }, trousers: legs, boots: { col: SHOE, top: 1.1, sole: 0.014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, ...more });
/** a child's face: big eyes, round cheeks, next to no nose or jaw */
const SMALL = { jawWidth: -0.7, chin: -0.6, cheek: 0.5, brow: -0.8, browTilt: 0.2, fat: 0.8, eyeSize: 0.9, noseLen: -0.7, noseWidth: -0.2 } as const;
const girl = (seed: number, age: number, height: number, coat: RGB, style: 'bun' | 'long', more: Partial<Outfit> = {}): GangRole => ({ seed, params: { sex: 1, age, height, build: -0.55, muscle: -0.5, skin: 0.38, legRatio: -0.4, headScale: 1.13 + (9 - age) * 0.03, face: SMALL }, outfit: wears(coat, 0.7, INK, { col: HAIR, style }, more) });
const GIRLS = ['eldest-girl', 'second-girl', 'smallest-girl'] as const, ALL = [...GIRLS, 'cheung', 'nam'] as const;

interface Things { forty: THREE.Group; four: THREE.Group; table: THREE.Group; his: THREE.Group; nams: THREE.Group; sacks: THREE.Group; seat: THREE.Group; low: THREE.Group; lamp: THREE.Group; hands: THREE.Group[] }
const things = new WeakMap<Tools, Things>();
const at = (g: THREE.Object3D, p: Vec, yaw = 0): void => { g.visible = true; g.scale.setScalar(1); g.position.set(p.x, p.y, p.z); g.rotation.set(0, yaw, 0); };

// ---------------------------------------------------------------- three hands
const SOUNDS: Readonly<Record<string, string>> = { tap: 'table_tap', cards: 'ui_piece', slap: 'hit_armor' };
/** from beside his own shoulder, low enough to see under the table */
const LENS = { eye: SHOP.to(-1.25, 1.42, 1.4), look: SHOP.to(0.25, 0.62, -0.05) };
function cards(t: Tools): Act {
  const { o } = t, { game } = o, it = things.get(t)!, sit = { id: 'cards', at: HIS, reach: 2.2, word: 'Sit down', press: () => begins() }; let now: Tell | null = null, pressed = false;
  const lens = { eye: LENS.eye, look: { yaw: Math.atan2(LENS.eye.x - LENS.look.x, LENS.eye.z - LENS.look.z), pitch: Math.atan2(LENS.look.y - LENS.eye.y, Math.hypot(LENS.look.x - LENS.eye.x, LENS.look.z - LENS.eye.z)) }, fov: 42, near: 0.08, hero: true };
  const st: HeroState = { pos: { ...HIS }, facing: SHOP.out + PI / 2, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'sit', seat: 0.46, armed: false };
  const begins = (): void => {
    const g = (now = tell.make(GAMES['three-hands-of-cards'].parts[0] as never, new Rng(Date.now() >>> 0)) as Tell), armed = game.armed;
    const hands = { held: () => false, hit: () => pressed }, world = { dt: 0, him: { ...HIS }, speed: 0, hands, cue: (n: string) => t.cue(n), sound: (n: string) => game.sound(SOUNDS[n] ?? n, n === 'tap' ? NAMS : TABLE) } as unknown as World;
    const up = new GetsUp(o.input), p: Playing = {
      hands: 'none', lens: () => lens, body: () => st, use: () => ({ at: TABLE, word: 'Take his wrist', press: () => { pressed = true; } }), /* (under a lens the page shows only this, and a finger can press it) */ prompt: { press: 'interact', text: 'Take his wrist' },
      tick(dt) { if (up.tick(dt)) return 'lost'; world.dt = dt; g.tick(world); pressed = false; return g.over ? 'done' : 'on'; }, stop() { up.stop(); now = null; game.armed = armed; for (const h of it.hands) h.visible = false; },
    };
    if (!o.plays(p, (how) => { t.scene(null); if (how === 'done') t.done(); })) { up.stop(); now = null; return; }
    game.armed = false; game.put({ at: { ...HIS }, facing: SHOP.out + PI / 2 }); t.scene('hands');
  };
  return {
    offers: () => (now ? [] : [sit]), to: () => HIS,
    draw() {
      const s = now?.seen; for (const [i, h] of it.hands.entries()) { const mine = i < 3, k = i % 3; h.visible = !!s && k < s.cards; at(h, SHOP.to(mine ? -0.24 : 0.24, 0.745, (k - 1) * 0.1), SHOP.out + PI / 2 + (k - 1) * 0.12); h.visible = !!s && k < s.cards; }
      if (!s) return;
      // (his foot, up from the heel and down again)
      const { bones, rig: { id } } = t.cast.get('nam').body, b = bones[id.footR]; b.rotateX(-s.foot * 6); b.updateMatrixWorld(true);
    },
  };
}

// ---------------------------------------------------------------- the stairs
const BACKERS: readonly (readonly [x: number, z: number, own: keyof typeof OWN])[] = [[-0.9, 5.4, 'cleaver'], [0.9, 5.8, 'cleaver'], [0.8, 7.9, 'docker'], [-0.8, 8.3, 'cleaver'], [-1.1, 10.3, 'cleaver'], [0.6, 10.6, 'docker']];
function stairs(t: Tools): Act {
  const { fight, game } = t.o, it = things.get(t)!; let quiet = 0, gone = false;
  const band = new Band(t, { foes: 'card-room-backers', den: ID, groups: [2, 2, 2], near: 3.4, out: (h) => RUN.from(h).y < -FLIGHT.rise - 0.9, sends(i, as) { const [x, z, own] = BACKERS[i]; return fight.spawn('cleaver_boy', shownLevel(t.quest), { ...on(x, z), y: RUN.at.y + onRun(z) + 0.1 }, { own: { ...OWN[own], name: 'Nam’s man' }, facing: turn(PI), ...as }); } });
  t.scene('backers');
  return {
    tick(dt) { /* (mission 3 begins on this very flight: they are not in its way) */ if (amid(t.o)) { if (!gone) band.end(); gone = true; return; } gone = false; band.tick(); quiet = band.left.length ? 0 : quiet + dt; if (quiet > 0.6 && t.o.near(STEP, 4.2)) t.done(); },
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
  cast.put('nam', shop(0.72, 0, -PI / 2, 0.46)); cast.put('cheung', shop(-0.7, -0.85, -0.5)); cast.put('eldest-girl', shop(-1.45, 0.7, -PI / 2 - 0.3));
  /* (to the right of the table by the wall: further left they hide Nam's foot from the lens, which one has to watch) */ cast.put('second-girl', shop(0.34, 0.7, PI, 0.4)); cast.put('smallest-girl', shop(0.72, 0.7, PI + 0.15, 0.4)); at(it.forty, SHOP.to(0.1, 0, -0.62), SHOP.out - 0.5);
}
/** at the bottom: the girls on one side by the wall, he with his own bag on the other */
function below(t: Tools): void {
  const { cast } = t, it = things.get(t)!, put = (who: string, x: number, z: number, facing: number, sits?: number): void => { cast.put(who, { ...on(x, z), facing: turn(facing), ...(sits === undefined ? {} : { sits }) }); };
  put('cheung', -2.45, 11.2, -0.1); put('eldest-girl', -3.05, 11.6, 0.2); put('second-girl', -3.6, 11.45, 0.6, 0.4); put('smallest-girl', -3.65, 12, 1, 0.4); put('nam', -1.15, 11.3, -0.35); at(it.low, on(-3.62, 11.72), turn(PI / 2));
}
/** afterwards: whoever has the bag sits under the awning, the other at the wet end */
function later(t: Tools): void {
  const { cast, o: { visit: { streets, quests } } } = t, it = things.get(t)!, front = streets.at('queue-front'), wet = streets.at('queue-wet-end'), late = quests.late(ID), put = (who: string, p: At): void => { cast.put(who, p); };
  if (front.includes('three-girls-on-bag-41')) { for (const [i, g] of GIRLS.entries()) put(g, shop(i * 0.45 - 0.05, 0.1, 0.1 * (1 - i), 0.4)); at(it.seat, SHOP.to(0.45, 0, 0.1), SHOP.out); at(it.forty, SHOP.to(-0.5, 0, 0.1), SHOP.out + 0.2); }
  if (front.includes('nam-on-bag-41')) { put('nam', shop(0.45, 0.1, 0, 0.4)); at(it.seat, SHOP.to(0.45, 0, 0.1), SHOP.out); at(it.forty, SHOP.to(-0.05, 0, 0.15), SHOP.out + 0.2); }
  if (wet.includes('nam-under-his-bag')) { put('nam', rock(0, 0, -0.6, 0.4)); at(it.low, ROCK.at, ROCK.out - 0.6); at(it.four, ROCK.to(-0.45, 0, 0.2), ROCK.out - 0.3); }
  if (wet.includes('cheung-holds-the-coat') || late) { for (const [i, g] of GIRLS.entries()) put(g, rock(i * 0.4 - 0.35, 0, 0.15 * (1 - i), 0.4)); at(it.low, ROCK.at, ROCK.out); put('cheung', rock(-0.9, -0.1, 0.9)); if (late) at(it.forty, ROCK.to(-0.7, 0, 0.3), ROCK.out + 0.1); else at(it.four, ROCK.to(-0.85, 0, 0.4), ROCK.out + 0.2); }
}
function after(t: Tools, fresh: boolean): Act {
  const { o, cast } = t, { quests } = o.visit, won = quests.chose(ID, 'bag'), says = won === 'nam' ? 'nam-has-it' : 'cheung-has-it'; let parts = fresh, clock = 0, told = false, away = amid(o);
  if (parts) t.scene(says); else t.scene('week-later');
  return {
    tick(dt) {
      clock += dt; const { hero } = o.game, now = amid(o); if (now !== away) { away = now; parts = false; cast.hide(...ALL); hides(t); if (!away) later(t); } if (away) return;
      if (parts) {
        if (clock > 0.4) t.cue(won === 'nam' ? 'the-girls' : 'shoulders-his-bag'); if (clock > 1.2 && cast.has('nam') && !cast.get('nam').walking) { const n = cast.get('nam'); if (n.pos.y < RUN.at.y - 1) { const p = on(0, 3.6); n.goes(p.x, p.z, turn(PI), 1.7); } }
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
  inside: true, rests: ['red-door.tower'], quest: ID, giver: 'eldest-girl', apart: ['seven-doors'], kept: 'She’ll be back when the stairs are clear',
  roles: {
    'eldest-girl': { face: 'eldest-girl', ...girl(4011, 9, 1.29, [0.2, 0.05, 0.045], 'long') }, 'second-girl': { face: 'second-girl', ...girl(4037, 7, 1.2, [0.05, 0.1, 0.15], 'long', { hair: { col: HAIR, style: 'long', cut: 'parted' }, scarf: { col: [0.16, 0.05, 0.04], tail: 0.12 } }) }, 'smallest-girl': { face: 'smallest-girl', ...girl(4053, 5, 1.06, [0.2, 0.14, 0.04], 'long', { hood: [0.17, 0.05, 0.025] }) },
    // (he carries rice: broad, a short belted jacket, cloth round his arms)
    cheung: { face: 'cheung', seed: 4074, params: { height: 1.71, build: 0.45, muscle: 0.6, sex: 0, age: 44, skin: 0.55, headScale: 1.03, face: { cheek: 0.2, jawWidth: 0.6, fat: 0.4, brow: 0.5, chin: 0.2, noseWidth: 0.6, eyeSize: -0.3 } }, outfit: wears([0.13, 0.085, 0.045], 0.3, INK, { col: [0.03, 0.028, 0.027], style: 'short', cut: 'brushed' }, { coat: { col: [0.13, 0.085, 0.045], trim: [0.07, 0.045, 0.025], hem: 0.3, flare: 0.05, sleeve: 0.95, sash: null, belt: [0.1, 0.05, 0.028] }, wraps: [0.26, 0.23, 0.17] }) },
    // (thin, in somebody else's cap)
    nam: { face: 'nam', seed: 4095, params: { height: 1.65, build: -0.75, muscle: -0.2, sex: 0, age: 17, skin: 0.36, headScale: 1.05, face: { jawWidth: -0.5, chin: -0.1, cheek: 0.3, brow: -0.4, browTilt: 0.3, fat: 0, eyeSize: 0.6, noseLen: -0.4 } }, outfit: wears([0.03, 0.1, 0.095], 0.22, [0.07, 0.068, 0.075], { col: HAIR, style: 'short' }, { cap: { col: [0.09, 0.085, 0.08], band: INK }, scarf: { col: [0.24, 0.13, 0.03], tail: 0.2 } }) },
  },
  places: { 'rice-shop-table': TABLE, 'rice-shop-step': STEP },
  stands: { [`${ID}/step`]: { at: SHOP.to(-2.25, 0.02, 0.1), facing: SHOP.out + PI / 2 }, [`${ID}/caught`]: { at: SHOP.to(-0.95, 0.02, 0.25), facing: SHOP.out + PI / 2 }, [`${ID}/bag`]: { at: on(-2.2, 12.95), facing: turn(PI) } },
  follows: ['caught', 'bag'],
  async begin(t) {
    const { props } = t, card = (back: boolean) => props.add((s) => s.box([-0.032, 0, -0.045], [0.032, 0.002, 0.045], back ? dyed([0.4, 0.03, 0.03]) : PALE));
    things.set(t, {
      forty: props.add((s) => bag(s, 41, [0.16, 0.13, 0.09])), four: props.add((s) => bag(s, 412, [0.07, 0.1, 0.12])), table: props.add((s) => table(s), TABLE, SHOP.out), his: props.add((s) => chair(s), HIS, SHOP.out + PI / 2), nams: props.add((s) => chair(s), NAMS, SHOP.out - PI / 2),
      // (rice, stacked along the edge of the shelf: two of the girls sit on it)
      /* (two, one on the other: as high as they sit) */ sacks: props.add((s) => { sack(s); s.at([0.02, 0.2, 0], 4, () => sack(s)); }, SHOP.to(0.53, 0, 0.6), SHOP.out), seat: props.add((s) => { sack(s); }), low: props.add((s) => stool(s)),
      lamp: props.add((s) => { s.tube([[0, 0, 0], [0, 0.03, 0]], 0.05, INOX, 10, true); s.tube([[0, 0.03, 0], [0, 0.13, 0]], 0.032, plain([1, 0.72, 0.36], { glow: 0.9 }), 10, true); s.tube([[0, 0.13, 0], [0, 0.16, 0]], 0.02, INOX, 8, true); }, SHOP.to(0.3, 0.74, -0.3)),
      hands: [0, 1, 2, 3, 4, 5].map((i) => card(i > 2)),
    });
  },
  sets(t, step) {
    const it = things.get(t)!, { cast, o } = t, { quests } = o.visit, waits = step === null && quests.open(t.quest) && !quests.on('seven-doors') && !amid(o), table = waits || step === 'step' || step === 'hands' || step === 'caught', low = step === 'stairs' || step === 'bag', over = step === null && (quests.done(ID) || quests.late(ID));
    // (it has just ended: they stand there still)
    if (over && quests.done(ID) && cast.has('nam')) { return; }
    cast.hide(...ALL); hides(t); if (table) room(t); if (low) { below(t); shoulders(t); if (step === 'bag') at(it.forty, on(-2.2, 11.95), RUN.out); } if (over && !amid(o)) later(t);
    if (step === null && !over) t.scene(null);
  },
  /* (they and their table are not in the way of mission 3 when it begins here) */ before(t) { let was = amid(t.o); return { tick() { const now = amid(t.o); if (now !== was) { was = now; story.sets(t, null); } } }; },
  acts: { hands: cards, stairs }, after,
  end(t) { things.delete(t); },
};
