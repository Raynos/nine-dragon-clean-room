// Mission 8, steps 2 and 3 (missions/m06-m10.md): the wall, and the show, staged as the script has them (DECISIONS.md, 23 December 2026). At the wall the street leaves its keys on the
// coffin, he leaves his, and there is talk 8.2 with its choice; the last scene is show.ts. Which flowers and who stands nearest: `ANSWERS` (answers.ts).
import * as THREE from 'three/webgpu';
import type { Beat, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import { SHEK } from '../../foes/bosses/shek-body';
import type { GangRole } from '../../hero/gang';
import { dice } from '../../look/stand/street';
import { HEAD } from '../../zone/shops/noodle-man';
import type { Bearing } from '../bearing';
import { block } from '../../kit/grey';
import { flat, once } from '../m2/talks';
import { ZHEN } from '../../duel/body';
import { Cast } from '../m4/cast';
import { Crowd4, type Sits } from '../m4/crowd';
import { FEI, FONG, YUN } from '../m4/folk';
import { P, type Shape } from '../../look/hall/paints';
import { wuHead } from '../m5-hall';
import type { Goes } from '../plain';
import { headed, shot } from '../standing';
import { chat } from '../m7/talk';
import { ANSWERS, COLOURS, FLOWERS, MOURNERS, type Who } from './answers';
import { boxOf } from './carry';
import { Keys, MANY, ticket } from './keys';
import { floorAt } from './lane';
import { HATS, MID, TOP, UP, WALL } from './where';
import { DOOR, free, parts, show, STAGE } from './show';
import { hisHead } from './staged';
import './still.css';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), PI = Math.PI;
/** the screen of a film: only the goal's line is left on it (still.css) */
const quiet = (yes: boolean): void => { if (typeof document !== 'undefined') document.body.classList.toggle('mmo-quiet', yes); };
/** the coffin before the wall: its middle, along x. Under it two trestles */
export const BIER = { x: 31.9, y: TOP, z: MID, high: 0.52 } as const;
interface One { name: string; role: GangRole; x: number; z: number; how: Bearing }
const AT = [[31.5, -12.45], [32.3, -10.15], [31.3, -10.1], [32.6, -12.4]] as const, STEP = [[30.4, -12.75], [29.7, -12.55], [30.3, -9.85], [29.6, -10], [28.9, -12.75], [28.8, -9.85], [28.1, -12.6]] as const;
const stands = (who: readonly Who[], at: readonly (readonly [number, number])[]): One[] => who.map((name, i) => ({ name, ...MOURNERS[name], x: at[i]![0], z: at[i]![1] }));
/** who stands at the coffin, and who a step behind it */
export const placed = (nearest: readonly Who[] = ANSWERS.nearest): { near: One[]; behind: One[] } => ({ near: stands(nearest, AT), behind: stands((Object.keys(MOURNERS) as Who[]).filter((n) => !nearest.includes(n)), STEP) });

/** a white flower on its stalk, open */
function flower(rings: readonly (readonly [number, number, number])[], w: number): { head: THREE.BufferGeometry; green: THREE.BufferGeometry } {
  const petal: number[] = [], index: number[] = []; for (const [n, long, up] of rings) for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + long * 90, c = Math.cos(a), s = Math.sin(a), k = petal.length / 3; petal.push(c * 0.006, 0.004, s * 0.006, c * long * 0.6 - s * w, up * 0.7, s * long * 0.6 + c * w, c * long * 0.6 + s * w, up * 0.7, s * long * 0.6 - c * w, c * long, up, s * long); index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const head = new THREE.BufferGeometry(); head.setAttribute('position', new THREE.Float32BufferAttribute(petal, 3)); head.setIndex(index); head.computeVertexNormals(); return { head, green: new THREE.CylinderGeometry(0.0035, 0.004, 0.34, 5).translate(0, -0.17, 0) };
}
/** the bank of them at the foot of the wall, and at its end a small bunch tied for itself */
function flowers(): THREE.Group {
  const g = new THREE.Group(), r = dice(58), kind = FLOWERS[ANSWERS.flower], { head, green } = flower(kind.rings, kind.wide), n = 1150, white = new THREE.InstancedMesh(head, new THREE.MeshStandardNodeMaterial({ color: COLOURS[ANSWERS.colour], roughness: 0.75, side: THREE.DoubleSide }), n), eye = new THREE.InstancedMesh(new THREE.SphereGeometry(kind.eye, 8, 6), new THREE.MeshStandardNodeMaterial({ color: kind.tint, roughness: 0.8 }), n), stalk = new THREE.InstancedMesh(green, new THREE.MeshStandardNodeMaterial({ color: 0x2f4a26, roughness: 0.8 }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const u = r(), v = r(); e.set((r() - 0.5) * 0.8, r() * 6, 0.35 + r() * 0.75); q.setFromEuler(e); m.compose(new THREE.Vector3(34.86 - v * 0.95, TOP + 1.02 - v * 0.74 + r() * 0.1, -13.1 + u * 3.05), q, one.setScalar(1.15 + r() * 0.5)); for (const o of [white, eye, stalk]) o.setMatrixAt(i, m); }
  for (const o of [white, eye, stalk]) { o.castShadow = o !== eye; o.receiveShadow = true; o.frustumCulled = false; g.add(o); } return g;
}
/** the small bunch at the end, tied with one hand: it can be taken up. Its middle is where one holds it */ const BUNCH = [33.78, TOP + 0.2, -9.71] as const;
function tied(): THREE.Group {
  const g = new THREE.Group(), r = dice(59), kind = FLOWERS[ANSWERS.flower], { head, green } = flower(kind.rings, kind.wide), white = new THREE.MeshStandardNodeMaterial({ color: COLOURS[ANSWERS.colour], roughness: 0.75, side: THREE.DoubleSide }), leaf = new THREE.MeshStandardNodeMaterial({ color: 0x2f4a26, roughness: 0.8 }), n = 16, tops = new THREE.InstancedMesh(head, white, n), stalks = new THREE.InstancedMesh(green, leaf, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) { const a = i * 2.4, k = Math.sqrt(i / n); q.setFromEuler(e.set(Math.sin(a) * k * 0.5, r() * 6, -Math.cos(a) * k * 0.5)); m.compose(new THREE.Vector3(Math.cos(a) * k * 0.075, 0.13 + r() * 0.04, Math.sin(a) * k * 0.075), q, new THREE.Vector3(1.2, 1.2, 1.2)); tops.setMatrixAt(i, m); stalks.setMatrixAt(i, m); }
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.007, 6, 14).rotateX(1.3), new THREE.MeshStandardNodeMaterial({ color: 0x6a5c44, roughness: 0.9 })); for (const o of [tops, stalks, tie]) { o.castShadow = true; o.frustumCulled = false; g.add(o); } g.position.set(...BUNCH); g.name = 'the small bunch'; return g;
}
/** the coffin set down, closed, its cloth on it; two trestles; the flowers; and one lamp at its foot */
const set = once((game: Game) => {
  const g = new THREE.Group(), box = boxOf(), keys = new Keys(), bunch = tied(), wood = new THREE.MeshStandardNodeMaterial({ color: 0x3a2a1c, roughness: 0.85 }), beam = (x: number, y: number, z: number, w: number, h: number, d: number): void => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); };
  box.position.set(BIER.x, TOP + BIER.high + 0.3, BIER.z); box.rotation.set(0, PI / 2, 0); box.add(keys.mesh); g.add(box, flowers(), bunch);
  for (const x of [-0.65, 0.65]) { beam(BIER.x + x, TOP + BIER.high - 0.04, BIER.z, 0.09, 0.08, 0.86); for (const z of [-0.36, 0.36]) beam(BIER.x + x, TOP + BIER.high / 2 - 0.04, BIER.z + z, 0.07, BIER.high - 0.08, 0.07); beam(BIER.x + x, TOP + 0.16, BIER.z, 0.05, 0.05, 0.7); }
  const brass = new THREE.MeshStandardNodeMaterial({ color: 0x9a6a2c, roughness: 0.35, metalness: 0.9 }), L = V(BIER.x - 1.55, TOP, BIER.z), glass = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.14, 16), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(2.4, 1.1, 0.3) })); glass.position.set(L.x, L.y + 0.095, L.z); g.add(glass); for (const y of [0.012, 0.175]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.024, 18), brass); c.position.set(L.x, L.y + y, L.z); g.add(c); }
  game.scene.add(g); return { keys, bunch, home(): void { g.add(bunch); bunch.position.set(...BUNCH); bunch.rotation.set(0, 0, 0); bunch.visible = true; }, lit(yes: boolean): void { g.visible = yes; } };
});
/** those who have come after him, on both sides of the way and up the steps */
const mourners = (): Sits[] => { const r = dice(611), all: Sits[] = []; for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, x = 18.6 + (i >> 1) * 0.78 + r() * 0.2, /* (the column at the front stands in the way of those on its side) */ out = side > 0 && x > 22.6 && x < 26.8 ? 0.82 + r() * 0.12 : 1.28 + r() * 0.35; all.push({ at: V(x, floorAt(x), MID + side * out), facing: PI / 2 - side * 0.25, pose: i % 3 ? 'listen' : 'fold', holds: [] }); } return all; };
const crowd = once((game: Game) => { const c = new Crowd4(game, mourners(), true); c.sees = V(BIER.x, TOP + 0.8, BIER.z); game.extras.add(c); return c; });
/** they are made while he still carries, and nobody sees them: made only at the coffin, they came one after another into an empty lane */
export const gathers = (game: Game): void => { crowd(game).here = 0; };

/** nobody walks through him, or over the flowers: from the lamp on, the way is shut (`WALL`) */
export const SHUT: readonly Solid[] = [{ ...block(BIER.x - 1.62, BIER.x + 3, TOP - 0.5, TOP + 3, BIER.z - 2.6, BIER.z + 2.6), tone: 'wall' }];
/** nobody of them stands there any more */
export const scatters = (game: Game): void => { crowd(game).here = 0; set(game).lit(false); };
/** What happens at the coffin, in s after he has stood before it: five of the street come up one after the other, each with a key, then in a few seconds all of them; how long he looks at
 *  what is in his pocket; and, after the talk, how long somebody in a plum robe stands on the high stair, and how long one looks at the place where she was */
export const WALLED = { stands: 0.8, people: 5, every: 2.3, pace: 1.35, bends: 0.9, rains: 6.5, pocket: 4.4, robe: 2.6, gone: 1.5 } as const;
/** she stands where the marksman lies in the afternoon: high over the lane, under the loft's roof. And where one sees her from */
const HIGH = WALL.from(HATS['hats-rifle']!.at), FROM = WALL.from(HATS['hats-shield-1']!.at), PLUM: GangRole = { seed: ZHEN.seed, params: ZHEN.params, outfit: { ...ZHEN.outfit, held: null } } as GangRole;
/** Step 2, "Say goodbye": he goes up through all of them to the coffin. The street leaves its keys on it, he has one too; then talk 8.2, and what he says about the small bunch is kept */
export const wall: Beat = ({ game }) => {
  const c = Cast.in(game), scene = set(game), { hero } = game, foot = V(BIER.x - 2, TOP, BIER.z), was = game.armed, { near, behind } = placed(), all = crowd(game); game.light.reset(); game.armed = false; all.here = Infinity; scene.lit(true); scene.home(); scene.keys.lie(0); game.put({ at: V(23.6, UP, BIER.z), facing: PI / 2 });
  for (const { name, role, x, z, how } of [...near, ...behind]) { const is = c.has(name), s = c.put(name, role, { x, y: TOP, z, facing: Math.atan2(BIER.x - x, BIER.z - z) }, (name === 'shek' ? { parts: { fittings: SHEK.fittings } } : {}) as object); s.bears = how; s.looks = () => V(BIER.x, TOP - 0.75, BIER.z); if (!is && typeof document !== 'undefined') { game.light.edge?.on(s.body.group); if (name === 'shek') void hisHead(s.body); if (name === 'cook') void headed(s.body, HEAD); if (name === 'wu') void wuHead(s.body); } }
  const her = c.put('plum', PLUM, { x: HIGH.x, y: HIGH.y, z: HIGH.z, facing: Math.atan2(FROM.x - HIGH.x, FROM.z - HIGH.z) }); her.body.group.visible = false; her.hide(true);
  // (the five who stand nearest, by turns on both sides of him; home: where each stood)
  const five = all.people.map((p, i) => ({ p, i })).sort((a, b) => b.p.pos.x - a.p.pos.x).slice(0, WALLED.people).map(({ p }, i) => ({ p, home: { ...p.pos }, face: p.facing, pose: p.pose, side: p.pos.z > MID ? 1 : -1, at: i * WALLED.every, left: false })), card = ticket(), eye = new THREE.Vector3();
  let stage: 'comes' | 'five' | 'rain' | 'his' | 'pocket' | 'talk' | 'robe' = 'comes', t = 0, stood = 0, taps = 0, talk: Playing | null = null, thrown = -1; const last = { ...hero.pos }; /* (until he stands there he is told where to: nothing on the screen said so) */ quiet(false);
  const on = (to: typeof stage): void => { stage = to; t = 0; }, tap = (): void => { game.sound('pane_tap', V(BIER.x - 0.5, TOP + 1.1, BIER.z)); }, puts = (): void => { scene.keys.lie(scene.keys.many + 1); tap(); };
  /** one of the five: up beside him, bends, and back. Backwards nobody walks */
  const walks = (o: (typeof five)[number], dt: number): boolean => {
    const u = t - o.at, { p, home } = o; if (u < 0) return false; const lane = MID + o.side * 0.78, up = V(BIER.x - 1.32, TOP, MID + o.side * 0.62), way = [V(home.x + 0.3, 0, lane), up], secs = [flat(home, way[0]!) / WALLED.pace, flat(way[0]!, up) / WALLED.pace], there = secs[0]! + secs[1]!, back = there + WALLED.bends;
    const k = u < there ? u : u < back ? there : Math.max(0, there - (u - back)), leg = k < secs[0]! ? 0 : 1, a = leg ? way[0]! : home, b = leg ? up : way[0]!, f = Math.min(1, (k - (leg ? secs[0]! : 0)) / Math.max(0.01, secs[leg]!)), x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f, vx = (x - p.pos.x) / dt, vz = (z - p.pos.z) / dt, goes = Math.hypot(vx, vz) > 0.2;
    p.pos.x = x; p.pos.z = z; p.pos.y = floorAt(x); p.vel.x = goes ? vx : 0; p.vel.z = goes ? vz : 0; p.doing = goes ? 'walk' : 'stand'; p.pose = goes ? null : u >= there && u < back ? 'over' : o.pose; const want = goes ? Math.atan2(vx, vz) : u < back ? Math.atan2(BIER.x - x, BIER.z - z) : o.face, off = Math.atan2(Math.sin(want - p.facing), Math.cos(want - p.facing)); p.facing += Math.sign(off) * Math.min(Math.abs(off), 6 * dt);
    if (!o.left && u > there + WALLED.bends * 0.6) { o.left = true; puts(); } return u > back + there;
  };
  const settles = (): void => { for (const { p, home, face, pose } of five) { Object.assign(p.pos, home); p.vel.x = p.vel.z = 0; p.doing = 'stand'; p.pose = pose; p.facing = face; } };
  const speaks = (): void => { settles(); scene.keys.lie(MANY); card.removeFromParent(); on('talk'); quiet(false); talk = chat(game, 'flowers', { in: 'm8', who: { shek: c.has('shek')!, yun: c.has('yun')! }, others: () => [...near, ...behind].filter((m) => m.name !== 'shek' && m.name !== 'yun').map((m) => ({ x: m.x, y: TOP, z: m.z })), line(id) {
    // (Yun takes the small bunch up, holds it out, and puts it back or throws it over)
    const { bunch } = scene; if (id === 'tied') { c.has('yun')!.body.sockets.gripR.add(bunch); bunch.position.set(0, 0, 0); game.sound('rustle', c.has('yun')!.pos); } else if (id === 'end') { scene.home(); game.sound('rustle', V(...BUNCH)); } else if (id === 'back') { bunch.getWorldPosition(eye); game.scene.worldToLocal(eye); game.scene.add(bunch); bunch.position.copy(eye); thrown = 0; game.sound('cloth', c.has('yun')!.pos); }
  } }); };
  const robe = (): void => { talk?.stop(); talk = null; quiet(true); on('robe'); her.hide(false); her.pos.y = HIGH.y; her.body.group.visible = true; };
  const playing: Goes = {
    get to() { return stage === 'comes' ? foot : null; }, get hands() { return stage === 'comes' || stage === 'his' ? 'walk' as const : 'none' as const; }, draw(dt, k) { talk?.draw?.(dt, k); if (thrown >= 0 && thrown < 2) { thrown += dt; scene.bunch.position.x -= 4.2 * dt; scene.bunch.position.y += (2.4 - 9.8 * thrown) * dt; scene.bunch.rotation.z += 7 * dt; if (thrown >= 1.1) { thrown = 2; scene.bunch.visible = false; } } },
    skip() { if (talk) talk.skip?.(); else if (stage === 'robe') t = 99; else speaks(); }, shot: { boom: 0.8, tilt: 0.06 },
    use: () => (stage === 'his' && flat(hero.pos, foot) < 2.2 ? { at: V(BIER.x - 0.9, TOP + 1.1, BIER.z), word: 'Leave a key', press: () => { puts(); on('pocket'); game.him.sockets.gripL.add(card); card.position.set(0, -0.03, 0.03); game.sound('cloth', hero.pos); } } : null),
    lens(dt) {
      const a = game.camera.aspect; if (talk) return talk.lens?.(dt) ?? null; if (stage === 'robe') return shot(V(FROM.x, FROM.y + 1.62, FROM.z), V(HIGH.x, HIGH.y + 0.9, HIGH.z), a < 1 ? 30 : 24, a);
      const lid = V(BIER.x - 0.3, TOP + 1.12, BIER.z); if (stage === 'five') return shot(V(BIER.x - 0.2, TOP + 1.95, BIER.z + 1.9 - t * 0.03), V(BIER.x - 0.55, TOP + 1.05, BIER.z - 0.1), a < 1 ? 52 : 46, a); if (stage === 'rain') return shot(V(BIER.x + 0.6 - 0.05 * t, TOP + 2.05 - 0.06 * t, BIER.z + 1.05), lid, a < 1 ? 50 : 40, a);
      if (stage === 'pocket') { if (t < 1.5) return shot(V(BIER.x + 0.1, TOP + 1.85, BIER.z + 0.85), V(BIER.x - 0.6, TOP + 1.1, BIER.z), 34, a); game.him.sockets.gripL.getWorldPosition(eye); game.scene.worldToLocal(eye); return shot(V(eye.x + 0.42, eye.y + 0.34, eye.z + 0.3), V(eye.x, eye.y, eye.z), 40, a); } return null;
    },
    /* (by how far he comes, not by his keys: whoever leans on against the lane's end stands there too) */ tick(dt) {
      t += dt; if (talk) { if (talk.tick(dt) !== 'done') return 'on'; robe(); return 'on'; }
      if (stage === 'comes') { if (flat(hero.pos, foot) < 1.1 && flat(hero.pos, last) < 0.4 * dt) stood += dt; last.x = hero.pos.x; last.z = hero.pos.z; if (stood < WALLED.stands) return 'on'; if (!ANSWERS.speaks) return stood > 9 ? 'done' : 'on'; quiet(true); on('five'); }
      else if (stage === 'five') { if (five.map((o) => walks(o, dt)).every(Boolean) || t > WALLED.people * WALLED.every + 7) { settles(); on('rain'); } }
      // (all the others, one after the other: it sounds like rain on a tin roof)
      else if (stage === 'rain') { const k = Math.min(1, t / WALLED.rains), n = WALLED.people + (MANY - WALLED.people - 1) * k * k; if (n > scene.keys.many) scene.keys.lie(n); if ((taps -= dt) < 0) { taps = (0.4 - 0.34 * Math.min(1, k * 1.6)) * (0.5 + Math.random()); tap(); } if (t > WALLED.rains + 0.8) on('his'); }
      else if (stage === 'pocket') { if (t > WALLED.pocket) speaks(); }
      else if (stage === 'robe') { if (t > WALLED.robe && her.body.group.visible) { her.body.group.visible = false; her.pos.y = -60; } if (t > WALLED.robe + WALLED.gone) return 'done'; }
      return 'on';
    },
    stop() { talk?.stop(); quiet(false); game.armed = was; card.removeFromParent(); settles(); scene.home(); scatters(game); c.clear(); },
  };
  return playing;
};

/** Step 3, the show: planks at the edge of the gap, a table, a lamp and an empty chair on them, one empty chair before them, and behind the street Kang's red door, shut */
export const SEAT = { his: V(0.42, 0, 0), mine: V(-0.42, 0, 0) } as const;
/** a white cloth over the back of his chair: it hangs in folds, and longer on one side */
function draped(): THREE.Mesh {
  const g = new THREE.PlaneGeometry(1, 1, 40, 30), p = g.getAttribute('position'), { x: cx, z: cz } = SEAT.his;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = 0.5 - p.getY(i), a = (u - 0.5) * 2, front = 0.46 + 0.05 * Math.sin(u * 5), back = 0.62 + 0.07 * u + 0.02 * Math.sin(u * 21), at = v * (front + back) - front; // (m from the chair's top: before it, and behind it)
    const hangs = Math.min(1, Math.abs(at) / 0.4), fold = Math.sin(u * 19 + 0.8 * Math.sin(u * 7)) * 0.6 + Math.sin(u * 33 + 1.3) * 0.4, side = at < 0 ? -1 : 1;
    p.setXYZ(i, cx + a * (0.205 + 0.022 * hangs) + 0.006 * fold * hangs, 0.965 - Math.max(0, Math.abs(at) - 0.022) - 0.006 * a * a, cz + 0.18 + side * Math.min(0.028, Math.abs(at)) + side * hangs * (0.032 + 0.021 * fold));
  }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ color: 0x7f8796, roughness: 0.95, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.name = 'the white cloth'; return m;
}
/** drawn, over the rail and before it: the stage, a table with a lamp, a chair, the two chairs of the front row, the stools behind them, and his door in its frame */
export function noon(s: Shape): void {
  const r = dice(1200), { y, front, back, table: T } = STAGE, chair = (x: number, b: number, z: number, way: 1 | -1): void => { s.box([x - 0.21, b + 0.42, z - 0.21], [x + 0.21, b + 0.46, z + 0.21], P.wood, { bevel: 0.01 }); for (const u of [-0.18, 0.18]) { s.box([x + u - 0.018, b, z - way * 0.18 - 0.018], [x + u + 0.018, b + 0.95, z - way * 0.18 + 0.018], P.wood); s.box([x + u - 0.018, b, z + way * 0.18 - 0.018], [x + u + 0.018, b + 0.42, z + way * 0.18 + 0.018], P.wood); } for (const h of [0.66, 0.84]) s.box([x - 0.17, b + h, z - way * 0.18 - 0.01], [x + 0.17, b + h + 0.07, z - way * 0.18 + 0.01], P.wood); };
  // the stage: planks over the rail and out over the gap, on trestles before it and on long struts behind it
  for (let i = 0; i < 12; i++) { const x = -3 + i * 0.5; s.box([x + 0.012, y - 0.05, back - 0.1 * r()], [x + 0.488, y, front + 0.12 * r()], P.planks, { bevel: 0.008 }); } for (const x of [-2.7, 0, 2.7]) { s.box([x - 0.05, 0, front - 0.1], [x + 0.05, y - 0.05, front], P.wood); s.box([x - 0.06, y - 0.16, back], [x + 0.06, y - 0.05, front], P.wood); s.tube([[x, y - 0.12, back + 0.3], [x, -1.6, front - 0.5]], 0.05, P.wood, 8, true); }
  // (dark under them: no day comes up between the boards)
  s.box([-2.98, y - 0.17, back + 0.1], [2.98, y - 0.07, front - 0.1], { scan: 'plain', tint: [0.012, 0.01, 0.008], wet: 0 }); s.box([-1.5, 0, front + 0.02], [-0.6, 0.55, front + 0.4], P.wood, { bevel: 0.015 });
  // on it: a table, a lamp and a chair. Nobody is there
  s.box([-0.5, y + 0.72, T - 0.3], [0.5, y + 0.76, T + 0.3], P.wood, { bevel: 0.01 }); for (const x of [-0.44, 0.44]) for (const z of [T - 0.24, T + 0.24]) s.box([x - 0.025, y, z - 0.025], [x + 0.025, y + 0.72, z + 0.025], P.wood); chair(0.95, y, T, 1); if (ANSWERS.plays) chair(-0.95, y, T, 1);
  s.tube([[-0.12, y + 0.76, T], [-0.12, y + 0.8, T]], 0.06, P.brass, 14, true); if (!ANSWERS.plays) s.tube([[-0.12, y + 0.8, T], [-0.12, y + 0.95, T]], 0.04, { scan: 'plain', tint: [1, 0.62, 0.28], glow: 0.8 }, 14, true);
  // the front row: his chair, and one beside it. A white cloth lies over his
  chair(SEAT.his.x, 0, SEAT.his.z, -1); chair(SEAT.mine.x, 0, SEAT.mine.z, -1); for (const p of rows()) s.box([p.at.x - 0.17, 0.36, p.at.z - 0.15], [p.at.x + 0.17, 0.4, p.at.z + 0.15], P.planks, { bevel: 0.01 }), [-0.13, 0.13].forEach((u) => s.box([p.at.x + u - 0.02, 0, p.at.z - 0.12], [p.at.x + u + 0.02, 0.36, p.at.z + 0.12], P.wood));
  // his door in its frame: the house behind it is gone
  const { z } = DOOR, mat = ANSWERS.plays ? 0.98 : 0; for (const k of [-1, 1]) s.box([k > 0 ? 0.52 : -0.64, 0, z - 0.09], [k > 0 ? 0.64 : -0.52, 2.2, z + 0.09], P.wood, { bevel: 0.01 }); s.box([-0.7, 2.2, z - 0.1], [0.7, 2.34, z + 0.1], P.wood, { bevel: 0.01 }); if (!ANSWERS.plays) { s.box([-0.52, 0, z - 0.03], [0.52, 2.2, z + 0.03], P.red); s.tube([[0.4, 1.02, z - 0.03], [0.4, 1.02, z - 0.08]], 0.025, P.brass, 10, true); }
  /* (his mat lies on the far side; as long as nobody goes there, on this one) */ s.box([-0.5, 0, z - 0.8 + mat], [0.5, 0.02, z - 0.12 + mat], { scan: 'plain', tint: [0.2, 0.15, 0.1], wet: 0 });
}
/** and solid: the stage's front, the table's chairs are out of his reach; the door in its frame (the show opens it: then it brings its own) */
export const noonSolids = (): readonly Solid[] => [block(-3, 3, 0, STAGE.y, STAGE.front - 0.1, STAGE.front), block(-0.64, -0.52, 0, 2.2, DOOR.z - 0.09, DOOR.z + 0.09), block(0.52, 0.64, 0, 2.2, DOOR.z - 0.09, DOOR.z + 0.09), ...(ANSWERS.plays ? [] : [block(-0.52, 0.52, 0, 2.2, DOOR.z - 0.03, DOOR.z + 0.03)])];
/** what of it isn't in the drawing: the cloth on his chair; and where the show plays, the door that opens and the lamp that goes out */
export const noonThings = (): THREE.Object3D[] => [draped(), ...(ANSWERS.plays ? parts(STAGE.y) : [])];
/** the street, on its own stools, behind the two chairs */
function rows(): Sits[] { const r = dice(77), all: Sits[] = []; for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.9 + (row % 2 ? 0.2 : -0.2); if (ANSWERS.plays ? !free(x) : row === 0 && Math.abs(x) < 0.5) continue; all.push({ at: V(x + r() * 0.1, 0, 1.45 + row * 0.95 + r() * 0.1), facing: PI, seat: 0.4, holds: [], child: (row * 6 + i) % 13 === 6 }); } return all; }
const street = once((game: Game) => { const c = new Crowd4(game, rows(), true); c.sees = V(0, STAGE.y + 1, STAGE.table); game.extras.add(c); return c; });
/** nobody sits there any more */ export const empties = (game: Game): void => { street(game).here = 0; };
/** "Sit down": beside the empty chair. Then the last scene plays (show.ts) */
export const sit: Beat = (o) => {
  const { game } = o, { hero } = game, was = game.armed; let sat = 0; game.light.reset(); game.armed = false; street(game).here = Infinity; game.put('start');
  const c = Cast.in(game); for (const [name, role, x] of [['yun', YUN, -1.7], ['fong', FONG, 1.6], ['fei', FEI, 2.5]] as const) { const s = c.put(name, role, { x, y: 0, z: 0.55, facing: PI }); s.st.mode = 'sit'; s.st.seat = 0.44; s.looks = () => V(0, STAGE.y - 0.1, STAGE.table); }
  quiet(true); if (ANSWERS.plays) { const on = show(o, street(game), { mine: SEAT.mine, stage: STAGE.y }, () => { quiet(false); game.armed = was; c.clear(); }), tick = on.tick.bind(on); return Object.assign(on, { tick: (dt: number) => { return tick(dt); } }); }
  const playing: Goes = {
    get hands() { return sat ? 'none' as const : 'walk' as const; }, skip() { sat = 99; },
    use: () => (!sat && flat(hero.pos, SEAT.mine) < 1.7 ? { at: SEAT.mine, word: 'Sit down', press: () => { sat = 0.01; game.sound('step_wood', SEAT.mine); } } : null),
    body: () => (sat ? { pos: V(SEAT.mine.x, 0, SEAT.mine.z + 0.02), facing: PI, vel: V(0, 0, 0), grounded: true, mode: 'sit', seat: 0.46, armed: false } : null),
    lens: () => { if (!sat) return null; const k = Math.min(1, sat / 11), e = k * k * (3 - 2 * k); return shot(V(0.05, 1.75 + 0.1 * e, 2.3 - 0.5 * e), V(0.05, 1.5, STAGE.table), game.camera.aspect < 1 ? 50 : 44, game.camera.aspect); },
    tick(dt) { if (sat) sat += dt; return sat > 11 ? 'done' : 'on'; }, stop() { quiet(false); game.armed = was; c.clear(); },
  };
  return playing;
};
