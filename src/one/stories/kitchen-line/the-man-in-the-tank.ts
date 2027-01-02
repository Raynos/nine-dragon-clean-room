// The Man in the Tank, its first part. A stair's water tastes of boots. In the round iron tank on the roof over the gate floats a clerk of the company,
// a page of sums in his shoe, and three guards drop into the water for the same page. In it nobody is quick, and its waves tell who moves. Then the stair
// stands on the roof with a blanket. Then, up a stair in the cooks' row, who had washing line to spare (tank/flat.ts); and it rests until mission 13. Then the station's register
// says where Kam's family is (../city/kams-register.ts), and here on the stair he says who it was, or tells Kam.
import * as THREE from 'three/webgpu';
import type { Extra } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { type BoxCol, turn } from '../../../core/physics';
import { card } from '../../../districts/kitchen-line/card';
import { TOPS } from '../../../districts/kitchen-line/plan';
import { OWN } from '../../../foes/kinds';
import type { GridNav } from '../../../foes/nav';
import { hairOf } from '../../../hero/cuts';
import type { Outfit, RGB } from '../../../hero/garments';
import { wade } from '../../../kit/flood';
import type { Shape } from '../../../look/parts/shape';
import { BARE, cloth, dyed, INOX, plain, PLANK, STEEL, turned, worn } from '../../../look/things/make';
import { floorRound } from '../../../zone/floor';
import { Band } from '../../../zone/stories/band';
import { stool } from '../../../zone/stories/things';
import type { Offer } from '../../../zone/open';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import type { Corner } from '../../../zone/stories/way';
import { BEFORE, Flat } from './tank/flat';
import { shownLevel } from '../../../zone/quest';

const PI = Math.PI, ID = 'the-man-in-the-tank';
/** the tank: its middle on the roof, how far out its wall stands and how high, and how deep the water is in it */
const C: Vec = { ...card.spots['gate-roof']!.at, y: TOPS.low + 0.02 }, R = 2.7, HIGH = 1.5, DEEP = 0.95, on = (u: number, v: number, up = 0): Vec => ({ x: C.x + u, y: C.y + up, z: C.z + v });
const inside = (p: Vec): boolean => Math.hypot(p.x - C.x, p.z - C.z) < R && p.y > C.y - 0.5 && p.y < C.y + DEEP;
/** in the street: the woman with the kettle, and Kam on her left; `side`: so far to her left and before her */ const STREET = card.spots['noodle-wall']!, KETTLE = STREET.at, side = (left: number, out: number, up = 0): Vec => { const s = Math.sin(STREET.facing), c = Math.cos(STREET.facing); return { x: KETTLE.x + c * left + s * out, y: KETTLE.y + up, z: KETTLE.z - s * left + c * out }; }, KAM = side(1.4, 0.15);
/** up on the roof afterwards: from behind the kitchen to the tank */ const FROM: readonly Vec[] = [on(2.7, 7), on(3.4, 7.6)], TO: readonly Vec[] = [on(1.1, 3.9), on(2.5, 4.7)], BLANKET = on(-0.9, 3.6);
/** the way up: the city's iron on the gate's west side, from the ledge there the district's own, and the roof */ const LEDGE: Vec = { x: -175.8, y: TOPS.homes + 1.35, z: -13.5 }, IRON: Vec = { x: -174.6, y: TOPS.low + 1.35, z: -11.5 };

// ---------------------------------------------------------------- who
const HAIR: RGB = [0.014, 0.012, 0.012], INK: RGB = [0.028, 0.03, 0.036], SHOE: RGB = [0.02, 0.017, 0.015];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.1, sole: 0.014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const ROLES: Readonly<Record<string, Role>> = {
  'kettle-woman': { seed: 7012, params: { sex: 1, age: 55, height: 1.58, build: 0.3, muscle: 0.05, skin: 0.44, headScale: 1.03, face: { jawWidth: -0.6, fat: 0.6, brow: -0.6, browTilt: -0.3, eyeSize: 0.3, lips: 0.35, chin: -0.4 } }, outfit: wears([0.045, 0.085, 0.075], 0.62, 1.2, hairOf('perm', 0.45)) },
  kam: { seed: 7033, params: { sex: 0, age: 44, height: 1.72, build: -0.1, muscle: 0.35, skin: 0.48, face: { cheek: -0.2, brow: 0.1, eyeSize: 0.2, chin: -0.2 } }, outfit: wears([0.11, 0.095, 0.07], 0.86, 0.9, hairOf('side', 0.1)) },
  clerk: { seed: 7054, params: { sex: 0, age: 38, height: 1.7, build: -0.2, skin: 0.4 }, outfit: wears([0.04, 0.05, 0.07], 0.35, 1.85, { col: HAIR, style: 'short' }) },
};

// ---------------------------------------------------------------- what stands there
const RUST = plain([0.075, 0.04, 0.025], { grime: 0.7, wet: 0.35 }), DARK = plain([0.02, 0.024, 0.022], { grime: 0.6, wet: 0.8 }), ROPE = dyed([0.42, 0.4, 0.34], { grime: 0.3 });
/** the wall of it, open above: seams, a rim, a ladder before it, and the pipe that brings the water */
function drum(s: Shape): void {
  turned(s, [0, 0, 0], [[R, 0], [R, HIGH], [R + 0.05, HIGH], [R + 0.05, HIGH + 0.05], [R - 0.07, HIGH + 0.05], [R - 0.07, 0.02]], RUST, 40); turned(s, [0, 0.01, 0], [[R - 0.07, 0], [0, 0]], DARK, 40);
  for (const y of [0.04, 0.5, 1]) turned(s, [0, y, 0], [[R, 0], [R + 0.03, 0.02], [R + 0.03, 0.06], [R, 0.08]], RUST, 40);
  for (let i = 0; i < 10; i++) s.at([0, 0, 0], i * 36 + 12, () => s.box([-0.03, 0, R], [0.03, HIGH, R + 0.025], RUST));
  s.at([0, 0, 0], 20, () => { for (const x of [-0.2, 0.2]) s.tube([[x, 0, R + 0.34], [x, HIGH + 0.45, R + 0.06]], 0.02, STEEL, 6, true); for (let i = 1; i < 6; i++) s.tube([[-0.2, i * 0.28, R + 0.34 - i * 0.04], [0.2, i * 0.28, R + 0.34 - i * 0.04]], 0.014, STEEL, 5); });
  s.at([0, 0, 0], 250, () => { s.tube([[0.5, 0, R + 0.2], [0.5, HIGH + 0.2, R + 0.2], [0.5, HIGH + 0.2, R - 0.4], [0.5, HIGH, R - 0.4]], 0.045, STEEL, 8); s.tube([[0.5, 0.9, R + 0.2], [0.5, 0.9, R + 0.3]], 0.07, RUST, 8, true); });
}
/** half of its lid: boards under a sheet of iron, the straight edge along x at the origin, the round one towards +z */
function lid(s: Shape): void {
  const W = 0.3; for (let i = 0; i * W < R; i++) { const z = i * W, x = Math.sqrt(Math.max(0.1, (R + 0.02) ** 2 - (z + W) ** 2)); if (z + W > R) break; worn(s, [-x, 0, z + 0.006], [x, 0.035, z + W - 0.006], PLANK, BARE, 0.008); }
  for (const x of [-1.3, 0, 1.3]) s.box([x - 0.05, 0.035, 0.05], [x + 0.05, 0.07, 2.2], RUST, { bevel: 0.006 }); s.tube([[-0.3, 0.07, 1.7], [-0.3, 0.14, 1.7], [0.3, 0.14, 1.7], [0.3, 0.07, 1.7]], 0.014, STEEL, 6);
}
/** a shoe lying on its side, a corner of paper in it: its toe to +z */
function shoe(s: Shape): void {
  const leather = plain([0.022, 0.017, 0.014], { wet: 0.9 }); s.box([-0.045, -0.02, -0.13], [0.045, 0.045, 0.14], leather, { bevel: 0.035 }); s.box([-0.04, 0.03, -0.13], [0.04, 0.085, 0.02], leather, { bevel: 0.025 }); s.box([-0.05, -0.032, -0.135], [0.05, -0.016, 0.145], plain([0.05, 0.035, 0.022]), { bevel: 0.008 });
  s.box([-0.025, 0.07, -0.1], [0.022, 0.13, -0.092], plain([0.62, 0.58, 0.47], { wet: 0.5 }));
}
/** a kettle, its spout to +x; and a bucket with its bow */
function kettle(s: Shape): void { turned(s, [0, 0, 0], [[0, 0], [0.1, 0], [0.115, 0.05], [0.09, 0.13], [0.05, 0.155], [0.015, 0.16], [0.015, 0.185], [0, 0.185]], INOX, 16); s.tube([[0.09, 0.05, 0], [0.16, 0.1, 0], [0.19, 0.155, 0]], 0.014, INOX, 7); s.tube([[-0.08, 0.13, 0], [-0.07, 0.25, 0], [0.07, 0.25, 0], [0.08, 0.13, 0]], 0.009, plain([0.03, 0.025, 0.02]), 6); }
const bucket = (s: Shape): void => { turned(s, [0, 0, 0], [[0, 0], [0.11, 0], [0.15, 0.27], [0.142, 0.27], [0.104, 0.02], [0, 0.02]], plain([0.3, 0.31, 0.32], { metal: 0.7, wet: 0.5 }), 16); s.tube([[-0.146, 0.25, 0], [-0.1, 0.36, 0.05], [0.1, 0.36, 0.05], [0.146, 0.25, 0]], 0.005, STEEL, 5); };
/** over him, on the roof: long along x, his feet lower than his head */
function blanket(s: Shape): void {
  const round = (v: number): number => Math.max(0, 1 - ((v - 0.5) / 0.36) ** 2); cloth(s, (u, v) => [(u - 0.5) * 1.95, 0.012 + round(v) ** 0.6 * (0.1 + 0.13 * Math.exp(-(((u - 0.28) / 0.16) ** 2)) + 0.07 * Math.exp(-(((u - 0.1) / 0.06) ** 2)) + 0.05 * Math.exp(-(((u - 0.94) / 0.04) ** 2))) * Math.min(1, u * 14, (1 - u) * 14) + Math.sin(u * 23 + v * 9) * 0.006, (v - 0.5) * 0.95], 34, 18, dyed([0.13, 0.05, 0.035], { grime: 0.4 }), { wide: 1.95, tall: 0.95 });
}
const line = (s: Shape): void => { for (const x of [-0.05, 0.05]) s.tube(Array.from({ length: 13 }, (_, i): [number, number, number] => { const a = (i / 12) * PI * 2; return [x + Math.cos(a) * 0.045, Math.sin(a) * 0.02, Math.sin(a) * 0.012]; }), 0.004, ROPE, 5); };

// ---------------------------------------------------------------- the water
/** Rings of points about its middle, moved by hand: whoever goes through it pushes waves before him */
class Pond {
  readonly mesh: THREE.Mesh; private readonly at: THREE.BufferAttribute; private readonly by: THREE.MeshStandardNodeMaterial; private clock = 0; private readonly waves: { x: number; z: number; t: number; high: number }[] = []; private readonly rests = new WeakMap<object, number>();
  constructor() {
    const pos: number[] = [0, 0, 0], idx: number[] = [], N = 40, K = 16; for (let k = 1; k <= K; k++) for (let i = 0; i < N; i++) { const a = (i / N) * PI * 2, r = (k / K) * (R - 0.06); pos.push(Math.sin(a) * r, 0, Math.cos(a) * r); }
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; idx.push(0, 1 + i, 1 + j); for (let k = 1; k < K; k++) { const a = 1 + (k - 1) * N, b = a + N; idx.push(a + i, b + i, b + j, a + i, b + j, a + j); } }
    const g = new THREE.BufferGeometry(); this.at = new THREE.BufferAttribute(new Float32Array(pos), 3); g.setAttribute('position', this.at); g.setIndex(idx); g.computeVertexNormals();
    this.by = new THREE.MeshStandardNodeMaterial({ color: 0x0b110e, roughness: 0.09, metalness: 0, transparent: true, opacity: 0.9 }); this.mesh = new THREE.Mesh(g, this.by); this.mesh.position.set(C.x, C.y + DEEP, C.z); this.mesh.receiveShadow = true;
  }
  splash(at: Vec, high = 0.09): void { this.waves.push({ x: at.x - C.x, z: at.z - C.z, t: 0, high }); if (this.waves.length > 14) this.waves.shift(); }
  /** those who stand in it, and how fast each goes */
  tick(dt: number, all: readonly { pos: Vec; vel: Vec }[]): void {
    this.clock += dt; for (const w of this.waves) w.t += dt; while (this.waves[0]?.t > 2.6) this.waves.shift();
    for (const m of all) { if (!inside(m.pos)) continue; const v = Math.hypot(m.vel.x, m.vel.z), rest = (this.rests.get(m) ?? 0) - dt; if (v > 0.5 && rest <= 0) { this.splash(m.pos, Math.min(0.07, 0.016 + v * 0.012)); this.rests.set(m, 0.28); } else this.rests.set(m, rest); }
  }
  height(x: number, z: number): number { let y = Math.sin(x * 2.1 + this.clock * 1.3) * 0.004 + Math.sin(z * 2.7 - this.clock * 1.1) * 0.004; for (const w of this.waves) { const d = Math.hypot(x - w.x, z - w.z) - w.t * 1.7; if (Math.abs(d) < 0.55) y += w.high * Math.exp(-w.t * 1.5) * Math.cos(d * 5.7) * (1 - Math.abs(d) / 0.55); } return y; }
  draw(): void { const { at } = this; for (let i = 0; i < at.count; i++) at.setY(i, this.height(at.getX(i), at.getZ(i))); at.needsUpdate = true; this.mesh.geometry.computeVertexNormals(); }
  stop(): void { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.by.dispose(); }
}

interface Things { flat: Flat; rooms: Extra; drum: THREE.Group; lids: THREE.Group[]; shoe: THREE.Group; kettle: THREE.Group; stool: THREE.Group; buckets: THREE.Group[]; blanket: THREE.Group; line: THREE.Group; pond: Pond; solid: ReturnType<Tools['o']['fight']['phys']['addStatic']> | null; veil: ReturnType<Tools['o']['fight']['phys']['addStatic']> | null; nav: GridNav | null; /** the lid: 0 shut, 1 off */ off: number; clock: number }
const things = new WeakMap<Tools, Things>();
/** its wall, sixteen boxes round; the roof is its floor */
const solids = (): BoxCol[] => Array.from({ length: 16 }, (_, i): BoxCol => { const a = (i / 16) * PI * 2; return { x: C.x + Math.sin(a) * R, y: C.y + HIGH / 2, z: C.z + Math.cos(a) * R, hx: 0.56, hy: HIGH / 2, hz: 0.06, rot: turn('y', a) }; });
/** the two lids as they lean against its rim in the end: the lens keeps out of them, or it stood behind boards in the fight */
const LEANS = { x: C.x + 3, y: C.y + 1.12, z: C.z, hx: 1.35, hy: 0.09, hz: 2.3, rot: turn('z', -0.98), fixed: true };
const ease = (k: number): number => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };
/** First the western half folds over the other, then both slide off to the east and lean against the wall there (`rack` turns them: in it, that is -z) */
function lids(it: Things): void {
  const fold = ease(it.off * 2), slide = ease(it.off * 2 - 1); for (const [i, g] of it.lids.entries()) {
    const flat = i === 0 ? PI * (1 - fold) : PI; g.position.set(0, HIGH + 0.06 + (i ? 0 : fold * 0.1) + slide * -HIGH + Math.sin(slide * PI) * 0.4, -slide * (R + 1.05)); g.rotation.set(0, flat === PI ? PI : 0, 0, 'YXZ');
    // (folding: about the straight edge; leaning: that edge stands on the roof, the round one against the rim)
    if (i === 0 && fold > 0 && fold < 1) g.rotation.set(-PI * fold, 0, 0, 'YXZ'); else if (i === 0 && fold >= 1) g.rotation.set(0, PI, 0, 'YXZ'); if (slide > 0) g.rotation.set(-slide * (PI - 0.98), PI, 0, 'YXZ');
  }
}
function veils(t: Tools): void { const it = things.get(t)!, { phys } = t.o.fight; if (it.off >= 1 && !it.veil) it.veil = phys.addVeils([LEANS]); else if (it.off < 1 && it.veil) { phys.world.removeRigidBody(it.veil); it.veil = null; } }
/** once a picture, when all bodies stand: he floats on his face, his hands before him; the shoe turns over */
function floats(t: Tools, dt: number): void {
  const it = things.get(t)!, { cast } = t; it.clock += dt; if (t.o.near(C, 26)) it.pond.draw();
  if (cast.has('clerk')) { const { group } = cast.get('clerk').body, x = -0.95, z = -0.7; group.position.set(C.x + x + 0.8, C.y + DEEP - 0.07 + it.pond.height(x, z) * 0.7, C.z + z - 0.3); group.rotation.set(PI / 2, -1.2 + Math.sin(it.clock * 0.13) * 0.12, 0, 'YXZ'); group.updateMatrixWorld(true); }
  if (it.shoe.visible) { const x = 0.75, z = 0.85; it.shoe.position.set(C.x + x, C.y + DEEP + 0.015 + it.pond.height(x, z), C.z + z); it.shoe.rotation.set(0.12, it.clock * 0.32, Math.sin(it.clock * 0.55) * 1.3, 'YXZ'); }
}
const SHOE_AT = on(0.75, 0.85, DEEP);
/** whoever is in it is as slow as the water is deep; out of it he is himself again */
function wet(t: Tools, dt: number): void {
  const { fight, hero } = t.o.game, it = things.get(t)!, all = [hero, ...fight.foes.filter((f) => f.den === ID)] as unknown as { pos: Vec; vel: Vec; wade?: number }[]; for (const m of all) m.wade = inside(m.pos) ? wade(C.y + DEEP - m.pos.y) : 1; it.pond.tick(dt, all);
}
/** from the kettle west round the bridge's pier to the foot of the iron, up to the ledge and up to the roof: a stranger who walked straight at the ledge ended before the pier */
const UP: readonly Corner[] = [KETTLE, { x: -184.4, y: KETTLE.y, z: -2 }, { x: -184.4, y: KETTLE.y, z: -13 }, { x: -181, y: KETTLE.y, z: -14, hook: 'Hook' }, { ...LEDGE, hook: 'Hook' }, IRON, /* on the roof itself */ { x: IRON.x + (C.x - IRON.x) * 0.3, y: C.y, z: IRON.z + (C.z - IRON.z) * 0.3 }];
/** and to Kam's door in the cooks' row, round the same pier */ const IN: readonly Corner[] = [KETTLE, { x: -184.4, y: KETTLE.y, z: -2 }, { x: -184.4, y: KETTLE.y, z: -13 }, { x: -181, y: KETTLE.y, z: -14.2 }, BEFORE];

// ---------------------------------------------------------------- up there
function tank(t: Tools): Act {
  const it = things.get(t)!, { hero } = t.o.game; let lifts = false; const lift = { id: `${ID} lid`, at: on(0.9, R + 0.2, 0.9), reach: 2.1, word: 'Lift', press: () => { if (lifts) return; lifts = true; t.o.game.sound('plank', C); } };
  return { offers: () => (!lifts && hero.pos.y > TOPS.low - 1 ? [lift] : []), to: () => on(0, R + 0.5), draw: (dt) => floats(t, dt), tick(dt) { wet(t, dt); if (!lifts) return; const was = it.off; it.off = Math.min(1, it.off + dt / 2.4); lids(it); veils(t); if (was < 0.97 && it.off >= 0.97) t.o.game.sound('hit_metal', on(0, -R)); if (it.off >= 1) t.done(); } };
}
/** The shoe, then the three who want it, then the stair with its blanket */
function page(t: Tools): Act {
  const it = things.get(t)!, { o, cast } = t, { game, fight } = o, { hero } = game; let after = -1, told = false; const kind = { ...OWN.baton, name: 'Guard' };
  const band = new Band(t, {
    foes: 'tank-guards', den: ID, groups: [2, 1], near: 9, out: (h) => Math.hypot(h.x - C.x, h.z - C.z) > R + 0.4 || h.y < C.y - 1.5,
    sends(i, as) { const a = [2.2, -2.2, PI][i], p = on(Math.sin(a) * 1.75, Math.cos(a) * 1.75, 1.7); it.pond.splash(p, 0.16); return fight.spawn('cleaver_boy', shownLevel(t.quest), p, { own: i === 2 ? { ...OWN.shield, name: 'Guard' } : kind, facing: Math.atan2(hero.pos.x - p.x, hero.pos.z - p.z), ...as, nav: it.nav ?? undefined }); },
  });
  let taken = band.fallen.length > 0; if (taken) it.shoe.visible = false;
  const take = { id: `${ID} shoe`, at: SHOE_AT, reach: 1.9, word: 'Take the shoe', press: () => { taken = true; it.shoe.visible = false; it.pond.splash(SHOE_AT, 0.05); t.scene('tank'); } };
  return {
    offers: () => (taken ? [] : [take]), to: () => (after >= 0 ? null : taken ? band.to ?? C : SHOE_AT), count: () => (taken && after < 0 ? band.count : null), draw: (dt) => floats(t, dt),
    // (the lid lay beside it, and the tracker still said "open the lid": he walked round and round the tank)
    says: () => (after >= 0 ? 'Hear them out' : taken ? 'Beat the guards in the tank' : Math.hypot(hero.pos.x - C.x, hero.pos.z - C.z) < R && hero.pos.y > C.y - 1 ? 'Take the shoe' : 'Jump over the rim, into the tank'),
    tick(dt) {
      wet(t, dt); it.nav ??= floorRound(fight.phys, C, R, 2); if (!taken || !it.nav) return;
      if (after < 0) { band.tick(); if (!told) { told = true; t.cue('drops-into-the-water'); game.sound('land_heavy', C); } if (!band.left.length) { after = 0; ups(t); } return; }
      // (they come round the kitchen, he with the blanket; then she says who it was)
      after += dt; if (after > 3.4 && it.blanket.visible === false) { cast.hide('clerk'); it.blanket.visible = it.line.visible = true; t.scene('roof'); t.cue('the-blanket'); } if (after > 5 && t.quiet) t.done();
    },
    end: () => band.end(),
  };
}
/** her kettle on its stool, beside her */
const sits = (it: Things): void => { const s = side(-0.62, 0.05), k = side(-0.62, 0.05, 0.42); it.stool.position.set(s.x, s.y, s.z); it.kettle.position.set(k.x, k.y, k.z); it.kettle.rotation.y = 0.6; };
/** the two of them come up on to the roof */
function ups({ cast }: Tools): void { for (const [i, who] of (['kettle-woman', 'kam'] as const).entries()) { const s = cast.put(who, { x: FROM[i].x, z: FROM[i].z, y: C.y, facing: PI }); s.bears = i ? 'before' : 'folded'; s.goes(TO[i].x, TO[i].z, Math.atan2(BLANKET.x - TO[i].x, BLANKET.z - TO[i].z), 1.4); } }

// ---------------------------------------------------------------- weeks later, on the stair
/** where he comes from with his buckets, and where the woman with the kettle goes in */ const FAR = side(9, 2.1), INDOORS = side(-8, 1.9), PACES = 1.25;
/** a bucket on either side of him, in his hands; or put down beside his place */
function bears(t: Tools, held: boolean): void {
  const { pos, facing } = t.cast.get('kam'); for (const [i, b] of things.get(t)!.buckets.entries()) { const e = i ? 1 : -1, p = held ? { x: pos.x + Math.cos(facing) * e * 0.34, y: pos.y + 0.2, z: pos.z - Math.sin(facing) * e * 0.34 } : side(1.95 + i * 0.36, 0.3); b.visible = true; b.rotation.x = 0; b.position.set(p.x, p.y, p.z); }
}
const comes = (t: Tools): void => { const k = t.cast.put('kam', { x: FAR.x, y: KETTLE.y, z: FAR.z, facing: PI / 2 }); k.bears = null; k.looks = null; k.goes(KAM.x, KAM.z, STREET.facing, PACES); };
/** he has said nothing to her: she has gone in, there was a bolt, and he waits for Kam */
function kept(t: Tools): Act {
  const { o } = t, k = (): ReturnType<Tools['cast']['get']> => t.cast.get('kam'); let set = false; comes(t); o.game.sound('door', KETTLE);
  const word: Offer = { id: `${ID} kept`, at: KAM, reach: 2.4, word: 'Talk', press: () => { t.talks(`${ID}/kept`, () => t.done()); } };
  return { tick() { if (!set && !k().walking) { set = true; k().bears = 'before'; k().looks = () => (t.cast.far('kam') < 7 ? o.game.hero.pos : null); o.game.sound('table_tap', KAM); } }, offers: () => (set ? [word] : []), to: () => KAM, draw: () => bears(t, !set) };
}
/** It is over. Told: Kam comes up, and she has shut her door. Not told: he goes off to find them. And whoever comes by another time hears what has become of it */
function after(t: Tools, fresh: boolean): Act {
  const { o, cast } = t, told = o.visit.quests.chose(ID, 'stair') === 'told', kam = (): ReturnType<Tools['cast']['get']> => cast.get('kam'), she = (): ReturnType<Tools['cast']['get']> => cast.get('kettle-woman'); let part = 0, time = 0;
  if (!fresh) return { offers: () => [], tick() { if (part || !o.calm || cast.far(told ? 'kettle-woman' : 'kam') > 5) return; part = 1; t.scene('week-later'); t.cue('passing-by'); } };
  const goes = (): void => { kam().bears = null; kam().looks = null; kam().goes(FAR.x, FAR.z, -PI / 2, PACES); part = 9; };
  if (told) { comes(t); she().looks = () => kam().pos; }
  return {
    offers: () => [], draw: () => { if (told) bears(t, part < 3); },
    tick(dt) {
      time += dt; if (!told) { if (!part && time > 1.2) goes(); }
      // (she sees him come, and goes in)
      else if (part === 0 && cast.far('kam') < 90 && Math.hypot(kam().pos.x - KAM.x, kam().pos.z - KAM.z) < 4.6) { part = 1; she().looks = null; she().bears = null; she().goes(INDOORS.x, INDOORS.z, 0, 1.7); }
      else if (part === 1 && !kam().walking && !she().walking) { part = 2; time = 0; cast.hide('kettle-woman'); o.game.sound('door', INDOORS); t.scene('told'); }
      else if (part === 2 && time > 1.3) { part = 3; time = 0; t.cue('her-shut-door'); o.game.sound('table_tap', KAM); kam().bears = 'before'; }
      else if (part === 3 && time > 3 && t.quiet) goes();
      if (part === 9 && !kam().walking) { part = 10; cast.hide('kam'); }
    },
    end: () => t.scene(null),
  };
}

export const story: Story = {
  quest: ID, giver: 'kettle-woman', tells: (step) => step !== 'register', roles: ROLES,
  places: { 'roof-tank-stair': KETTLE, 'roof-tank': on(0, R + 0.5), 'washing-line': BEFORE },
  stands: { [`${ID}/kettle`]: { at: side(0.55, 1.6), facing: STREET.facing + PI - 0.3 }, [`${ID}/landing`]: { at: side(0.55, 1.6), facing: STREET.facing + PI - 0.3 }, [`${ID}/kept`]: { at: side(1.05, 1.7), facing: STREET.facing + PI + 0.25 } },
  follows: ['page'], acts: { tank, page, line: (t) => things.get(t)!.flat.search(), kam: (t) => things.get(t)!.flat.comes(), kept }, after, ways: { tank: UP, page: UP, line: IN, kam: IN },
  beside: (t) => things.get(t)?.flat.beside(t.o.visit.quests.step(ID)?.id ?? null) ?? [],
  begin(t) {
    const { props } = t, pond = new Pond(), rack = new THREE.Group(); rack.position.set(C.x, C.y, C.z); rack.rotation.y = -PI / 2; props.group.add(pond.mesh, rack);
    const { extras } = t.o.game, buckets = [0, 1].map(() => props.add(bucket)), flat = new Flat(t, buckets, () => { if (things.has(t)) story.sets(t, t.o.visit.quests.on(ID) ? t.o.visit.quests.step(ID)?.id ?? null : null); }), rooms = { draw() {}, stop() {}, tick: (dt: number) => flat.tick(dt) }; extras.add(rooms);
    things.set(t, { flat, rooms, drum: props.add(drum, C), lids: [0, 1].map(() => { const g = props.add(lid); rack.add(g); return g; }), shoe: props.add(shoe), kettle: props.add(kettle), stool: props.add((s) => stool(s)), buckets, blanket: props.add(blanket, BLANKET, 0.25), line: props.add(line, on(0.35, 3.3, 0.02)), pond, solid: null, veil: null, nav: null, off: 0, clock: 0 });
  },
  sets(t, step) {
    const it = things.get(t)!, { cast, o } = t, { quests } = o.visit; /* (in his room he is whom one meets, and nobody is in the street) */ if (it.flat.on) { if (step === 'line' || step === 'kam' || step === null) cast.hide('kam'); return; }
    const there = quests.open(t.quest) || quests.on(ID), found = quests.past(ID, 'page'), up = !!step && found && o.near(C, 14); if (!it.solid) it.solid = o.fight.phys.addStatic(solids());
    it.drum.visible = it.pond.mesh.visible = true; it.off = step === 'page' || found || quests.done(ID) ? 1 : 0; for (const g of it.lids) g.visible = true; lids(it); veils(t); it.shoe.visible = step === 'page'; it.blanket.visible = it.line.visible = up;
    if (there && !found) cast.put('clerk', { x: C.x, y: C.y, z: C.z, facing: 0 }).looks = () => null; else cast.hide('clerk');
    // (a moment after it they still stand up there; whoever comes back later meets her in the street, and Kam with his buckets)
    if (up) return; const told = quests.chose(ID, 'stair');
    // (weeks later: she alone; then he alone, with what he carries; and when all is over, she beside his washed buckets, or he with them as ever)
    if (told || (step === 'stair' && quests.ready(quests.step(ID)!))) {
      const over = quests.done(ID), hers = step === 'stair' || (over && told === 'told'), his = over && told === 'kept', { facing } = STREET; it.kettle.visible = it.stool.visible = hers; if (hers) { cast.put('kettle-woman', { ...KETTLE, facing }).bears = 'folded'; sits(it); } else cast.hide('kettle-woman');
      if (his) { const k = cast.put('kam', { ...KAM, facing }); k.bears = 'before'; k.looks = () => (cast.far('kam') < 7 ? o.game.hero.pos : null); } else cast.hide('kam');
      for (const [i, b] of it.buckets.entries()) { const p = side(1.95 + i * 0.36, 0.3, hers && over ? 0.27 : 0); b.visible = over; b.position.set(p.x, p.y, p.z); b.rotation.x = hers && over ? PI : 0; } return;
    }
    const mine = there && !(step && quests.on(ID) && found), away = step === 'line' || step === 'kam'; it.kettle.visible = it.stool.visible = there; for (const b of it.buckets) b.visible = there && !away; if (!there) return cast.hide('kettle-woman', 'kam');
    const { facing } = STREET; cast.put('kettle-woman', { ...KETTLE, facing }).bears = 'folded'; if (away) cast.hide('kam'); else { const k = cast.put('kam', { ...KAM, facing: facing - (mine ? 0.35 : 0) }); k.bears = 'before'; k.looks = () => (t.cast.far('kam') < 7 ? t.o.game.hero.pos : null); } sits(it);
    for (const [i, b] of it.buckets.entries()) { const p = side(1.95 + i * 0.36, 0.3); b.position.set(p.x, p.y, p.z); }
  },
  end(t) { const it = things.get(t); if (!it) return; it.pond.stop(); it.flat.stop(); t.o.game.extras.delete(it.rooms); (t.o.game.hero as { wade?: number }).wade = 1; if (it.solid) { t.o.fight.phys.world.removeRigidBody(it.solid); it.solid = null; } if (it.veil) { t.o.fight.phys.world.removeRigidBody(it.veil); it.veil = null; } },
};
