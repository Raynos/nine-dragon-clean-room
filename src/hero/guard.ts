// What the company's guards wear over the uniform: working gear, not a knight's. A plate carrier with straps over the shoulders
// and a soft band round the ribs, caps that follow the shoulder, a guard on each forearm, knee pads, a duty belt with pouches
// and the coiled yellow line, a round helmet down over the ears and the nape, a knitted tube round the neck.
// Every hard piece is laid on the body's own surface and moves with one joint, so it never bends or tears. All of it is part of
// the body's skinned mesh and costs no draw.
import { Quaternion, Vector3 } from 'three/webgpu';
import { MAT, Skin, type Geo, type Ring } from './geo';
import { LABEL, PLATE, SLEEVE } from './carrier';
import { ARMBAND, WEBBING, beltY, coatRing, dressRing, headAt, overlap, type RGB, type Wardrobe } from './garments';
import { clamp, fbm, lerp, spl, ss } from './rng';
import { basis } from './skeleton';

export interface Guard {
  /** the plates, the woven gear under them, what their edges rub down to, the band that throws light back */
  shell: RGB; web: RGB; edge: RGB; band: RGB;
  /** the shield pushed up over the brow */ glass: RGB;
  /** the line he clips on with */ line: RGB;
  /** the knitted tube round his neck, and whether it is pulled up over his nose */ knit: RGB; up?: boolean;
  /** no helmet: he wears a cap (gang.ts) */ bare?: boolean;
  /** what differs from man to man: pouches on the chest (3), no radio, no shoulder caps, no knee pads, a coat too long for pockets on the thigh; how scuffed his plates are (1) */
  pouches?: number; mute?: boolean; soft?: boolean; kneeless?: boolean; long?: boolean; scuffed?: number;
}

const X = new Vector3(1, 0, 0), PI = Math.PI;
/** a point on something worn: across, up (m) from the piece's middle, and how far off the surface */
export type On = (x: number, y: number, lift: number, out: Vector3) => Vector3;
interface Pad {
  /** Centre of the printed rank in the tape row. Mirror across the back. */
  mark?: number; back?: boolean;
  w: number; h: number; /** corners: 2 round, 8 nearly square */ n?: number; thick: number; /** how far the middle stands out over the edge */ crown?: number; bevel?: number;
  mat: number; col: RGB; edge?: RGB; /** scuffs on the face too */ scuff?: number; skin: (p: Vector3, o: Skin) => void; /** bends the outline */ cut?: (x: number, y: number) => readonly [number, number]; seg?: number;
}

/** One hard or padded piece: a rounded plate with a wall, a rubbed bevel and a face, laid on a surface. */
export function pad(g: Geo, on: On, o: Pad): void {
  const m = g.mark(), nu = o.seg ?? 16, ex = 2 / (o.n ?? 5), b = o.bevel ?? Math.min(0.005, o.thick * 0.6), t = o.thick, up = o.crown ?? 0, p = new Vector3(), sk = new Skin();
  // [how far in from the edge (m), or as a share of the way to the middle; height; how rubbed]
  type Row = [number, number, number, number];
  const wall: Row[] = [[0, 0, -0.004, 0], [0, 0, t - b, 0.35]], face: Row[] = [[b * 1.3, 0, t, 0.3], ...(o.w > 0.05 ? [[b * 1.3, 0.4, t + up * 0.75, 0] as Row] : []), [0, 1, t + up, 0]];
  // (a hard piece has a crease on each side of its bevel, a soft one is round all over)
  const hard = o.mat === MAT.shell || o.mat === MAT.plate, runs: Row[][] = o.w < 0.012 ? [[[0, 0, -0.002, 0], [0, 0, t * 0.65, 0.5], [0, 1, t + up, 0]]] : hard ? [wall, [wall[1], [b * 1.3, 0, t, 1]], face] : [o.w < 0.045 ? [wall[0], wall[1], face[0], face[face.length - 1]] : [...wall, ...face]];
  const panel = o.mat === MAT.plate ? PLATE : o.mat === MAT.tape ? LABEL : null;
  const edge = o.edge ?? o.col, base = g.verts, rows = runs.flat();
  for (const [inset, mid, lift, rub] of rows) for (let j = 0; j <= nu; j++) {
    const a = (j / nu) * PI * 2, s = Math.sin(a), c = Math.cos(a), k = 1 - mid;
    let x = Math.sign(s) * Math.abs(s) ** ex * (o.w - inset) * k, y = Math.sign(c) * Math.abs(c) ** ex * (o.h - inset) * k;
    // Cut the fitted panel and its edge stitching together.
    const u = o.mark ? o.mark + (o.back ? -.23 : .23) * x / o.w : panel ? .5 + .46 * x / o.w : x;
    const v = panel ? panel.mid + panel.half * y / o.h : y;
    if (o.cut) [x, y] = o.cut(x, y);
    on(x, y, lift, p); sk.clear(); o.skin(p, sk);
    // rubbed where it is caught on things: the edges, in patches
    const r = clamp(rub * clamp(0.55 + 1.6 * fbm(p.x * 21 + 3, p.y * 21, 1.7, 2, 5), 0, 1) * (o.scuff ?? 1) + (lift > 0 ? 0.5 * Math.max(0, (o.scuff ?? 1) - 1) * ss(0.02, 0.3, fbm(p.x * 34, p.y * 34, 7.1, 2, 11)) : 0), 0, 1), dirt = o.mat === MAT.glow ? 1 : 1 + 0.16 * fbm(p.x * 9, p.y * 9, 4.2, 2, 9);
    g.vert(p, sk, u, v, o.mat, [lerp(o.col[0], edge[0], r) * dirt, lerp(o.col[1], edge[1], r) * dirt, lerp(o.col[2], edge[2], r) * dirt, lift < 0 ? 0.35 : 1]);
  }
  // (which way round the surface runs is the surface's own affair: the face has to look outwards)
  const mid = on(0, 0, 0, new Vector3()), out = on(0, 0, 0.01, new Vector3()).sub(mid), e1 = on(0.004, 0, 0, new Vector3()).sub(mid), e2 = on(0, 0.004, 0, new Vector3()).sub(mid), flip = e1.cross(e2).dot(out) > 0;
  let row = 0;
  for (const run of runs) {
    const from = { v: base + row * (nu + 1), i: g.idx.length };
    for (let i = 0; i < run.length - 1; i++) for (let j = 0; j < nu; j++) {
      const a = from.v + i * (nu + 1) + j, d = a + nu + 1, last = run[i + 1][1] === 1;
      if (flip) { g.tri(a, d, last ? a + 1 : d + 1); if (!last) g.tri(a, d + 1, a + 1); } else { g.tri(a, a + 1, d + 1); if (!last) g.tri(a, d + 1, d); }
    }
    row += run.length; g.smooth(from, { v: base + row * (nu + 1), i: g.idx.length });
  }
  void m;
}
/** a round cord through points */
export function cord(g: Geo, pts: readonly Vector3[], r: number, mat: number, col: RGB, skin: (p: Vector3, o: Skin) => void, seg = 6): void {
  const m = g.mark(), t = new Vector3(); let v = 0;
  const rings: Ring[] = pts.map((c, i) => { t.copy(pts[Math.min(pts.length - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]); if (i) v += c.distanceTo(pts[i - 1]); return { c, q: basis(t, Math.abs(t.y) > t.length() * 0.8 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0)), rx: r, rz: r, v }; });
  g.tube(rings, seg, { mat, cap0: true, cap1: true, skin: (_r, _i, _a, p, o) => skin(p, o), col: (_r, _i, _a, o) => { o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; } });
  g.smooth(m);
}

/** Places on the dressed body to lay things on: front and back of the coat, round the waist, over a shoulder. */
export function laid(W: Wardrobe) {
  const { B, gear: g } = W, s = B.s, M = B.rig.m;
  const rings = new Map<number, Ring>(), at = (y: number): Ring => { const k = Math.round(y * 2000); let r = rings.get(k); if (!r) rings.set(k, r = coatRing(B, y)); return r; };
  /** the front of the coat (or its back), `flat` of the way to a plane: a plate does not wrap round a man */
  const chest = (x0: number, y0: number, off: number, back = false, flat = 0.55): On => (x, y, lift, out) => {
    const r = at(y0 + y), a = overlap(r, 0, 0, x0 + x), z0 = r.c.z + (back ? -r.rzb! : r.rz);
    g.ringPoint(r, back ? PI - a : a, off + lift, out);
    out.z = lerp(out.z, z0 + (back ? -1 : 1) * (off + lift), flat); return out;
  };
  /** round the waist, from an angle (0 in front, a quarter turn his left) */
  const waist = (a0: number, y0: number, off: number): On => (x, y, lift, out) => { const r = at(y0 + y); return g.ringPoint(r, a0 + x / ((r.rx + r.rz) / 2), off + lift, out); };
  /** over the sleeve's round head, from a place on the upper arm (shares of its length): it curls over the top of the shoulder */
  const cap = (side: 'L' | 'R', t0: number, off: number): On => (x, y, lift, o) => {
    const t = Math.max(-0.052, t0 - y / M.upper), r = B.limbRing('arm', side, t, 0.0125 * s), k = headAt(t), w = r.rx; r.rx *= k; r.rz *= k;
    return g.ringPoint(r, (side === 'L' ? 1 : -1) * PI / 2 + (x / (w + 0.012 * s)) * Math.min(1.5, 1 / Math.max(0.6, k)), off * s + lift, o);
  };
  return { chest, waist, cap, at };
}

/** Piece by piece: for the shield man all of it in one go takes 11 ms (hero.ts, creating) */
export function* guard(W: Wardrobe): Generator<undefined, void> {
  const c = W.out.guard; if (!c) return;
  const { B, gear: g } = W, s = B.s, M = B.rig.m, id = B.rig.id, yb = beltY(B), trunk = (p: Vector3, o: Skin): void => { B.torsoSkin(p, o); };
  const mm = (v: RGB, k: number): RGB => [v[0] * k, v[1] * k, v[2] * k];
  const { chest, waist, at } = laid(W);

  // ---------------------------------------------------------------- the carrier
  const top = M.shY - 0.004 * s, foot = yb + 0.085 * s, mid = (top + foot) / 2, half = (top - foot) / 2;
  const wide = 0.146 * s * (1 + 0.1 * B.p.build), shoulders = (k: number) => (x: number, y: number) => [x * (1 - k * ss(0.25, 1, y / half)), y] as const;
  yield; // the soft band round the ribs, woven in rows
  { const m = g.mark(), n = 9, rs = Array.from({ length: n + 1 }, (_v, i) => { const t = i / n; return { ...at(lerp(foot - 0.02 * s, foot + 0.12 * s, t)), s: t }; });
    g.tube(rs, 24, { mat: MAT.wool, skin: (_r, _i, _a, p, o) => trunk(p, o), disp: (r, i) => (i === 0 || i === n ? 0.006 : 0.0235 + 0.0025 * Math.sin(r.s! * PI * 8)) * s, col: (r, i, _a, o) => { const k = (0.86 + 0.24 * Math.sin(r.s! * PI * 8)) * (i === 0 || i === n ? 0.4 : 1); o[0] = c.web[0] * k; o[1] = c.web[1] * k; o[2] = c.web[2] * k; } });
    g.smooth(m); }
  for (const back of [false, true]) {
    yield; pad(g, chest(0, mid, 0.017 * s, back), { w: wide, h: half, n: 7, thick: 0.016 * s, crown: 0.003 * s, mat: MAT.wool, col: c.web, edge: mm(c.web, 1.7), skin: trunk, cut: shoulders(0.34), seg: 24 });
    pad(g, chest(0, mid + 0.016 * s, 0.03 * s, back, 0.7), { w: wide * 0.88, h: half * 0.86, n: 9, thick: 0.013 * s, crown: 0.004 * s, bevel: 0.007 * s, mat: MAT.plate, col: c.shell, edge: c.edge, scuff: c.scuffed, skin: trunk, cut: shoulders(0.36), seg: 24 });
    // the pale band: on the chest a strip, on the back wide enough to be seen across a street
    pad(g, chest(0, mid + half * (back ? 0.36 : 0.42), 0.0435 * s, back, 0.7), { w: wide * (back ? 0.72 : 0.62), h: (back ? 0.03 : 0.021) * s, n: 7, thick: 0.004 * s, crown: 0.004 * s, mat: MAT.tape, col: c.band, skin: trunk, mark: c.long && c.bare ? 1 : .5, back });
  }
  // two straps over the shoulders
  for (const sx of [-1, 1]) {
    yield; const x = sx * 0.088 * s, ys: number[] = []; let yTop = M.shY;
    for (let y = M.shY; y < M.neckY + 0.03 * s; y += 0.002 * s) if (dressRing(W, y).rx > Math.abs(x) * 1.04) yTop = y;
    for (let i = 0; i <= 7; i++) ys.push(lerp(top - 0.035 * s, yTop, 1 - (1 - i / 7) ** 1.8));
    const pts: Vector3[] = [], line = (y: number, back: boolean): Vector3 => { const r = dressRing(W, y), a = overlap(r, 0, 0, x), k = ss(top + 0.022 * s, top - 0.034 * s, y); return g.ringPoint(r, back ? PI - a : a, lerp(0.005, 0.021, k) * s, new Vector3()); };
    for (const y of ys) pts.push(line(y, false)); for (const y of [...ys].reverse()) pts.push(line(y, true));
    const mids = pts[7].clone().lerp(pts[8], 0.5); mids.y += 0.006 * s; pts.splice(8, 0, mids);
    const m = g.mark(), t = new Vector3(), up = new Vector3(); let v = 0;
    g.tube(pts.map((p, i): Ring => { t.copy(pts[Math.min(pts.length - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); up.crossVectors(X, t); if (i) v += p.distanceTo(pts[i - 1]); return { c: p, q: basis(t, up), rx: 0.027 * s, rz: 0.008 * s, n: 5, v }; }), 10, { mat: MAT.wool, cap0: true, cap1: true, skin: (_r, _i, _a, p, o) => trunk(p, o), col: (_r, _i, _a, o) => { o[0] = c.web[0]; o[1] = c.web[1]; o[2] = c.web[2]; } });
    g.smooth(m);
  }
  // three pouches at the foot of the plate, each under its flap, and the radio by his left collar bone
  yield; const many = c.pouches ?? 3;
  for (let n = 0; n < many; n++) {
    const x = (n - (many - 1) / 2) * (many > 3 ? 0.064 : 0.074) * s, y = foot + 0.05 * s;
    pad(g, chest(x, y, 0.032 * s), { w: (many > 3 ? 0.028 : 0.032) * s, h: 0.046 * s, n: 6, thick: 0.026 * s, crown: 0.003 * s, mat: MAT.wool, col: mm(c.web, 1.25), edge: mm(c.web, 2), skin: trunk, seg: 12 });
    pad(g, chest(x, y + 0.029 * s, 0.054 * s), { w: (many > 3 ? 0.0295 : 0.0335) * s, h: 0.019 * s, n: 6, thick: 0.008 * s, mat: MAT.wool, col: mm(c.web, 1.5), edge: mm(c.web, 2.2), skin: trunk, seg: 12 });
  }
  if (!c.mute) { const x = 0.098 * s, y = top - 0.05 * s, w = chest(x, y, 0.04 * s);
    pad(g, w, { w: 0.021 * s, h: 0.041 * s, n: 6, thick: 0.028 * s, mat: MAT.shell, col: mm(c.shell, 0.6), edge: c.edge, skin: trunk, seg: 12 });
    pad(g, chest(x, y - 0.006 * s, 0.067 * s), { w: 0.013 * s, h: 0.013 * s, n: 2, thick: 0.004 * s, mat: MAT.shell, col: mm(c.edge, 0.7), skin: trunk, seg: 10 });
    const a = w(0.01 * s, 0.038 * s, 0.014 * s, new Vector3()); cord(g, [a, a.clone().add(new Vector3(0.004 * s, 0.05 * s, -0.004 * s)), a.clone().add(new Vector3(0.012 * s, 0.1 * s, -0.012 * s))], 0.004 * s, MAT.shell, mm(c.shell, 0.5), trunk); }

  // ---------------------------------------------------------------- the duty belt
  { yield; const m = g.mark(), rows = [[-0.026, 0.02], [-0.026, 0.031], [-0.02, 0.0335], [0.02, 0.0335], [0.026, 0.031], [0.026, 0.02]];
    g.tube(rows.map(([dy, ex]) => ({ ...coatRing(B, yb + dy * s, ex * s), s: dy })), 28, { mat: MAT.leather, skin: (_r, _i, _a, p, o) => trunk(p, o), col: (_r, _i, _a, o) => { for (let k = 0; k < 3; k++) o[k] = c.web[k] * 0.8; } });
    g.smooth(m);
    yield; pad(g, waist(0, yb, 0.034 * s), { w: 0.03 * s, h: 0.024 * s, n: 5, thick: 0.009 * s, mat: MAT.metal, col: mm(c.edge, 0.8), skin: trunk, seg: 12 });
    for (const [a, w, h, t] of [[0.42, 0.024, 0.034, 0.026], [-0.66, 0.03, 0.04, 0.03], [-2.15, 0.045, 0.045, 0.036], [2.3, 0.045, 0.04, 0.034], [3.14, 0.05, 0.036, 0.026]]) {
      pad(g, waist(a, yb - 0.018 * s, 0.03 * s), { w: w * s, h: h * s, n: 6, thick: t * s, crown: 0.003 * s, mat: MAT.wool, col: mm(c.web, 1.2), edge: mm(c.web, 2), skin: trunk, seg: 12 });
      pad(g, waist(a, yb + (h * 0.55 - 0.018) * s, (0.026 + t) * s), { w: (w + 0.001) * s, h: h * 0.42 * s, n: 6, thick: 0.007 * s, mat: MAT.wool, col: mm(c.web, 1.45), edge: mm(c.web, 2.2), skin: trunk, seg: 12 });
    }
    // the coil of line on his left hip
    yield; const on = waist(1.0, yb - 0.085 * s, 0.045 * s), pts: Vector3[] = [], n = 40;
    for (let i = 0; i <= n; i++) { const a = (i / n) * PI * 6 + 0.4, r = (0.054 + 0.006 * Math.sin(i * 1.9)) * s; pts.push(on(Math.sin(a) * r * 0.82, Math.cos(a) * r * 1.15, (0.004 + 0.022 * (i / n)) * s, new Vector3())); }
    cord(g, pts, 0.0052 * s, MAT.wool, c.line, trunk, 5);
    pad(g, waist(1.0, yb - 0.02 * s, 0.032 * s), { w: 0.012 * s, h: 0.032 * s, n: 5, thick: 0.034 * s, mat: MAT.leather, col: mm(c.web, 0.9), skin: trunk, seg: 10 }); }

  // ---------------------------------------------------------------- arms and legs
  for (const side of ['L', 'R'] as const) {
    yield; const sx = side === 'L' ? 1 : -1, stiff = (kind: 'arm' | 'leg', t: number) => (_p: Vector3, o: Skin): void => { B.limbSkin(kind, side, t, o); };
    /** a place on a limb: at a station, at an angle round it. Up is towards the body */
    const limb = (kind: 'arm' | 'leg', t0: number, a0: number, off: (t: number) => number): On => (x, y, lift, out) => {
      const len = kind === 'arm' ? (t0 > 0.95 ? M.fore : M.upper) : t0 > 1 ? M.shin : M.thigh, t = t0 - y / len, r = B.limbRing(kind, side, t, off(t) * s + lift);
      return g.ringPoint(r, a0 + x / Math.max(0.03, B.limbRadius(kind, Math.max(0.1, t0)) + 0.02 * s), 0, out);
    };
    const out = sx * PI / 2, side_ = -sx * PI / 2;
    // the shoulder: one cap over the joint, a second plate below it that shows as a step
    const cap = (t0: number, off: number): On => laid(W).cap(side, t0, off);
    if (!c.soft) {
      pad(g, cap(0.4, 0.002), { w: 0.062 * s, h: 0.034 * s, n: 4, thick: 0.008 * s, crown: 0.002 * s, mat: MAT.shell, col: mm(c.shell, 0.8), edge: c.edge, scuff: c.scuffed, skin: stiff('arm', 0.36), cut: (x, y) => [x * (1 + 0.1 * y / (0.034 * s)), y] });
      pad(g, cap(0.165, 0.006), { w: 0.074 * s, h: 0.061 * s, n: 3.4, thick: 0.01 * s, crown: 0.003 * s, bevel: 0.006 * s, mat: MAT.shell, col: c.shell, edge: c.edge, scuff: c.scuffed, skin: stiff('arm', 0.2), seg: 20 });
    }
    yield; // the forearm: a guard on its outer side, and two straps
    for (const t of WEBBING) {
      // The return tucks under the sleeve. A fraction of the yellow
      // guard catches over each band, hiding the end of the web.
      const m = g.mark();
      const web = [[-.055, .002], [-.047, .012], [.047, .012], [.055, .002]];
      g.tube(web.map(([d, e]) => ({ ...B.limbRing('arm', side, t + d, e * s), s: t + d })), 12, {
        mat: MAT.wool, skin: (r, _i, _a, _p, o) => B.limbSkin('arm', side, r.s!, o),
        col: (_r, i, a, o) => {
          const fade = i === 0 || i === 3 ? .32 : i === 1 ? 1.21 : .84;
          const seam = Math.cos(a + sx * 1.1) > .98;
          for (let k = 0; k < 3; k++) o[k] = c.web[k] * fade * (seam ? 1.85 : 1);
        },
      });
      g.smooth(m);
    }
    pad(g, limb('arm', 1.45, sx * 1.1, () => .009), { w: 0.036 * s, h: 0.084 * s, n: 4, thick: 0.011 * s, crown: 0.004 * s, bevel: 0.006 * s, mat: MAT.shell, col: c.shell, edge: c.edge, scuff: c.scuffed, skin: stiff('arm', 1.5), cut: (x, y) => [x * (1 + 0.18 * y / (0.084 * s)), y] });
    // a pale band sewn round the sleeve, as on all who work at a height
    { const kind = 'arm', t = ARMBAND, e = .0116, half = .075, m = g.mark();
      g.tube([[-half, e - 0.008], [-half, e], [half, e], [half, e - 0.008]].map(([d, off]) => ({
        ...B.limbRing(kind, side, t + d, off * s), s: t + d, v: SLEEVE.mid + SLEEVE.half * d / half,
      })), 14, { mat: MAT.tape, turns: 2, skin: (r, _i, _a, _p, o) => B.limbSkin(kind, side, r.s!, o),
        col: (_r, _i, _a, o) => { for (let k = 0; k < 3; k++) o[k] = c.band[k]; } });
      g.smooth(m);
    }
    // the knee, on its strap
    if (!c.kneeless) { const m = g.mark(); g.tube([[-0.04, 0.02], [-0.035, 0.036], [0.035, 0.036], [0.04, 0.02]].map(([d, e]) => ({ ...B.limbRing('leg', side, 1.12 + d, e * s), s: 1.12 + d })), 12, { mat: MAT.wool, skin: (r, _i, _a, _p, o) => B.limbSkin('leg', side, r.s!, o), col: (_r, _i, _a, o) => { for (let k = 0; k < 3; k++) o[k] = c.web[k]; } }); g.smooth(m); }
    if (!c.kneeless) pad(g, limb('leg', 1.02, 0, () => 0.03), { w: 0.06 * s, h: 0.078 * s, n: 3.4, thick: 0.014 * s, crown: 0.007 * s, bevel: 0.007 * s, mat: MAT.shell, col: c.shell, edge: c.edge, scuff: c.scuffed, skin: stiff('leg', 1.06), cut: (x, y) => [x * (1 - 0.2 * ss(0.1, -1, y / (0.078 * s))), y] });
    if (c.long) continue;
    // the pocket on the thigh
    const cl = (t: number): number => 0.02 + 0.006 * ss(0.2, 0.5, t);
    pad(g, limb('leg', 0.6, side_ * 0.86, cl), { w: 0.062 * s, h: 0.078 * s, n: 7, thick: 0.017 * s, crown: 0.005 * s, mat: MAT.cloth, col: W.out.trousers, edge: mm(W.out.trousers, 1.5), skin: stiff('leg', 0.6) });
    pad(g, limb('leg', 0.46, side_ * 0.86, (t) => cl(t) + 0.014), { w: 0.065 * s, h: 0.024 * s, n: 7, thick: 0.007 * s, mat: MAT.cloth, col: mm(W.out.trousers, 1.2), edge: mm(W.out.trousers, 1.8), skin: stiff('leg', 0.5) });
  }
  neck(W, c);
  if (!c.bare) helmet(W, c, id.head);
}

/** the knitted tube: out of the collar, up under the jaw; or over the nose, for who does not want to be known */
export function neck(W: Wardrobe, c: Pick<Guard, 'knit' | 'up'>): void {
  const { B, gear: g } = W, M = B.rig.m, k = M.hk, y0 = M.headY, id = B.rig.id, m = g.mark();
  // [height over the head joint, half width, in front, behind, middle, tipped up in front]
  const low = (M.neckY - 0.03 * B.s - y0) / k, R: number[][] = [[low, 0.074, 0.064, 0.077, -0.036, 0.2], [low * 0.72 - 0.012, 0.072, 0.066, 0.0765, -0.032, 0.2], [low * 0.45 - 0.016, 0.0705, 0.07, 0.075, -0.026, 0.16]];
  // (pulled up, it goes round the chin from below as well)
  if (c.up) R[2]![2] = 0.09;
  if (c.up) R.push([-0.066, 0.07, 0.1, 0.078, -0.014, 0.05], [-0.044, 0.075, 0.116, 0.084, -0.01, 0], [-0.018, 0.08, 0.1215, 0.089, -0.008, 0.02], [0.006, 0.0825, 0.1215, 0.091, -0.008, 0.06], [0.022, 0.083, 0.12, 0.092, -0.008, 0.1], [0.023, 0.079, 0.114, 0.089, -0.008, 0.1]);
  else R.push([-0.066, 0.0695, 0.078, 0.076, -0.022, 0.16], [-0.052, 0.07, 0.083, 0.0765, -0.02, 0.2], [-0.05, 0.066, 0.078, 0.073, -0.02, 0.2]);
  const rings: Ring[] = R.map(([y, rx, f, b, z, tip]) => ({ c: new Vector3(0, y0 + y * k, z * k), q: new Quaternion().setFromAxisAngle(X, tip), rx: rx * k, rz: f * k, rzb: b * k, n: 2.1, v: y * k, s: y }));
  g.tube(rings, 22, {
    mat: MAT.wool,
    skin: (_r, _i, a, p, o) => { const u = ss(low * k + y0, y0 - 0.055 * k, p.y), jaw = c.up ? 0.5 * ss(0.3, 0.9, Math.cos(a)) * ss(0.01, -0.03, (p.y - y0) / k) : 0; o.add(id.chest, (1 - u) * 0.6).add(id.neck, (1 - u) * 0.4 + u * (1 - u)).add(id.head, u * u * (1 - jaw)).add(id.jaw, u * u * jaw); },
    // it lies in soft rings where the neck is short
    disp: (r, i, a) => (i === 0 || i === R.length - 1 ? 0 : k * 0.0028 * Math.sin(r.s! * 210 + 1.6 * Math.sin(a * 2)) * ss(-0.03, -0.06, r.s!)),
    col: (r, i, a, o) => { const v = (i === R.length - 1 ? 0.35 : 0.9 + 0.14 * Math.sin(r.s! * 210 + 1.6 * Math.sin(a * 2))); for (let n = 0; n < 3; n++) o[n] = c.knit[n] * v; },
  });
  g.smooth(m);
}

/** A round shell cut open for the face, thick at its rim, a ridge over the crown, a shield on two hinges pushed up over the brow. */
function helmet(W: Wardrobe, c: Guard, head: number): void {
  const { B, gear: g } = W, M = B.rig.m, k = M.hk, y0 = M.headY, cz = -0.008 * k, nu = 36, nv = 12, sk = new Skin().one(head), p = new Vector3(), own = (_p: Vector3, o: Skin): void => { o.one(head); };
  const RX = [[-0.075, 0.1], [-0.05, 0.1005], [0, 0.1035], [0.06, 0.1075], [0.1, 0.1065], [0.135, 0.099], [0.167, 0.08], [0.187, 0.056], [0.198, 0.03], [0.2015, 0.0001]] as [number, number][];
  /** the shell at a height and an angle (0 in front) */
  const shell = (y: number, a: number, off: number, o: Vector3): Vector3 => {
    const r = spl(RX, y), sn = Math.sin(a), cs = Math.cos(a), nape = 0.01 * ss(0.02, -0.06, y) * ss(0.2, -0.8, cs);
    return o.set((r + off) * sn * k, y0 + y * k, cz + (r * (cs > 0 ? 1.17 : 1.2) + off + nape) * cs * k);
  };
  const rim = (a: number): number => { const f = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); return lerp(lerp(0.083, -0.042, ss(0.82, 1.22, f)), -0.06, ss(1.7, 2.5, f)); };
  const face = (y: number, a: number, off: number, col: RGB, mat: number, cav = 1): number => { shell(y, a, off, p); return g.vert(p, sk, a * 0.1, y, mat, [col[0], col[1], col[2], cav]); };
  const m0 = g.mark(), dark: RGB = [c.shell[0] * 0.25, c.shell[1] * 0.25, c.shell[2] * 0.25];
  // from inside the rim, round its edge, and up to the crown; a low ridge runs over it from the brow to the nape
  g.grid(nu, nv + 3, (i, j) => {
    const a = (j / nu) * PI * 2, y1 = rim(a), t = Math.max(0, i - 3) / nv, y = lerp(y1, 0.2015, 1 - (1 - t) ** 1.45), ridge = 0.0045 * ss(0.034, 0.018, Math.abs(spl(RX, y) * Math.sin(a))) * ss(0.02, 0.08, t);
    if (i === 0) return face(y1 + 0.03, a, -0.012, dark, MAT.wool, 0.3);
    if (i === 1) return face(y1 + 0.001, a, -0.009, dark, MAT.wool, 0.4);
    const worn = clamp(0.5 + 2 * fbm(a * 3, y * 30, 2.2, 2, 3), 0, 1) * (i === 2 ? 0.8 : i === 3 ? 0.35 : 0.06), col: RGB = [0, 1, 2].map((n) => lerp(c.shell[n], c.edge[n], worn)) as RGB;
    return face(i === 2 ? y1 - 0.002 : y, a, i === 2 ? -0.002 : ridge, col, MAT.shell);
  });
  g.smooth(m0);
  // the rubber along the rim
  const edge: Vector3[] = []; for (let j = 0; j <= nu; j++) { const a = (j / nu) * PI * 2; edge.push(shell(rim(a), a, 0.001, new Vector3())); }
  cord(g, edge, 0.0052 * k, MAT.sole, [c.web[0] * 0.8, c.web[1] * 0.8, c.web[2] * 0.8], own, 6);
  // the pale line round the back, so that a head is seen from behind in the dusk
  { const m = g.mark(), n = 14; g.grid(n, 3, (i, j) => { const a = lerp(PI * 0.62, PI * 1.38, j / n); return face([-0.012, -0.009, 0.007, 0.01][i], a, [0.001, 0.0065, 0.0065, 0.001][i], c.band, MAT.cloth); }); g.smooth(m); }
  // the shield: a bent sheet with a frame along its foot, off the shell in front and on it at the hinges
  { const m = g.mark(), n = 20, far = 1.3, sheet = (y: number, a: number, off: number, o: Vector3): Vector3 => { const f = Math.cos(a / far * PI / 2); return shell(y + 0.02 * f, a, 0.007 + 0.017 * f + off, o); };
    const rows = [[0.082, -0.003, 0], [0.08, 0.002, 0], [0.09, 0.003, 0], [0.092, 0.0012, 1], [0.13, 0.0015, 1], [0.158, 0.0015, 1], [0.161, -0.001, 1], [0.155, -0.004, 1]];
    g.grid(n, rows.length - 1, (i, j) => { const [y, off, glass] = rows[i], a = lerp(-far, far, j / n); sheet(lerp(0.105, y, ss(0, 0.35, Math.cos(a / far * PI / 2))), a, off, p); const col = glass ? c.glass : dark; return g.vert(p, sk, a * 0.1, y, glass ? MAT.polish : MAT.shell, [col[0], col[1], col[2], 1]); });
    g.smooth(m); }
  for (const sx of [-1, 1]) {
    const on: On = (x, y, lift, o) => shell(0.092 + y / k, sx * (1.36 + x / (0.11 * k)), 0.004 + lift / k, o);
    pad(g, on, { w: 0.02 * k, h: 0.02 * k, n: 2, thick: 0.012 * k, mat: MAT.shell, col: [c.shell[0] * 0.7, c.shell[1] * 0.7, c.shell[2] * 0.7], edge: c.edge, skin: own, seg: 12 });
    // the strap under the jaw
    const pts = [[0.083, -0.03, 0.012], [0.076, -0.05, 0.034], [0.058, -0.07, 0.058], [0.03, -0.079, 0.072], [0, -0.081, 0.076]].map(([x, y, z]) => new Vector3(sx * x * k, y0 + (y + (c.up ? -0.004 : 0)) * k, (z + (c.up ? 0.02 : 0.004)) * k));
    cord(g, pts, 0.005 * k, MAT.wool, [c.web[0] * 1.2, c.web[1] * 1.2, c.web[2] * 1.2], own, 5);
  }
}
