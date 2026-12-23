// Cloud Gardens as mission 17 plays them (missions/m16-m20.md, M17, 3 to 9), an hour before the sun and then with it: the district's own drawing in the city's metres
// (src/districts/cloud-gardens), its round gate open, and under it the ground that in the city is the city's own. What only the mission has is here: a clean
// tablecloth with a hat on it, Ho and his bucket, an iron door, the rank of shields, and the pool that shows who has moved.
import * as THREE from 'three/webgpu';
import type { Beat, BuildPlace, Game, Lens, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import { redBridge, SPAN } from '../../districts/cloud-gardens/bridge';
import { footbridge, footSolids, LEGS } from '../../districts/cloud-gardens/foot';
import { BACK, FRONT, lastLawn, lastSolids, MIDDLE } from '../../districts/cloud-gardens/last';
import { guards } from '../../districts/cloud-gardens/rails';
import { grown, LANTERNS, solidsOf } from '../../districts/cloud-gardens/shapes';
import { edges, floor, gate, stairs, stoneLantern, teaHouse } from '../../districts/cloud-gardens/stone';
import { BRIDGE, FLOORS, GARDEN, PIER, STAIR, TEA, TOP, Y } from '../../districts/cloud-gardens/where';
import { MOK_BODY, mokThings } from '../../foes/bosses/mok-body';
import { marshalShield } from '../../foes/bosses/elites';
import { HO, lidOf, SHIELDS, strawIn } from '../../foes/clips/crew';
import type { Foe } from '../../foes/foe';
import { seat } from '../../kit/people';
import { block } from '../../kit/grey';
import { ringWater, type Pool } from '../../look/ringwater';
import { FoeBody } from '../../yard/bodies';
import { emptyHands } from '../../hero/anim/pose';
import { among } from '../among';
import { flat, once, shot } from '../m2/talks';
import { Shape, type Paint } from '../../look/hall/paints';
import { airAt, dressed, ROUND } from '../../look/terrace/city';
import { painted } from '../../look/terrace/furnish';
import { FEI, YUN } from '../m4/folk';
import { headed, type Standing } from '../standing';
import { MokFight, type MokEvent, type Stage } from './mok';
import { COOK_TIED, cookThings, LONG_BEARS, LONG_CELL } from './folk';
import { MAID, stands } from './people';
import { Rank, type RankEvent } from './rank';
import { along, lawn, LONG, ON, WATER } from './way';
import { Words } from './words';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), PI = Math.PI, LEVEL = 17, facing = (from: Vec, to: Vec): number => Math.atan2(to.x - from.x, to.z - from.z), plain = (tint: [number, number, number], more: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint, wet: 0.1, ...more });
/** what the place draws of it by the beat: the hat on the table, the iron door open */
export const GARDEN17 = { hat: true, door: 0 };
const Q = { x: 0, y: Math.sin((MIDDLE.turn * PI) / 360), z: 0, w: Math.cos((MIDDLE.turn * PI) / 360) };

/** the ground that is the city's own in the city: without it he falls */
function ground(): Solid[] {
  const out: Solid[] = [block(GARDEN.x0, GARDEN.x1, Y - 0.6, Y, GARDEN.z0, GARDEN.z1, 'floor'), block(SPAN.x0, GARDEN.x0 + 0.1, Y - 0.6, Y, BRIDGE.z - BRIDGE.wide / 2, BRIDGE.z + BRIDGE.wide / 2, 'floor'), block(TEA.x0, TEA.x1, Y, Y + TEA.high, TEA.z0, TEA.z1), block(PIER.x0, PIER.x1, Y, TOP - 0.6, PIER.z0, PIER.z1), block(227.7, 235.9, TOP - 0.6, TOP, -122.8, -117.6, 'floor')];
  for (const k of [-1, 1]) out.push(block(SPAN.x0, GARDEN.x0, Y, Y + 3, BRIDGE.z + k * 2 - 0.08, BRIDGE.z + k * 2 + 0.08)); out.push(block(186, 186.4, Y, Y + 4, BRIDGE.z - 2.2, BRIDGE.z + 2.2));
  const { x, wide, flights, landing } = STAIR; for (const { z, y, n } of flights) for (let i = 0; i < n; i++) { const top = y[0] + ((y[1] - y[0]) * (i + 1)) / n, a = z[0] + ((z[1] - z[0]) * i) / n, b = z[0] + ((z[1] - z[0]) * (i + 1)) / n; out.push(block(x - wide / 2, x + wide / 2, top - 0.6, top, a, b + 0.03, 'floor')); }
  for (const q of STAIR.rail) for (const { z, y } of flights) for (let i = 0; i < 4; i++) { const a = z[0] + ((z[1] - z[0]) * i) / 4, b = z[0] + ((z[1] - z[0]) * (i + 1)) / 4, h = y[0] + ((y[1] - y[0]) * (i + 1)) / 4; out.push(block(q - 0.07, q + 0.07, h - 2, h + 1.1, a, b)); }
  out.push(block(x - wide / 2, x + wide / 2, landing.y - 0.6, landing.y, landing.z0, landing.z1, 'floor'));
  // the footbridge, a piece a metre long at a time, and the lawn, which lies askew
  for (let s = -0.6; s < LONG + 0.6; s += 1) { const { at, yaw } = along(Math.max(0, Math.min(LONG - 0.01, s + 0.5))), a = yaw / 2; out.push({ tone: 'floor', x: at.x, y: TOP - 0.3, z: at.z, hx: 1.2, hy: 0.3, hz: 0.62, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }); }
  for (const q of [BACK, FRONT]) { const m = lawn((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2); out.push({ tone: 'floor', x: m.x, y: MIDDLE.y - 0.3, z: m.z, hx: (q.x1 - q.x0) / 2, hy: 0.3, hz: (q.z1 - q.z0) / 2 + 0.02, rot: Q }); }
  return out;
}
const pools = new WeakMap<Game, Pool>();
/** who is to be seen in the water from here on, besides himself; the lawn's edge stands in it too */
const inPool = new WeakMap<Game, readonly THREE.Object3D[]>();
const mirrored = (game: Game, ...who: THREE.Object3D[]): void => { if (typeof document === 'undefined') return; const edge = game.scene.getObjectByName('last-lawn'); inPool.set(game, [game.him.group, ...who, ...(edge ? [edge] : [])]); };
export const garden: BuildPlace = () => {
  const s = new Shape(), wet = new Shape(), far = new Shape(), foot = new Shape(), last = new Shape(), mine = new Shape(); GARDEN17.hat = true; GARDEN17.door = 0; floor(wet, s); gate(s, false); edges(s); teaHouse(s); stairs(s); redBridge(far); for (const [x, z] of LANTERNS) stoneLantern(s, x, z); const green = grown(s); footbridge(foot, green); lastLawn(last, wet, green);
  const LINEN = plain([0.86, 0.84, 0.78]), WOOD: Paint = { scan: 'wood-dark', tint: [0.9, 0.6, 0.42], wet: 0.3 }, STRAW = plain([0.62, 0.44, 0.2]), IRON: Paint = { scan: 'metal-flaking', tint: [0.3, 0.29, 0.28], wet: 0.5, grime: 0.6 }, { table: t, door: d } = ON;
  mine.at([t.x, Y, t.z], 0, () => { mine.box([-0.62, 0, -0.4], [0.62, 0.72, 0.4], WOOD, { bevel: 0.02 }); mine.box([-0.7, 0.7, -0.48], [0.7, 0.735, 0.48], LINEN, { bevel: 0.01 }); mine.box([-0.7, 0.28, 0.47], [0.7, 0.735, 0.485], LINEN); });
  // his hat and his sword on it: a thing of their own, so that they are gone when he has them
  const hat = new Shape(); hat.at([0.1, 0.74, 0], 0, () => { for (let i = 0; i < 6; i++) hat.tube([[0, 0.022 * i, 0], [0, 0.022 * i + 0.024, 0]], 0.3 * (1 - i / 6.6), STRAW, 22, true); }); hat.tube([[-0.58, 0.765, 0.28], [0.52, 0.765, 0.3]], 0.018, plain([0.03, 0.028, 0.03], { wet: 0.6 }), 8);
  // the iron door in the blind arch, with the dark behind it
  const leaf = new Shape(); leaf.box([-0.04, 0, -0.62], [0.04, 2.15, 0.62], IRON, { bevel: 0.015 }); for (const y of [0.3, 1.75]) leaf.box([-0.07, y, -0.6], [-0.03, y + 0.1, 0.6], IRON); mine.box([d.x - 0.03, Y, d.z - 0.64], [d.x + 0.01, Y + 2.2, d.z + 0.64], plain([0.004, 0.004, 0.005]));
  const bucket = new Shape(); bucket.at([ON.ho.x - 0.55, Y, ON.ho.z + 0.35], 0, () => { bucket.tube([[0, 0, 0], [0, 0.3, 0]], 0.15, IRON, 18, true); });
  const phone = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches, lamps = [...s.lamps, ...far.lamps, ...foot.lamps, ...last.lamps], water = ringWater({ x: WATER.at.x, z: WATER.at.z, y: WATER.at.y + 0.012, wide: WATER.wide, deep: WATER.wide, turn: WATER.turn, phone, mirror: true }); water.sky([0.95, 0.55, 0.3], [0.2, 0.34, 0.52], [0.36, 0.42, 0.55], 90, [2.2, 1, 0.4]);
  const eyes = [[190, Y + 1.6, BRIDGE.z], [215, Y + 1.6, -128], [230, TOP + 1.6, -119], [228, TOP + 1.6, -90], [WATER.at.x, 423.6, WATER.at.z]] as const, town = ROUND.map((h) => [h[0] + 220, h[1] + 385, h[2] - 95, ...h.slice(3)] as unknown as (typeof ROUND)[number]).filter((h) => h[1]! + h[4]! / 2 < 408);
  let was = V(0, 0, 0), step = 0, lying: readonly THREE.Object3D[] | null = null;
  return {
    look: { shapes: { 'cloud-gardens': s, 'red-bridge': far, footbridge: foot, 'last-lawn': last, mission: mine, bucket }, wet, green, movers: [{ shape: hat, at: (_t, m) => { m.makeTranslation(t.x, GARDEN17.hat ? Y : -400, t.z); } }, { shape: leaf, at: (_t, m) => { m.makeTranslation(0, 0, 0.62).premultiply(new THREE.Matrix4().makeRotationY(-1.5 * GARDEN17.door)).premultiply(new THREE.Matrix4().makeTranslation(d.x - 0.06, Y, d.z - 0.62)); } }] },
    ground: { solids: [...ground(), ...solidsOf(false).map((q): Solid => ({ ...q, tone: 'wall' })), ...FLOORS.map((q): Solid => block(q.x0, q.x1, Y - 0.58, Y, q.z0, q.z1, 'floor')), ...guards(), ...footSolids(), /* the tiles over the bridge's bend: only so that the lens doesn't look through them from above */ (([x, z]) => block(x - 1.9, x + 1.9, TOP + 2.75, TOP + 3.9, z - 1.9, z + 1.9))(LEGS[1]!.from), ...lastSolids(), block(t.x - 0.62, t.x + 0.62, Y, Y + 0.72, t.z - 0.4, t.z + 0.4)] },
    solids: solidsOf(false).filter((q) => q.hy > 0.8 && q.hx * q.hz > 0.1), lamps, things: [water.mesh, ...(water.target ? [water.target] : []), ...(painted() ? [dressed(eyes as never, airAt(6.2, 0.25, 1), 0, town as never)] : [])], lights: { clock: 6.1, open: 1, faces: 1.1 }, gone: Y - 6,
    marks: { start: { at: ON.bridge, facing: PI / 2 }, table: { at: V(t.x - 1.4, Y + 0.05, t.z), facing: PI / 2 }, ho: { at: V(ON.ho.x - 2, Y + 0.05, ON.ho.z), facing: PI / 2 }, landing: { at: V(ON.landing.x, TOP + 0.05, ON.landing.z), facing: 0 }, bridge: { at: along(MID.he).at, facing: along(MID.he).yaw + PI }, over: { at: along(LONG - 1.2).at, facing: along(LONG).yaw }, pool: { at: lawn(0, -4.4), /* (not straight at him: he would stand behind the hero in the picture) */ facing: facing(lawn(0, -4.4), lawn(0, -8)) + 0.3 }, lawn: { at: lawn(0.4, 0.4), facing: facing(lawn(0, 0.4), lawn(0, -8)) } } satisfies Record<string, Mark>,
    box: { min: V(186, Y - 0.6, -146), max: V(258, MIDDLE.y + 2, -26) },
    draw(dt, _k, game) {
      if (!pools.has(game)) pools.set(game, water); const who = inPool.get(game) ?? null; if (who !== lying) { lying = who; water.mirrors(who && game.scene, who ?? []); } water.draw(dt); const h = game.hero.pos, a = Math.hypot(h.x - was.x, h.z - was.z); if (a > 0.45 || (step -= dt) < 0) { if (a > 0.08 && Math.hypot(h.x - WATER.at.x, h.z - WATER.at.z) < 7.5 && h.y > MIDDLE.y - 1) water.ring(h.x, h.z, 0.35); was = { ...h }; step = 0.6; }
    },
  };
};
/** m along the footbridge: where the rank, he and the last of the eleven begin, and where they are over */
export const MID = { rank: 15, he: 21, last: 23, end: LONG + 0.4 } as const;

/** the one who carries her: Fei on Yun's back, as in mission 11 */
export function onHerBack(yun: Standing, fei: Standing): void {
  yun.st.load = { how: 'back', heavy: 0.4, tired: 0.5 }; emptyHands(fei.body); const { body } = fei; fei.tick = () => { const s = Math.sin(yun.facing), c = Math.cos(yun.facing); Object.assign(fei.pos, V(yun.pos.x - s * 0.26, yun.pos.y + 0.3, yun.pos.z - c * 0.26)); }; fei.draw = (dt) => seat(body, yun.body, 'onBack', yun.facing, dt);
}
export const cast = once((game: Game) => {
  const add = (role: Parameters<typeof stands>[1], at: Vec, look: number): Standing => stands(game, role, { ...at, facing: look }), pool = lawn(0, -8.4), way = along(MID.last);
  const mok = add(MOK_BODY, pool, facing(pool, lawn(0, 0))), things = mokThings(mok.body), ho = add(HO, ON.ho, -PI / 2), yun = add(YUN, along(MID.last + 11.5).at, way.yaw), fei = add(FEI, along(MID.last + 11.8).at, way.yaw); onHerBack(yun, fei);
  const eleven = [COOK_TIED, ...LONG_CELL].map((r, i) => add(r, along(MID.last + i * 0.95).at, way.yaw)), shields = [SHIELDS[0]!, SHIELDS[1]!].map((r) => add(r, along(MID.rank).at, way.yaw)), maid = add(MAID, V(209, Y, -124.4), -PI / 2);
  for (const s of shields) { const { follow } = marshalShield(s.body); game.extras.add({ draw: follow, stop() {} }); }
  if (typeof document !== 'undefined') { void headed(yun.body, 'yun'); void headed(fei.body, 'fei'); void headed(ho.body, 'ho'); } LONG_BEARS.forEach((b, i) => { eleven[i + 1]!.bears = b; }); const lid = lidOf(ho.body), on = lid?.parent, sat = lid && { p: lid.position.clone(), q: lid.quaternion.clone() }; if (lid) strawIn(ho.body, lid);
  /** Ho's helmet: in his hands, its inside to whoever stands before him, or on his head */
  const helmet = (off: boolean): void => { if (!lid || !on || !sat) return; if (off) { ho.body.sockets.gripR.add(lid); lid.position.set(0, 0.06, 0.06); lid.rotation.set(-2.2, 0, 0); ho.st.contact = holds(ho, 0.36, 1.18); } else { on.add(lid); lid.position.copy(sat.p); lid.quaternion.copy(sat.q); ho.st.contact = undefined; } };
  const tag = cookThings(eleven[0]!.body); return { mok, things, tag, helmet, ho, yun, fei, eleven, shields, maid };
});
type Cast = ReturnType<typeof cast>;
/** only these are here; everybody else is under the floor, and drawn already */
const only = (c: Cast, ...here: (Standing | readonly Standing[])[]): void => { const on = new Set(here.flat()); for (const s of [c.mok, c.ho, c.yun, c.fei, ...c.eleven, ...c.shields, c.maid]) s.hide(!on.has(s)); };
/** on the grass, in the sun: in two loose rows, some with their hands over their eyes */
const onLawn = (c: Cast): void => { c.eleven.forEach((s, i) => { const p = lawn(-4.4 + i * 0.85, 0.3 + (i % 2) * 1.1); s.pos.y = p.y; s.put(p.x, p.z, facing(p, lawn(0, -8))); }); const y = lawn(5.4, 0.2); c.yun.pos.y = y.y; c.yun.put(y.x, y.z, facing(y, lawn(0, -8))); };

/** Over the red bridge, through the gate: his hat and his sword lie on a clean tablecloth, and a maid lays a folded cloth over his arm as if he were staff */
export const stair: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); const c = cast(game), { maid } = c, { hero } = game; only(c, maid, c.ho); maid.put(ON.table.x - 1, -124.6, -PI / 2); GARDEN17.hat = true; let met = false, left = false, t = 0; const has = { ...ON.table, y: Y + 0.9 };
  return {
    hands: 'walk', to: ON.table, skip() { left = true; }, use: () => (flat(hero.pos, ON.table) < 1.9 ? { at: has, word: 'Put them on', press() { left = true; game.sound('dodge', has); } } : null),
    tick(dt: number) { t += dt; if (!met && t > 1.2) { met = true; maid.goes(200, BRIDGE.z - 1, -PI / 2, 1.3); } return left ? 'done' : 'on'; }, draw() { bare(game, !left); }, stop() { bare(game, false); GARDEN17.hat = false; maid.hide(true); },
  } as unknown as Playing;
};
/** his hat and sword are not on him: they lie on the table */
function bare(game: Game, yes: boolean): void { const h = game.him.group.getObjectByName?.('hat'); if (h) h.visible = !yes; if (game.him.sword) game.him.sword.visible = !yes; }

/** One young guard, well back from the drop, with a bucket. Then he hears nothing, with the wind; and there is an iron door */
/** the next place on a way that goes round a corner: the first one of it that he has not been near, seen from its end */
const WENT = new WeakMap<object, number>();
function way(p: Vec, by: readonly Vec[], end: Vec): Vec { let n = WENT.get(end) ?? 0; if (n < by.length && flat(p, by[n]!) < 1.1) WENT.set(end, ++n); return by[n] ?? end; }
export const ho: Beat = ({ game, fresh }) => {
  if (fresh) game.put('table'); WENT.delete(ON.ho); WENT.delete(ON.door); const c = cast(game), { hero } = game; only(c, c.ho); c.ho.put(ON.ho.x, ON.ho.z, -PI / 2); c.ho.looks = () => hero.pos; let talk: Playing | null = null, on: 'walks' | 'talks' | 'free' = 'walks', left = false, opens = false, t = 0, /** his helmet is in his hand */ off = false;
  return {
    get hands() { return on === 'talks' || opens ? 'none' as const : 'walk' as const; }, get to() { return on === 'free' ? way(hero.pos, [V(228, Y, -135), V(225.3, Y, -131.8), V(225.2, Y, -125.3), V(225.9, Y, -121)], ON.door) : on === 'walks' ? way(hero.pos, [V(225.2, Y, -125.3), V(225.3, Y, -131.8), V(228, Y, -135)], ON.ho) : null; }, skip() { if (on === 'talks') talk?.skip?.(); else if (on === 'free') left = true; else { on = 'talks'; talk = among(game, 'm17/ho', { ho: c.ho }, 'ho'); } },
    use: () => (on === 'free' && !opens && flat(hero.pos, ON.door) < 2 ? { at: { ...ON.door, y: Y + 1.2 }, word: 'Unlock the door', press() { opens = true; game.sound('hatch', ON.door); } } : null),
    draw: (dt: number, k: number) => talk?.draw?.(dt, k),
    tick(dt: number) {
      if (on === 'walks' && flat(hero.pos, ON.ho) < 2.3) { on = 'talks'; hero.drive(0, 0); talk = among(game, 'm17/ho', { ho: c.ho }, 'ho'); } if (on === 'talks' && !off && /(^|\.)(yours|keep)$/.test(game.line ?? '')) { off = true; c.helmet(true); } if (on === 'talks' && talk!.tick(dt) === 'done') { if (off) c.helmet(false); off = false; talk!.stop(); talk = null; on = 'free'; c.ho.goes(ON.ho.x + 0.8, ON.ho.z - 0.9, PI); }
      if (opens) { t += dt; GARDEN17.door = Math.min(1, t / 0.9); } return left || t > 1.5 ? 'done' : 'on';
    },
    lens: (dt: number): Lens | null => (talk ? talk.lens?.(dt) ?? null : opens ? shot(V(ON.door.x - 3.2, Y + 1.7, ON.door.z - 1.6), V(ON.door.x, Y + 1.1, ON.door.z), 46) : null), stop() { talk?.stop(); if (off) c.helmet(false); c.ho.looks = null; },
  } as unknown as Playing;
};

/** A bell. Two metres wide, sunrise on one side and cloud on both: he stands in the middle and looks the other way */
export const footbridgeBeat: Beat = ({ game }) => {
  game.put('bridge'); const c = cast(game), { hero } = game; only(c, c.yun, c.fei, c.eleven, c.shields); let t = 0, over = 0, clicks = 0, left = false; game.sound('bell', hero.pos);
  const HEARD: Record<RankEvent['type'], string> = { shove: 'dodge', held: 'hit_metal', pushed: 'land_heavy', cry: 'hurt', over: 'bell', stops: 'dry_fire' };
  const rank = new Rank(game.fight, { at: along, from: MID.rank, he: MID.he, last: MID.last, end: MID.end, many: 13, level: LEVEL, on: (e) => { if (!over) game.sound(HEARD[e.type], e.type === 'cry' ? along(rank.folk[0]!).at : rank.foe.pos); } }); game.wears(rank.foe, new Shielded(rank.foe));
  // (the counter says IN 3 already: two clicks, the first when they are nearly there)
  const click = (n: number): void => { clicks = n; const has = game.count('out') ?? 0, to = n === 1 ? 2 : 3; if (has < to) game.click('out', to - has); game.sound('dry_fire', hero.pos); };
  const stand = (dt: number): void => {
    c.eleven.forEach((s, i) => { const q = along(Math.min(rank.folk[i]!, LONG + 1)); if (rank.folk[i]! > LONG + 1) { onLawnOne(s, i, dt); return; } const v = Math.hypot(q.at.x - s.pos.x, q.at.z - s.pos.z) / Math.max(dt, 1e-3); Object.assign(s.pos, q.at); s.put(q.at.x, q.at.z, q.yaw); s.st.vel = { x: Math.sin(q.yaw) * Math.min(v, 1.6), y: 0, z: Math.cos(q.yaw) * Math.min(v, 1.6) }; });
    const lead = rank.folk[12]!, q = along(Math.min(lead, LONG + 1)); if (lead < LONG + 1) { Object.assign(c.yun.pos, q.at); c.yun.put(q.at.x, q.at.z, q.yaw); c.yun.st.vel = { x: Math.sin(q.yaw), y: 0, z: Math.cos(q.yaw) }; } else { const y = lawn(5.4, 0.2); c.yun.pos.y = y.y; if (!c.yun.walking && flat(c.yun.pos, y) > 0.2) c.yun.goes(y.x, y.z, facing(y, lawn(0, -8)), 1.3); }
    const { at, yaw } = along(rank.s); c.shields.forEach((s, i) => { const k = i ? 0.72 : -0.72; s.pos.y = at.y; s.put(at.x + Math.cos(yaw) * k, at.z - Math.sin(yaw) * k, yaw); s.st.stance = 'shield' as never; });
  };
  stand(0.016);
  return {
    rank, armed: true, skip() { left = true; }, get prompt() { return rank.pushed > 0 && rank.stopped < 3 && rank.foe.act ? { press: 'parry' as const, text: 'Hold', hold: 1 } : null; }, get count() { return over ? null : `Over ${rank.across} of 13`; }, get to() { return over > 2.4 ? along(LONG).at : null; },
    tick(dt: number) {
      t += dt; if (left) { while (clicks < 2) click(clicks + 1); return 'done'; } rank.tick(); stand(dt); if (rank.state === 'lost') return 'lost'; if (!clicks && rank.folk[12]! > LONG - 3) click(1); if (clicks === 1 && rank.folk[11]! > LONG) click(2);
      if (rank.state === 'over') { if (!over) { while (clicks < 2) click(clicks + 1); rank.stop(); } over += dt; return over > 3 && rank.along(hero.pos) > LONG - 2.5 ? 'done' : 'on'; } return 'on';
    },
    lens(): Lens | null { if (over <= 0 || over > 2.8) return null; const p = lawn(3, -4.5, 1.7), m = c.mok.pos; return shot(p, V(m.x, m.y + 1.3, m.z), 38); }, stop() { rank.stop(); for (const s of c.shields) s.st.stance = undefined; },
  } as unknown as Playing;
};
const onLawnOne = (s: Standing, i: number, _dt: number): void => { const p = lawn(-4.4 + i * 0.85, 0.3 + (i % 2) * 1.1); s.pos.y = p.y; s.st.vel = { x: 0, y: 0, z: 0 }; if (!s.walking && flat(s.pos, p) > 0.2) s.goes(p.x, p.z, facing(p, lawn(0, -8)), 1.3); };
class Shielded { private readonly body: FoeBody; private readonly follow: () => void; readonly group = new THREE.Group(); constructor(foe: Foe) { this.body = new FoeBody(foe, 'npc', SHIELDS[0]!); this.follow = marshalShield(this.body.body).follow; this.group.add(this.body.body.group); } draw(dt: number, him: Vec): void { this.body.draw(dt, him, ''); this.follow(); } }

/** Go to the pool: he looks at Tao's feet, and seems to approve */
export const before: Beat = ({ game, fresh }) => {
  if (fresh) game.put('over'); const c = cast(game), { hero } = game, at = lawn(0, -8.4), near = lawn(0, -4.4); only(c, c.mok, c.yun, c.fei, c.eleven); c.mok.pos.y = at.y; c.mok.put(at.x, at.z, facing(at, near)); onLawn(c); mirrored(game, c.mok.body.group, c.yun.body.group, c.fei.body.group); c.mok.looks = () => hero.pos; let talk: Playing | null = null; const begins = (): void => { game.put('pool'); talk = among(game, 'm17/before-mok', { mok: c.mok }, 'mok'); };
  return { get hands() { return talk ? 'none' as const : 'walk' as const; }, get to() { return talk ? null : near; }, skip() { if (talk) talk.skip?.(); else begins(); }, draw: (dt: number, k: number) => talk?.draw?.(dt, k), tick(dt: number) { if (!talk) { if (flat(hero.pos, near) < 1.6) begins(); return 'on'; } return talk.tick(dt); }, lens: (dt: number) => talk?.lens?.(dt) ?? null, stop() { talk?.stop(); c.mok.looks = null; } } as unknown as Playing;
};

/** he himself while he fights, with the sword that leaves its sheath */
class Mok { private readonly body: FoeBody; private readonly things: ReturnType<typeof mokThings>; readonly group = new THREE.Group();
  constructor(private readonly foe: Foe, game: Game, /** the sheath is on the other hip by now */ turned: boolean) { this.body = new FoeBody(foe, 'npc', { ...MOK_BODY, holds: true }); this.things = mokThings(this.body.body); if (turned) this.things.wears('right'); this.group.add(this.body.body.group); game.light.edge?.on(this.body.body.group); }
  draw(dt: number, him: Vec): void { const a = this.foe.act, left = a?.a.id === 'hers' || a?.a.id === 'left'; this.things.draws(!!a, left ? 'left' : 'right'); this.body.draw(dt, him, ''); }
}
/** One part of his fight, from `from` until the next one begins */
function fights(from: Stage, next: Stage | 'won'): Beat {
  return ({ game, tries }) => {
    const c = cast(game), words = new Words(game, 'm17/pool'); only(c, c.yun, c.fei, c.eleven); onLawn(c); game.put('pool'); if (tries) words.say('water'); let over = 0, ended = false; const pool = { ring: (x: number, z: number, k: number): void => pools.get(game)?.ring(x, z, k) }, shown = { hide: null as (() => void) | null };
    const on = (e: MokEvent): void => {
      if (e.type === 'ring') { pool.ring(e.at.x, e.at.z, 1.25); game.sound('duel_point', e.at); } if (e.type === 'first' || e.type === 'drew') game.sound('jian_swing', e.type === 'first' ? game.hero.pos : mok.foe.pos); if (e.type === 'home') game.sound('dry_fire', mok.foe.pos); if (e.type === 'rushing') words.only('rushing');
      if (e.type === 'hide') { shown.hide = game.says('m17/second-cut.hide'); } if (e.type === 'stage' && e.stage === next) ended = true; if (e.type === 'second' && e.how === 'fell') pool.ring(game.hero.pos.x, game.hero.pos.z, 1.6); if (e.type === 'won') { ended = true; game.sound('dry_fire', mok.foe.pos); }
    };
    const mok: MokFight = new MokFight(game.fight, { at: lawn(0, -8.4), tries, from, level: LEVEL, on }); const he = new Mok(mok.foe, game, from === 'hers'); game.wears(mok.foe, he); mirrored(game, he.group, c.yun.body.group, c.fei.body.group); if (from === 'hers') mok.goes(); if (from === 'cut') mok.mind.rests(tries ? 2 : 3.4);
    return {
      mok, duel: true, armed: true, skip() { ended = true; }, get prompt() { return mok.offer ? { ...mok.offer, hold: 1 } : null; }, get shot() { return { boom: 1.05, tilt: 0.1 }; }, /** no health bar in the last part */ get bare() { return !mok.bar; },
      tick(dt: number) { words.tick(dt); if (!ended) { mok.tick(); if (mok.state === 'lost') return 'lost'; } return ended && (over += dt) > 1.1 ? 'done' : 'on'; }, stop() { words.stop(); shown.hide?.(); mok.stop(); },
    } as unknown as Playing;
  };
}
export const cut = fights('cut', 'draw'), draw = fights('draw', 'hers'), hers = fights('hers', 'won');
/** a talk with the general by the pool, with whoever else is there */
const talks = (id: string, first: string, more: (c: Cast) => Record<string, Standing>, second?: string, did?: (game: Game, c: Cast, line: string | null) => void): Beat => ({ game, fresh }) => {
  const c = cast(game); only(c, c.mok, c.yun, c.fei, c.eleven); if (fresh) onLawn(c); c.things.wears(id === 'break' ? 'left' : 'right'); const at = lawn(0, id === 'stamp' || id === 'leave-it-off' ? -1.6 : -8.4); c.mok.pos.y = at.y; game.put(id === 'break' ? 'pool' : 'lawn'); c.mok.put(at.x, at.z, facing(at, game.hero.pos)); mirrored(game, c.mok.body.group, c.yun.body.group, c.fei.body.group); const talk = among(game, `m17/${id}`, more(c), first, second); let line: string | null = null;
  return { hands: 'none', skip: () => talk.skip?.(), draw: (dt: number, k: number) => talk.draw?.(dt, k), lens: (dt: number) => talk.lens?.(dt) ?? null, tick(dt: number) { if (game.line !== line) { line = game.line; did?.(game, c, line); } return talk.tick(dt); }, stop() { talk.stop(); game.light.back?.(); } } as unknown as Playing;
};
/** The pool goes still. He turns the sheath round to the other hip */
export const breaks = talks('break', 'mok', (c) => ({ mok: c.mok }), undefined, (_g, c, line) => { if (line?.endsWith('still')) c.things.wears('right'); });
/** his right hand before his face, so far off and so high (m): as one who doesn't see well near by */
const holds = (s: Standing, far: number, high: number) => { const f = s.facing, x = s.pos.x + Math.sin(f) * far - Math.cos(f) * 0.12, z = s.pos.z + Math.cos(f) * far + Math.sin(f) * 0.12; return { weight: 1, left: { x, y: s.pos.y + high - 0.3, z, curl: 0.3 }, right: { x, y: s.pos.y + high, z, curl: 0.6 } }; };
/** the cook stands before him, with a tag off a rice sack; and all round the gardens the guard lamps go out for a second */
export const stamp: Beat = (o) => { const c = cast(o.game), p = lawn(-1.5, -0.6), playing = talks('stamp', 'mok', (q) => ({ mok: q.mok, 'm17-cook': q.eleven[0]! }), 'm17-cook', (game, _c, line) => { const hand = c.mok.body.sockets;
  // the tag goes over at `yip`: he holds it close; the key comes off its cord before the lamps go
  if (line?.endsWith('yip')) { c.tag.tag.position.set(0, 0.02, 0.03); c.tag.tag.rotation.set(0, 0, 0); hand.gripR.add(c.tag.tag); c.mok.st.contact = holds(c.mok, 0.34, 1.42); } else if (line?.endsWith('mondays')) c.mok.st.contact = undefined; else if (line?.endsWith('open')) { c.things.key.removeFromParent(); c.things.key.position.set(0, 0.03, 0); c.things.key.rotation.set(0, 0, 0); hand.gripL.add(c.things.key); }
  dark = line?.endsWith('open') ? 1 : 0; if (dark) game.light.blackout(); else game.light.back(); })(o) as Playing; let dark = 0; const ticks = playing.tick.bind(playing); playing.tick = (dt) => { if (dark > 0 && (dark -= dt) <= 0) o.game.light.back(); return ticks(dt); }; c.eleven[0]!.pos.y = p.y; c.eleven[0]!.put(p.x, p.z, facing(p, c.mok.pos)); return playing; };
/** On the last lawn all of them look down at the city. Then: get to the New Tower before nine tonight */
export const leaveItOff: Beat = (o) => {
  const { game } = o, c = cast(game), talk = talks('leave-it-off', 'tao', (q) => ({ yun: q.yun, fei: q.fei }), 'fei')(o) as Playing; only(c, c.yun, c.fei, c.ho, c.eleven); const y = lawn(1.9, -1.4), f = lawn(-0.7, -1.7); const g = lawn(-2.2, -0.9); c.ho.pos.y = g.y; c.ho.put(g.x, g.z, facing(g, f)); c.yun.st.load = undefined; Object.assign(c.yun.pos, y); c.yun.put(y.x, y.z, facing(y, game.hero.pos)); c.fei.pos.y = f.y; down(c.fei); c.fei.put(f.x, f.z, facing(f, game.hero.pos)); return talk;
};
/** she stands on her own feet again */
function down(s: Standing): void { delete (s as { tick?: unknown }).tick; delete (s as { draw?: unknown }).draw; }
