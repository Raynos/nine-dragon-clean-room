// The second gangs of the districts (index.ts). Each is one crew with one outline, and in it every kind keeps his own build and his own tool: the docker is
// the broad one, the runner a boy, the spear man has the spear. Other men than elsewhere (their seeds), other clothes, and one thing they all have on.
import { Vector3, type Quaternion } from 'three/webgpu';
import { band, madeOf, overShoulder } from '../../hero/chest';
import type { FacePose } from '../../hero/anim/face';
import { GANG } from '../../hero/gang';
import { beltY, coatRing, type Outfit, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Ring, type Skin } from '../../hero/geo';
import { cord, neck, pad, laid } from '../../hero/guard';
import { basis } from '../../hero/skeleton';
import { CREW, GUNNERS, SHIELDS } from '../clips/crew';
import { DOCKERS } from '../clips/dockers';
import { SPEARS } from '../clips/gatemen';
import { FENCERS, KNIFERS } from '../clips/hired';
import { SLINGERS, TORCHES } from '../clips/lampless';
import { HOOKMEN } from '../clips/winch';
import type { Dress, Look, Wearer } from './index';
import { base, beanie, BRONZE, chain, dim, goggles, harness, hex, HIDE, INK, net, paint, PITCH, RUBBED, STEEL, straps, trunk, under, wound } from './pieces';

/** the men of each kind, as they are everywhere */
const MEN = { cleaver: GANG.cleaver_boy, runner: GANG.runner, tollgun: GANG.toll_shooter, docker: DOCKERS, hookman: HOOKMEN, spear: SPEARS, dashsword: FENCERS, knives: KNIFERS, slinger: SLINGERS, torch: TORCHES, baton: CREW, shield: SHIELDS, rifle: GUNNERS } as const satisfies Record<string, readonly Wearer[]>;
type Kind = keyof typeof MEN;
type Wear = (kind: Kind, n: number) => { outfit: Partial<Outfit> & Pick<Outfit, 'coat' | 'trousers' | 'boots'>; /** over it */ on?: (W: Wardrobe) => void; /** what his kind wears over his clothes stays: the winch on a hook man's back, the bottle on a torch man's */ keeps?: boolean };
/** what they think of him, from one man to the next: sullen, amused, hard, bored. (With no smile at all a mouth hangs: a third of one lays its corners level) */
const MIENS: readonly FacePose[] = [{ browDown: 0.45, press: 0.2, squint: 0.15, smile: 0.34 }, { smileR: 0.45, smile: 0.32, browUpL: 0.35, squint: 0.2 }, { browDown: 0.6, squint: 0.3, smile: 0.34 }, { shut: 0.25, browUp: 0.3, smile: 0.36, press: 0.1 }];
/** two men of each kind in the crew's clothes. `step`: no other crew has these faces */
const crew = (step: number, kinds: readonly Kind[], wear: Wear): Readonly<Record<string, Dress>> => Object.fromEntries(kinds.map((kind) => [kind, {
  roles: (MEN[kind] as readonly Wearer[]).slice(0, 2).map((man, n): Wearer => {
    const { outfit, on, keeps } = wear(kind, n);
    return { seed: man.seed + step, params: { ...man.params, face: { ...man.params.face, browTilt: 0.1 } }, feels: MIENS[(man.seed + kind.length + n) % 4], outfit: { ...base, hair: man.outfit.hair, held: man.outfit.held ?? null, ...outfit }, fittings: (W) => { if (keeps) man.fittings?.(W); on?.(W); } };
  }),
}]));
const coat = (col: RGB, more: Partial<Outfit['coat']>): Outfit['coat'] => ({ col, trim: dim(col, 0.62), hem: 0.86, flare: 0.03, sleeve: 1.85, sash: null, belt: null, ...more });

// ---- Drowned Market: the tank thieves. Oilskins to the thigh with the hood up, rubber boots over the knee
const OIL = [hex(0x9a7d2e), hex(0x6f7040)] as const, RUBBER = hex(0x27332f);
const tank: Wear = (_kind, n) => ({
  outfit: { coat: coat(OIL[n % 2]!, { hem: 0.66, flare: 0.075, wide: 1 }), hood: OIL[n % 2]!, trousers: RUBBER, boots: { col: RUBBER, top: 0.96, sole: 0.034 }, gloves: dim(RUBBER, 0.8), hair: { col: INK, style: 'short', under: true } },
  on: (W) => { madeOf(W, MAT.leather, OIL[n % 2]!); },
});

// ---- Temple Street: the coffin thieves, dressed as mourners. Raw brown hemp to the shin, wide in the sleeve, a rope for a belt, a white band, a cloth over the mouth
const HEMP = [hex(0x9c8a66), hex(0x8a7a5b)] as const, WHITE = hex(0xd9d0bc);
const mourner: Wear = (kind, n) => ({
  outfit: { coat: coat(HEMP[n % 2]!, { hem: 0.34, flare: 0.085, wide: 1.35, sash: hex(0x8d7a52), worn: hex(0x3c332a) }), trousers: hex(0x5b5548), boots: { col: hex(0x4a3f30), top: 1.8, sole: 0.02 }, band: WHITE }, keeps: kind === 'hookman',
  on: (W) => { neck(W, { knit: WHITE, up: true }); },
});

// ---- First Station: the copper thieves. Cable stripped to the bright wire, in rings over both shoulders and crossed on the breast; knitted caps
const COPPER = hex(0xb8693a);
const copper: Wear = (kind, n) => ({
  outfit: { coat: coat(n % 2 ? hex(0x2f4644) : hex(0x3a3f4c), { hem: 0.88, sleeve: kind === 'docker' ? 1.05 : 1.6, belt: HIDE }), trousers: hex(0x3b362f), boots: { col: PITCH, top: 1.55, sole: 0.026 }, gloves: hex(0x6e5236), hair: { col: INK, style: 'short', cut: 'crop', under: true } }, keeps: kind === 'hookman',
  on: (W) => { beanie(W, n % 2 ? hex(0x8f7a3a) : hex(0x4d5a63)); wound(W, 0.0125, kind === 'hookman' ? [0.012, -0.012] : [0.026, 0, -0.026], MAT.metal, COPPER, 0.016); if (kind !== 'hookman') wound(W, 0.0125, [0.014, -0.014], MAT.metal, COPPER, 0.034, -1); },
});

// ---- Hanging Village: the rope thieves. Climbers: a long scarf that blows, a coil of new rope hanging at either hip, bare calves
const HEAVY = hex(0xc7a765), REDS = [hex(0x9a3a28), hex(0x4f6f6a)] as const;
/** a coil that hangs from the belt: four turns, bound at the top */
function hung(W: Wardrobe, side: 1 | -1): void {
  const { B, gear: g } = W, s = B.s, on = laid(W).waist(side * 1.35, beltY(B) - 0.13 * s, 0.035 * s), skin = (_p: Vector3, o: Skin): void => { o.one(B.rig.id.hips); };
  for (let k = 0; k < 4; k++) { const r = 0.076 + 0.007 * (k % 2), off = 0.012 + 0.015 * k; cord(g, Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return on(Math.sin(a) * r * 0.82 * s, Math.cos(a) * r * 1.5 * s, off * s, new Vector3()); }), 0.0088 * s, MAT.wool, dim(HEAVY, 0.84 + 0.1 * (k % 3)), skin, 5); }
  pad(g, laid(W).waist(side * 1.35, beltY(B) - 0.025 * s, 0.034 * s), { w: 0.015 * s, h: 0.032 * s, n: 4, thick: 0.068 * s, mat: MAT.wool, col: dim(HEAVY, 0.7), skin, seg: 8 });
}
const ropes: Wear = (kind, n) => ({
  outfit: { coat: coat(n % 2 ? hex(0x5b6149) : hex(0x6a5a48), { hem: 0.9, sleeve: kind === 'cleaver' ? 0.2 : 1.4, belt: HIDE }), trousers: hex(0x3f4038), legs: { end: 1.5, wide: 0.02 }, boots: { col: hex(0x2a2320), top: 1.94, sole: 0.012 }, wraps: hex(0xa89a7e), scarf: { col: REDS[n % 2]!, tail: 0.95 } },
  on: (W) => { under(W); hung(W, 1); hung(W, -1); },
});

// ---- Under Sparrow Town: the night carriers. Nearly black, a cloth over the mouth; a carrying frame with three sacks on it, higher than the head
const SACK = [hex(0xa58f67), hex(0x8b7a5c), hex(0xb7a27a)] as const;
function rack(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, id = B.rig.id.chest, on = (_p: Vector3, o: Skin): void => { o.one(id); }, back = coatRing(B, M.shY - 0.12 * s), z = back.c.z - (back.rzb ?? back.rz) - 0.022 * s, low = beltY(B) - 0.04 * s, at = (x: number, y: number, dz = 0): Vector3 => new Vector3(x * s, y, z - dz * s), q = basis(new Vector3(0, 1, 0), new Vector3(0, 0, 1));
  for (const x of [-1, 1]) { cord(g, [at(x * 0.15, low), at(x * 0.125, M.shY + 0.34 * s)], 0.0115 * s, MAT.polish, hex(0x6f5130), on, 6); cord(g, [at(x * 0.148, low + 0.03 * s), at(x * 0.146, low + 0.02 * s, 0.2)], 0.0105 * s, MAT.polish, hex(0x6f5130), on, 6); }
  cord(g, [at(-0.15, low + 0.02 * s, 0.17), at(0.15, low + 0.02 * s, 0.17)], 0.0095 * s, MAT.polish, hex(0x6f5130), on, 5);
  const h = (M.shY + 0.3 * s - low) / 3;
  SACK.forEach((col, k) => {
    const y = low + 0.03 * s + h * k, lean = [0.006, -0.012, 0.014][k]! * s, m = g.mark(), rows = [[0, 0.72, 0.55], [0.12, 0.96, 0.9], [0.45, 1.02, 1.02], [0.8, 0.95, 0.9], [0.97, 0.7, 0.5]] as const;
    g.tube(rows.map(([u, a, b]): Ring => ({ c: new Vector3(lean, y + h * u, z - 0.105 * s), q, rx: 0.163 * a * s, rz: 0.092 * b * s, n: 3, v: y + h * u })), 16, { mat: MAT.wool, cap0: true, cap1: true, skin: (_r, _i, _a, p, o) => on(p, o), disp: (_r, i, a) => 0.005 * s * Math.sin(a * 5 + i * 2 + k), col: (_r, i, a, o) => { const c = i === 0 || i === 4 ? 0.6 : 0.9 + 0.1 * Math.sin(a * 3 + k); for (let j = 0; j < 3; j++) o[j] = col[j]! * c; } }); g.smooth(m);
  });
  // a line round it all, and the straps
  for (const u of [0.3, 0.72]) { const y = low + 3 * h * u; cord(g, [[-0.14, 0], [-0.172, 0.1], [-0.12, 0.204], [0, 0.21], [0.12, 0.204], [0.172, 0.1], [0.14, 0]].map(([x, d]) => at(x!, y, d)), 0.0055 * s, MAT.wool, hex(0x4a3b28), on, 5); }
  for (const x of [-0.1, 0.1]) band(g, B, overShoulder(B, x, 0.12, 0.12, 0.02, 6), 0.019, 0.006, 6, trunk(W), () => HIDE);
}
const night: Wear = (kind, n) => ({
  outfit: { coat: coat(n % 2 ? hex(0x4b4a60) : hex(0x55504c), { hem: 0.84, sleeve: 1.88, wide: 0.8, sash: hex(0x4a4552) }), trousers: hex(0x38383e), boots: { col: PITCH, top: 1.5, sole: 0.02 }, gloves: PITCH, band: hex(0x4a4552), ...(kind === 'torch' && { apron: { col: HIDE, edge: hex(0x6b4e36) } }) }, keeps: kind === 'torch',
  on: (W) => { neck(W, { knit: hex(0x3d3a47), up: true }); if (kind !== 'torch') rack(W); },
});

// ---- Goodnight Bridge: the net man's crew. Smocks, knitted caps in three colours, boots over the knee; whoever has no winch on his back has a net on it
const CAPS = [hex(0xb88a2e), hex(0x3f7470)] as const;
const nets: Wear = (kind, n) => ({
  outfit: { coat: coat(n % 2 ? hex(0x4a4f45) : hex(0x46515f), { hem: 0.72, flare: 0.05, sleeve: 1.72, belt: HIDE }), trousers: hex(0x2f3338), boots: { col: hex(0x23262a), top: 1.12, sole: 0.034 }, gloves: hex(0x8b6b45), hair: { col: INK, style: 'short', cut: 'crop', under: true } }, keeps: kind === 'hookman',
  on: (W) => { beanie(W, CAPS[n % 2]!); if (kind !== 'hookman') net(W, []); },
});

// ---- Kite Roofs: who cuts kites down with him. Dark and narrow as he is; the kites they took are folded on their backs, one wing standing open above the head
function folded(W: Wardrobe, paper: RGB): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, id = B.rig.id.chest, on = (_p: Vector3, o: Skin): void => { o.one(id); }, back = coatRing(B, M.shY - 0.1 * s), z = back.c.z - (back.rzb ?? back.rz) - 0.06 * s, a = new Vector3(0.17 * s, beltY(B) - 0.1 * s, z), b = new Vector3(-0.2 * s, M.shY + 0.36 * s, z - 0.02 * s), q = basis(b.clone().sub(a), new Vector3(0, 0, 1)), m = g.mark();
  // folded, not rolled: narrow at his hip, tied twice, and over the shoulder its wing stands open like a fan, thin, with the ribs showing in the paper
  const at = (u: number, x = 0): Vector3 => a.clone().lerp(b, u).add(new Vector3(x * s, 0, 0)), cream = hex(0xe3d8bd), rows = [[0, 0.014, 0.012], [0.03, 0.026, 0.02], [0.24, 0.036, 0.026], [0.27, 0.031, 0.023], [0.3, 0.038, 0.027], [0.56, 0.046, 0.027], [0.59, 0.04, 0.024], [0.62, 0.049, 0.026], [0.8, 0.078, 0.019], [0.9, 0.096, 0.014], [0.92, 0.099, 0.0135], [1.04, 0.118, 0.009], [1.06, 0.112, 0.004]] as const;
  g.tube(rows.map(([u, x, d]): Ring => ({ c: at(u), q, rx: x * s, rz: d * s, v: u, s: u })), 18, { mat: MAT.cloth, cap0: true, cap1: true, skin: (_r, _i, _a, p, o) => on(p, o), disp: (_r, i, t) => (i > 7 && i < 12 ? 0.0035 * s * Math.cos(t * 9) : 0), col: (r, i, t, o) => { const tie = i === 3 || i === 6, c = tie ? HIDE : i === 10 || i === 11 ? cream : paper, k = tie ? 1 : (0.72 + 0.28 * Math.abs(Math.cos(t * 4.5))) * (i === 12 ? 0.5 : 0.8 + 0.2 * r.s!); for (let j = 0; j < 3; j++) o[j] = c[j]! * k; } }); g.smooth(m);
  // its spars, and the end of the tail
  for (const [x, u] of [[-0.085, 1.1], [0, 1.15], [0.085, 1.1]] as const) cord(g, [at(0.75, x * 0.5), at(u, x * 1.15)], 0.0048 * s, MAT.polish, hex(0xb8935a), on, 5);
  cord(g, [at(0.02), at(-0.06, 0.012), at(-0.13, 0.03), at(-0.2, 0.022)], 0.0065 * s, MAT.cloth, cream, on, 5);
  band(g, B, overShoulder(B, 0.09, 0.1, 0.16, 0.014, 6), 0.013, 0.005, 6, trunk(W), () => HIDE);
}
const cutters: Wear = (_kind, n) => ({
  outfit: { coat: coat(n % 2 ? hex(0x6c6468) : hex(0x5f676b), { hem: 0.86, sleeve: 1.6, wide: 0.7, sash: hex(0x4b4f5c) }), trousers: hex(0x45433f), boots: { col: hex(0x2a2624), top: 1.35, sole: 0.014 }, wraps: hex(0x8d8671), band: n % 2 ? hex(0x4f6f8f) : hex(0xa8332a) },
  on: (W) => { folded(W, n % 2 ? hex(0x3d6a94) : hex(0xb3301f)); },
});

// ---- The Four Towers: the house guard. The doorman's green to the knee, his flat cap, a bronze strap across the breast; no plates, no helmets
const GREEN = hex(0x26503f), DEEP = hex(0x18322a);
/** a flat strap from his right shoulder to the left hip and round the back */
function strap(W: Wardrobe, col: RGB): void {
  const { B, gear: g } = W, s = B.s, low = beltY(B) + 0.02 * s, high = B.rig.m.shY + 0.004 * s, n = 22, m = g.mark(), at = (i: number, off: number): Vector3 => { const a = (i / n) * Math.PI * 2; return g.ringPoint(coatRing(B, low + (high - low) * (0.5 - 0.5 * Math.sin(a))), a, off * s, new Vector3()); }, skin = trunk(W);
  g.tube(Array.from({ length: n + 1 }, (_, i): Ring => ({ c: at(i, 0.008), q: basis(at(i + 0.5, 0.008).sub(at(i - 0.5, 0.008)).normalize(), at(i, 0.03).sub(at(i, 0.008)).normalize()), rx: 0.021 * s, rz: 0.005 * s, n: 5, v: i * 0.05 * s })), 5, { mat: MAT.leather, skin: (_r, _i, _a, p, o) => skin(p, o), col: (_r, _i, _a, o) => { for (let j = 0; j < 3; j++) o[j] = col[j]!; } }); g.smooth(m);
}
const house: Wear = (kind, n) => ({
  outfit: { coat: coat(GREEN, { trim: DEEP, hem: 0.62, flare: 0.04, sleeve: 1.88, wide: 0.6, pressed: true, belt: DEEP }), trousers: n % 2 ? hex(0x24262a) : DEEP, boots: { col: hex(0x171614), top: 1.3, sole: 0.026, polished: true }, gloves: hex(0xcfc7b4), cap: { col: GREEN, band: BRONZE, peak: hex(0x141614) }, hair: { col: INK, style: kind === 'dashsword' && n ? 'bun' : 'short', cut: kind === 'dashsword' && n ? 'knot' : 'crop' } },
  on: (W) => { madeOf(W, MAT.wool, GREEN); strap(W, BRONZE); },
});

// ---- Hum Street: the hands who put up the contractors' gate. Grey, rolled sleeves, a welder's apron; a chain over the right shoulder, the gate's number on the back
const CHALK = hex(0xd8d4c6);
/** 14, a hand and a half high, painted on the back of his coat */
function fourteen(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, y0 = B.rig.m.shY - 0.17 * s, stroke = (x: number, y: number, w: number, h: number, lean = 0): void => { pad(g, laid(W).chest((x + 0.004) * s, y0 + y * s, 0.004 * s, true, 0.25), { w: w * s, h: h * s, n: 9, thick: 0.003 * s, mat: MAT.cloth, col: CHALK, skin: trunk(W), seg: 8, cut: (u, v) => [u + v * lean, v] }); };
  stroke(0.04, 0, 0.0105, 0.085); stroke(0.051, 0.066, 0.0105, 0.022, -0.6);
  stroke(-0.044, 0, 0.0105, 0.085); stroke(-0.027, -0.026, 0.036, 0.0105); stroke(-0.018, 0.034, 0.0105, 0.056, -0.42);
}
const hands: Wear = (_kind, n) => ({
  outfit: { coat: coat(n % 2 ? hex(0x5d6063) : hex(0x6b6d6c), { trim: hex(0x3c3e40), hem: 0.8, sleeve: 1.05, belt: HIDE }), trousers: hex(0x33363a), boots: { col: PITCH, top: 1.55, sole: 0.034 }, gloves: hex(0x7a5a38), apron: { col: hex(0x5a3d29), edge: RUBBED }, hair: { col: INK, style: 'short', cut: 'crop', ...(n % 2 && { under: true }) } },
  on: (W) => { straps(W, true); fourteen(W); chain(W, 0.15, STEEL); chain(W, 0.12, STEEL); if (n % 2) beanie(W, hex(0x2b2d31)); else goggles(W); },
});

// ---- The New Tower: who steals what was sent up there. Carriers' short jackets, a cloth over nose and mouth; a square parcel in brown paper high on the back,
// tied crosswise and aslant as he slung it on, a small one at the hip, a ball of string beside it
const KRAFT = hex(0xb48c58), STRING = hex(0xe4d8bb), JACKET = [hex(0x7d6a3e), hex(0x4f6660)] as const;
/** a parcel: w, h and thick are half its measures (m) */
function parcel(g: Wardrobe['gear'], c: Vector3, q: Quaternion, [w, h, d]: readonly [number, number, number], col: RGB, skin: (p: Vector3, o: Skin) => void): void {
  const m = g.mark(), at = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z).applyQuaternion(q).add(c), up = new Vector3(0, 1, 0).applyQuaternion(q);
  g.tube(([[-h, 0.9], [-h * 0.95, 1], [h * 0.95, 1], [h, 0.9]] as const).map(([y, k]): Ring => ({ c: up.clone().multiplyScalar(y).add(c), q, rx: w * k, rz: d * k, n: 14, v: y })), 16, { mat: MAT.leather, cap0: true, cap1: true, skin: (_r, _i, _a, p, o) => skin(p, o), col: paint(col) }); g.smooth(m);
  const r = 0.0042, e = 1.02;
  cord(g, [at(0, -h * e, -d * e), at(0, h * e, -d * e), at(0, h * e, d * e), at(0, -h * e, d * e), at(0, -h * e, -d * e)], r, MAT.wool, STRING, skin, 5);
  cord(g, [at(-w * e, 0, -d * e), at(w * e, 0, -d * e), at(w * e, 0, d * e), at(-w * e, 0, d * e), at(-w * e, 0, -d * e)], r, MAT.wool, STRING, skin, 5);
}
const jackets: Wear = (_kind, n) => ({
  outfit: { coat: coat(JACKET[n % 2]!, { hem: 0.93, sleeve: 1.7, wide: 0.7, belt: HIDE }), trousers: hex(0x45443f), boots: { col: hex(0x3a2c20), top: 1.62, sole: 0.02 }, wraps: hex(0xa89a7e), hair: { col: INK, style: 'short', cut: n % 2 ? 'crop' : 'tail' } },
  on: (W) => {
    const { B, gear: g } = W, s = B.s, M = B.rig.m, back = coatRing(B, M.shY - 0.1 * s), on = (_p: Vector3, o: Skin): void => { o.one(B.rig.id.chest); }, hip = laid(W).waist(-1.25, beltY(B) - 0.055 * s, 0.03 * s), low = (_p: Vector3, o: Skin): void => { o.one(B.rig.id.hips); };
    neck(W, { knit: n % 2 ? hex(0x8f3a2c) : hex(0x35585c), up: true }); harness(W);
    const lean = (n % 2 ? -1 : 1) * 0.3; parcel(g, new Vector3(lean * 0.12 * s, M.shY - 0.02 * s, back.c.z - (back.rzb ?? back.rz) - 0.1 * s), basis(new Vector3(Math.sin(lean), Math.cos(lean), 0), new Vector3(0, 0, 1)), [0.165 * s, 0.205 * s, 0.078 * s], KRAFT, on);
    parcel(g, hip(0, 0, 0.045 * s, new Vector3()), basis(new Vector3(0, 1, 0), new Vector3(1, 0, 0)), [0.07 * s, 0.05 * s, 0.038 * s], dim(KRAFT, 0.8), low);
    const ball = laid(W).waist(1.25, beltY(B) - 0.05 * s, 0.035 * s)(0, 0, 0.035 * s, new Vector3()), m = g.mark();
    g.tube([-1, -0.72, -0.25, 0.25, 0.72, 1].map((y): Ring => ({ c: new Vector3(0, y * 0.046 * s, 0).add(ball), q: basis(new Vector3(0, 1, 0), new Vector3(0, 0, 1)), rx: 0.047 * s * Math.sqrt(1.04 - y * y), rz: 0.047 * s * Math.sqrt(1.04 - y * y), v: y * 0.05 })), 10, { mat: MAT.wool, cap0: true, cap1: true, skin: (_r, _i, _a, p, o) => low(p, o), col: paint(STRING, 0.55) }); g.smooth(m);
  },
});

// (named by their clothes: which camp wears them, the district's own card says)
export const GANGS: Readonly<Record<string, Look>> = {
  oilskins: { outline: 'hooded oilskins, wide at the hem, rubber boots over the knee', by: crew(4000, ['cleaver', 'docker', 'runner', 'tollgun'], tank) },
  mourners: { outline: 'raw hemp robes to the shin, wide sleeves, a white band and a white cloth over the mouth', by: crew(4100, ['spear', 'knives', 'docker', 'cleaver', 'hookman', 'tollgun', 'runner'], mourner) },
  'copper-wire': { outline: 'copper wire crossed over the breast in thick rings, knitted caps', by: crew(4200, ['cleaver', 'docker', 'runner', 'hookman', 'slinger'], copper) },
  climbers: { outline: 'a long scarf in the wind, a coil of rope at either hip, bare calves', by: crew(4300, ['cleaver', 'spear', 'knives', 'runner'], ropes) },
  'sack-carriers': { outline: 'dark, under a frame with three sacks higher than the head', by: crew(4400, ['docker', 'hookman', 'torch', 'cleaver'], night) },
  smocks: { outline: 'smocks, knitted caps, boots over the knee, a rolled net or a winch on the back', by: crew(4500, ['hookman', 'docker', 'spear', 'knives'], nets) },
  'folded-kites': { outline: 'grey and narrow, a folded kite slanting over one shoulder, open like a fan above the head', by: crew(4600, ['spear', 'dashsword', 'knives'], cutters) },
  'gate-hands': { outline: 'a leather apron over grey, bare forearms, a chain hung over the right shoulder, 14 on the back', by: crew(4800, ['docker', 'baton', 'hookman'], hands) },
  'carrier-jackets': { outline: 'short jackets, a cloth over nose and mouth, a square brown parcel slung aslant on the back, higher than the shoulder', by: crew(4900, ['knives', 'baton', 'dashsword'], jackets) },
  'green-coats': { outline: 'green coats to the knee, flat caps, a bronze strap across the breast', by: crew(4700, ['baton', 'shield', 'dashsword', 'spear', 'rifle'], house) },
};
