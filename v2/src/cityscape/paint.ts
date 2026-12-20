// One repeat is twenty-five metres. Each family has its own cage, glass,
// blinds, shade, and air conditioner. Work at four centimetres to a pixel
// on the phone. Mips keep the smallest rows of windows from flickering.
import * as THREE from 'three/webgpu';
import { rng, type Rng } from '../look/rng';

type C = CanvasRenderingContext2D;
function brush(c: C) {
  return (colour: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = colour;
    c.fillRect(x, y, w, h);
  };
}

// 128 × 128 drawing units to one bay. Warm rooms have curtains, dark ones
// catch the next row of lights behind the security grilles.
function home(c: C, r: Rng, paint: string, wide: boolean): void {
  const b = brush(c), split = r.chance(0.45), on = r.chance(0.31);
  b(paint, 0, 0, 128, 128);
  b('#201f2440', 0, 0, 128, 21);
  b('#13161845', 0, 0, 128, 6);
  b('#f8ecdb65', 2, 2, 2, 124);
  b('#27211d38', 0, 0, 2, 128);
  const left = wide ? 9 : 17, top = r.chance(0.7) ? 24 : 34;
  const width = 128 - 2 * left, height = 92 - top;
  b('#231f2166', left + 2, top - 5, width + 7, height + 13);
  b('#c6c0a9', left - 3, top - 3, width + 6, height + 7);
  b('#1e272b', left, top, width, height);
  const panels = wide ? 4 : 3, dx = (width - 5) / panels;
  const warm = r.pick(['#ffdb92', '#ffbc67', '#ffeab0', '#b4f6e9']);
  const glass = r.pick(['#334a50', '#26343c', '#466568', '#3c4851', '#617275']);
  const curtain = r.pick(['#a6563c', '#c98959', '#c9cfc2', '#597274', '#b7b793']);
  for (let i = 0; i < panels; i++) {
    const x = left + 3 + dx * i;
    b(on ? warm : glass, x, top + 3, dx - 2, height - 6);
    b('#1326336a', x, top + height * 0.56, dx - 2, height * 0.44 - 3);
    b('#72afc550', x, top + 8, dx - 2, 3);
    b('#f1efe880', x, top + 3, 1.8, height - 6);
    if (r.chance(0.29)) b('#121818cc', x + 2, top + 3, dx - 4, height - 6);
    if (i === 0 || i === panels - 1) {
      const hem = r.int(5, 22), l = i ? x + dx - 2 - hem : x;
      b(curtain, l, top + 4, hem, height - 8);
      for (let a = l; a < l + hem; a += 4) b('#171c2438', a, top + 4, 2, height - 8);
    }
    if (r.chance(0.38)) {
      const low = top + r.int(8, 52);
      for (let y = top + 5; y < low; y += 4) b('#424440be', x, y, dx - 2, 2.5);
    }
    if (r.chance(0.46)) {
      b('#1c252a', x + 5, top + height - 14, 7, 11);
      b('#314030', x + 4, top + height - 19, 9, 6);
    }
  }
  if (split) b('#282e2c', left, top + height * 0.35, width, 3);
  if (r.chance(0.55)) {
    for (let a = left + 3; a < left + width; a += 7) b('#172124e6', a, top, 1.7, height);
    b('#242a2b', left, top + height * 0.72, width, 2);
  }
  b('#282d2e', left - 3, 93, width + 6, 4);
  b('#e7e3d1', left - 3, 92, width + 6, 2);
  b('#3e342d49', left + 1, 97, width + 5, 8);
  for (let i = 0; i < 5; i++) b('#442c2625', r.int(left, left + width), 97, r.int(1, 6), r.int(6, 29));
  if (r.chance(0.48)) {
    const x = r.chance(0.6) ? 77 : 10;
    b('#1f20209a', x + 5, 103, 42, 24);
    b('#c0bcae', x, 98, 42, 23);
    b('#262a2b', x + 1, 119, 40, 2);
    b('#f6f3e3', x, 98, 42, 2);
    c.fillStyle = '#3d4949';
    c.beginPath(); c.arc(x + 14, 109, 8.5, 0, 2 * Math.PI); c.fill();
    for (let i = 0; i < 6; i++) b('#b5b6aa', x + 5, 102 + i * 3, 18, 1);
    for (let i = 0; i < 5; i++) b('#656969', x + 26 + i * 2.6, 102, 1.5, 14);
  }
  if (r.chance(0.25)) {
    const stripe = r.pick(['#8b3931', '#487775', '#b97638', '#4f6563']);
    b('#15181a66', 9, 24, 115, 12);
    b(stripe, 6, 15, 116, 12);
    for (let i = 0; i < 116; i += 12) b('#f7e9c1ae', 6 + i, 15, 6, 12);
    b('#25283388', 6, 24, 116, 3);
  }
  b('#474440', 0, 125, 128, 3);
  b('#fde2bf', 0, 124, 128, 1);
  b('#202527', 120, 0, 5, 128);
  b('#867268', 119, 0, 3, 128);
  for (const y of [7, 104]) b('#3f4141', 117, y, 8, 3);
}

function deck(c: C, r: Rng): void {
  const b = brush(c);
  b(r.pick(['#989488', '#a8a598', '#949995', '#8a8881']), 0, 0, 128, 128);
  for (let a = 0; a < 128; a += 32) {
    b('#39424955', a, 0, 2, 128);
    b('#e6eae050', a + 2, 0, 2, 128);
    for (const y of [9, 118]) b('#262f3350', a + 10, y, 3, 3);
  }
  b('#4e4a45', 0, 0, 128, 5);
  b('#e0dcd4', 0, 5, 128, 1);
  b('#312b275a', 0, 6, 128, 5);
  for (const y of [24, 33, 50]) {
    const w = y === 50 ? 12 : 6;
    b('#181a2375', 0, y + 6, 128, w);
    b(y === 50 ? '#92503a' : '#485558', 0, y, 128, w);
    b('#edede97f', 0, y + 1, 128, 2);
    b('#211e2077', 0, y + w - 2, 128, 2);
    for (const a of [16, 97]) b('#343939', a, y - 1, 4, w + 2);
  }
  if (r.chance(0.46)) {
    b('#3e4243', 24, 77, 78, 36);
    for (let i = 0; i < 6; i++) b('#737675', 26, 80 + i * 5, 74, 2);
  }
}

export function paint(decks: boolean, phone: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = decks && phone ? 512 : 1024;
  const ctx = c.getContext('2d')!, b = brush(ctx), r = rng(decks ? 9475 : 92);
  ctx.scale(c.width / 1024, c.width / 1024);
  for (let x = 0; x < 8; x++) {
    const plaster = r.pick(['#adab9d', '#baa98d', '#8d9d98', '#aab6ac', '#b3a390']);
    for (let y = 0; y < 8; y++) {
      ctx.save();
      ctx.translate(x * 128, y * 128);
      if (decks) deck(ctx, r); else home(ctx, r, plaster, x % 3 === 0);
      ctx.restore();
    }
  }
  // Old rain streaks and chipped paint, across and below the glazing.
  for (let i = 0; i < 1500; i++) {
    const x = r.int(0, 1023), y = r.int(-18, 1024);
    b(r.chance(0.65) ? '#23170e14' : '#fff8c709', x, y, r.int(1, 5), r.int(3, 78));
  }
  for (let i = 0; i < 9000; i++) b(r.chance(0.5) ? '#20171028' : '#fffae129',
    r.int(0, 1024), r.int(0, 1024), r.int(1, 3), r.int(1, 4));
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = phone ? 1 : 4;
  map.name = decks ? 'Service deck and conduits' : 'Occupied flats';
  return map;
}
