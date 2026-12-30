// One side of a fish, a sleeve for the fins and a row of narrow bindings.
// Coordinates refer to a 1024 × 512 sheet. The seam is at the belly.
import * as THREE from 'three/webgpu';
import { Rng } from '../../core/rng';

export const SWATCH = { soot: 892, cane: 914, ochre: 936, silk: 958, red: 980, jade: 1002 };
const SOOT = '#27151c', CANE = '#723120', GOLD = '#ffbc51', SILK = '#fff3bd', RED = '#e11c13', JADE = '#11955d';

function hand(g: CanvasRenderingContext2D) {
  const r = new Rng('pattern of the third gate');
  const ink = (d: string, colour: string, edge?: string, weight = 2) => {
    const path = new Path2D(d);
    g.fillStyle = colour; g.fill(path);
    if (edge) { g.lineWidth = weight; g.strokeStyle = edge; g.stroke(path); }
  };
  const line = (d: string, colour: string, weight: number) => {
    g.lineWidth = weight; g.strokeStyle = colour; g.stroke(new Path2D(d));
  };
  const ring = (x: number, y: number, a: number, b: number, c: string) => {
    g.beginPath(); g.ellipse(x, y, a, b, 0, 0, Math.PI * 2); g.fillStyle = c; g.fill();
  };
  g.fillStyle = '#ffe19a'; g.fillRect(0, 0, 1024, 512);
  // The scales are red ink on the rice paper. Each point curls under
  // its neighbour. At the wrist of the tail the pattern gets finer.
  g.save(); g.beginPath(); g.rect(0, 0, 1024, 373); g.clip();
  let at = 224;
  for (let col = 0; at < 1024; col++) {
    const width = 91 - 42 * (at / 1024);
    for (let row = -1; row < 8; row++) {
      const y = row * 55 + col % 2 * 27.5;
      g.save();
      g.translate(at + r.range(-2, 2), y + r.range(-1.6, 1.6));
      g.scale(width / 77, r.range(.91, 1.04));
      g.rotate(r.range(-.045, .045));
      ink('M1 -26 Q24 -30 38 -20 Q56 -7 75 -1 Q43 6 29 22 Q15 28 3 24 C30 19 38 -9 1 -26', r.pick(['#b80d16', RED, '#cb2012', '#dd2819']));
      line('M8 -19 Q49 -1 11 18', '#e97117', 3.5);
      line('M48 -5 Q59 0 64 0', '#ffbc32', 1.8);
      ring(24, -1, 3, 4, '#ff9e31');
      g.restore();
    }
    at += width;
  }
  // A pair of vermilion cheeks, a dark-green eye and a gold eyebrow.
  ink('M-2 -8 L220 -8 C167 42 284 74 335 113 C404 167 399 278 298 314 C191 352 172 369 173 390 L-2 390 Z', RED, CANE, 3.1);
  ink('M-1 107 Q160 148 274 44 Q225 111 141 139 Q51 159 -1 157', '#ff962b');
  ink('M-2 209 Q112 280 320 292 Q170 348 -2 334', '#a81018');
  ink('M-2 216 C57 244 106 265 181 267 Q65 266 -2 232 Z', SOOT);
  ink('M4 206 Q59 218 106 248 L65 239 L54 225 L30 224 L14 213 Z', SILK);
  ink('M20 237 L43 237 L65 253 L94 250 L122 268 L168 267 Q71 298 20 237', JADE, GOLD, 3);
  ink('M50 48 C107 -22 264 49 355 19 C328 50 296 65 267 55 C224 46 197 69 183 85 Q153 105 50 48', JADE, GOLD, 4);
  ink('M86 39 Q122 3 145 28 Q180 58 199 39 Q180 79 135 50 Q123 37 86 39', RED, SILK, 2);
  line('M324 136 Q434 225 303 285 M307 288 Q422 235 369 183', '#ff751d', 3);
  ink('M104 190 Q155 77 255 114 Q295 127 343 179 C261 267 153 269 104 190', JADE, SILK, 6);
  ring(221, 184, 66, 54, '#086343');
  ring(221, 184, 41, 37, '#ffb831');
  ring(219, 183, 34, 31, SOOT);
  ring(206, 171, 10, 8.6, SILK);
  ring(233, 194, 4.7, 4, GOLD);
  line('M116 183 C163 97 248 89 323 167', '#20b575', 6);
  ink('M67 133 C101 112 130 119 134 134 Q141 151 113 153 Q102 151 110 139 Q109 146 119 140 Q124 134 112 132 Q97 130 67 133', SILK, GOLD);
  // Translucent bands covering laps in the paper. A distinct repair on
  // the aft bulb and small ties where the longitudinal splines meet ribs.
  for (const x of [331, 724, 943]) {
    g.fillStyle = '#ffc464'; g.fillRect(x - 8, 0, 26, 376);
    g.fillStyle = SILK; g.fillRect(x - 2, 0, 13, 376);
  }
  ink('M625 260 L664 254 L659 273 L670 297 L636 305 Z', 'rgba(255,222,163,.47)', 'rgba(102,33,31,.59)', 1);
  for (const y of [2, 55, 119, 186, 258, 314, 367]) {
    const d = 'M0 '+y+' Q245 '+(y + r.range(-7, 7))+' 460 '+y+' T1024 '+y;
    line(d, '#52241b47', 5); line(d, '#52241b90', 1.65);
  }
  for (const x of [24, 96, 315, 346, 496, 607, 714, 744, 856, 936, 987]) {
    g.fillStyle = '#50261d57'; g.fillRect(x - 3, 0, 7, 374);
    g.fillStyle = '#3a1c1d94'; g.fillRect(x - 1, 0, 2, 374);
    for (const y of [55, 119, 186, 258, 314]) line('M'+(x - 6)+' '+(y - 6)+' l11 10 m-1 -9 l-8 7', CANE, 1.8);
  }
  g.restore();
  // Reuse the silk border on every lobe. The flame has a separate tip so
  // that it can narrow gracefully with the cloth itself.
  g.fillStyle = RED; g.fillRect(0, 376, 1024, 136);
  ink('M2 441 C127 362 270 410 324 451 Q289 395 241 392 Q405 396 444 451 C513 487 688 469 857 448 C671 531 524 482 413 489 C224 500 112 485 2 441', JADE, SILK, 6);
  ink('M124 430 Q215 380 297 471 Q224 436 190 452 Q158 460 124 430', '#fa4815', SILK, 4);
  line('M0 389 Q423 421 860 392 M0 505 Q441 483 865 508', GOLD, 4);
  line('M0 441 Q423 449 860 444', '#6b2e22a0', 2);
  // Short fibres and dry-brush flecks break up the transmitted highlights.
  for (let n = 0; n < 4400; n++) {
    g.fillStyle = n % 3 ? '#8836282b' : '#fffbae66';
    g.fillRect(r.next() * 1024, r.next() * 512, r.range(1, 5.5), r.range(.55, 1.8));
  }
  Object.values(SWATCH).forEach((x, i) => {
    g.fillStyle = [SOOT, CANE, GOLD, SILK, RED, JADE][i]!;
    g.fillRect(x - 11, 378, 22, 134);
  });
}

export function paintedCarp(phone: boolean): THREE.Texture {
  // World surveys construct the same geometry with only a partial DOM.
  if (typeof document === 'undefined' || typeof Path2D === 'undefined') return new THREE.Texture();
  const sheet = document.createElement('canvas'), k = phone ? .5 : 1;
  sheet.width = 1024 * k; sheet.height = 512 * k;
  const g = sheet.getContext('2d');
  if (!g) return new THREE.Texture();
  g.scale(k, k);
  hand(g);
  const t = new THREE.CanvasTexture(sheet);
  t.name = 'Dragon Gate • red ink on paper';
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = phone ? 2 : 4;
  return t;
}
