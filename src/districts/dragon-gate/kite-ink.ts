// One painted sheet, two birds. The red carries plum flowers, the jade
// carries a moon and clouds. Design space uses 640 units per metre.
import * as THREE from 'three/webgpu';
import { Rng } from '../../core/rng';

const INK = '#192033', IVORY = '#fff4c7', GOLD = '#ffbf47';

function paint(c: CanvasRenderingContext2D, red: boolean): void {
  const r = new Rng(red ? 'winter plum' : 'moon over the well');
  const silk = red ? '#ef2534' : '#00c59c', dusk = red ? '#840a31' : '#005775';
  const petal = red ? '#ffe8c1' : '#86ffe0', accent = red ? '#24c7aa' : '#fa3850';
  const line = (path: string, colour: string, weight: number) => {
    c.lineWidth = weight; c.strokeStyle = colour; c.stroke(new Path2D(path));
  };
  const ink = (path: string, colour: string, edge = INK, width = 3) => {
    const shape = new Path2D(path);
    c.fillStyle = colour; c.fill(shape);
    if (width) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(shape); }
  };
  const spot = (x: number, y: number, a: number, b: number, colour: string) => {
    c.beginPath(); c.ellipse(x, y, a, b, 0, 0, Math.PI * 2); c.fillStyle = colour; c.fill();
  };
  const flower = (x: number, y: number, size: number) => {
    c.save(); c.translate(x, y); c.rotate(r.range(-.68, .62)); c.scale(size, size);
    for (let j = 0; j < 5; ++j) {
      ink('M0 8 Q-30 -4 -29 -27 C-29 -48 -7 -56 0 -45 C16 -58 30 -44 28 -24 Q28 -7 0 8', petal, dusk, 3);
      ink('M0 5 Q-20 -14 -15 -28 L-7 -16 L-4 -32 L2 -18 L8 -24 Q14 -8 0 5', silk, GOLD, 1);
      line('M-1 -8 Q-15 -22 -17 -38 M-1 -4 Q12 -15 15 -34 M-2 -19 L1 -39', '#75213976', 1.5);
      c.rotate(Math.PI * .4);
    }
    spot(0, 0, 15, 15, dusk);
    for (let j = 0; j < 9; j++) {
      c.rotate(Math.PI * 2 / 9);
      line('M0 0 L-2 21', GOLD, 2); spot(-2, 21, 3.6, 3.6, GOLD);
    }
    spot(0, 0, 6, 6, IVORY);
    c.restore();
  };
  c.lineJoin = c.lineCap = 'round';
  const wash = c.createLinearGradient(0, 64, 0, 750);
  wash.addColorStop(0, dusk); wash.addColorStop(.33, silk);
  wash.addColorStop(.68, dusk); wash.addColorStop(1, silk);
  c.fillStyle = wash; c.fillRect(0, 0, 1024, 1024);
  c.save(); c.translate(512, 0);
  for (const side of [-1, 1]) {
    c.save(); c.scale(side, 1);
    // Each feather has an unpainted vein. The quills get shorter
    // toward the wing tip and each outside edge has a second nib.
    ink('M53 310 Q257 265 478 231 L499 308 Q342 590 59 455 Z', INK, GOLD, 6);
    for (let i = 13; i >= 0; i--) {
      const s = i / 13;
      c.save(); c.translate(103 + 254 * s, 315 - 37 * s);
      c.rotate(-(.09 + s * s * 1.4));
      c.scale(.9 + .23 * s, .73 + .32 * Math.sin(s * Math.PI) - s * .09);
      ink('M-7 -9 Q30 68 13 119 Q3 140 -8 126 Q-29 69 -7 -9', i % 4 === 1 ? GOLD : IVORY, dusk, 4);
      ink('M-5 8 Q13 80 7 110 Q4 79 -5 65 L-10 79 Z', silk, INK, 1.6);
      line('M-8 25 L-13 43 M-6 35 L-13 54 M-4 46 L-13 70 M3 94 L-7 107', '#65143480', 2);
      spot(3, 137, 3.3, 5.5, GOLD);
      c.restore();
    }
    ink('M42 210 Q196 167 283 150 Q483 158 487 293 Q357 236 267 348 Q170 390 70 312 Z', silk, GOLD, 8);
    ink('M100 253 C240 331 283 115 451 231 Q480 254 478 278 C433 243 384 270 362 281 C262 376 183 350 100 279 Z', dusk, INK, 4);
    line('M111 289 C245 407 380 185 459 253', GOLD, 6);
    line('M108 300 C214 395 340 262 386 257', IVORY, 2);
    ink('M155 234 Q209 160 257 209 Q289 241 254 262 Q212 274 226 238 Q248 227 244 247 Q260 236 246 225 Q208 209 155 234', accent, GOLD);
    if (red) {
      line('M94 332 Q269 199 446 204 M250 249 Q317 233 354 291', INK, 8);
      flower(162, 284, .96); flower(294, 231, 1.24); flower(357, 276, .57);
      flower(391, 209, .39);
    } else {
      ink('M134 240 C208 227 219 144 323 176 C397 203 350 262 310 248 C271 230 304 192 327 224 C301 187 277 218 275 239 C266 288 202 292 134 240 Z', petal, INK, 5);
      line('M160 248 Q223 253 257 207 Q281 175 338 197', GOLD, 7);
      flower(166, 288, .7); flower(366, 224, .69);
    }
    for (let j = 0; j < 13; j++) spot(102 + 26 * j, 347 - 99 * (j / 12) ** 2, 4.7, 5, GOLD);
    c.restore();
  }
  ink('M-92 108 Q-76 54 0 58 Q76 54 92 108 L84 192 Q0 282 -84 192 Z', INK, GOLD, 6);
  for (const side of [-1, 1]) {
    c.save(); c.scale(side, 1);
    // The brow and fork are cut to a different point on each bird.
    ink('M-2 155 Q6 87 85 86 Q50 105 70 146 Q54 178 25 172 L0 203 Z', silk, GOLD, 4);
    line('M6 114 Q36 65 77 101 M6 99 Q41 60 71 88', GOLD, 2.6);
    spot(36, 132, 25, 28, IVORY); spot(33, 133, 19, 23, INK);
    spot(27, 124, 5, 6, IVORY); spot(46, 143, 2.7, 3, GOLD);
    line('M10 150 Q34 181 61 150 M12 158 Q36 188 58 158', IVORY, 2.3);
    ink('M65 183 Q40 189 27 225 Q46 211 65 213 Q73 191 65 183', accent, INK, 3);
    ink('M48 429 C147 497 258 621 362 696 L363 739 Q194 649 -2 540 L0 431', INK, GOLD, 7);
    ink('M38 481 C153 524 237 639 333 703 Q202 639 27 547', IVORY, dusk, 3);
    for (let i = 0; i < 7; i++) {
      c.save(); c.translate(56 + i * 36, 495 + 16 * i + 2.2 * i * i);
      c.scale(1, 1 - i * .063);
      ink('M-8 -6 Q38 50 36 100 Q27 56 13 51 L12 73 Q11 33 -8 -6', silk, GOLD, 2);
      c.restore();
    }
    line('M14 493 Q205 542 342 709', GOLD, 6);
    c.restore();
  }
  ink('M-16 157 Q0 141 16 157 L0 219 Z', GOLD, INK, 5);
  spot(0, 338, 92, 115, INK); spot(0, 341, 84, 105, GOLD);
  spot(0, 341, 77, 98, silk);
  if (red) flower(0, 337, 1.36);
  else {
    spot(0, 335, 64, 66, IVORY); spot(19, 318, 57, 58, dusk);
    ink('M-72 359 Q-19 368 6 348 Q51 319 80 362 Q43 350 25 373 Q-23 408 -72 359', accent, GOLD, 5);
    flower(24, 292, .46);
  }
  ink('M-84 410 Q0 476 84 410 L92 498 Q0 558 -92 498 Z', dusk, GOLD, 7);
  for (let x = -80; x <= 80; x += 27) {
    const y = 483 - x * x * .0045;
    spot(x, y, 10, 14, GOLD); spot(x, y, 6, 10, accent);
  }
  // A dark tide mark along each spar and overlapping strokes of a
  // broad brush on the lighter, otherwise almost uniform feathers.
  for (const side of [-1, 1]) {
    c.save(); c.scale(side, 1);
    const relief = c.createLinearGradient(0, 223, 0, 470);
    relief.addColorStop(0, '#37112e00'); relief.addColorStop(.26, '#37112e27');
    relief.addColorStop(.63, '#fff0b500'); relief.addColorStop(.87, '#3f13204c');
    c.fillStyle = relief; c.fillRect(83, 223, 400, 245);
    for (let i = 0; i < 22; i++) {
      const x = 95 + 14 * i, y = 420 - i * i * .18;
      c.save(); c.translate(x, y); c.rotate(-.2 - i / 27);
      line('M-5 -112 L-10 6', i % 2 ? '#fcd9a31b' : '#160b2f28', r.range(2, 7));
      c.restore();
    }
    c.restore();
  }
  c.restore();
  c.fillStyle = silk; c.fillRect(0, 760, 511, 105);
  line('M0 779 H506 M0 843 H506', IVORY, 10);
  for (let i = 1; i < 17; i++) {
    c.save(); c.translate(i * 30, 811);
    ink('M-12 0 L0 -19 L12 0 L0 19 Z', i % 2 ? GOLD : petal, dusk, 2); c.restore();
  }
  c.fillStyle = '#793922'; c.fillRect(0, 878, 500, 47);
  c.fillStyle = GOLD; c.fillRect(0, 934, 500, 63);
  c.font = 'bold 82px "Kaiti TC", "Songti SC", "Noto Serif CJK TC", serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const words = red ? ['長樂','春風','如意','歸家'] : ['平安','明月','順風','團圓'];
  words.forEach((pair, i) => {
    c.save(); c.translate(576 + 120 * i, 882);
    c.fillStyle = i % 2 ? silk : petal; c.fillRect(-54, -130, 108, 260);
    c.lineWidth = 6; c.strokeStyle = GOLD; c.strokeRect(-42, -107, 84, 214);
    c.fillStyle = i % 2 ? IVORY : INK;
    c.fillText(pair[0]!, 0, -45, 76); c.fillText(pair[1]!, 0, 43, 76);
    c.restore();
  });
  for (const colour of ['#41142f28', '#fff2af59']) {
    c.strokeStyle = colour; c.lineWidth = 1.3; c.beginPath();
    for (let i = 0; i < 2010; ++i) {
      const x = r.next() * 1024, y = r.next() * 1024;
      c.moveTo(x, y); c.lineTo(x + r.range(-4, 11), y + r.range(-3, 4));
    }
    c.stroke();
  }
}

export function kiteInk(phone: boolean): THREE.Texture {
  if (typeof document === 'undefined' || typeof Path2D === 'undefined') return new THREE.Texture();
  const sheet = document.createElement('canvas');
  const n = phone ? 512 : 1024;
  sheet.width = sheet.height = n;
  const c = sheet.getContext('2d');
  if (!c) return new THREE.Texture();
  c.scale(n / 1024, n / 2048);
  paint(c, true); c.translate(0, 1024); paint(c, false);
  const t = new THREE.CanvasTexture(sheet);
  t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = phone ? 2 : 4;
  t.name = 'Dragon Gate, plum and moon';
  return t;
}
