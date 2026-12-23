// The face's painted map: brows, lashes, lips, stubble, the marks of age. It
// multiplies the skin colour, so white leaves skin alone. Everything is
// placed from the head's own landmarks, so it fits any face the numbers make.
import * as THREE from 'three/webgpu';
import { heightOfV, thetaOfU, type HeadMarks } from './head';
import type { BodyParams } from './params';
import { rng, ss } from './rng';

export function faceTexture(m: HeadMarks, p: BodyParams, hair: { col: [number, number, number]; style: string }, size: number, seed: number, courier = false, /** how far the shade at the corners of the mouth runs up (m); below nought it droops. Level, and a hair up or down from one to the next: a whole row of people looked sad with it at -0.0042, which is the courier's */ corners = courier ? -0.0042 : 0.0007 + 0.0015 * Math.sin(seed * 1.7)): THREE.Texture | null {
  const cv: any = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(size, size) : typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: size, height: size }) : null;
  if (!cv) return null;
  const c = cv.getContext('2d') as CanvasRenderingContext2D, r = rng(seed * 977 + 5), S = size, F = p.face;
  const old = ss(42, 78, p.age), male = 1 - p.sex, mm = S / 1024; // one unit of line width at any size
  c.fillStyle = '#fff'; c.fillRect(0, 0, S, S);
  c.globalCompositeOperation = 'multiply';
  const px = (x: number, y: number): [number, number] => { const [u, v] = m.uvOf(x, y); return [u * S, (1 - v) * S]; };
  const p3 = (q: number[], sx = 1): [number, number] => { const [u, v] = m.uvAt(q[0] * sx, q[1], q[2]); return [u * S, (1 - v) * S]; };
  const rgba = (R: number, G: number, B: number, a: number) => `rgba(${R | 0},${G | 0},${B | 0},${a})`;
  const blob = (x: number, y: number, rx: number, ry: number, col: string) => {
    const [X, Y] = px(x, y), [X2] = px(x + rx, y), [, Y2] = px(x, y + ry), a = Math.abs(X2 - X) || 1, b = Math.abs(Y2 - Y) || 1;
    c.save(); c.translate(X, Y); c.scale(a, b);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
  };
  const line = (pts: [number, number][], col: string, w: number, blur = 0) => {
    c.strokeStyle = col; c.lineWidth = w * mm; c.lineCap = 'round'; c.lineJoin = 'round'; c.filter = blur ? `blur(${blur * mm}px)` : 'none';
    c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.stroke(); c.filter = 'none';
  };
  const curve = (f: (t: number) => [number, number], n = 14) => Array.from({ length: n + 1 }, (_v, i) => px(...f(i / n)));

  // Keep the smallest marks legible while the broader colour changes
  // blend together. Younger cheeks have less patch-to-patch contrast.
  const stain = 0.31 + old * 0.16;
  for (let i = 0; i < 260; i++) {
    const x = (r() - 0.5) * 0.16, y = -0.09 + r() * 0.21, k = r();
    blob(x, y, 0.006 + r() * 0.012, 0.006 + r() * 0.012, k < 0.5 ? rgba(255, 228, 220, stain) : k < 0.8 ? rgba(240, 232, 205, stain) : rgba(226, 214, 208, stain));
  }
  // (pores: close on the nose and the cheeks beside it, few on the brow)
  c.fillStyle = rgba(120, 80, 70, 0.145);
  for (let i = 0; i < 12000; i++) {
    const x = (r() - 0.5) * 0.15, y = -0.075 + r() * 0.2;
    if (r() > 0.3 + 0.7 * Math.exp(-(Math.pow(x / 0.036, 2) + Math.pow((y - 0.004) / 0.03, 2)))) continue;
    const [X, Y] = px(x, y); c.fillRect(X, Y, mm * (0.6 + r()), mm * (0.6 + r()));
  }
  // ---- zones: a face is not one colour. Red through the middle (cheeks, nose, ears), pale across the brow because
  // nothing is laid on it, greyer and darker round the jaw and under the eyes.
  const young = ss(40, 14, p.age);
  for (const sx of [1, -1]) {
    // cheeks: broad and soft, with a warmer heart; more on the young
    // (an old face has less blood in it, and it lies in broken patches: those are laid on further down)
    // (on the cheekbone, not down beside the mouth, and with no heart to it that the eye can find the edge of: a round red
    // patch low on the cheek is rouge)
    blob(sx * 0.05, 0.021, 0.038, 0.027, rgba(255, 202, 192, (0.36 + 0.08 * young) * (1 - 0.4 * old)));
    blob(sx * 0.049, 0.02, 0.024, 0.016, rgba(255, 196, 186, (0.13 + 0.07 * young) * (1 - 0.6 * old)));
    // on toward the ear
    blob(sx * 0.07, 0.03, 0.014, 0.022, rgba(255, 190, 178, 0.5));
    // the socket's own shade: in the corner by the nose, and a little under the brow. Not over the lid: a dark lid is a tired eye.
    blob(sx * (m.ex - 0.013), m.ey + 0.004, 0.009, 0.011, rgba(186, 164, 172, 0.6));
    blob(sx * (m.ex + 0.004), m.ey + 0.0125, 0.022, 0.009, rgba(185, 145, 137, 0.61));
    blob(sx * (m.ex - 0.002), m.ey + 0.004, 0.027, 0.015, rgba(156, 122, 111, 0.275));
    blob(sx * (m.ex + 0.014), m.ey + 0.0007, 0.009, 0.007, rgba(119, 83, 76, 0.45));
    // The clear strip at the lid edge picks up sky. A wider, softer return
    // on each side of the ridge lets the shape survive a small face map.
    blob(sx * 0.01, m.ey - 0.011, 0.011, 0.024, rgba(175, 134, 122, 0.28));
    // under the eye: the hollow that runs out from the inner corner
    blob(sx * (m.ex - 0.005), m.ey - 0.0115, 0.015, 0.0065, rgba(184, 156, 168, 0.27 + 0.11 * old));
    blob(sx * (m.ex + 0.006), m.ey - 0.014, 0.014, 0.006, rgba(206, 182, 186, 0.3 + 0.1 * old));
    // nostrils: a dark comma each side of a lit middle, and the crease round the wing
    // (wide, low and soft-edged: from the front a nostril is a slot under the wing, not a hole)
    blob(sx * 0.0082, 0.0032 - 0.004 * F.noseLen, 0.0056, 0.0029, rgba(99, 54, 48, 0.68));
    blob(sx * 0.0078, 0.003 - 0.004 * F.noseLen, 0.0043, 0.0018, rgba(54, 29, 28, 0.75));
    line(curve((t) => [sx * (0.0155 + 0.0028 * F.noseWidth + 0.0035 * Math.sin(t * Math.PI)), 0.0155 - 0.004 * F.noseLen - 0.013 * t], 8), rgba(150, 104, 96, 0.5), 2.2, 1.2);
    // the jaw: greyer and darker along its edge, from the ear to the chin
    for (let k = 0; k <= 6; k++) { const t = k / 6; blob(sx * (0.062 - 0.04 * t * t), -0.012 - 0.05 * t, 0.014, 0.012, rgba(206, 192, 186, 0.42)); }
  }
  // the nose: its tip and wings redder than its bridge
  blob(0, 0.012 - 0.004 * F.noseLen, 0.017, 0.012, rgba(255, 190, 178, 0.55));
  // under the jaw, where no light comes straight
  for (let k = -4; k <= 4; k++) blob(k * 0.013, -0.074, 0.02, 0.013, rgba(196, 176, 168, 0.45));
  blob(0, m.yM + 0.0125, 0.006, 0.006, rgba(190, 160, 155, 0.5));
  blob(0, m.yM - 0.017, 0.016, 0.005, rgba(180, 150, 145, 0.55));

  // lips: tone, the dark line where they meet, fine creases
  const lt = (1 + 0.28 * F.lips) * (1 - 0.3 * old), mw = m.mw;
  const up = (t: number): [number, number] => { const x = (t * 2 - 1) * mw, k = 1 - (x / mw) * (x / mw); return [x, m.yM + 0.0086 * lt * Math.pow(Math.max(0, k), 0.62) * (1 - 0.16 * Math.exp(-(x * x) / 0.000014))]; };
  const lo = (t: number): [number, number] => { const x = (t * 2 - 1) * mw, k = 1 - (x / mw) * (x / mw); return [x, m.yM - 0.0108 * lt * Math.pow(Math.max(0, k), 0.72)]; };
  // Two lips, not one bar of colour. The upper faces down and is the darker and browner; the lower takes the light and is
  // paler and rosier, darkest where it turns in to meet the upper and along its foot. Their edges are soft: a mouth with an
  // outline is a painted one.
  const seam = m.lipLine.map((q) => p3(q)).sort((a, b) => a[0] - b[0]), strong = (1 - 0.35 * old) * (1 - 0.14 * male);
  const fill = (edge: (t: number) => [number, number], col: string, blur: number) => {
    c.filter = `blur(${blur * mm}px)`; c.fillStyle = col;
    c.beginPath(); curve(edge, 22).forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); [...seam].reverse().forEach((q) => c.lineTo(q[0], q[1])); c.fill(); c.filter = 'none';
  };
  // (the head's own colour is already a lip's there, vertex by vertex: this lays the two tones over it and gives it its edge)
  fill(lo, rgba(250, 218, 214, strong), 2.4);
  fill(up, rgba(226, 182, 178, strong), 1.8);
  // the lower lip's roll: shade under the seam and along its foot, the middle left to the light
  line(seam.map((q) => [q[0], q[1] + 2.2 * mm] as [number, number]), rgba(176, 104, 102, 0.5 * strong), 4.5, 2.2);
  line(curve((t) => { const q = lo(0.14 + 0.72 * t); return [q[0], q[1] + 0.0012]; }, 14), rgba(206, 150, 146, 0.45 * strong), 2.6, 2);
  // the upper lip's bow: darker toward the seam, and under its two peaks
  line(seam.map((q) => [q[0], q[1] - 1.6 * mm] as [number, number]), rgba(170, 100, 98, 0.4 * strong), 3.2, 1.8);
  // where they meet: a soft shadow, and in it a thin dark line that is strongest in the middle and gives out before the corners
  line(seam, rgba(120, 56, 56, 0.5), 3.6, 1.6);
  const core = seam.filter((_q, i) => i > 0 && i < seam.length - 1);
  line(core, rgba(60, 22, 22, 0.62), 1.25, 0.6);
  // the corners go in: a dimple of shade at each, deepest at its heart, drawn on out and a little down
  for (const sx of [1, -1]) {
    blob(sx * (mw + 0.0008), m.yM - 0.0004, 0.0052, 0.004, rgba(168, 120, 114, 0.6));
    blob(sx * (mw - 0.0004), m.yM - 0.0002, 0.0026, 0.0019, rgba(70, 30, 30, 0.75));
    line(curve((t) => [sx * (mw + 0.0006 + 0.0034 * t), m.yM - 0.0006 + corners * t * t], 5), rgba(150, 104, 98, 0.36), 2.2, 1.4);
  }
  for (let i = 0; i < 46; i++) { const t = 0.08 + r() * 0.84, a = r() < 0.5 ? up(t) : lo(t), k = 0.25 + r() * 0.6; line([px(a[0], m.yM + (a[1] - m.yM) * 0.12), px(a[0] + (r() - 0.5) * 0.0012, m.yM + (a[1] - m.yM) * k)], rgba(150, 70, 70, 0.3), 1); }

  // brows: single hairs, thick and upright by the nose, thin and lying over toward the temple
  // Brows keep more pigment than a head of silver hair.
  const browTone = hair.col.map((h) => Math.min(119, 24 + 128 * Math.sqrt(h)));
  const dark = (k: number, a: number) => rgba(browTone[0] * k, browTone[1] * k * 0.86, browTone[2] * k * 0.77, a);
  const browY = (t: number) => m.yBrow + 0.0037 * Math.sin(Math.PI * Math.pow(t, 0.93)) + F.browTilt * 0.0028 * (t - 0.4) - 0.0022 * t * t;
  const heavy = 0.75 + 0.3 * F.brow + 0.3 * male - 0.2 * old;
  for (const sx of [1, -1]) {
    // a soft shade under the hairs and wider than they are: a brow has no edge
    line(Array.from({ length: 9 }, (_v, i) => px(sx * (0.012 + 0.04 * (i / 8)), browY(i / 8))), rgba(146, 117, 103, 0.24 * heavy), 13, 5.6);
    const n = Math.round(460 * heavy);
    for (let i = 0; i < n; i++) {
      // thick with hairs a third of the way along; few at the head by the nose and at the tail
      const t = Math.pow(r(), 0.9);
      if (r() > 0.3 + 0.7 * Math.sin(Math.PI * Math.pow(t, 0.6))) continue;
      const th = (0.0073 - 0.0044 * t) * (0.7 + 0.3 * heavy), x = 0.009 + 0.044 * t, y = browY(t) + (r() + r() - 1) * 0.5 * th;
      // by the nose they stand up; further along they lie over toward the temple, the upper ones down and the lower ones up
      const lie = (browY(t) - y) / th, ang = 1.35 - 1.6 * Math.min(1, t * 1.6) + lie * 0.9 + (r() - 0.5) * 0.6, len = 0.0026 + r() * 0.0038;
      line([px(sx * x, y), px(sx * (x + Math.cos(ang) * len), y + Math.sin(ang) * len * 0.8)], dark(0.7 + 0.7 * r(), (0.21 + 0.26 * r()) * (1 - 0.5 * old)), 0.65 + 0.58 * r());
    }
  }
  // lids: lash line above, a faint one below, the fold
  for (const sx of [1, -1]) {
    const upL = m.lidUp.map((q) => p3(q, sx)), loL = m.lidLow.map((q) => p3(q, sx));
    line(upL, rgba(39, 19, 15, 0.9), 3.7 + 1.4 * p.sex, 0.45);
    line(upL, rgba(93, 61, 51, 0.48), 6.1 + 1.6 * p.sex, 1.82);
    line(loL, rgba(104, 56, 40, 0.49), 2.95, 0.8);
    line(loL.slice(1, -1).map(([u, v]) => [u, v + mm * 5.5]), rgba(151, 96, 87, 0.28 + 0.17 * old), 2.53, 1.16);
    for (let i = 1; i < m.lidUp.length - 1; i++) for (let k = 0; k < 3; k++) { const q = m.lidUp[i], t = i / (m.lidUp.length - 1); line([px(sx * (q[0] + (k - 1) * 0.0008), q[1]), px(sx * (q[0] + (k - 1) * 0.0008 + (t - 0.4) * 0.002), q[1] + 0.0016 + r() * 0.0012)], rgba(24, 14, 12, 0.7), 1); }
    line(m.lidUp.slice(1, -1).map((q) => px(sx * q[0], q[1] + 0.0031 + 0.0015 * F.lidFold)),
      rgba(87, 53, 42, 0.33 + 0.23 * F.lidFold), 2.64, 0.78);
  }
  // beard shadow
  const stub = male * (p.age < 17 ? 0 : 0.75 + 0.25 * r());
  if (stub > 0.05) {
    // A shaven jaw is densest at the chin. The shadow climbs toward
    // the sideburns, leaving a bare curve under the lower lip.
    const fuzz = rng(seed * 29 + 31);
    c.fillStyle = rgba(64, 62, 63, (0.20 + old * 0.10) * stub);
    for (let i = 0; i < 16000; i++) {
      const x = (r() - 0.5) * 0.125, y = -0.082 + r() * 0.101, ax = Math.abs(x);
      const arch = y - m.yM + 0.005 * ss(0.006, mw, ax);
      const tache = ss(0.003, 0.009, arch) * ss(0.019, 0.011, arch) * ss(mw * 1.13, mw * 0.72, ax) * ss(0.001, 0.006, ax);
      const chin = m.yM - 0.021 + 0.006 * ss(0.011, 0, ax) + 0.039 * ss(0.022, 0.068, ax);
      const jaw = ss(chin + 0.01, chin - 0.009, y) * ss(-0.08, -0.06, y) * ss(0.063, 0.04, ax);
      if (fuzz() > Math.max(0.8 * tache, jaw)) continue;
      const [X, Y] = px(x, y);
      c.fillRect(X, Y, mm * (0.65 + fuzz() * 0.6), mm * (0.9 + fuzz() * 1.45));
    }
  }
  // the folds every face has, and what years add to them
  for (const sx of [1, -1]) {
    line(curve((t) => [sx * (0.0165 + 0.014 * t + 0.004 * Math.sin(t * 3)), 0.009 - 0.034 * t], 10), rgba(150, 105, 100, 0.12 + 0.36 * old), 2.2 + 2 * old, 2.1);
    if (old > 0.05) {
      for (let k = 0; k < 4; k++) line(curve((t) => [sx * (m.ex + 0.017 + 0.011 * t), m.ey + 0.001 + (k - 1.5) * 0.0045 * t - 0.002 * t * t], 5), rgba(130, 90, 86, 0.31 * old), 1.12, 0.83);
      line(curve((t) => [sx * (mw + 0.003 + 0.004 * t), m.yM - 0.004 - 0.018 * t], 6), rgba(140, 100, 96, 0.55 * old), 2, 1);
      line(curve((t) => [sx * (m.ex - 0.012 + 0.024 * t), m.ey - 0.0125 - 0.004 * Math.sin(t * Math.PI)], 8), rgba(156, 115, 111, 0.46 * old), 1.98, 1.2);
      line(curve((t) => [sx * (0.0045 + 0.0012 * Math.sin(t * 4 + sx)), m.yBrow - 0.002 + 0.013 * t], 5), rgba(150, 108, 100, 0.35 * old), 2.2, 1.4);
    }
  }
  if (old > 0.05) {
    // forehead lines: each in broken lengths that fade in and out, none ruled
    for (let k = 0; k < 4; k++) {
      const y0 = m.yBrow + 0.012 + k * 0.0075 + (r() - 0.5) * 0.002, ph = r() * 6, f = (t: number): [number, number] => [(t - 0.5) * 0.09, y0 + 0.0014 * Math.sin(t * 9 + ph) + 0.0006 * Math.sin(t * 31 + ph * 3) - 0.004 * (t - 0.5) * (t - 0.5) * 4];
      for (let n = 0; n < 5; n++) { const a = r() * 0.8, b = a + 0.15 + r() * 0.3; line(curve((t) => f(a + (Math.min(1, b) - a) * t), 8), rgba(150, 108, 100, (0.2 + 0.25 * r()) * old), 1.4 + 2 * r(), 1.2 + r()); }
    }
    for (let k = 0; k < 3; k++) line(curve((t) => [(t - 0.5) * 0.07, -0.085 - k * 0.012 + 0.002 * Math.sin(t * 5 + k)], 10), rgba(150, 110, 104, 0.5 * old), 2, 1);
    for (let i = 0; i < 26 * old; i++) blob((r() - 0.5) * 0.13, -0.05 + r() * 0.17, 0.0015 + r() * 0.003, 0.0015 + r() * 0.003, rgba(150, 110, 86, 0.6));
  }
  for (let i = 0; i < 2 + r() * 4; i++) blob((r() - 0.5) * 0.12, -0.06 + r() * 0.15, 0.0009, 0.0009, rgba(70, 40, 34, 0.9));

  // under the hair the scalp is in shadow, so no pale skin shows through at the edge
  // Thin with age, the scalp is skin with a grey cast and not a painted cap.
  const bald = hair.style === 'bald', thin = m.thin, hc = bald ? [150, 140, 140] : [hair.col[0] * 600 + 24, hair.col[1] * 600 + 20, hair.col[2] * 600 + 20];
  // (thin hair still colours the scalp it lies on: at 0.25 the gaps between an old man's locks were bare patches)
  const full = bald ? 0.13 : 1 - 0.42 * thin;
  // Column by column, each with its own edge: the hairline is a fringe of roots, some low, some high, never a ruled line.
  for (let X = 0; X < S; X += 2) {
    const th = thetaOfU((X + 1) / S), rag = r() * r();
    const hl = m.hairline(th) + 0.0012 * Math.sin(X * 0.031 / mm) + 0.0008 * Math.sin(X * 0.11 / mm + 1) - 0.007 * rag + 0.0007;
    let v = 0; for (let k = 0; k < 24; k++) { const mid = v + 1 / (2 << k); if (heightOfV(mid) < hl) v = mid; }
    const Y = (1 - v) * S, soft = (bald ? 74 + 12 * r() : 9 + 21 * r()) * mm, g = c.createLinearGradient(0, Y + 4 * mm, 0, Y - soft);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, rgba(hc[0] * 0.5 + 128, hc[1] * 0.5 + 118, hc[2] * 0.5 + 114, 0.7 * full)); g.addColorStop(1, rgba(hc[0], hc[1], hc[2], full));
    c.fillStyle = g; c.fillRect(X, 0, 2, Y + 4 * mm);
  }
  if (courier) {
    // Work in the sculpt's metres. The same painted creases ride the lids,
    // lips and brow from conversation distance down to the phone atlas.
    c.save();
    const grain = rng(71883);
    for (const sx of [1, -1]) {
      const lower = m.lidLow.slice(1, -1).map(q => p3(q, sx));
      const inner = sx * (m.ex - 0.011);
      const arch = (t: number): [number, number] => [sx * (0.012 + 0.044 * t), browY(t) - 0.0016 + 0.0015 * t * (1 - t) * sx];
      // Sparse hairs beyond the groom break the straight lower edge.
      for (let j = 0; j < 67; j++) {
        const t = grain(),
          [x, y] = arch(t),
          dy = 0.0044 * (grain() - 0.52) * (1 - t);
        line([px(x, y + dy), px(x + sx * (0.001 + 0.004 * t), y + dy + 0.004 * (0.82 - t))], rgba(43, 30, 24, 0.36), 1.03);
      }
      c.globalCompositeOperation = 'source-over';
      // Reflected sky below the wet rim and on the upper cheek. A narrow
      // dark return along its underside gives the lower lid thickness.
      line(
        lower.map(([x, y]) => [x, y + mm * 1.7]),
        rgba(255, 211, 177, 0.43),
        1.65
      );
      line(
        lower.map(([x, y], i) => [x, y + mm * (3.3 + 2 * Math.sin((i * Math.PI) / lower.length))]),
        rgba(104, 72, 55, 0.24),
        1.11
      );
      blob(sx * (m.ex + 0.004), m.ey - 0.012, 0.024, 0.01, rgba(245, 194, 166, 0.24));
      blob(inner, m.ey - 0.002, 0.007, 0.005, rgba(177, 85, 65, 0.22));
      blob(sx * 0.045, m.ey - 0.021, 0.017, 0.01, rgba(255, 212, 176, 0.21));
      // The reddish cheek falls into a cooler beard shadow in front of the ear.
      blob(sx * 0.056, -0.014, 0.016, 0.041, rgba(94, 98, 109, 0.14));
      blob(sx * 0.026, m.yM - 0.023, 0.026, 0.019, rgba(94, 92, 97, 0.15));
      c.globalCompositeOperation = 'multiply';
      blob(sx * 0.046, 0.003, 0.021, 0.024, rgba(162, 104, 65, 0.19));
      blob(sx * 0.022, -0.003, 0.005, 0.009, rgba(123, 66, 49, 0.13));
      line(
        curve(t => [sx * (0.003 + 0.009 * t), 0.0023 + 0.0018 * Math.sin(3.41 * t)]),
        rgba(47, 20, 17, 0.4),
        1.82,
        0.69
      );
      // A few isolated dark pores and healed sun spots across nose and cheek.
      for (let j = 0; j < 64; j++) {
        const u = grain(),
          v = grain(),
          [x, y] = px(sx * (0.016 + 0.05 * u), m.ey - 0.014 - 0.033 * v - 0.011 * u);
        c.fillStyle = rgba(96, 57, 37, 0.13 + 0.28 * grain());
        c.beginPath();
        c.arc(x, y, mm * (0.31 + 1.08 * grain()), 0, 7);
        c.fill();
      }
      // Shaved sideburns and the broken shadow over the upper lip.
      blob(sx * 0.012, m.yM + 0.013, 0.014, 0.006, rgba(102, 93, 86, 0.16));
      blob(sx * (mw - 0.001), m.yM - 0.001, 0.005, 0.004, rgba(82, 29, 25, 0.27));
    }
    c.globalCompositeOperation = 'source-over';
    blob(0.001, 0.007, 0.009, 0.007, rgba(255, 201, 165, 0.26));
    blob(0.001, m.yM - 0.006, 0.012, 0.0022, rgba(255, 177, 148, 0.32));
    c.restore();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true;
  return tex;
}
