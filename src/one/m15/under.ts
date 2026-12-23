// Under the Hanging Village, and the anchor on top of its cliff (missions/m11-m15.md, M15, parts 3 and 4): along the floor beams, over bare rock, through somebody's
// washing, up to the lip; there four drums hold four ropes, and a young man has a saw. The first rope parts, and the player winds it in again. A first plain
// staging in a place of its own. Metres, y up: the cliff is at x 0, he goes to -z and up; the top is TOP.
import * as THREE from 'three/webgpu';
import type { Beat, BuildPlace, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import type { GangRole } from '../../hero/gang';
import type { HeroState } from '../../hero/state';
import { dice } from '../../look/stand/street';
import { M } from '../../metrics';
import { says } from '../cabin';
import { flat, once } from '../m2/talks';
import { Set4 } from '../../look/hall/build';
import { PUBLIC } from '../m4/folk';
import { P, type Paint } from '../../look/hall/paints';
import type { Goes } from '../plain';
import { Standing, shot } from '../standing';
import { sits } from './path';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
const RISE = 0.34, STEPS = 26, RUN = 0.42;
export const TOP = RISE * STEPS;
/** the boards he runs along, from z to z, with a gap to jump after each; then the rock, then the stair in it */
export const BOARDS = [[24, 13], [10.8, 5.4], [3, -3.6], [-6.2, -12]] as const, STAIR = { z: -26, wide: 1.9 } as const;
export const ANCHOR = {
  /** the drums, one behind the other, back from the lip */ drums: [-41, -47, -53, -59], x: -6.5, r: 1.15, /** which one's rope parts */ first: 1,
  /** the crank of that drum, and where each of the two stands at it */ crank: V(-6.5, TOP + 1.05, -45.55), his: V(-5.75, TOP, -45.2), other: V(-7.25, TOP, -45.2),
  /** the rope parts after so long (s); its tail runs from here to the lip, and is over it after so long (s, more at every try) */ parts: 1.6, tail: { from: -4.8, to: -0.5, z: -47 }, runs: [13, 17, 22], takes: 1.9,
  /** turns to wind, s for each, and the turn from which there are two at it: twice as fast */ turns: 9, turn: 1.15, two: 4,
} as const;
const ROCK: Paint = { scan: 'concrete-cast', tint: [0.62, 0.52, 0.42], wet: 0.1, grime: 0.8 }, BOARD: Paint = { ...P.planks, tint: [0.72, 0.58, 0.42] }, HEMP: Paint = { scan: 'plain', tint: [0.42, 0.32, 0.18], wet: 0 }, IRON: Paint = { ...P.iron, tint: [0.34, 0.33, 0.33] };

/** everything that hangs on the ropes: it drops half a metre when the first one goes */
function houses(): { shape: InstanceType<typeof Set4>['shape']; mesh(): THREE.Group } {
  const s = new Set4(), { shape } = s, r = dice(1515); for (let i = 0; i < 11; i++) { const z = 22 - i * 4.4, y = 2.75 + 0.5 * r(), w = 1.9, deep = 2.3 + 0.5 * r(); shape.box([-0.1, y - 0.16, z - w], [deep, y, z + w], BOARD); for (const x of [0.3, 1.2, 2]) shape.box([x, y - 0.4, z - w - 0.2], [x + 0.14, y - 0.16, z + w + 0.2], P.wood); shape.box([0, y, z - w + 0.1], [deep - 0.2, y + 2.4, z + w - 0.1], { ...P.wood, tint: [0.62 + 0.3 * r(), 0.5 + 0.2 * r(), 0.42] }); shape.box([-0.1, y + 2.4, z - w - 0.15], [deep + 0.3, y + 2.54, z + w + 0.15], P.roof); shape.box([deep - 0.21, y + 0.8, z - 0.5], [deep - 0.17, y + 1.7, z + 0.6], { scan: 'plain', tint: [1, 0.66, 0.3], glow: 0.7 }); }
  return { shape, mesh() { const g = new THREE.Group(), m = new THREE.Mesh(shape.build(), new THREE.MeshStandardNodeMaterial({ color: 0x8a6a4a, roughness: 0.85 })); m.castShadow = m.receiveShadow = true; g.name = 'the houses'; g.add(m); return g; } };
}
export const under: BuildPlace = () => {
  const s = new Set4(), { shape } = s, r = dice(1516), things: THREE.Object3D[] = [], lip = STAIR.z - STEPS * RUN;
  s.box(-24, 0, -34, TOP, -74, 28, ROCK, { tone: 'floor' }); for (let i = 0; i < 170; i++) { const y = -24 + r() * (22 + TOP), z = -70 + r() * 96, h = 0.5 + r() * 2.2, d = 0.06 + r() * (y > 2.4 && z > -20 ? 0.6 : y < -1.4 ? 0.8 : 0.05), w = 0.6 + r() * 2; shape.box([-0.2, y, z], [d, Math.min(TOP - 0.05, y + h), z + w], { ...ROCK, tint: [0.5 + 0.2 * r(), 0.44 + 0.14 * r(), 0.36 + 0.1 * r()] }, { bevel: 0.08 }); }
  for (const [a, b] of BOARDS) { s.box(0, 1.25, -0.16, 0, b, a, BOARD, { tone: 'floor' }); for (let z = b + 0.5; z < a; z += 2) { shape.box([0.02, -0.4, z], [1.25, -0.16, z + 0.14], P.wood); shape.tube([[0.03, -1.5, z + 0.07], [1.1, -0.35, z + 0.07]], 0.05, P.wood, 6, true); } } s.box(0, 1.4, 0, 2.6, 24, 24.3, P.wood);
  // bare rock, with the washing over it, and the stair somebody once cut
  s.box(0, 2.1, -1.2, 0, STAIR.z, -14.4, ROCK, { tone: 'floor', bevel: 0.05 }); for (const z of [-16.4, -19.6, -22.6]) { shape.tube([[0, 2.35, z], [2.6, 2.2, z]], 0.012, HEMP, 5); for (let k = 0; k < 4; k++) shape.box([0.25 + k * 0.52, 1.2 + 0.25 * r(), z - 0.012], [0.65 + k * 0.52, 2.24, z + 0.012], { scan: 'plain', tint: [[0.8, 0.78, 0.7], [0.5, 0.16, 0.12], [0.2, 0.32, 0.42], [0.7, 0.6, 0.3]][Math.floor(r() * 4)] as [number, number, number], wet: 0 }); }
  s.stair(0, STAIR.wide, 0, STAIR.z, -1, STEPS, RISE, RUN, ROCK); s.floor(-0.02, STAIR.wide, TOP, lip - 3, lip, ROCK, 1.2);
  // the top: a wall of fog and rock behind, four drums, and the ropes over the lip
  s.box(-24, 0.2, TOP, TOP + 4, -74, -73.6, ROCK); s.box(-24, -23.6, TOP, TOP + 4, -74, 28, ROCK); s.box(-24, 0, TOP, TOP + 2.4, -33.4, -33, ROCK);
  for (const [i, z] of ANCHOR.drums.entries()) { const { x, r: R } = ANCHOR; s.box(x - R, x + R, TOP, TOP + 2 * R, z - 1.1, z + 1.1, IRON, { unseen: true }); shape.tube([[x, TOP + R, z - 1], [x, TOP + R, z + 1]], R * 0.8, HEMP, 26, true); for (const k of [-1, 1]) shape.tube([[x, TOP + R, z + k * 1.02], [x, TOP + R, z + k * 1.12]], R, IRON, 30, true); shape.box([x - 1.3, TOP, z - 1.3], [x + 1.3, TOP + 0.25, z + 1.3], P.wood); if (i !== ANCHOR.first) for (const one of strands(new THREE.CatmullRomCurve3([[x + 0.3, TOP + 1.9 * R, z], [-1.4, TOP + 0.5, z], [0.25, TOP + 0.12, z], [0.5, TOP - 1.4, z], [1.2, 3, z]].map((q) => new THREE.Vector3(...q as [number, number, number]))), 70)) shape.tube(one, LAY.thick, HEMP, 9); s.lamp([x - 1.2, TOP + 2.7, z + 1.6], [1, 0.72, 0.4], 18, 9); }
  for (const z of [16, 7, -2, -10, -18]) shape.lamp({ at: [1.5, 2.2, z], colour: [1, 0.7, 0.38], power: 9, reach: 7, kind: 'lamp' }); shape.lamp({ at: [2.2, 5, -31], colour: [0.6, 0.7, 1], power: 18, reach: 12, kind: 'lamp' });
  for (let i = 0; i < 300; i++) { const x = 8 + r() * 60, z = -100 + r() * 150, y = -80 + r() * 26; shape.box([x, y, z], [x + 0.9, y + 1.1, z + 0.9], { scan: 'plain', tint: [1, 0.62 + 0.2 * r(), 0.24], glow: 0.35 + 0.5 * r() }); }
  things.push(houses().mesh(), rope(), crank());
  return { look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, things, gone: -14, lights: { clock: 18.8, open: 1, bearing: 118, faces: 0.7 }, marks: { start: { at: V(0.6, 0.02, 22), facing: Math.PI }, lip: { at: V(-1.6, TOP + 0.02, lip - 1.2), facing: Math.PI } }, box: { min: V(-23, -1, -73), max: V(2, TOP + 2, 24) } };
};
/** a rope as thick as a thigh, laid of three strands: how thick each, how far from the middle, turns to a metre */
const LAY = { thick: 0.155, off: 0.15, turns: 0.62 } as const;
/** the three strands of a rope along that curve */
function strands(c: THREE.Curve<THREE.Vector3>, many: number): [number, number, number][][] {
  const long = c.getLength(), f = c.computeFrenetFrames(many, false); return [0, 1, 2].map((n) => Array.from({ length: many + 1 }, (_, i): [number, number, number] => { const u = i / many, a = (n / 3 + u * long * LAY.turns) * Math.PI * 2, p = c.getPointAt(u).addScaledVector(f.normals[i]!, Math.cos(a) * LAY.off).addScaledVector(f.binormals[i]!, Math.sin(a) * LAY.off); return [p.x, p.y, p.z]; }));
}
/** The end of the parted rope: it lies on the rock, slides to the lip, and falls over it. Its points are laid anew for every picture it moves in */
class End {
  static readonly long = 11; private readonly rings = 96; private readonly sides = 7; readonly mesh: THREE.Mesh; private readonly at: Float32Array; private readonly n: Float32Array;
  constructor(m: THREE.Material) {
    const { rings, sides } = this, count = 3 * (rings + 1) * (sides + 1), index: number[] = []; this.at = new Float32Array(count * 3); this.n = new Float32Array(count * 3); for (let k = 0; k < 3; k++) for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) { const a = k * (rings + 1) * (sides + 1) + i * (sides + 1) + j, b = a + sides + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.at, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.n, 3)); g.setIndex(index); this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'tail'; this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.userData.end = this; this.lies(ANCHOR.tail.from);
  }
  /** its free end is there (x): the middle of the rope so far from it, and the way it goes there, in the plane of the picture */
  lies(x: number): void {
    const { rings, sides } = this, LIP = -0.25, R = 0.55, bend = (R * Math.PI) / 2; let v = 0;
    for (let k = 0; k < 3; k++) for (let i = 0; i <= rings; i++) {
      const d = (i / rings) * End.long, e = x + d - LIP, a = Math.min(Math.max(0, e) / R, Math.PI / 2), px = e < 0 ? x + d : LIP + R * Math.sin(a), py = TOP + 0.3 - R * (1 - Math.cos(a)) - Math.max(0, e - bend), pz = ANCHOR.tail.z + 0.22 * Math.sin((x + d) * 0.9) * Math.min(1, d / 2), nx = Math.sin(a), ny = Math.cos(a);
      const w = (k / 3 + d * LAY.turns) * Math.PI * 2, cx = px + nx * Math.cos(w) * LAY.off, cy = py + ny * Math.cos(w) * LAY.off, cz = pz + Math.sin(w) * LAY.off, thick = LAY.thick * Math.min(1, 0.35 + d * 2.4); // (it is torn off, not cut)
      for (let j = 0; j <= sides; j++) { const q = (j / sides) * Math.PI * 2, c = Math.cos(q), z = Math.sin(q); this.n[v] = nx * c; this.n[v + 1] = ny * c; this.n[v + 2] = z; this.at[v] = cx + nx * c * thick; this.at[v + 1] = cy + ny * c * thick; this.at[v + 2] = cz + z * thick; v += 3; }
    }
    const { position, normal } = this.mesh.geometry.attributes; position!.needsUpdate = normal!.needsUpdate = true;
  }
}
/** the first rope: whole, or its end on its way to the lip */
function rope(): THREE.Group {
  const g = new THREE.Group(), m = new THREE.MeshStandardNodeMaterial({ color: 0x8c7448, roughness: 0.95 }), { x, tail, r } = ANCHOR, whole = new THREE.Group(), curve = new THREE.CatmullRomCurve3([[x + 0.3, TOP + 1.9 * r, tail.z], [-1.4, TOP + 0.5, tail.z], [0.25, TOP + 0.12, tail.z], [0.5, TOP - 1.4, tail.z], [1.2, 3, tail.z]].map((p) => new THREE.Vector3(...p as [number, number, number]))); g.name = 'the first rope'; whole.name = 'whole';
  for (const one of strands(curve, 70)) { const q = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(one.map((p) => new THREE.Vector3(...p))), 140, LAY.thick, 8), m); q.castShadow = q.receiveShadow = true; whole.add(q); }
  const end = new End(m); end.mesh.visible = false; g.add(whole, end.mesh); return g;
}
/** an iron cross with two grips, as tall as a man */
function crank(): THREE.Group { const g = new THREE.Group(), m = new THREE.MeshStandardNodeMaterial({ color: 0x4a4644, roughness: 0.5, metalness: 0.7 }); g.name = 'the crank'; g.position.set(ANCHOR.crank.x, ANCHOR.crank.y, ANCHOR.crank.z); for (const geo of [new THREE.CylinderGeometry(0.045, 0.045, 0.5, 10).rotateX(Math.PI / 2).translate(0, 0, -0.2), new THREE.BoxGeometry(0.07, 0.9, 0.05), new THREE.CylinderGeometry(0.025, 0.025, 0.34, 10).rotateX(Math.PI / 2).translate(0, 0.42, 0.17), new THREE.CylinderGeometry(0.025, 0.025, 0.34, 10).rotateX(Math.PI / 2).translate(0, -0.42, 0.17)]) { const q = new THREE.Mesh(geo, m); q.castShadow = true; g.add(q); } return g; }

const YOUNG: GangRole = { ...PUBLIC[0]!, seed: 1521, params: { sex: 0, age: 21, height: 1.76, build: -0.3, muscle: 0.4, skin: 0.4 }, outfit: { ...PUBLIC[0]!.outfit, hair: { col: [0.014, 0.012, 0.012], style: 'short' } } };
/** the young man with the saw, on his knees at the first rope; made as the place opens */
export const saws = once((game: Game) => { const s = new Standing(game.scene, YOUNG, { x: -4.4, y: TOP, z: ANCHOR.tail.z + 0.7, facing: Math.PI }); game.extras.add(s); return s; });

/** Six inches over his head: radios, frying, somebody singing a baby to sleep. And the saw */
export const beams: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); game.light.reset(); saws(game).st.mode = 'cower'; sits(game).hide(true); let t = 0; const { hero } = game;
  // (along the boards to the foot of the stair in the rock, and then up to the lip)
  return { hands: 'walk', get to() { return hero.pos.z > STAIR.z + 1.5 ? V(STAIR.wide / 2, 0, STAIR.z) : V(STAIR.wide / 2, TOP, STAIR.z - STEPS * RUN); }, tick(dt) { const was = t; t += dt; if (Math.floor(t / 0.9) !== Math.floor(was / 0.9)) game.sound('step_stone', V(-4.4, TOP, ANCHOR.tail.z)); return hero.grounded && hero.pos.y > TOP - 0.3 ? 'done' : 'on'; }, stop() { /* nothing of his stays */ } };
};

/** They were made so that one old woman could take up the slack. The ratchet holds what he wins */
export const anchor: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('lip'); game.light.reset(); const { hero, scene } = game, man = saws(game), she = sits(game), { tail, turns } = ANCHOR, whole = scene.getObjectByName('whole'), end = scene.getObjectByName('tail'), wheel = scene.getObjectByName('the crank'), homes = scene.getObjectByName('the houses'), runs = ANCHOR.runs[Math.min(tries, ANCHOR.runs.length - 1)]!;
  let t = 0, out = 0, is: 'saws' | 'runs' | 'winds' | 'done' = 'saws', n = 0, done = 0, talk: Playing | null = null, last = 'sze'; const who = (): string | null => says('m15/vote', game.line); she.hide(true); she.st.mode = 'move'; she.st.seat = undefined; man.put(-4.4, tail.z + 0.7, Math.PI); man.st.mode = 'cower'; man.looks = null; if (whole) whole.visible = true; if (end) end.visible = false; if (homes) homes.position.y = 0;
  const at = (): Vec => V(tail.from + (tail.to - tail.from) * (out / runs) - 0.2, TOP, tail.z), two = (): boolean => n >= ANCHOR.two;
  const playing: Goes = {
    get hands() { return is === 'winds' || is === 'done' ? 'none' as const : 'walk' as const; }, get to() { return is === 'runs' ? at() : null; }, skip() { talk?.skip?.(); },
    get prompt() { if (is === 'runs') return flat(hero.pos, at()) < ANCHOR.takes ? { press: 'interact' as const, text: 'Take the end of it' } : { press: 'walk' as const, text: 'Catch the end of the rope' }; return is === 'winds' ? { press: 'interact' as const, text: 'Wind it in', hold: turns * ANCHOR.turn, far: n / turns } : null; },
    lens(): Lens | null { const k = game.camera.aspect; if (talk) return last === 'tao' ? shot(V(-3.9, TOP + 1.6, -43.4), V(-5.75, TOP + 1.4, -45), 40, k) : shot(V(-5.3, TOP + 1.55, -44.4), V(she.pos.x, TOP + 1.15, she.pos.z), 40, k); return is === 'winds' || is === 'done' ? shot(V(-3.2, TOP + 1.9, -41.9), V(-6.4, TOP + 1, -45.4), 46, k) : null; },
    tick(dt) {
      t += dt; last = who() ?? last; if (talk) return talk.tick(dt);
      if (is === 'saws' && t > ANCHOR.parts) { is = 'runs'; if (whole) whole.visible = false; if (end) end.visible = true; if (homes) homes.position.y = -0.5; game.cam.shake(0.5); game.sound('hit_metal', at()); game.sound('land_heavy', V(1, 3, -20)); man.st.mode = 'move'; man.goes(-3.4, tail.z + 2.6, 0.4); }
      if (is === 'runs') { out += dt; if (out > runs) return 'lost'; if (flat(hero.pos, at()) < ANCHOR.takes && game.hand.consume('interact')) { is = 'winds'; game.sound('rustle', hero.pos); game.put({ at: V(ANCHOR.his.x, TOP + 0.02, ANCHOR.his.z), facing: Math.PI }); man.goes(-1.2, tail.z + 2.4, Math.PI / 2); } }
      if (is === 'winds') {
        const was = n; if (game.hand.isHeld('interact')) n = Math.min(turns, n + (dt / ANCHOR.turn) * (two() ? 2 : 1)); if (Math.floor(n * 3) !== Math.floor(was * 3)) game.sound('table_tap', ANCHOR.crank); if (homes) homes.position.y = -0.5 * (1 - n / turns);
        if (was < ANCHOR.two - 1 && n >= ANCHOR.two - 1) { game.cue('looks-over'); man.goes(ANCHOR.other.x, ANCHOR.other.z, Math.PI, 2.6); } if (n >= turns) { is = 'done'; she.hide(false); she.pos.y = TOP; she.put(-1.2, -42.8, -Math.PI / 2); she.goes(-4.4, -43.6, -2.4, 1.9); if (whole) whole.visible = true; if (end) end.visible = false; game.sound('land_heavy', ANCHOR.crank); }
      }
      if (is === 'done' && (done += dt) > 3) talk = game.talk('vote'); return 'on';
    },
    draw(dt, k) { talk?.draw?.(dt, k); if (wheel) wheel.rotation.z = n * Math.PI * 2; if (end && is === 'runs') (end.userData.end as End).lies(tail.from + (tail.to - tail.from) * (out / runs)); if (is === 'winds' && two() && !man.walking) man.st.contact = { weight: 1, left: grip(n, 1, -1), right: grip(n, 1, 1), lean: 0.3 }; else man.st.contact = undefined; },
    body(): HeroState | null { if (is !== 'winds') return null; const p = hero.pos; return { pos: { x: p.x, y: p.y - M.bodySkin, z: p.z }, facing: Math.PI, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false, action: null, clip: null, blow: null, contact: { weight: 1, left: grip(n, 0, -1), right: grip(n, 0, 1), lean: 0.3 } }; },
    stop() { talk?.stop(); man.st.contact = undefined; man.looks = null; },
  };
  return Object.assign(playing, { wound: (): number => n, tail: at });
};
/** where a hand is on the turning crank: the one has the upper grip, the other the lower */
const grip = (n: number, other: 0 | 1, side: number): Vec & { curl: number } => { const a = n * Math.PI * 2 + other * Math.PI; return { x: ANCHOR.crank.x - Math.sin(a) * 0.42 + (other ? -0.12 : 0.12) + side * 0.05, y: clamp(ANCHOR.crank.y + Math.cos(a) * 0.42, TOP + 0.5, TOP + 1.6), z: ANCHOR.crank.z + 0.2, curl: 0.8 }; };
