// The old palace on the arches (missions/m11-m15.md, M15, parts 5 to 9): red pillars, gold screens, sixty people eating, and a round table by the window. No district
// has it, so it is a place of the mission's own. The hall, the kitchens behind it and the ledge outside are one place; the rail under the arches is a second.
// Nothing here ever points at what he could notice: who eats and who doesn't, whose boots match, how the room empties behind him. A first plain staging.
//
// Metres, y up. He comes in at +z. The window is at +x, over the valley; the kitchens are at -z, and the ledge runs on from them along the cliff.
import * as THREE from 'three/webgpu';
import type { Beat, BuildPlace, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import { angDiff, clamp } from '../../core/rng';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { SERGEANT } from '../../foes/clips/crew';
import type { GangRole } from '../../hero/gang';
import type { HeroState } from '../../hero/state';
import { dice } from '../../look/stand/street';
import { M } from '../../metrics';
import { says } from '../cabin';
import { FEI } from '../fei';
import { FONG } from '../folk';
import { flat, once } from '../m2/talks';
import { Set4 } from '../m4/build';
import { HO, PUBLIC, YUN } from '../m4/folk';
import { P, type Paint } from '../m4/paints';
import { headed, Standing, shot } from '../standing';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), PI = Math.PI;
export const PALACE = {
  hx: 11, front: 12, back: -16, high: 6,
  /** the round table by the window, his seat at it, and the table of the eight */ table: V(7.4, 0, -10.4), seat: V(6.1, 0, -10.4), eight: V(1.6, 0, -11.6),
  /** the bars that come down between them and him: from the window to `x`, and from there to the back wall */ bars: { x: 4.4, z: -7.6 },
  /** the kitchens, and the hatch at their end */ kitchen: { x0: -11, x1: -3, far: -31 }, hatch: { x: -8.6, half: 0.75 },
  /** the ledge along the cliff, where the duct crosses it, and its end */ ledge: { x0: -10, x1: -7.6, end: -92 }, duct: -62,
} as const;
/** the bites he takes before she speaks; s from one to the next; s he has to look at a thing until he has seen it, and how near the middle of the picture (rad) */
export const EATS = { bites: 3, every: 2.6, seen: 1, near: 0.2 } as const;
/** so many blades, the second half when so many of the first are left; what the bars take (s) */
export const BLADES = { each: 4, left: 1, bars: 3, level: 15, /** behind him on the ledge, and s between them */ after: 6, every: 1.5 } as const;
const GOLD: Paint = { ...P.brass, tint: [1, 0.72, 0.3] }, RED: Paint = P.red, STEEL: Paint = { scan: 'plain', tint: [0.5, 0.54, 0.56], metal: 1, wet: 0.4 }, STONE: Paint = { ...P.cast, tint: [0.6, 0.54, 0.46] };
/** the other tables: where, and how many sit there */
const TABLES = [[-6.5, 6.4, 4], [0.2, 6.8, 4], [6.6, 5.6, 4], [-7, 0.2, 4], [-0.4, 0.6, 3], [6.8, -1.6, 3], [-6.8, -6.6, 4], [-6.6, -12.4, 3]] as const;

function valley(s: Set4, r: () => number, x: number): void { for (let i = 0; i < 330; i++) { const y = -70 + r() * 70, z = -140 + r() * 190, w = r() < 0.7; s.shape.box([x + r() * 26, y, z], [x + 26.5, y + 1.2, z + 1], { scan: 'plain', tint: w ? [1, 0.66, 0.34] : [0.6, 0.85, 1], glow: 0.25 + 0.4 * r() }); } for (let i = 0; i < 18; i++) { const z = -140 + i * 11; s.shape.box([x + 27, -90, z - 5], [x + 40, -8 + r() * 46, z + 5], { ...P.cast, tint: [0.3, 0.34, 0.42] }); } }
export const palace: BuildPlace = () => {
  const s = new Set4(), { shape } = s, r = dice(1531), { hx, front, back, high, table, eight, kitchen: k, hatch, ledge } = PALACE;
  s.floor(-hx, hx, 0, back, front, { ...P.wood, tint: [0.5, 0.34, 0.24], wet: 0.4 }); s.box(-hx - 0.5, hx + 0.5, high, high + 0.4, back - 0.5, front + 0.5, { ...P.red, tint: [1.3, 0.35, 0.28] }, { clear: true });
  s.box(-hx - 0.4, -hx, 0, high, back, front, RED); for (const [a, b] of [[-hx, -1.6], [1.6, hx]] as const) s.box(a, b, 0, high, front, front + 0.4, RED); s.box(-1.6, 1.6, 3.4, high, front, front + 0.4, RED); s.box(-1.8, 1.8, 0, 3.4, front + 2.4, front + 2.7, GOLD); s.floor(-1.8, 1.8, 0, front, front + 2.7, P.stone);
  // the back wall with the service door; and the window over the valley, in panes, a low sill under it
  for (const [a, b] of [[-hx, k.x0 + 2.2], [k.x0 + 4, hx]] as const) s.box(a, b, 0, high, back - 0.4, back, RED); s.box(k.x0 + 2.2, k.x0 + 4, 2.5, high, back - 0.4, back, RED);
  s.box(hx, hx + 0.3, 0, 0.7, back, front, P.wood); s.box(hx, hx + 0.3, 4.6, high, back, front, RED); s.box(hx + 0.1, hx + 0.16, 0.7, 4.6, back, front, STEEL, { unseen: true, clear: true }); for (let z = back; z <= front; z += 2) shape.box([hx, 0.7, z - 0.06], [hx + 0.2, 4.6, z + 0.06], P.wood); for (const y of [2, 3.3]) shape.box([hx + 0.05, y, back], [hx + 0.14, y + 0.05, front], P.wood);
  for (const x of [-3.6, 3.6]) for (const z of [8.8, 3.2, -3.4]) { s.box(x - 0.28, x + 0.28, 0, high, z - 0.28, z + 0.28, RED, { bevel: 0.12 }); shape.box([x - 0.36, 0, z - 0.36], [x + 0.36, 0.3, z + 0.36], GOLD); shape.box([x - 0.34, high - 0.5, z - 0.34], [x + 0.34, high, z + 0.34], GOLD); }
  for (const [x, z] of [[-9.4, 3.4], [-9.4, -3.4], [9.2, 2]] as const) { s.box(x - 0.05, x + 0.05, 0, 2.2, z - 1.4, z + 1.4, GOLD); for (let q = -1.2; q < 1.3; q += 0.4) shape.box([x - 0.07, 0.3, z + q - 0.02], [x + 0.07, 2, z + q + 0.02], RED); }
  // the carp pool, under its rail
  s.box(-1.4, 1.4, 0, 0.42, -4.6, -2.4, STONE, { bevel: 0.05 }); shape.box([-1.2, 0.4, -4.4], [1.2, 0.44, -2.6], { scan: 'plain', tint: [0.05, 0.16, 0.16], wet: 1 });
  const round = (x: number, z: number, R: number): void => { s.box(x - R * 0.75, x + R * 0.75, 0, 0.76, z - R * 0.75, z + R * 0.75, P.wood, { unseen: true }); shape.tube([[x, 0.7, z], [x, 0.76, z]], R, { scan: 'plain', tint: [0.62, 0.1, 0.07], wet: 0.2 }, 30, true); shape.tube([[x, 0, z], [x, 0.7, z]], 0.12, P.wood, 12); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.4; shape.tube([[x + Math.sin(a) * R * 0.62, 0.76, z + Math.cos(a) * R * 0.62], [x + Math.sin(a) * R * 0.62, 0.81, z + Math.cos(a) * R * 0.62]], 0.07, P.counter, 14, true); } };
  for (const [x, z] of TABLES) { round(x, z, 0.9); s.lamp([x, 3.1, z], [1, 0.7, 0.36], 14, 8); } round(eight.x, eight.z, 1.15); s.lamp([eight.x, 3.1, eight.z], [1, 0.7, 0.36], 15, 8); s.lamp([table.x, 2.9, table.z], [1, 0.76, 0.46], 24, 9);
  // the kitchens: an aisle between forty woks, and the hatch at the end
  s.floor(k.x0, k.x1, 0, k.far, back, { ...P.tile, wet: 0.7 }); s.box(k.x0 - 0.4, k.x0, 0, 4, k.far, back, P.tile); s.box(k.x1, k.x1 + 0.4, 0, 4, k.far, back, P.tile); s.box(k.x0 - 0.4, k.x1 + 0.4, 4, 4.3, k.far, back, P.tile, { clear: true }); for (const [a, b] of [[k.x0, hatch.x - hatch.half], [hatch.x + hatch.half, k.x1]] as const) s.box(a, b, 0, 4, k.far - 0.4, k.far, P.tile); s.box(hatch.x - hatch.half, hatch.x + hatch.half, 2.1, 4, k.far - 0.4, k.far, P.tile);
  for (const x of [-6.6, -4.6]) { s.box(x - 0.45, x + 0.45, 0, 0.88, -28.4, -18.6, STEEL); for (let z = -28; z < -18.8; z += 0.95) { shape.tube([[x, 0.88, z], [x, 0.98, z]], 0.3, P.iron, 18, true); shape.box([x - 0.12, 0.84, z - 0.12], [x + 0.12, 0.89, z + 0.12], { scan: 'plain', tint: [1, 0.4, 0.1], glow: 0.8 }); } } for (const z of [-20, -25, -29.6]) s.lamp([-8.6, 3.3, z], [1, 0.8, 0.56], 18, 9);
  // the ledge: a rock wall at one hand, arches going down at the other
  s.floor(ledge.x0, ledge.x1, 0, ledge.end, k.far, STONE, 0.7); s.box(ledge.x0 - 8, ledge.x0, -40, 24, ledge.end - 14, k.far - 0.4, { ...STONE, tint: [0.4, 0.38, 0.36] }); for (let z = k.far - 4; z > ledge.end; z -= 9) { shape.box([ledge.x0, -40, z - 0.9], [ledge.x1 - 0.2, -0.7, z + 0.9], STONE); shape.box([ledge.x0, -2.4, z - 4.5], [ledge.x1 - 0.25, -0.7, z + 4.5], STONE, { bevel: 0.3 }); shape.lamp({ at: [ledge.x0 + 0.5, 2.6, z], colour: [0.6, 0.72, 1], power: 9, reach: 8, kind: 'lamp' }); }
  // the duct, as wide as a door, out of the rock and on up the cliff: warm, and birds asleep on it
  s.box(ledge.x0, ledge.x0 + 1.15, 0, 1.5, PALACE.duct - 0.55, PALACE.duct + 0.55, STEEL, { bevel: 0.05 }); shape.box([ledge.x0 - 0.1, 1.5, PALACE.duct - 0.55], [ledge.x0 + 1, 22, PALACE.duct + 0.55], STEEL, { bevel: 0.05 }); for (let y = 2.4; y < 21; y += 2.2) shape.box([ledge.x0 - 0.1, y, PALACE.duct - 0.6], [ledge.x0 + 1.06, y + 0.1, PALACE.duct + 0.6], STEEL); for (let i = 0; i < 9; i++) shape.tube([[ledge.x0 + 0.9, 1.56, PALACE.duct - 0.45 + i * 0.11], [ledge.x0 + 0.9, 1.68, PALACE.duct - 0.45 + i * 0.11]], 0.045, { scan: 'plain', tint: [0.35, 0.33, 0.32], wet: 0 }, 9, true); shape.box([ledge.x0 + 1.1, 0.002, PALACE.duct - 0.4], [ledge.x0 + 1.5, 0.02, PALACE.duct + 0.35], { scan: 'plain', tint: [0.86, 0.84, 0.76], wet: 0 }, { bevel: 0.01 });
  valley(s, r, 26); const bars = grille();
  return { look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: [...s.solids, ...BARS] }, solids: s.light, lamps: shape.lamps, things: [bars], gone: -12, lights: { clock: 20.6, faces: 0.75 }, marks: { start: { at: V(0, 0.02, front + 1.2), facing: PI }, seat: { at: { ...PALACE.seat, y: 0.02 }, facing: PI / 2 }, fight: { at: V(2.8, 0.02, -6.4), facing: -PI * 0.75 }, kitchen: { at: V(k.x0 + 3.1, 0.02, back - 1.6), facing: PI } }, box: { min: V(-hx, -1, ledge.end), max: V(hx, 2, front + 2) } };
};
/** the bars, solid from the beginning and lifted out of the way until they come down: they may only stand there in the fight */
const BARS: readonly Solid[] = (() => { const s = new Set4(), { bars: b, hx, back } = PALACE, p: Paint = STEEL; s.box(b.x - 0.05, b.x + 0.05, 0, 4, back, b.z, p); s.box(b.x, hx, 0, 4, b.z - 0.05, b.z + 0.05, p); return s.solids.map((q) => ({ ...q, of: 'm15-bars' })); })();
function grille(): THREE.Group { const g = new THREE.Group(), { bars: b, hx, back } = PALACE, m = new THREE.MeshStandardNodeMaterial({ color: 0x3a3a3e, roughness: 0.5, metalness: 0.8 }), rod = new THREE.CylinderGeometry(0.018, 0.018, 4, 7).translate(0, 2, 0), at: [number, number][] = []; g.name = 'the bars'; g.visible = false; for (let z = back + 0.1; z < b.z; z += 0.16) at.push([b.x, z]); for (let x = b.x; x < hx; x += 0.16) at.push([x, b.z]); const many = new THREE.InstancedMesh(rod, m, at.length), q = new THREE.Matrix4(); at.forEach(([x, z], i) => many.setMatrixAt(i, q.makeTranslation(x, 0, z))); many.castShadow = true; many.frustumCulled = false; g.add(many); for (const y of [0.9, 2.1, 3.4]) for (const [x, z, w, d] of [[b.x, (back + b.z) / 2, 0.05, b.z - back], [(b.x + hx) / 2, b.z, hx - b.x, 0.05]] as const) { const t = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), m); t.position.set(x, y, z); g.add(t); } return g; }
/** down or up: what is seen and what is solid */
const lets = (game: Game, down: boolean): void => { const { phys } = game.fight, g = game.scene.getObjectByName('the bars'), gone = phys.isGone('m15-bars'); if (g) g.visible = down; if (!down && !gone) phys.removeBuilding('m15-bars'); if (down && gone) { phys.restoreBuilding('m15-bars'); const id = phys.loadedCells()[0]; if (id !== undefined) phys.addBuilding(id, 'm15-bars', BARS); } };

// ---------------------------------------------------------------- the people
const JACKET = [0.07, 0.075, 0.095] as const, BOOT = [0.11, 0.05, 0.03] as const;
/** large men in new jackets, and their boots all match */
const blade = (i: number): GangRole => { const r = PUBLIC[(i * 2) % PUBLIC.length]!; return { ...r, seed: 1540 + i, params: { ...r.params, sex: 0, age: 30 + i * 2, height: 1.82, build: 0.35, muscle: 0.8 }, outfit: { ...r.outfit, coat: { ...r.outfit.coat, col: [...JACKET], trim: [...JACKET] }, trousers: [0.05, 0.05, 0.06], boots: { ...r.outfit.boots, col: [...BOOT] } } } as GangRole; };
const waiter = (i: number): GangRole => { const r = PUBLIC[(i * 3 + 1) % PUBLIC.length]!; return { ...r, seed: 1560 + i, outfit: { ...r.outfit, coat: { ...r.outfit.coat, col: [0.62, 0.6, 0.54], trim: [0.3, 0.05, 0.04] } } } as GangRole; };
export const cast = once((game: Game) => {
  const put = (role: GangRole, x: number, z: number, facing: number, sits = false, idle = true): Standing => { const s = new Standing(game.scene, role, { x, z, facing }); if (sits) { s.st.mode = 'sit'; s.st.seat = 0.46; } if (idle) s.idle = game.camera; game.extras.add(s); return s; };
  const about = (x: number, z: number, R: number, n: number, i: number, role: (k: number) => GangRole): Standing[] => Array.from({ length: n }, (_, k) => { const a = (k / n) * PI * 2 + 0.5 + i; return put(role(k), x + Math.sin(a) * R, z + Math.cos(a) * R, a + PI, true); });
  const { table: t, eight: e } = PALACE, guests = TABLES.map(([x, z, n], i) => about(x, z, 1.35, n, i, (k) => ({ ...PUBLIC[(i * 3 + k) % PUBLIC.length]!, seed: 1600 + i * 7 + k }) as GangRole)), men = about(e.x, e.z, 1.6, 8, 0, blade);
  const fong = put(FONG, t.x + 1.3, t.z, -PI / 2, true, false), yun = put(YUN, t.x, t.z - 1.3, 0, true, false), fei = put(FEI, t.x, t.z + 1.3, PI, true, false), ho = put(HO, 9.6, -14.4, -1, false, false), guards = [0, 1, 2, 3].map((i) => put({ ...SERGEANT, seed: 1570 + i } as GangRole, -8 + i * 0.7, -14.8, 0)), waiters = [0, 1, 2].map((i) => put(waiter(i), -4.6 + i * 3.2, 4.2 - i * 3.6, 1 + i)), cooks = [0, 1, 2, 3].map((i) => put(waiter(4 + i), i % 2 ? -3.6 : -5.6, -20 - i * 2.3, i % 2 ? -PI / 2 : PI / 2)), girl = put(waiter(9), 2.6, PALACE.front - 1.4, -2.2);
  if (typeof document !== 'undefined') { void headed(yun.body, 'yun'); void headed(fei.body, 'fei'); void headed(fong.body, 'mrs-fong'); void headed(ho.body, 'ho'); }
  return { guests, men, fong, yun, fei, ho, guards, waiters, cooks, girl };
});
type Cast = ReturnType<typeof cast>;
/** the room at the beginning of a beat: so many tables have gone home; the eight, the three at his table, the guards */
function room(game: Game, o: { gone: number; eight: boolean; table: boolean; taken?: boolean }): Cast {
  const c = cast(game), { table: t } = PALACE; c.guests.forEach((g, i) => { for (const s of g) s.hide(i < o.gone); }); for (const s of c.men) s.hide(!o.eight); for (const s of [c.fong, c.yun, c.fei]) { s.hide(!o.table); s.looks = s.speaks = null; s.st.mode = 'sit'; s.st.seat = 0.46; s.st.tied = false; }
  c.fong.put(t.x + 1.3, t.z, -PI / 2); c.yun.put(t.x, t.z - 1.3, 0); c.fei.put(t.x, t.z + 1.3, PI); c.ho.hide(!o.taken); for (const g of c.guards) g.hide(true); for (const w of c.waiters) w.hide(o.gone >= TABLES.length); return c;
}
/** so many of the three things he had a look at, and which */
const looked = new WeakMap<Game, Set<string>>();
const seat = (game: Game, eats: number, lay = 0): HeroState => { const { seat: p, table: t } = PALACE, up = Math.sin(clamp(eats, 0, 1) * PI); void game; return { pos: { x: p.x, y: -M.bodySkin, z: p.z }, facing: PI / 2, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'sit', seat: 0.46, armed: false, action: null, clip: null, blow: null, contact: { weight: 1, right: { x: t.x - 0.75 - 0.28 * up, y: 0.84 + 0.42 * up - 0.03 * lay, z: t.z + 0.16 - 0.1 * up, curl: 0.7 }, left: { x: t.x - 0.8, y: 0.8, z: t.z - 0.2, curl: 0.4 } } }; };
/** over the table: whoever has the word, from the other side of it */
const across = (game: Game, c: Cast, last: string): Lens => { const { table: t, seat: h } = PALACE, k = game.camera.aspect, w = last === 'tao' ? h : last === 'yun' ? c.yun.pos : last === 'fei' ? c.fei.pos : c.fong.pos, x = t.x - w.x, z = t.z - w.z, d = Math.hypot(x, z) || 1; return shot(V(w.x + (x / d) * 1.75 + (z / d) * 0.55, 1.42, w.z + (z / d) * 1.75 - (x / d) * 0.55), V(w.x, 1.14, w.z), 40, k); };

// ---------------------------------------------------------------- the beats
/** The doorman isn't counting. So Tao does: three people, three clicks. Then to the round table, where a fish waits with its head towards him */
export const supper: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); game.light.reset(); lets(game, false); const c = room(game, { gone: 0, eight: true, table: true }), { hero } = game; let n = 0, t = 0, ticket = false, talk: Playing | null = null, last = 'fong'; const who = (): string | null => says('m15/fish', game.line); c.girl.looks = () => (flat(c.girl.pos, hero.pos) < 5 ? hero.pos : c.fong.pos);
  const near = (): boolean => n >= 3 && flat(hero.pos, PALACE.seat) < 1.9;
  return {
    get hands() { return talk ? 'none' as const : 'walk' as const; }, skip() { talk?.skip?.(); }, get count() { return n && !talk ? `In ${n}` : null; },
    get prompt() { return talk ? null : n < 3 ? { press: 'interact' as const, text: 'Click' } : near() ? { press: 'interact' as const, text: 'Sit down' } : null; },
    lens: () => (talk ? across(game, c, last) : null), draw: (dt, k) => talk?.draw?.(dt, k), body: () => (talk ? seat(game, 0) : null),
    tick(dt) { t += dt; last = who() ?? last; if (talk) return talk.tick(dt); if (!ticket && n >= 3 && hero.pos.z < PALACE.front - 1) { ticket = true; game.cue('ticket'); } if (game.hand.consume('interact')) { if (n < 3) { n++; game.click('in'); game.sound('table_tap', hero.pos); } else if (near()) { game.put('seat'); talk = game.talk('fish'); for (const s of [c.fong, c.yun, c.fei]) s.speaks = () => who() === (s === c.fong ? 'fong' : s === c.yun ? 'yun' : 'fei'); } } return 'on'; },
    stop() { talk?.stop(); c.girl.looks = null; for (const s of [c.fong, c.yun, c.fei]) s.speaks = null; },
  };
};
/** Now he can eat, and he can look, as long as he likes. Three bites, and she speaks */
export const table: Beat = ({ game }) => {
  game.put('seat'); game.light.reset(); lets(game, false); const c = room(game, { gone: 1, eight: true, table: true }), { hero } = game, seen = new Set<string>(), held: Record<string, number> = {}; looked.set(game, seen); hero.rooted = true; let bites = 0, since = 0, t = 0, gone = 1, talk: Playing | null = null, last = 'fong'; const who = (): string | null => says('m15/sold', game.line);
  c.fei.looks = () => V(PALACE.table.x, -0.6, PALACE.table.z + 0.5); c.yun.looks = () => (seen.has('eight') ? c.men[0]!.pos : hero.pos); c.fong.looks = () => hero.pos;
  const looks = (id: string, at: Vec, dt: number): void => { if (seen.has(id)) return; const e = game.cam.yaw + PI, x = at.x - hero.pos.x, z = at.z - hero.pos.z, off = Math.abs(angDiff(e, Math.atan2(x, z))); held[id] = off < EATS.near ? (held[id] ?? 0) + dt : 0; if (held[id]! > EATS.seen) { seen.add(id); if (id === 'eight') game.mark('eight', 'seen'); } };
  const behind = V(-4, 0, 0);
  const playing: Playing = {
    get hands() { return talk ? 'none' as const : 'walk' as const; }, skip() { talk?.skip?.(); }, get prompt() { return !talk && since > (bites ? EATS.every : 0.8) ? { press: 'interact' as const, text: 'Eat' } : null; }, shot: { boom: 0.72, rise: -0.42 },
    lens: () => (talk ? across(game, c, last) : null), draw: (dt, k) => talk?.draw?.(dt, k), body: () => seat(game, since / 1.3),
    tick(dt) {
      t += dt; since += dt; last = who() ?? last; if (talk) return talk.tick(dt); looks('eight', PALACE.eight, dt); looks('bowl', V(PALACE.table.x + 0.62, 0, PALACE.table.z), dt); looks('tables', behind, dt);
      // (politely, one table at a time, and only while he does not look that way)
      if (t > 7 * gone && gone < TABLES.length - 3 && Math.abs(angDiff(game.cam.yaw + PI, Math.atan2(behind.x - hero.pos.x, behind.z - hero.pos.z))) > 0.7) { for (const s of c.guests[gone]!) s.hide(true); gone++; }
      if (playing.prompt && game.hand.consume('interact')) { bites++; since = 0; game.sound('table_tap', PALACE.table); } if (bites >= EATS.bites && since > EATS.every) { if (!seen.has('eight')) game.mark('eight', 'unseen'); hero.rooted = false; talk = game.talk('sold'); c.fong.speaks = () => who() === 'fong'; } return 'on';
    },
    stop() { talk?.stop(); hero.rooted = false; for (const s of [c.fong, c.yun, c.fei]) s.looks = s.speaks = null; },
  };
  return Object.assign(playing, { seen });
};
/** Four bites and no timer. The last child is carried out; then he lays the chopsticks across the bowl, and it starts when he does that */
export const chopsticks: Beat = ({ game }) => {
  game.put('seat'); game.light.reset(); lets(game, false); const c = room(game, { gone: TABLES.length - 2, eight: true, table: true }), { yun, fei, fong, guards } = c, { hero } = game; let bites = 0, since = 0, laid = 0; hero.rooted = true; yun.looks = () => (bites >= 3 ? V(PALACE.hx, 0, PALACE.table.z) : c.men[2]!.pos);
  const ready = (): boolean => since > (bites === 4 ? 4.2 : bites ? EATS.every : 1), playing: Playing = {
    hands: 'none', get prompt() { return laid || !ready() ? null : { press: 'interact' as const, text: bites < 4 ? 'Eat' : 'Lay the chopsticks across the bowl' }; }, skip() { since = 9; if (bites < 4) bites = 4; },
    lens(): Lens { const k = game.camera.aspect, { table: q, seat: h } = PALACE; if (laid) return shot(V(q.x - 0.5, 1.35, q.z + 0.5), V(q.x - 0.75, 0.8, q.z), 34, k); if (bites === 1) return shot(V(h.x - 0.4, 1.6, h.z + 0.5), V(yun.pos.x, 1.2, yun.pos.z), 44, k); if (bites === 2) return shot(V(h.x - 0.3, 1.5, h.z - 0.4), V(fong.pos.x, 1.35, fong.pos.z), 42, k); if (bites === 4 && since > 1) return shot(V(h.x + 0.6, 1.55, h.z - 0.5), V(-2, 1.2, 3), 46, k); return across(game, c, 'tao'); },
    body: () => seat(game, since / 1.3, laid ? 1 : 0),
    tick(dt) {
      since += dt; if (laid) return (laid += dt) > 1.1 ? 'done' : 'on'; if (!playing.prompt || !game.hand.consume('interact')) return 'on'; if (bites === 4) { laid = 0.001; game.sound('table_tap', PALACE.table); return 'on'; } bites++; since = 0; game.sound('table_tap', PALACE.table);
      if (bites === 1) { game.cue('bite-1'); guards.slice(0, 2).forEach((g, i) => { g.hide(false); const at = i ? fei.pos : yun.pos, k = i ? 0.55 : -0.55; g.put(at.x, at.z + k * 1.6, i ? PI : 0); g.goes(at.x, at.z + k, i ? PI : 0); }); }
      if (bites === 2) { game.cue('bite-2'); fong.st.mode = 'move'; fong.st.seat = undefined; fong.goes(PALACE.table.x + 1.9, PALACE.table.z + 2.2, -2); for (const s of c.guests[TABLES.length - 2]!) s.hide(true); } if (bites === 3) { yun.looks = () => (since < 1.2 ? hero.pos : V(PALACE.hx, 0, PALACE.table.z)); fong.goes(3, 9.5, 0); }
      if (bites === 4) for (const [i, s] of c.guests[TABLES.length - 1]!.entries()) { s.st.mode = 'move'; s.st.seat = undefined; s.put(-3 + i * 0.7, 3 + i * 0.6, 0); s.goes(-0.4 + i * 0.4, PALACE.front + 1.6, 0, 2); } return 'on';
    },
    stop() { hero.rooted = false; yun.looks = null; for (const s of c.guests[TABLES.length - 1]!) { s.st.mode = 'sit'; s.st.seat = 0.46; } },
  };
  return playing;
};
/** They are hired blades, and they want him dead. The bars come down, and what is behind them he can only see */
export const dining: Beat = ({ game, tries }) => {
  game.put('fight'); game.light.reset(); const c = room(game, { gone: TABLES.length, eight: false, table: true, taken: true }), { yun, fei, fong, ho, guards } = c, { fight, hero } = game; fong.hide(true); lets(game, true); game.sound('land_heavy', V(PALACE.bars.x, 1, PALACE.bars.z)); game.cam.shake(0.4); game.enter('dining-room'); const men: Foe[] = [], seen = looked.get(game)?.size ?? (game.chose('eight') === 'seen' ? 1 : 0); let wave = 0, t = 0, leans = -1, end = 0;
  const { table: q } = PALACE; for (const s of [yun, fei]) { s.st.mode = 'move'; s.st.seat = undefined; } fei.st.mode = 'cower'; fei.put(q.x, q.z + 1.2, 0); yun.put(PALACE.hx - 0.7, q.z - 1, -PI / 2); guards.forEach((g, i) => { g.hide(false); g.put([q.x + 0.5, 8.4, 9.4, 6][i]!, [q.z + 1.5, -13.6, -9, -14][i]!, [-2, 0, -2.4, 0.4][i]!); }); ho.put(9.7, -14.6, -0.6); yun.looks = () => fei.pos;
  void game.readies?.({ knives: 2, dashsword: 2 }).catch(() => { /* then they are made when they come */ });
  const comes = (): void => { for (let i = 0; i < BLADES.each; i++) { const a = -0.9 + i * 0.6, f = fight.spawn('cleaver_boy', BLADES.level, V(PALACE.eight.x - 3 - Math.cos(a) * 1.4, 0.02, (wave ? 2 : -11) + Math.sin(a) * 3.4), { own: OWN[i % 2 ? 'dashsword' : 'knives'], facing: 0, committed: true }); f.wake(); /* (whom he had a good look at he reaches first) */ if (!wave && i < seen) f.hold(2.6); men.push(f); } wave++; }; comes();
  const up = (): number => men.filter((f) => f.alive && !f.gone).length, playing: Playing = {
    get hands() { return end ? 'none' as const : 'all' as const; }, count: null,
    // (the lens turns to the bars when nobody is left to strike at him)
    lens(): Lens | null { return leans >= 0 && leans < BLADES.bars ? shot(V(3.4, 1.9, -5.2), V(8.2, 0.95, -11.2), 48, game.camera.aspect) : null; },
    tick(dt) {
      if (fight.fighter.down) return 'lost'; t += dt; if (wave === 1 && up() === 0 && leans < 0) { leans = 0; game.cue('yun-is-held'); yun.goes(q.x + 1.4, q.z + 0.4, -2.4, 3); ho.goes(q.x + 1.9, q.z + 0.1, -1.4, 2.4); }
      if (leans >= 0 && leans < BLADES.bars) { leans += dt; if (leans > 1.7) yun.st.tied = true; if (leans >= BLADES.bars) comes(); } if (wave === 2 && up() === 0) end += dt; void tries; return end > 1.2 ? 'done' : 'on';
    },
    stop() { for (const f of men) if (!f.gone) fight.remove(f); yun.looks = null; lets(game, false); },
  };
  return Object.assign(playing, { men });
};
/** Nobody speaks. Through the kitchens, out at the hatch, along the ledge past a duct that is warm, and off the end of it */
export const out: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('kitchen'); game.light.reset(); lets(game, false); const c = room(game, { gone: TABLES.length, eight: false, table: false }), { fight, hero } = game, { hatch, kitchen: k, ledge, duct } = PALACE, men: Foe[] = [], cook = c.cooks[0]!; let t = 0, birds = false; cook.put(hatch.x + 1.7, k.far + 1.6, PI); cook.looks = () => hero.pos; void game.readies?.({ knives: 3, dashsword: 3 }).catch(() => { /* then they are made when they come */ });
  const outside = (): boolean => hero.pos.z < k.far - 0.5, playing: Playing = {
    get prompt() { return outside() && hero.pos.z < ledge.end + 9 ? { press: 'jump' as const, text: 'Off the end of it' } : null; },
    tick(dt) {
      if (fight.fighter.down) return 'lost'; t += dt; if (men.length < BLADES.after && t > 1.2 + men.length * BLADES.every) { const f = fight.spawn('cleaver_boy', BLADES.level, V(PALACE.kitchen.x0 + 3.1, 0.02, PALACE.back + 1), { own: OWN[men.length % 2 ? 'dashsword' : 'knives'], facing: PI, committed: true }); f.wake(); men.push(f); }
      if (!birds && Math.abs(hero.pos.z - duct) < 2) { birds = true; game.sound('rustle', V(ledge.x0 + 1, 1.6, duct)); } return hero.pos.z < ledge.end - 0.2 && hero.pos.y < -1.2 ? 'done' : 'on';
    },
    stop() { cook.looks = null; for (const f of men) if (!f.gone) fight.remove(f); },
  };
  return Object.assign(playing, { men });
};

// ---------------------------------------------------------------- the rail under the arches
export const rail: BuildPlace = () => {
  const s = new Set4(), { shape } = s, r = dice(1533); s.floor(-6, 6, 0, -1.6, 4, STONE, 0.8, { wet: true }); s.box(-6, 6, 0, 9, 4, 5, STONE); for (const x of [-6, 5.7]) s.box(x, x + 0.3, 0, 4, -1.6, 4, STONE); s.box(-6, 6, 0, 1.02, -1.7, -1.6, STEEL, { unseen: true, clear: true }); for (const y of [0.55, 1.02]) shape.tube([[-6, y, -1.65], [6, y, -1.65]], 0.03, P.iron, 8, true); for (let x = -6; x <= 6; x += 1.5) shape.tube([[x, 0, -1.65], [x, 1.02, -1.65]], 0.025, P.iron, 7);
  for (const x of [-11, 0, 11]) { shape.box([x - 1.4, -50, 4.4], [x + 1.4, 16, 8], STONE); } shape.box([-30, 14, 4.2], [30, 18, 9], STONE); shape.lamp({ at: [-3.4, 2.8, 3.4], colour: [1, 0.74, 0.44], power: 14, reach: 9, kind: 'lamp' });
  for (let i = 0; i < 420; i++) { const x = -110 + r() * 220, y = -60 + r() * 96, z = -70 - r() * 40, w = r() < 0.7; shape.box([x, y, z], [x + 1.1, y + 1.3, z + 0.4], { scan: 'plain', tint: w ? [1, 0.66, 0.34] : [0.6, 0.85, 1], glow: 0.2 + 0.4 * r() }); }
  // the wire and one thick cable, to the same mast; there the wire turns off level, and the cable goes on up into the cloud
  shape.tube([[-70, 22, -50], [34, 44, -62]], 0.07, P.iron, 6); shape.tube([[34, 44, -62], [90, 45, -60]], 0.07, P.iron, 6); shape.tube([[-70, 19, -51], [34, 42, -63], [58, 96, -74]], 0.32, P.iron, 9); shape.box([33.4, 6, -63.6], [34.6, 47, -62.4], P.iron);
  const lift = new THREE.Group(), add = (g: THREE.BufferGeometry, m: THREE.Material, y = 0, x = 0): void => { const q = new THREE.Mesh(g, m); q.position.set(x, y, 0.86); lift.add(q); }; lift.name = 'the lift'; add(new THREE.BoxGeometry(3.4, 2.4, 1.7).translate(0, 0, -0.86), new THREE.MeshStandardNodeMaterial({ color: 0xb9b4a6, roughness: 0.5 })); add(new THREE.PlaneGeometry(2.8, 1.1), new THREE.MeshBasicNodeMaterial({ color: 0x9b8a5c }), 0.2); add(new THREE.CircleGeometry(0.24, 16), new THREE.MeshBasicNodeMaterial({ color: 0xff7a1a }), 0.05, -0.5); add(new THREE.CircleGeometry(0.24, 16), new THREE.MeshBasicNodeMaterial({ color: 0x18c8c0 }), 0.05, 0.45);
  return { look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, things: [lift], gone: -8, lights: { clock: 21.6, faces: 0.6 }, marks: { start: { at: V(0.4, 0.02, 2.2), facing: PI } }, box: { min: V(-6, -0.5, -1.6), max: V(6, 2, 4) } };
};
/** Far above, a company lift with one spot of orange in it and one of turquoise. He takes out Kang's counter */
export const count: Beat = ({ game }) => {
  game.put('start'); game.light.reset(); const { hero } = game, lift = game.scene.getObjectByName('the lift'); let t = 0, clicked = 0; const at = (): Vec => { const k = clamp(t / 26, 0, 1); return V(-46 + 80 * k, 23.5 + 16.9 * k, -52.8 - 9.2 * k); };
  return {
    get hands() { return clicked ? 'none' as const : 'walk' as const; }, get prompt() { return !clicked && t > 7 ? { press: 'interact' as const, text: 'Click' } : null; },
    lens(): Lens | null { const k = game.camera.aspect; return t < 7 ? shot(V(hero.pos.x + 0.7, 1.35, hero.pos.z + 1.5), at(), 34, k) : clicked ? shot(V(hero.pos.x + 0.5, 1.5, hero.pos.z - 1.15), V(hero.pos.x, 1.35, hero.pos.z), 40, k) : null; },
    tick(dt) { t += dt; if (!clicked && t > 7 && game.hand.consume('interact')) { clicked = 0.001; game.click('out'); game.sound('table_tap', hero.pos); } return clicked && (clicked += dt) > 4 ? 'done' : 'on'; },
    draw() { if (lift) { const p = at(); lift.position.set(p.x, p.y, p.z); } }, stop() { /* nothing stays */ },
  };
};
