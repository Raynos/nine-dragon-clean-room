// Two workshop stencils. All colours here are ink over transparent fabric.
// Bearings and words stay on the shop signs. The silk can be viewed from
// either side and alternate lengths can be turned end for end.
import * as THREE from 'three/webgpu';
import { rng } from '../look/rng';

type Paper = CanvasRenderingContext2D;
const gold = '#efb448', rice = '#fff1c7', sumi = '#172527', rust = '#b33315', red = '#f06422';
const tau = Math.PI * 2;

function shape(c: Paper, d: string, fill: string, edge = '', width = 2) {
  const p = new Path2D(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(p); }
}
function round(c: Paper, x: number, y: number, r: number, fill: string, edge = '', width = 2) {
  c.beginPath(); c.arc(x, y, r, 0, tau);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(); }
}

// From above, the eye just breaks the outside of the cheek. The long
// fork in the tail is mostly cloth, leaving a cutout against the sun.
function carp(c: Paper, x: number, y: number, size: number, angle: number, white: boolean) {
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(size, size);
  const flank = white ? rice : red, back = white ? '#dca456' : rust;
  shape(c, 'M-115 16 C-164 16 -165 -93 -292 -57 Q-257 -55 -239 -23 Q-218 21 -164 25 C-251 18 -211 100 -276 124 Q-180 129 -158 67 Q-149 45 -105 34Z', back, gold, 4);
  shape(c, 'M-121 29 Q-182 28 -227 89 M-142 32 C-198 48 -171 93 -239 112 M-133 23 C-175 19 -205 -49 -252 -47 M-137 26 C-209 19 -207 -24 -236 -30', '', rice, 3);
  for (const side of [-1, 1]) {
    c.save(); c.scale(1, side);
    shape(c, 'M34 38 C32 68 3 102 -45 98 Q-33 84 -41 64 L-16 40Z', flank, gold, 3);
    shape(c, 'M25 46 L-24 89 M9 51 L-29 78 M-7 51 L-35 70', '', rust, 2);
    c.restore();
  }
  const body = 'M125 0 Q116 27 74 47 Q26 78 -61 40 Q-87 27 -131 38 L-141 16 Q-99 13 -64 -23 Q4 -82 82 -44 Q119 -24 125 0Z';
  shape(c, body, flank, gold, 4);
  c.save(); c.clip(new Path2D(body));
  shape(c, 'M-135 34 C-80 -39 24 -25 109 25 L140 -75 -140 -80Z', back);
  shape(c, 'M-79 26 Q-26 47 6 29 Q46 17 43 61 L-68 66Z', white ? rust : rice);
  for (let j = -2; j <= 2; j++) for (let i = 0; i < 6; i++) {
    const mx = 38 - 24 * i - (j % 2 ? 12 : 0), my = 20 * j + 9 * i / 5;
    c.strokeStyle = white ? '#63291db8' : '#ffe7a4d9'; c.lineWidth = 2.5;
    c.beginPath(); c.arc(mx, my, 14, 2.12, 4.17); c.stroke();
  }
  shape(c, 'M-113 25 Q-42 -12 49 -7 Q4 9 -113 25Z', '#67371ed4', gold, 2);
  shape(c, 'M57 -54 Q24 -10 80 24 Q33 4 44 -58Z', sumi);
  round(c, 87, -6, 23, white ? red : rice);
  c.restore();
  for (const side of [-1, 1]) {
    round(c, 98, side * 28, 12, gold, sumi, 3);
    round(c, 100, side * 28, 8, sumi);
    round(c, 103, side * 28 - 2, 3, rice);
    c.save(); c.scale(1, side);
    shape(c, 'M117 8 Q161 8 148 44 Q146 51 135 42', '', rice, 3);
    c.restore();
  }
  c.restore();
}

function clouds(c: Paper) {
  // The weave is busier at the outside. Leave a quiet area between marks.
  for (let k = 0; k < 4; k++) {
    c.save(); c.translate(k & 1 ? 1024 : 0, k & 2 ? 512 : 0);
    c.scale(k & 1 ? -1 : 1, k & 2 ? -1 : 1);
    shape(c, 'M23 74 L166 74 Q208 44 227 76 Q274 51 292 85 Q370 87 386 124 L159 124 Q121 137 116 110 L23 110Z', '#301c2073', '#e9b557bf', 3);
    shape(c, 'M59 132 L231 132 Q193 157 184 154 Q161 179 139 160 Q126 193 71 183 L53 205Z', '#e4c07982');
    shape(c, 'M74 95 H200 Q255 113 270 82 M232 110 L314 110 M73 151 L147 151', '', gold, 3);
    c.restore();
  }
}

function tide(c: Paper) {
  // Small crests under the fish. Only the outlines catch the dyed thread.
  for (let j = 0; j < 5; j++) for (let i = 0; i < 11; i++) {
    const x = i * 96 + (j % 2) * 48, y = 385 + j * 20 + 31 * Math.sin(x * .011);
    for (let r = 24; r <= 48; r += 8) {
      c.beginPath(); c.arc(x, y, r, -2.59, -.55);
      c.lineWidth = 2.3; c.strokeStyle = '#ffd38388'; c.stroke();
    }
  }
  round(c, 519, 246, 164, '#25172952', '#ffc867bd', 2);
  round(c, 519, 246, 153, '', gold, 6);
  round(c, 519, 246, 137, '#de9b3d50', '#edc475b0');
  for (const [x, y, size] of [[601, 149, 11], [627, 107, 18], [589, 89, 5], [416, 332, 14], [384, 358, 9], [441, 361, 6]]) {
    round(c, x, y, size, '', rice, 3);
    round(c, x + size * .36, y - size * .43, size * .17, rice);
  }
  carp(c, 425, 214, 1.05, -.31, true);
  carp(c, 625, 280, .98, Math.PI - .33, false);
}

function lotus(c: Paper, x: number, y: number, size: number) {
  c.save(); c.translate(x, y); c.scale(size, size);
  round(c, 0, 0, 147, '#281d3170', gold, 6);
  round(c, 0, 0, 132, '', gold, 2);
  for (let i = 0; i < 12; i++) {
    c.rotate(tau / 12);
    shape(c, 'M0 -32 Q-12 -78 0 -126 Q51 -91 0 -32Z', '#e3a04ca8', gold, 2);
    shape(c, 'M9 -43 Q59 -60 37 -115 Q34 -70 9 -43Z', rice);
    round(c, 18, -110, 4, rice);
    round(c, 40, -150, 4, gold);
  }
  round(c, 0, 0, 43, rust, gold, 5);
  for (let k = 0; k < 8; k++) {
    c.rotate(tau / 8); round(c, 0, -26, 7, rice);
  }
  round(c, 0, 0, 10, gold);
  c.restore();
}

function selvedge(c: Paper) {
  c.fillStyle = '#2b191ca6';
  for (const d of [0, 1]) {
    c.save();
    if (d) { c.translate(1024, 512); c.rotate(Math.PI); }
    c.fillRect(0, 0, 1024, 52); c.fillRect(0, 52, 52, 408);
    for (const [x, w] of [[6, 3], [15, 2], [45, 4], [56, 2]]) {
      c.strokeStyle = gold; c.lineWidth = w;
      c.strokeRect(x, x, 1024 - 2 * x, 512 - 2 * x);
    }
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < (j ? 12 : 28); i++) {
        c.save(); c.translate(64 + i * 32, 20);
        shape(c, 'M0 19 V0 H25 V13 H9 V6 H17 M25 19 H32', '', gold, 3);
        c.restore();
      }
      c.translate(0, 512); c.rotate(-Math.PI / 2);
    }
    c.restore();
  }
}

export function silkPrint(phone: boolean) {
  const sheet = document.createElement('canvas'), size = phone ? 512 : 1024;
  sheet.width = sheet.height = size;
  const c = sheet.getContext('2d')!, random = rng(2407);
  c.scale(size / 1024, size / 1024);
  c.lineJoin = 'round'; c.lineCap = 'round';
  for (let panel = 0; panel < 2; panel++) {
    c.save(); c.translate(0, 512 * panel);
    c.beginPath(); c.rect(0, 0, 1024, 512); c.clip();
    clouds(c);
    if (panel) {
      lotus(c, 512, 256, 1.13);
      for (const x of [194, 830]) lotus(c, x, 256, .54);
    } else tide(c);
    selvedge(c);
    // Two pieces lap on the bias. A pale line of stitches sits in the fold.
    for (const x of [280, 728]) {
      c.fillStyle = '#23121642'; c.fillRect(x, 0, 7, 512);
      c.fillStyle = '#ffe49c75';
      for (let j = 0; j < 512; j += 9) c.fillRect(x + 6, j, 2, 6);
    }
    c.restore();
  }
  for (let i = 0; i < 1024; i += 3) {
    c.fillStyle = random.chance(.48) ? '#f8e1970e' : '#18100d18';
    c.fillRect(i, 0, 1, 1024); c.fillRect(0, i, 1024, 1);
  }
  for (let i = 0; i < 3000; i++) {
    c.fillStyle = random.chance(.43) ? '#ffe6c512' : '#1d100d2a';
    c.fillRect(random.int(0, 1023), random.int(0, 1023), random.int(1, 9), 1);
  }
  const map = new THREE.CanvasTexture(sheet);
  map.name = 'Goldfish Landing • carp and lotus silk screens';
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = phone ? 2 : 4;
  return map;
}
