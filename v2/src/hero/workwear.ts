// Fitted panels for the working street. Near and distant coats share the
// same dimensions. Separate surfaces keep the cloth edge crisp when a
// resident takes a new body and the coat underneath is dyed again.
import { Vector3 } from 'three/webgpu';
import { MAT, Skin } from './geo';
import { beltY, dressRing, neckLine, type Wardrobe, type RGB } from './garments';
import { lerp, ss } from './rng';

interface Section {
  y: number;
  a: number;
  span: number;
}

export function workwear(W: Wardrobe): void {
  const {
    B,
    gear: g,
    out: { apron, towel, satchel },
  } = W;
  if (!apron && !towel && !satchel) return;
  const far = B.q < 0.25,
    phone = B.q < 0.45,
    s = B.s,
    yb = beltY(B);
  const sh = B.rig.m.shY + 0.03 * s,
    chest = lerp(yb, sh, 0.68),
    strapTop = sh + (neckLine(W) - sh) * 0.52;
  const sk = new Skin(),
    p = new Vector3();

  // Rows run from hem to shoulder, columns round the body. An extra
  // edge on both sides folds the fabric back into the coat beneath it.
  function panel(section: (t: number) => Section, cols: number, rows: number, color: (u: number, t: number) => RGB, lift: number, leather = false) {
    const mark = g.mark();
    g.grid(cols, rows, (i, j) => {
      const t = i / rows,
        u = j / cols,
        { y, a, span } = section(t);
      const angle = a + (u - 0.5) * span,
        r = dressRing(W, y);
      const waist = ss(yb + 0.17 * s, yb + 0.09 * s, y);
      const edge = !far && (j === 0 || j === cols);
      const drape = leather ? 0 : 0.0033 * Math.sin(1.1 + u * 12.8 + t * 1.8);
      const dh = lift + 0.012 * waist + drape + (edge ? -0.004 : 0);
      g.ringPoint(r, angle, s * dh, p);
      sk.clear();
      B.torsoSkin(p, sk);
      const c = color(u, t),
        shade = edge ? 0.37 : 0.93 + 0.065 * Math.cos(u * 12.7 + t * 1.7);
      return g.vert(p, sk, span * r.rx * u, y, leather ? MAT.leather : MAT.cloth, [c[0], c[1], c[2], shade]);
    });
    g.smooth(mark);
  }

  if (apron) {
    const span = (t: number) => lerp(1.9, 1.16, t);
    panel(
      t => ({ y: lerp(yb - 0.054 * s, chest, t), a: 0, span: span(t) }),
      far ? 4 : phone ? 8 : 12,
      far ? 3 : phone ? 6 : 9,
      (u, t) => (!far && (u === 0 || u === 1 || t === 1) ? apron.edge : apron.col),
      0.014
    );
    for (const side of [-1, 1]) {
      panel(
        t => ({ y: lerp(chest - 0.02 * s, strapTop, t), a: side * lerp(0.49, 0.69, t), span: 0.265 }),
        far ? 1 : 3,
        far ? 2 : 5,
        () => apron.col,
        0.009
      );
      if (!far)
        panel(
          t => ({ y: lerp(yb, strapTop, t), a: Math.PI + side * lerp(0.82, -0.69, t), span: 0.18 }),
          3,
          phone ? 5 : 8,
          () => apron.col,
          side === 1 ? 0.013 : 0.008
        );
    }
    if (!far) {
      // Double-stitched half pocket with a rolled shadow underneath it.
      panel(
        t => ({ y: lerp(yb + 0.012 * s, chest - 0.084 * s, t), a: 0.035, span: 0.91 + 0.13 * t }),
        6,
        4,
        (_u, t) => (t === 1 ? apron.edge : apron.col),
        0.022
      );
    }
  }
  if (towel) {
    for (const side of [1, -1]) {
      if (far && side === -1) continue;
      const lo = lerp(yb, sh, side === 1 ? 0.37 : 0.58);
      panel(
        t => ({ y: lerp(lo, strapTop, t), a: (side < 0 ? Math.PI : 0) + side * (0.58 + 0.09 * Math.cos(t * 5.4) + 0.24 * t), span: 0.51 }),
        far ? 2 : phone ? 4 : 6,
        far ? 3 : phone ? 8 : 11,
        (_u, t) => (t > 0.045 && t < 0.157 ? towel.stripe : towel.col),
        0.022
      );
    }
  }
  if (satchel && far) {
    for (const side of [1, -1]) {
      panel(
        t => ({ y: lerp(yb, strapTop, t), a: (side < 0 ? Math.PI : 0) + side * lerp(0.95, -0.58, t), span: 0.28 }),
        1,
        5,
        () => satchel,
        0.012,
        true
      );
    }
  }
}
