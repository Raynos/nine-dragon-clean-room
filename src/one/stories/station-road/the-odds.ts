// The Odds: one betting book is still open in the city, inside a cupboard door over a tea counter, with one bet in it. He may put a coin
// on himself, once. On the Friday after mission 6 there is a slip pinned under the number, and six who drink here by day come down the stairs for the door.
// Then the story rests, and the door hangs by one hinge. After mission 18 he has won, at two hundred to one: she has a big tin that is not hers, and he says whether she pays out of it or puts the
// lid back on. She counts while he sits there; or she leans on the lid with both hands. A week later nobody drinks tea with her any more, or all eight stools are taken.
import * as THREE from 'three/webgpu';
import type { Lens, Playing } from '../../../../pages/one/types';
import type { Wear } from '../../../../pages/one/stage';
import type { Vec } from '../../../core/hook';
import odds from '../../../districts/station-road/odds.webp';
import { CLOTH, cloth, cup as cupOf, STOOLS, TEA } from '../../../districts/station-road/tea';
import { way } from '../../../foes/field';
import { OWN } from '../../../foes/kinds';
import type { OwnKind } from '../../../foes/mind';
import { GridNav, type Nav } from '../../../foes/nav';
import type { Outfit, RGB } from '../../../hero/garments';
import type { HeroState } from '../../../hero/state';
import type { Shape } from '../../../look/parts/shape';
import { steamMesh } from '../../../look/parts/steam';
import { BLACK, BRASS, can, dyed, INOX, painted, plain, RED_WOOD, turned, WOOD } from '../../../look/things/make';
import { Band } from '../../../zone/stories/band';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import lines from '../../../../story/lines/the-odds.json';
import { shownLevel } from '../../../zone/quest';

const PI = Math.PI, ID = 'the-odds', { floor: F, top: T } = TEA, EAST = PI / 2, WEST = -PI / 2, at = (x: number, z: number, up = 0): Vec => ({ x, y: F + up, z });
/** what is written there, for whoever can't read it: nobody says it aloud */ const says = (scene: string, i = 0): string => lines.scenes.find((s) => s.id === scene)!.lines[i]!.text!;
/** the cupboard on the wall behind her, its lower middle; its door, whose hinges are in the south; and where one stands who wants it off */
const BOX = at(TEA.wall + 0.01, 15.98, 1.02), W = 0.84, H = 0.78, DEEP = 0.22, DOOR = at(200.15, 15.9), ALTOGETHER = 2.72, A_HAND = 0.3;
/** on the counter: her tin, and the cup nobody drinks */ const TIN = at(TEA.x + 0.02, 16.72, T), CUP = at(TEA.x + 0.06, 14.47, T);
/** where she stands: beside the door that is shut, beside the one that is open, and out of their way */ const BY_SHUT = at(200.12, 16.06), BY_OPEN = at(200.2, 15.12), BY_SIDE = at(200.35, 17.75);
/** from the road past the south end of the hall, and up the steps */ const IN: readonly Vec[] = [{ x: 189.4, y: 250.2, z: 19.9 }, { x: 202.4, y: 250.2, z: 20.9 }, at(202.4, 18.6)];
/** (two at a time, on the first landing over the counter: they have come down from the platform) */ const HEAD = [{ x: 198.75, y: 254.2, z: 18.05 }, { x: 197.95, y: 254.2, z: 17.6 }] as const;
const OLD: RGB = [0.3, 0.29, 0.28], PLUM: RGB = [0.095, 0.03, 0.05];
const WEARS: Outfit = { coat: { col: PLUM, trim: [0.2, 0.15, 0.09], hem: 0.42, flare: 0.04, sleeve: 1.35, sash: null, belt: null }, trousers: [0.028, 0.03, 0.036], boots: { col: [0.02, 0.017, 0.015], top: 0.9, sole: 0.012 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: OLD, style: 'bun', grey: 0.6 }, held: null };

/** the big tin that is the whole stair's, on the counter, with her behind it; the names out of it lie on its south, the coins on its north; and the stool he sits on while she counts */
const BIG = at(TEA.x - 0.02, 15.62, T), BEHIND = at(200.4, 15.62), NAMES = at(TEA.x + 0.02, 15.93, T), COINS = at(TEA.x + 0.02, 15.27, T), SEAT = at(TEA.stools, STOOLS[5]!), UP = at(202.3, STOOLS[5]!), LAST = at(TEA.x + 0.06, 14.3, T);
/** a week later: whoever sits there, and the woman who goes past without looking (up the road's steps, along behind the stools, and out through the hall) */
const GUESTS = STOOLS.map((_, i) => `stool ${i + 1}`), PASSES = 'goes past', PAST: readonly Vec[] = [at(202.75, 18.9), at(202.85, 12.2)];
const GUEST: Readonly<Record<string, Role>> = Object.fromEntries([...GUESTS, PASSES].map((who, i): [string, Role] => {
  const col = ([[0.055, 0.085, 0.14], [0.2, 0.13, 0.06], [0.09, 0.135, 0.125], [0.22, 0.075, 0.062], [0.12, 0.11, 0.1]] as const)[i % 5]! as unknown as RGB, woman = i % 3 === 1 || who === PASSES;
  return [who, { seed: 5851 + i * 17, params: { sex: woman ? 1 : 0, age: 31 + (i * 13) % 37, height: (woman ? 1.57 : 1.68) + (i * 7 % 5) * 0.015, build: (i * 5 % 7) / 10 - 0.25, muscle: 0, skin: 0.4 + (i % 3) * 0.02 }, outfit: { ...WEARS, coat: { ...WEARS.coat!, col, trim: col.map((v) => v * 0.6) as RGB, hem: 0.36 + (i % 3) * 0.12, sleeve: i % 2 ? 0.7 : 1.5 }, hair: { col: i % 4 === 2 ? OLD : [0.02, 0.016, 0.015], style: woman ? 'bun' : 'short' } } }];
}));

// ---------------------------------------------------------------- things
const LACQUER = plain([0.13, 0.018, 0.012], { wet: 0.7, grime: 0.7 }), NAPKIN = dyed([0.42, 0.028, 0.02]);
/** the cupboard without its door: one shelf, jars of sugar, and the hooks where other books used to hang */
function cupboard(s: Shape): void {
  s.box([-W / 2, 0, 0], [W / 2, H, 0.012], WOOD); for (const x of [-W / 2, W / 2 - 0.02]) s.box([x, 0, 0], [x + 0.02, H, DEEP], LACQUER, { bevel: 0.003 }); for (const y of [0, H - 0.02]) s.box([-W / 2, y, 0], [W / 2, y + 0.02, DEEP], LACQUER, { bevel: 0.003 }); s.box([-W / 2 + 0.02, 0.37, 0.012], [W / 2 - 0.02, 0.386, DEEP - 0.03], WOOD);
}
function jars(s: Shape): void {
  for (const [i, x] of [-0.28, -0.1, 0.09, 0.27].entries()) { turned(s, [x, 0.02, 0.1], [[0.06, 0], [0.066, 0.02], [0.066, 0.17], [0.05, 0.2]], plain([0.34, 0.36, 0.33], { wet: 0.9 }), 12); can(s, [x, 0.03, 0.1], 0.054, 0.05 + (i % 3) * 0.045, plain([0.66, 0.64, 0.58]), 10); can(s, [x, 0.22, 0.1], 0.052, 0.018, BLACK, 10); s.tube([[x, 0.6, 0.012], [x, 0.6, 0.05], [x, 0.63, 0.055]], 0.005, BRASS, 4); }
}
/** its door: hinged at the origin, W wide to +x, its outside to +z */
function leaf(s: Shape): void {
  s.box([0, 0, -0.022], [W, H, 0], LACQUER, { bevel: 0.004 }); for (const [a, b, c, d] of [[0.05, 0.05, W - 0.05, 0.075], [0.05, H - 0.075, W - 0.05, H - 0.05], [0.05, 0.05, 0.075, H - 0.05], [W - 0.075, 0.05, W - 0.05, H - 0.05]] as const) s.box([a, b, 0], [c, d, 0.008], RED_WOOD, { bevel: 0.002 });
  turned(s, [W - 0.05, H / 2, 0.02], [[0, -0.02], [0.018, -0.01], [0.018, 0.01], [0, 0.02]], BRASS, 9); s.box([W - 0.055, H / 2 - 0.004, 0], [W - 0.045, H / 2 + 0.004, 0.02], BRASS); for (const y of [0.1, H - 0.1]) s.tube([[0, y - 0.04, 0.002], [0, y + 0.04, 0.002]], 0.009, BRASS, 6, true);
}
const tin = (s: Shape): void => { can(s, [0, 0, 0], 0.062, 0.15, painted([0.05, 0.15, 0.09], { grime: 0.6 }), 16, INOX); s.box([-0.02, 0.15, -0.003], [0.02, 0.1515, 0.003], BLACK); can(s, [0, 0.02, 0], 0.0635, 0.012, BRASS, 16); can(s, [0, 0.125, 0], 0.0635, 0.008, BRASS, 16); };
const coin = (s: Shape): void => turned(s, [0, -0.0015, 0], [[0, 0], [0.013, 0], [0.013, 0.003], [0, 0.003]], BRASS, 14);
const poured = (s: Shape): void => { s.box([-0.1, 0, -0.1], [0.1, 0.004, 0.1], NAPKIN, { bevel: 0.001 }); s.at([0, 0.001, 0], 38, () => s.box([-0.085, 0.003, -0.085], [0.085, 0.006, 0.085], NAPKIN)); cupOf(s, [0, 0.006, 0]); };
/** the big one, open: a biscuit tin with a band round it; its lid; what is in it; and what she takes out of it */
const WIDE = 0.15, TALL = 0.25, TWIST = plain([0.6, 0.55, 0.42], { grime: 0.3 }), r01 = (n: number): number => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
const big = (s: Shape): void => { const red = painted([0.2, 0.028, 0.02], { grime: 0.6 }); turned(s, [0, 0, 0], [[0, 0], [WIDE, 0], [WIDE, TALL], [WIDE - 0.006, TALL], [WIDE - 0.006, 0.01], [0, 0.01]], red, 24, { paints: [red, red, INOX, INOX, INOX] }); for (const y of [0.03, 0.2]) can(s, [0, y, 0], WIDE + 0.0015, 0.012, BRASS, 24); };
const lidOf = (s: Shape): void => { can(s, [0, 0, 0], WIDE + 0.005, 0.03, painted([0.22, 0.03, 0.02], { grime: 0.5 }), 24); can(s, [0, 0.03, 0], WIDE - 0.02, 0.004, BRASS, 24); };
const twist = (s: Shape, x: number, y: number, z: number, n: number): void => { const a = r01(n) * 7, k = 0.05 + r01(n + 3) * 0.02; turned(s, [x, y, z], [[0, 0], [0.017, 0.006], [0.016, 0.013], [0.004, 0.02], [0.009, 0.034], [0, 0.03]], TWIST, 7); s.box([x + Math.cos(a) * k * 0.3 - 0.007, y + 0.018, z + Math.sin(a) * k * 0.3 - 0.007], [x + Math.cos(a) * k * 0.3 + 0.007, y + 0.03, z + Math.sin(a) * k * 0.3 + 0.007], TWIST); };
const twists = (s: Shape): void => { for (let i = 0; i < 46; i++) { const a = i * 2.4, d = Math.sqrt(i / 46) * (WIDE - 0.028); twist(s, Math.cos(a) * d, 0.022 * (1 - (d / WIDE) ** 2) * 1.4, Math.sin(a) * d, i); } can(s, [0, -0.02, 0], WIDE - 0.01, 0.022, TWIST, 20); };
/** what lay in them: stacks of coins, each a prop of its own so that they come one after the other; and the papers with the names, 1 m high for a height of its own */
const STACKS = 12, stack = (i: number) => (s: Shape): void => { for (let k = 0, n = 5 + Math.floor(r01(i + 40) * 5); k < n; k++) turned(s, [(r01(i * 9 + k) - 0.5) * 0.004, k * 0.0034, (r01(i * 7 + k) - 0.5) * 0.004], [[0, 0], [0.013, 0], [0.013, 0.003], [0, 0.003]], BRASS, 10); };
const names = (s: Shape): void => { for (let i = 0; i < 26; i++) s.at([(r01(i) - 0.5) * 0.05, i / 26, (r01(i + 60) - 0.5) * 0.05], r01(i + 9) * 360, () => s.box([-0.04, 0, -0.03], [0.04, 0.02, 0.03], TWIST)); };
/** what is left of the odds: a slate somebody has gone over with a wet cloth */
const wiped = (s: Shape): void => { s.box([-0.33, -0.206, 0], [0.33, 0.206, 0.004], plain([0.026, 0.03, 0.03], { grime: 0.5, wet: 0.5 })); for (let i = 0; i < 9; i++) s.at([-0.05 + (r01(i) - 0.5) * 0.24, -0.15 + i * 0.036, -0.0006], 0, () => s.box([-0.2 + r01(i + 5) * 0.08, -0.008, 0], [0.16 + r01(i + 8) * 0.08, 0.006, 0.0006], plain([0.05, 0.056, 0.055]))); };
const frame = (s: Shape): void => { s.box([-0.28, -0.17, 0], [0.28, 0.17, 0.01], plain([0.42, 0.38, 0.29])); for (const [a, b, c, d] of [[-0.3, -0.19, 0.3, -0.16], [-0.3, 0.16, 0.3, 0.19], [-0.3, -0.19, -0.27, 0.19], [0.27, -0.19, 0.3, 0.19]] as const) s.box([a, b, 0], [c, d, 0.026], RED_WOOD, { bevel: 0.004 }); };
const rag = (s: Shape): void => { s.box([-0.09, 0, -0.06], [0.09, 0.014, 0.06], dyed([0.32, 0.3, 0.26]), { bevel: 0.006 }); s.box([-0.04, 0.008, -0.05], [0.07, 0.024, 0.03], dyed([0.3, 0.28, 0.24]), { bevel: 0.008 }); };

/** a piece of the picture with the writing (512 a metre-less square: x, y, wide, tall of 1024 by 512) on a card of its own, its face to -z, as it hangs inside the door */
function written([x, y, w, h]: readonly [number, number, number, number], wide: number, m: THREE.Material): THREE.Mesh {
  const g = new THREE.PlaneGeometry(wide, wide * h / w), uv = g.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < 4; i++) uv.setXY(i, (x + uv.getX(i) * w) / 1024, 1 - (y + (1 - uv.getY(i)) * h) / 512); const o = new THREE.Mesh(g, m); o.rotation.y = PI; o.receiveShadow = true; return o;
}

interface Things { /** the striped cloth over the guests: how far it is out, 0 to 1, and how far it should be */ cloth: THREE.Group; out: number; wide: number; box: THREE.Group; door: THREE.Group; slate: THREE.Object3D; slip: THREE.Object3D; /** the other half, from the boss's own pocket: he holds it to the first, then turns it over */ half: THREE.Object3D; back: THREE.Object3D; /** so long already (s); nought: it is in Tao's pocket */ fits: number; tin: THREE.Group; jars: THREE.Group; blank: THREE.Group; frame: THREE.Group; big: THREE.Group; lid: THREE.Group; twists: THREE.Group; stacks: THREE.Group[]; names: THREE.Group;
  /** she counts (s so far; nought: she doesn't), or shuts the tin (s) */ counts: number; shuts: number; /** it ended a moment ago, with him there */ just: boolean; /** she has said why there is no cupboard any more */ told: boolean; coin: THREE.Group; cup: THREE.Group; rag: THREE.Group; steam: { mesh: THREE.Mesh; time: { value: number } }[];
  /** how far the door is open (rad), and how far its upper hinge has given way, 0 to 1 */ open: number; hangs: number; /** how crooked the slip is */ crooked: number; /** the coin on its way, 0 to 1; nought: none */ falls: number; from: Vec; /** she wipes there (z), so long already (s); nought: she doesn't */ wipes: number; wiped: number;
  /** he has put it in, or walked away, a moment ago: Friday comes to him, and he need not come back for it */ now: boolean; read: boolean; nav: Nav | null; /** who is at the door of the six */ takes: number; picture: THREE.Texture | null }
const things = new WeakMap<Tools, Things>();
const friday = (t: Tools): boolean => t.o.visit.quests.done('m6');

// ---------------------------------------------------------------- one coin, or none
function bet(t: Tools): Act {
  const it = things.get(t)!, { o, cast } = t, { hero } = o.game, { quests } = o.visit; let put = false, was = false, over = 0, z = 0, black = false;
  const ends = (): void => {
    if (over < 0) return; over = -1; it.now = true;
    // (after mission 6 it is Friday already: the picture is dark for a moment, and the cup stands there)
    if (!friday(t) || black) return t.done(); black = true; let k = 0, told = false; const dark: Playing = { hands: 'none', black: 'Friday', tick(dt) { k += dt; if (k > 0.5 && !told) { told = true; t.done(); } return k > 1.9 ? 'done' : 'on'; }, stop() { if (!told) t.done(); } }; if (!o.plays(dark)) t.done();
  };
  const give = { id: `${ID} coin`, at: TIN, reach: 2.2, word: 'Put it in', press: (): void => {
    if (put) return; if (!o.visit.earner.spend(1)) return o.mmo.note({ type: 'say', text: 'You have no coin' });
    put = true; quests.mark(ID, 'bet', 'coin'); it.falls = 0.001; it.from = { x: hero.pos.x, y: hero.pos.y + 1.15, z: hero.pos.z }; o.soon();
  } };
  return {
    offers: () => (put || it.wipes ? [] : [give]), to: () => (put ? null : TIN),
    tick(dt) {
      if (over < 0) return; const far = Math.hypot(hero.pos.x - TIN.x, hero.pos.z - TIN.z);
      if (put) { if (it.falls >= 1 && (over += dt) > 1 && o.calm) ends(); return; }
      if (it.wipes) { if ((it.wiped += dt) > 4.2) { it.wipes = 0; ends(); } return; }
      if (far < 2.6) { was = true; z = Math.max(14.75, Math.min(18.1, hero.pos.z)); }
      // (he walks away: she says nothing, and wipes the place where he stood)
      if (was && far > 6) { quests.mark(ID, 'bet', 'none'); it.wipes = z; it.wiped = 0; cast.get('miss-chau').goes(BY_SHUT.x + 0.12, z, EAST, 1.1); }
    },
    end() { it.falls = 0; it.wipes = 0; },
  };
}

// ---------------------------------------------------------------- Friday
function told(t: Tools): Act {
  const it = things.get(t)!, talk = (): boolean => t.talks(`${ID}/friday`, () => t.done()), hers = { id: `${ID} friday`, at: BY_OPEN, reach: 2.4, word: 'Talk', press: () => { talk(); } }; let clock = 0, said = false;
  return { offers: () => (it.now ? [] : [hers]), to: () => BY_OPEN, tick(dt) { if (!it.now || said) return; clock += dt; if (clock > 1.6 && t.o.near(TIN, 9)) said = talk(); if (!t.o.near(TIN, 9)) it.now = false; } };
}
/** One of each two goes for the door and pulls at it, past whoever is not in his way; whoever has struck him, or stands between, he fights. The stove is hot: it is no place to lean on */
const wants = (t: Tools, i: number): OwnKind['mind'] => (f, b) => {
  const m = OWN.baton.mind(f, b), fights = m.fight?.bind(m), struck = m.struck?.bind(m), it = things.get(t)!, { game } = t.o; let angry = 0, pull = 0, pulls = 0, nods = i < 2 ? 0.9 : 0;
  m.struck = (blow, blocked) => { angry = 4; nods = 0; struck?.(blow, blocked); };
  m.fight = () => {
    angry -= 1 / 60; const h = f.fight.hero.pos, left = way(DOOR, f.pos).d, mine = it.takes === i || (it.takes < 0 && i % 2 === 0);
    // (two of them wish her a good evening, without a word)
    if (nods > 0 && angry <= 0 && f.pos.y < F + 0.7 && Math.hypot(f.pos.x - BY_SIDE.x, f.pos.z - BY_SIDE.z) < 7) { nods -= 1 / 60; b.face(BY_SIDE, 7); return true; }
    if (!mine || angry > 0 || (way(DOOR, h).d < left + 0.3 && way(h, f.pos).d < 2.6 && Math.abs(h.y - f.pos.y) < 1.2)) { if (it.takes === i) it.takes = -1; pull = 0; return fights?.() ?? false; }
    it.takes = i; if (left > 0.45) { b.face(DOOR, 7); b.go(DOOR, 2.7); return true; }
    b.face(BOX, 8); if ((pull += 1 / 60) < 1.1) return true; pull = 0; pulls++; it.hangs = Math.min(0.55, it.hangs + 0.14); it.crooked = Math.min(0.5, it.crooked + 0.17); game.sound('hit_metal', BOX);
    // (at the third pull he puts his hand on the stove)
    if (pulls > 2) { pulls = 0; it.takes = -1; angry = 5; f.hit({ amount: f.maxHp * 0.12, poise: 9, knock: 3.5, heavy: false, dx: 1, dz: -0.2 }); }
    return true;
  };
  return m;
};
function night(t: Tools): Act {
  const it = things.get(t)!, { o, cast } = t, { fight, game } = o; let clock = 0, called = false, over = 0; it.takes = -1;
  const band = new Band(t, {
    foes: 'cupboard-guards', den: ID, groups: [2, 2, 2], near: 30, turns: true, out: (h) => Math.hypot(h.x - TEA.x, h.z - TEA.z) > 17 || Math.abs(h.y - F) > 6,
    sends(i, as) { const p = HEAD[i % 2]!; return fight.spawn('cleaver_boy', shownLevel(t.quest), p, { own: { ...OWN.baton, name: 'Guard', mind: wants(t, i) }, facing: PI, ...as, nav: it.nav ?? undefined }); },
    fell(i) { if (it.takes === i) it.takes = -1; },
  });
  t.scene('night');
  return {
    tick(dt) {
      if (over) { if ((over += dt) > 1 && over - dt <= 1) cast.get('miss-chau').goes(BY_OPEN.x, BY_OPEN.z, EAST, 1.2); if (over > 2.6) it.crooked = Math.max(0, it.crooked - dt * 0.6); if (over > 3.6 && t.quiet) t.done(); return; }
      if (!o.near(TIN, 26)) return; clock += dt; if (clock < 1.4) return;
      it.nav ??= new GridNav(fight.phys, { min: { x: 190.94, y: 249.6, z: 9.4 }, max: { x: 204.6, y: 255.4, z: 24 } });
      band.tick(); if (!called && band.men.some((f) => f?.awake)) { called = true; t.cue('six-guards'); }
      if (!band.left.length) { over = 0.001; it.hangs = 1; it.crooked = Math.max(it.crooked, 0.4); game.sound('hit_metal', BOX); }
    },
    to: () => (over ? null : band.to ?? TIN), count: () => (over ? null : band.count), end: () => band.end(), offers: () => [],
  };
}

// ---------------------------------------------------------------- after mission 18: two hundred months
const from = (eye: Vec, to: Vec, fov: number): Lens => ({ eye, look: { yaw: Math.atan2(eye.x - to.x, eye.z - to.z), pitch: Math.atan2(to.y - eye.y, Math.hypot(eye.x - to.x, eye.z - to.z)) }, fov });
/** the two of them with the tin between them, from along the counter; her hands; her, over his shoulder; him */
const BOTH = from(at(202.15, 17.35, 1.62), at(201.02, 15.5, 1.08), 46), HANDS = from(at(201.75, 14.95, 1.62), at(201.02, 15.62, 1), 42), HERS = from(at(202.0, 15.1, 1.5), at(200.45, 15.66, 1.34), 42), HIS = from(at(200.35, 16.35, 1.55), at(201.74, 15.8, 1.2), 44);
/** He sits, or stands, at the counter while that is said; `secs`: so long it goes on by itself when the last word is over */
function sees(t: Tools, talk: string, sits: boolean, cut: (line: string | null, after: number) => Lens, secs: number): boolean {
  const { o, cast } = t, id = `${ID}/${talk}`, said = o.game.talk(id), { armed } = o.game, st = { pos: { ...(sits ? SEAT : UP) }, facing: WEST, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: sits ? 'sit' : 'move', ...(sits ? { seat: TEA.seat } : {}), armed: false } as unknown as HeroState; let after = 0, over = false;
  const play: Playing = { hands: 'none', body: () => st, tick(dt) { if (!over) { if (said.tick(dt) !== 'on') { over = true; said.stop(); cast.talks(null); } return 'on'; } return (after += dt) > secs ? 'done' : 'on'; }, stop() { if (!over) said.stop(); }, lens() { const l = cut(o.game.line, after); return o.game.camera.aspect < 1 ? { ...l, fov: Math.min(76, l.fov + 14) } : l; } };
  if (!o.plays(play, (how) => { cast.talks(null); o.game.armed = armed; if (how !== 'done') return; o.game.put({ at: UP, facing: WEST }); const it = things.get(t); if (it) it.just = true; t.done(); })) { said.stop(); return false; } cast.talks(id); o.game.armed = false; return true;
}
/** she counts, and wants somebody to see it */
function count(t: Tools): Act { const it = things.get(t)!; let on = false; return { to: () => UP, tick(dt) { if (!on && t.o.near(UP, 5) && t.o.calm) on = sees(t, 'count', true, (line, after) => (line ? BOTH : after < 3.4 ? HANDS : BOTH), 7); if (on || it.counts > 0) it.counts += dt; } }; }
/** she puts it on, and leans on it */
function lid(t: Tools): Act { const it = things.get(t)!; let on = false; return { to: () => UP, tick(dt) { if (!on && t.o.near(UP, 5) && t.o.calm) on = sees(t, 'lid', false, (line) => (line === 'evening' ? HIS : line === 'minded' ? HERS : BOTH), 1.6); if (on || it.shuts > 0) it.shuts += dt; } }; }
/** She goes on with it as long as he is there. When he comes again it is a week later */
function week(t: Tools, fresh: boolean): Act {
  const it = things.get(t)!, { o, cast } = t, roof = o.visit.quests.chose(ID, 'pay') === 'roof'; let said = false; if (!fresh) it.just = false;
  return { tick(dt) {
    if (it.just) { if (roof) it.counts += dt; else it.shuts += dt; if (!o.near(TIN, 28)) { it.just = false; story.sets(t, null); } return; }
    if (!roof || said || !o.calm || !cast.has('miss-chau') || !o.near(TIN, 5)) return; said = true; t.scene('week-later'); t.cue('passing-by'); if (cast.has(PASSES)) { const [, to] = PAST; cast.get(PASSES).goes(to!.x, to!.z, PI, 1.25); }
  } };
}

// ---------------------------------------------------------------- once a picture, when all bodies stand
const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion();
/** a bone turned so that the next one lies towards that place */
function points(bone: THREE.Object3D, next: THREE.Object3D, to: THREE.Vector3): void {
  bone.updateWorldMatrix(true, true); bone.getWorldPosition(A); next.getWorldPosition(B).sub(A).normalize(); Q.setFromUnitVectors(B.clone(), A.subVectors(to, A).normalize()); bone.parent!.getWorldQuaternion(R); bone.quaternion.premultiply(R).premultiply(Q).premultiply(R.invert()); bone.updateMatrixWorld(true);
}
const TO = new THREE.Vector3(), ELBOW = new THREE.Vector3();
/** her hand is there: the upper arm a little under the straight line, the forearm to it */
function reaches(t: Tools, side: 'L' | 'R', to: Vec): void {
  const { bones, rig: { id } } = t.cast.get('miss-chau').body, arm = bones[id[`arm${side}`]]!, fore = bones[id[`fore${side}`]]!, hand = bones[id[`hand${side}`]]!; TO.set(to.x, to.y, to.z); arm.getWorldPosition(ELBOW).lerp(TO, 0.5); ELBOW.y -= 0.09; points(arm, fore, ELBOW); points(fore, hand, TO);
}
/** the big tin: what is still in it, what lies beside it, and where her hands are */
const EVERY = 1.7, ALL = 34;
function money(t: Tools, it: Things): void {
  const hers = t.cast.has('miss-chau') && Math.hypot(t.cast.get('miss-chau').pos.x - BEHIND.x, t.cast.get('miss-chau').pos.z - BEHIND.z) < 0.3, done = Math.min(1, it.counts / ALL);
  if (it.counts > 0) {
    it.twists.position.y = BIG.y + TALL - 0.025 - done * 0.2; it.stacks.forEach((g, i) => { g.visible = done * STACKS > i + 0.3; }); it.names.visible = true; it.names.scale.y = 0.006 + done * 0.05;
    // (one after the other: out of the tin, open, the paper to one side and the coin to the other)
    if (hers && done < 1) { const k = (it.counts % EVERY) / EVERY, go = (a: Vec, b: Vec, u: number): Vec => { const v = Math.min(1, Math.max(0, u)), e = v * v * (3 - 2 * v); return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e + Math.sin(e * PI) * 0.07, z: a.z + (b.z - a.z) * e }; }, over = { ...BIG, x: BIG.x - 0.15, y: BIG.y + TALL + 0.05 }, open = { x: BIG.x - 0.22, y: T + F + 0.31, z: BIG.z - 0.02 }, lay = (p: Vec): Vec => ({ x: p.x - 0.19, y: p.y + 0.06, z: p.z }); reaches(t, 'R', k < 0.35 ? go(lay(COINS), over, k / 0.35) : k < 0.6 ? go(over, { ...open, z: open.z - 0.035 }, (k - 0.35) / 0.2) : go({ ...open, z: open.z - 0.035 }, lay(COINS), (k - 0.6) / 0.35)); reaches(t, 'L', k < 0.55 ? go(lay(NAMES), { ...open, z: open.z + 0.035 }, (k - 0.2) / 0.25) : go({ ...open, z: open.z + 0.035 }, lay(NAMES), (k - 0.62) / 0.3)); }
  }
  if (it.shuts > 0) {
    const u = Math.min(1, it.shuts / 1.3), e = u * u * (3 - 2 * u), press = Math.min(1, Math.max(0, it.shuts - 1.3) * 2); it.lid.position.set(BIG.x - 0.02 * (1 - e), T + F + (TALL + 0.002) * e + Math.sin(e * PI) * 0.12, BIG.z + 0.36 * (1 - e)); it.lid.rotation.set(0, 0, 0);
    if (hers) { const y = it.lid.position.y + 0.05 - press * 0.01; reaches(t, 'L', { x: it.lid.position.x - 0.13, y, z: it.lid.position.z - 0.07 }); reaches(t, 'R', { x: it.lid.position.x - 0.13, y, z: it.lid.position.z + 0.07 }); }
  }
}
function each(t: Tools, dt: number): void {
  const it = things.get(t); if (!it) return; if (it.big.visible) money(t, it); if (it.frame.visible && !it.told && t.o.near(TIN, 5) && t.o.calm) { it.told = true; t.scene('late'); t.cue('no-slate'); } it.out += Math.max(-dt / 1.1, Math.min(dt / 1.1, it.wide - it.out)); it.cloth.visible = it.out > 0.08; it.cloth.scale.z = Math.max(0.08, it.out); if (!it.box.visible) return; const { cast, o: { game, visit } } = t, step = visit.quests.step(ID)?.id ?? null, { line } = game, late = visit.quests.past(ID, 'coin') && friday(t), hers = cast.has('miss-chau');
  // (she opens it the width of a hand while she says what is in it)
  const shows = step === 'cup' && (line === 'others' || line === 'hundred' || line === 'gentleman'), wide = late ? ALTOGETHER : shows ? A_HAND : 0; it.open += (wide - it.open) * Math.min(1, dt * (late ? 3 : 5));
  if (shows && !it.read) { it.read = true; t.o.mmo.note({ type: 'say', text: says('slate') }); }
  it.door.rotation.set(0, -it.open, -0.21 * it.hangs, 'YXZ'); it.slip.rotation.z = it.crooked;
  if (it.fits > 0) { const was = it.fits; it.fits += dt; if (was < 2.2 && it.fits >= 2.2) t.o.mmo.note({ type: 'say', text: says('other-half') }); if (was < 5 && it.fits >= 5) t.o.mmo.note({ type: 'say', text: says('other-half', 1) }); if (it.fits > 8.5) it.fits = 0; } it.half.visible = it.fits >= 2.2 && it.fits < 5; it.back.visible = it.fits >= 5;
  if (it.falls > 0 && it.falls < 1) { it.falls = Math.min(1, it.falls + dt / 0.55); const k = it.falls, g = it.coin.position; g.set(it.from.x + (TIN.x - it.from.x) * k, it.from.y + (TIN.y + 0.15 - it.from.y) * k + Math.sin(k * PI) * 0.16, it.from.z + (TIN.z - it.from.z) * k); it.coin.rotation.set(k * 14, 0.5, 0); } it.coin.visible = it.falls > 0 && it.falls < 1;
  it.rag.visible = it.wipes > 0; if (it.wipes > 0) { const k = Math.max(0, it.wiped - 1.1) * 4.2, p = at(TEA.x - 0.02 + Math.sin(k) * 0.08, it.wipes + Math.sin(k * 0.5) * 0.17, T + 0.002); it.rag.position.set(p.x, p.y, p.z); it.rag.rotation.y = Math.sin(k) * 0.4; if (hers && Math.abs(cast.get('miss-chau').pos.z - it.wipes) < 0.25) reaches(t, 'R', { ...p, y: p.y + 0.05 }); }
  else if (hers && shows && it.open > 0.03) reaches(t, 'L', { x: BOX.x + DEEP + Math.sin(it.open) * W * 0.92, y: BOX.y + H * 0.45, z: BOX.z + W / 2 - Math.cos(it.open) * W * 0.92 });
  const [stove, poured] = it.steam; for (const s of it.steam) s.time.value += dt; if (stove) stove.mesh.visible = true; if (poured) poured.mesh.visible = it.cup.visible;
}

export const story: Story = {
  quest: ID, giver: 'miss-chau',
  roles: { 'miss-chau': { seed: 5807, params: { sex: 1, age: 58, height: 1.57, build: 0.1, muscle: -0.1, skin: 0.4, face: { jawWidth: -0.2, fat: 0.1, cheek: 0.2, brow: -0.1, browTilt: 0.2, eyeSize: -0.1, noseLen: 0.1, lips: -0.3, chin: 0.1 } }, outfit: WEARS } },
  places: { 'chau-tea-counter': at(202.2, 16.3) },
  stands: { [`${ID}/cupboard`]: { at: at(202.12, 16.42), facing: WEST }, [`${ID}/friday`]: { at: at(202.12, 15.31), facing: WEST }, [`${ID}/settled`]: { at: at(202.12, 15.62), facing: WEST } },
  ways: Object.fromEntries(['giver', 'cup', 'coin', 'friday', 'night', 'settle', 'pay', 'count', 'lid'].map((step) => [step, IN])),
  acts: { coin: bet, friday: told, night, count, lid }, after: week,
  async begin(t) {
    const { props, cast, o: { game, visit: { quests } } } = t, wear = (game as unknown as { screen?: { wear?: Wear } }).screen?.wear, box = props.add(cupboard, BOX, EAST), door = props.add(leaf); box.add(door); door.position.set(-W / 2, 0, DEEP); door.visible = true;
    let picture: THREE.Texture | null = null; if (wear) { picture = await new THREE.TextureLoader().loadAsync(odds); picture.colorSpace = THREE.SRGBColorSpace; picture.anisotropy = 8; }
    const m = new THREE.MeshStandardNodeMaterial({ map: picture, roughness: 0.9, alphaTest: 0.5 }), slate = written([0, 0, 512, 320], 0.66, m), slip = written([0, 328, 200, 180], 0.2, m); slate.position.set(W / 2, 0.52, -0.024); slip.position.set(W / 2 + 0.04, 0.17, -0.026); door.add(slate, slip);
    // (the torn edges fit: a millimetre of paper to a point of the picture, and both tears lie in the same 14)
    const half = written([208, 328, 200, 180], 0.2, m), back = written([416, 328, 200, 180], 0.2, m); for (const p of [half, back]) { p.rotation.y = 0; p.visible = false; slip.add(p); } half.position.set(0.186, 0, 0.001); back.position.set(0.215, -0.01, 0.004);
    const lamps = [200.6].flatMap((x) => [14.9, 17.6].map((z) => ({ at: [x, F + 1.85, z] as const, colour: [1, 0.76, 0.44] as const, power: 30, reach: 6.5, kind: 'lamp' as const }))), steam = wear ? [[14.58, 14.16].map((z) => ({ at: [TEA.wall + 0.42, F + 1.05, z] as const, high: 0.55, wide: 0.09, thick: 0.4 })), [{ at: [CUP.x, CUP.y + 0.07, CUP.z] as const, high: 0.42, wide: 0.05, thick: 0.5 }]].map((all) => steamMesh(all, lamps, wear.dirt.noise)) : [];
    for (const s of steam) { s.mesh.visible = false; props.group.add(s.mesh); }
    const wipedOff = props.add(wiped), framed = props.add(frame, at(TEA.wall + 0.012, 15.98, 1.5), EAST), inside = [written([0, 328, 200, 180], 0.2, m), written([208, 328, 200, 180], 0.2, m)]; door.add(wipedOff); wipedOff.position.copy(slate.position); for (const [i, p] of inside.entries()) { p.rotation.y = 0; p.position.set(-0.093 + i * 0.186, 0, 0.0125); framed.add(p); }
    // (whoever sits there a week later is made only when it is a week later)
    if (quests.done(ID)) { const pay = quests.chose(ID, 'pay'); for (const who of pay === 'lid' ? GUESTS : [PASSES]) await cast.makes(who, GUEST[who]!, (g) => props.makes(g)); }
    things.set(t, { jars: ((g) => { box.add(g); g.visible = true; return g; })(props.add(jars)), blank: wipedOff, frame: framed, big: props.add(big, BIG), lid: props.add(lidOf), twists: props.add(twists, BIG), stacks: Array.from({ length: STACKS }, (_, i) => props.add(stack(i), { x: COINS.x - 0.05 + (i % 3) * 0.045, y: COINS.y, z: COINS.z + 0.07 - Math.floor(i / 3) * 0.05 })), names: props.add(names, NAMES), counts: 0, shuts: 0, just: false, told: false, cloth: props.add(cloth, { x: CLOTH[0], y: CLOTH[1], z: CLOTH[2] }, EAST), out: t.o.visit.quests.step(ID)?.id === 'night' ? 0 : 1, wide: 1, box, door, slate, slip, half, back, fits: 0, tin: props.add(tin, TIN), coin: props.add(coin), cup: props.add(poured, CUP), rag: props.add(rag), steam: steam as Things['steam'], open: 0, hangs: 0, crooked: 0, falls: 0, from: TIN, wipes: 0, wiped: 0, now: false, read: false, nav: null, takes: -1, picture });
    const mine = { draw: (dt: number) => each(t, dt), stop: () => undefined }; extras.set(t, mine); game.extras.add(mine);
  },
  sets(t, step) {
    const it = things.get(t)!, { cast, o: { visit: { quests } } } = t, over = quests.done(ID), gone = !over && quests.late(ID), there = quests.open(t.quest) || quests.on(ID) || over, late = quests.past(ID, 'coin') && friday(t), beaten = quests.past(ID, 'night'), pay = quests.chose(ID, 'pay');
    // the last part: the slate is wiped, and the big tin stands there; a week later as he said
    const last = beaten && (over || (quests.done('m18') && step !== null)), week = over && !it.just; it.blank.visible = last; it.slate.visible = !last; it.jars.visible = !(week && pay === 'lid'); it.frame.visible = gone; it.big.visible = gone || (last && !(week && pay === 'lid')); it.lid.visible = it.big.visible; it.twists.visible = last && !week; it.names.visible = week && pay === 'roof'; it.names.scale.y = 0.056; for (const g of it.stacks) g.visible = false;
    if (gone) it.lid.position.set(BIG.x, BIG.y + TALL + 0.002, BIG.z); else if (!it.just) { it.lid.position.set(BIG.x - 0.02, BIG.y, BIG.z + 0.36); it.twists.position.set(BIG.x, BIG.y + TALL - 0.025, BIG.z); if (week) it.counts = it.shuts = 0; else if (step !== 'count' && step !== 'lid') it.counts = it.shuts = 0; }
    for (const [i, who] of GUESTS.entries()) if (cast.made(who)) { if (week && pay === 'lid') cast.put(who, { x: TEA.stools, y: F, z: STOOLS[i]!, facing: WEST, sits: TEA.seat }); else cast.hide(who); } if (cast.made(PASSES)) { const [a] = PAST; if (week && pay === 'roof') cast.put(PASSES, { ...a!, facing: PI }); else cast.hide(PASSES); }
    it.wide = step === 'night' ? 0 : 1; it.box.visible = there; it.tin.visible = there && !last; it.slip.visible = late; const cup = late && !beaten, red = week && pay === 'lid'; it.cup.visible = cup || red; it.cup.position.set(CUP.x, CUP.y, red ? LAST.z : CUP.z); for (const s of it.steam) s.mesh.visible = false;
    if (gone) { cast.put('miss-chau', { ...BY_SHUT, facing: EAST }).bears = 'before'; return; } if (!there) return cast.hide('miss-chau'); if (late && !it.now) it.open = ALTOGETHER; it.hangs = beaten ? 1 : step === 'night' ? it.hangs : 0; if (beaten) it.crooked = 0;
    const to = step === 'night' ? BY_SIDE : last && !(week && pay === 'lid') ? BEHIND : late ? BY_OPEN : BY_SHUT, now = cast.has('miss-chau') && !it.now, her = now ? cast.get('miss-chau') : cast.put('miss-chau', { ...to, facing: EAST }); if (now && Math.hypot(her.pos.x - to.x, her.pos.z - to.z) > 0.05) her.goes(to.x, to.z, EAST, 1.2); her.bears = 'before';
  },
  /** The slip can be read as long as it hangs there. After mission 7 he has its other half in his pocket, and puts it to the first */
  beside(t) { const it = things.get(t); return it?.slip.visible && it.open > 2 && t.o.visit.quests.step(ID)?.id !== 'night' ? [{ id: `${ID} slip`, at: at(TEA.x, 16.85, 1), reach: 1.7, word: 'Read', press: () => { if (it.fits) return; t.o.mmo.note({ type: 'say', text: says('pinned-slip') }); const { quests } = t.o.visit; if (quests.done('m7') && quests.past(ID, 'night')) it.fits = 0.001; } }] : []; },
  end(t) { const mine = extras.get(t); if (mine) t.o.game.extras.delete(mine); things.get(t)?.picture?.dispose(); things.delete(t); },
};
const extras = new WeakMap<Tools, { draw(dt: number): void; stop(): void }>();
