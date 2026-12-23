// The strong ones of the districts, one for each place, known from afar by an outline and by the one thing they carry (index.ts). Working people in working
// clothes: whatever sits on them has a use, lies on the body and moves with one joint. No armour. For districts' zone.ts.
import { Vector3 } from 'three/webgpu';
import { band, madeOf, overShoulder } from '../../hero/chest';
import { beltY, coatRing, type Wardrobe } from '../../hero/garments';
import { MAT, type Ring, type Skin } from '../../hero/geo';
import { cord, laid, neck, pad } from '../../hero/guard';
import { basis } from '../../hero/skeleton';
import type { Look, Wearer } from './index';
import { ASH, base, BRONZE, cape, dim, goggles, hex, HIDE, holster, INK, paint, PITCH, RUBBED, STEEL, STRAW, straps, trunk, under, wound } from './pieces';
import { shears, spade, spanner, umbrella } from './carried';

// ---- Cloud Gardens: the head gardener. Dark indigo against white walls and grass, a pale hat as wide as his shoulders, an apron to the shin
const gardener: Wearer = {
  seed: 1701, params: { sex: 0, age: 66, neck: 0.012, height: 1.8, build: 0.1, muscle: 0.75, skin: 0.55, legRatio: 0.05, face: { jawWidth: 0.2, chin: 0.7, cheek: 0.8, noseLen: 0.8, noseBridge: 0.5, eyeSize: -0.4, lips: -0.7, brow: 0.9, browTilt: 0.3, fat: -0.8 } }, feels: { browDown: 0.45, squint: 0.25, press: 0.3, smile: 0.25 },
  outfit: { ...base, coat: { col: hex(0x4b5a5c), trim: hex(0x2f3a3c), hem: 0.44, flare: 0.05, sleeve: 1.62, wide: 0.9, sash: hex(0x2f3a3c), belt: null }, trousers: hex(0x45483f), boots: { col: hex(0x2a211b), top: 1.4, sole: 0.024 }, wraps: hex(0xd8cdb0), apron: { col: hex(0x6e5d44), edge: hex(0x9a8560) }, hat: { col: STRAW, radius: 0.28, height: 0.13, tilt: 0.05 }, hair: { col: INK, style: 'short', cut: 'crop', grey: 0.75 } },
  fittings: (W) => {
    straps(W); holster(W, -1.2, hex(0xa2331f));
    // a ball of twine on the other hip
    const { B, gear: g } = W, s = B.s, on = laid(W).waist(1.15, beltY(B) - 0.02 * s, 0.03 * s); for (let k = 0; k < 4; k++) { const t = (k / 4) * Math.PI; cord(g, Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return on(Math.cos(a) * Math.cos(t) * 0.03 * s, Math.sin(a) * 0.03 * s, (0.026 + Math.cos(a) * Math.sin(t) * 0.022) * s, new Vector3()); }), 0.0085 * s, MAT.wool, dim(hex(0xc9b27a), 0.85 + 0.08 * (k % 3)), trunk(W), 5); }
  },
};

// ---- Temple Street: the ash digger. A cloth over nose and mouth, pale with ash from the hands up, a deep basket on his back, taller than his neck
function basket(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, id = B.rig.id.chest, on = (_p: Vector3, o: Skin): void => { o.one(id); }, foot = beltY(B) - 0.03 * s, high = M.shY + 0.075 * s, back = coatRing(B, M.shY - 0.13 * s), z = back.c.z - (back.rzb ?? back.rz) - 0.128 * s, q = basis(new Vector3(0, 1, 0), new Vector3(0, 0, 1)), h = high - foot;
  const R = (u: number): number => (0.088 + 0.052 * u ** 0.8) * s, cane = hex(0x8c6a3f), m = g.mark(), rows = 9, ring = (y: number, r: number, k: number): Ring => ({ c: new Vector3(0, y, z), q, rx: r * 1.12, rz: r * 0.86, n: 2.5, v: y, s: k });
  g.tube([ring(foot, R(0) * 0.6, 0), ...Array.from({ length: rows + 1 }, (_, i) => ring(foot + (h * i) / rows, R(i / rows), i + 1)), ring(high + 0.012 * s, R(1) + 0.01 * s, rows + 2), ring(high + 0.014 * s, R(1) - 0.012 * s, rows + 3), ring(high - 0.035 * s, R(1) - 0.018 * s, rows + 4)], 28, {
    mat: MAT.straw, cap0: true, skin: (_r, _i, _a, p, o) => on(p, o), disp: (r, i, a) => (i && i <= rows ? 0.0045 * s * Math.cos(a * 14 + (i % 2) * Math.PI) : 0),
    col: (r, i, a, o) => { const k = i > rows ? (i === rows + 3 ? 0.4 : 1.15) : 0.78 + 0.26 * Math.cos(a * 14 + (i % 2) * Math.PI), ash = 0.35 * Math.max(0, (r.s! - 5) / rows); for (let j = 0; j < 3; j++) o[j] = cane[j]! * k * (1 - ash) + ASH[j]! * ash; },
  }); g.smooth(m);
  // the ash in it, heaped
  const heap = g.mark(); g.tube([[-0.036, 0.9], [-0.01, 0.86], [0.02, 0.6], [0.036, 0.28], [0.04, 0.05]].map(([y, k]) => ring(high + y! * s, R(1) * k!, y!)), 18, { mat: MAT.wool, cap1: true, skin: (_r, _i, _a, p, o) => on(p, o), disp: (_r, i, a) => (i ? 0.006 * s * Math.sin(a * 5 + i * 2) : 0), col: (_r, i, a, o) => { for (let j = 0; j < 3; j++) o[j] = ASH[j]! * (0.82 + 0.1 * Math.sin(a * 7 + i * 3)); } }); g.smooth(heap);
  for (const x of [-0.105, 0.105]) band(g, B, overShoulder(B, x, 0.16, 0.12, 0.022, 7), 0.02, 0.006, 6, trunk(W), () => HIDE);
}
/** the ash on the sleeves of his coat and over his boots: more of it the nearer to the hands and to the ground */
function ashen(W: Wardrobe): void {
  const { gear: g, B } = W, { restPos } = B.rig, hand = [restPos[B.rig.id.handL]!, restPos[B.rig.id.handR]!], s = B.s, p = new Vector3();
  for (let v = 0; v < g.verts; v++) { if (g.mat[v] !== MAT.cloth && g.mat[v] !== MAT.leather) continue; p.fromArray(g.pos, v * 3); const near = Math.min(p.distanceTo(hand[0]!), p.distanceTo(hand[1]!)) / s, k = Math.max(0.75 * Math.max(0, Math.min(1, (0.36 - near) / 0.2)), 0.5 * Math.max(0, Math.min(1, (0.3 - p.y / s) / 0.25))) * (0.8 + 0.2 * Math.sin(p.x * 90 + p.y * 70)); for (let j = 0; j < 3; j++) g.col[v * 4 + j] = g.col[v * 4 + j]! * (1 - k) + ASH[j]! * k; }
}
const digger: Wearer = {
  seed: 1702, params: { sex: 0, age: 47, neck: 0.012, height: 1.79, build: 0.35, muscle: 0.85, skin: 0.46, legRatio: 0, face: { jawWidth: 0.6, chin: 0.1, cheek: 0.5, eyeSize: -0.6, eyeSpace: -0.3, noseWidth: 0.6, brow: 1, browTilt: 0.2, fat: 0 } }, feels: { browDown: 0.4, squint: 0.4 },
  outfit: { ...base, coat: { col: hex(0x4b4644), trim: hex(0x322e2d), hem: 0.8, flare: 0.03, sleeve: 1.62, wide: 0.85, sash: hex(0x6d2f26), belt: null }, trousers: hex(0x35322f), boots: { col: hex(0x2c2623), top: 1.45, sole: 0.028 }, wraps: ASH, gloves: dim(ASH, 0.86), band: hex(0x6d2f26), hair: { col: INK, style: 'short', cut: 'crop', grey: 0.5 } },
  fittings: (W) => { ashen(W); neck(W, { knit: hex(0x8b4a3a), up: true }); basket(W); },
};

// ---- The Four Towers: the doorman. The green and the bronze of the house's doors, a coat to the knee, a short cape, a flat cap
/** two rows of buttons under the cape */
function buttoned(W: Wardrobe): void {
  const s = W.B.s, { chest } = laid(W);
  for (const x of [-0.05, 0.05]) for (const up of [0.03, 0.1]) pad(W.gear, chest(x * s, beltY(W.B) + up * s, 0.012 * s, false, 0), { w: 0.0105 * s, h: 0.0105 * s, n: 2, thick: 0.006 * s, mat: MAT.metal, col: BRONZE, skin: trunk(W), seg: 8 });
}
const GREEN = hex(0x26503f), DEEP = hex(0x18322a);
const doorman: Wearer = {
  seed: 1703, params: { sex: 0, age: 59, neck: 0.012, height: 1.91, build: 0.6, muscle: 0.7, skin: 0.36, legRatio: 0.2, headScale: 0.97, face: { jawWidth: 1.1, chin: -0.2, cheek: -0.4, noseLen: 0.5, noseWidth: 0.7, noseBridge: 0.3, eyeSize: -0.2, eyeTilt: -0.3, lips: -0.3, mouthWidth: 0.2, brow: 0.4, browTilt: -0.4, fat: 1 } }, feels: { shut: 0.32, browUp: 0.35, smile: 0.36, press: 0.1 },
  outfit: { ...base, coat: { col: GREEN, trim: DEEP, hem: 0.5, flare: 0.045, sleeve: 1.88, wide: 0.55, pressed: true, cuffs: BRONZE, sash: null, belt: null }, trousers: DEEP, boots: { col: hex(0x171614), top: 1.3, sole: 0.026, polished: true }, gloves: hex(0xd6cfbd), cap: { col: GREEN, band: BRONZE, peak: hex(0x141614) }, hair: { col: INK, style: 'short', cut: 'side', grey: 0.35 } },
  fittings: (W) => { madeOf(W, MAT.wool, GREEN); cape(W, GREEN, BRONZE); buttoned(W); },
};

// ---- Engine Row: the company's fitter. The company's slate cloth, a leather apron, a yellow hose in rings across the chest, long steel pins in his belt
/** four long steel pins through the back of his belt, their round heads at his left */
function pins(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, on = laid(W).waist(1.25, beltY(B) + 0.005 * s, 0.034 * s), at = (x: number, y: number, z = 0.012): Vector3 => on(x * s, y * s, z * s, new Vector3());
  pad(g, laid(W).waist(1.25, beltY(B) - 0.03 * s, 0.03 * s), { w: 0.068 * s, h: 0.05 * s, n: 5, thick: 0.02 * s, mat: MAT.leather, col: HIDE, edge: RUBBED, skin: trunk(W), seg: 12 });
  [-0.045, -0.015, 0.015, 0.045].forEach((x, i) => { const top = 0.085 + 0.018 * (i % 2), lean = x * 0.3; cord(g, [at(x - lean, -0.2 + 0.02 * (i % 2), 0.018), at(x, -0.02), at(x + lean, top)], 0.0072 * s, MAT.metal, STEEL, trunk(W), 7); cord(g, [at(x + lean, top), at(x + lean * 1.05, top + 0.018)], 0.0145 * s, MAT.metal, STEEL, trunk(W), 9); });
}
const SLATE = hex(0x596775), CARGO = hex(0x454c56);
const fitter: Wearer = {
  seed: 1704, params: { sex: 0, age: 35, neck: 0.014, height: 1.86, build: 0.7, muscle: 0.95, skin: 0.44, legRatio: -0.05, face: { jawWidth: 0.7, chin: 0.5, cheek: 0.5, noseLen: -0.2, noseWidth: 0.7, eyeSize: 0.1, eyeTilt: 0.3, lips: 0.2, mouthWidth: 0.9, brow: 0.4, browTilt: -0.1, fat: 0.1 } }, feels: { smile: 1, wide: 0.6, upper: 0.32, jaw: 0.1, squint: 0.3, browUpL: 0.4 },
  outfit: { ...base, coat: { col: SLATE, trim: CARGO, hem: 0.62, flare: 0.03, sleeve: 1.9, wide: 0.7, sash: null, belt: HIDE }, trousers: CARGO, boots: { col: PITCH, top: 1.6, sole: 0.034 }, apron: { col: hex(0x5a3d29), edge: RUBBED }, gloves: PITCH, hair: { col: INK, style: 'short', cut: 'crop' } },
  fittings: (W) => { straps(W); wound(W, 0.0145, [0.03, 0, -0.03], MAT.leather, hex(0xd9a520)); goggles(W); pins(W); },
};

// ---- Kite Roofs: the one who steps off the wind engine under a parachute every evening. A good suit, cream from collar to ankle so that he is a man and no speck
// against the sky; a broad red sash, a long red scarf, and the brown harness his silk hangs from
const CREAM = hex(0xe9dfc6), SASH = hex(0xb3261c);
function harness(W: Wardrobe): void {
  for (const x of [-0.092, 0.092]) band(W.gear, W.B, overShoulder(W.B, x, 0.055, 0.055, 0.026, 6), 0.019, 0.006, 6, trunk(W), () => HIDE);
}
const flier: Wearer = {
  seed: 1705, params: { sex: 0, age: 57, neck: 0.012, height: 1.82, build: -0.1, muscle: 0.7, skin: 0.4, legRatio: 0.25, face: { jawWidth: 0.2, chin: 0.6, cheek: 0.7, noseLen: 0.5, noseBridge: 0.6, eyeTilt: 0.3, lips: -0.2, brow: 0.3, browTilt: 0.2, fat: -0.5 } }, feels: { smile: 0.4, smileL: 0.4, browUpR: 0.45, squint: 0.2 },
  outfit: { ...base, coat: { col: CREAM, trim: hex(0xc9b98f), hem: 0.6, flare: 0.045, sleeve: 1.88, wide: 0.55, sash: SASH, belt: null }, trousers: hex(0xd8ccb0), boots: { col: hex(0x5a3a26), top: 1.72, sole: 0.02, polished: true }, gloves: hex(0x6b4a30), scarf: { col: SASH, tail: 1.1 }, hair: { col: hex(0x8f9090), style: 'short', cut: 'crop' } },
  fittings: (W) => { under(W); madeOf(W, MAT.wool, CREAM); harness(W); },
};

export const ELITES: Readonly<Record<string, Look>> = {
  gardener: { outline: 'a pale hat as wide as his shoulders, an apron to the shin, shears as tall as he is', by: { spear: { roles: [gardener], holds: { right: shears } } } },
  'ash-digger': { outline: 'a deep basket behind his head, grey to the elbows, a long narrow spade', by: { spear: { roles: [digger], holds: { right: spade } } } },
  doorman: { outline: 'a green coat to the knee with a short cape, a flat cap, a closed umbrella', by: { dashsword: { roles: [doorman], holds: { right: umbrella } } } },
  'cream-suit': { outline: 'cream from collar to ankle, a broad red sash, a long red scarf, two brown straps over the shoulders', by: { dashsword: { roles: [flier] } } },
  fitter: { outline: 'broad, yellow hose across the chest, a leather apron, a spanner with a ring as wide as a hand', by: { baton: { roles: [fitter], holds: { right: spanner } } } },
};
