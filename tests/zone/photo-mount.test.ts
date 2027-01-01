import { expect, it } from 'vitest';
import { Group } from 'three/webgpu';
import { border, silver, paper, clip, Mount, location, bounce } from '../../src/zone/neighbourhood/dragon-gate/mount';

it.each([[1440,900],[603,1311],[1679,711],[420,420]])('keeps the whole %d by %d photograph and a white edge', (w,h) => {
  const box = border(w,h);
  expect(box.innerW/box.innerH).toBeCloseTo(w/h,2);
  expect(box.innerW + 2*box.x).toBeLessThanOrEqual(box.width+1);
  expect(box.innerH + 2*box.y).toBeLessThan(box.height);
  expect(box.x).toBeGreaterThan(12);
  const sheet = paper(box), p = sheet.getAttribute('position');
  sheet.computeBoundingBox();
  expect(sheet.boundingBox!.min.y).toBeGreaterThan(-.34);
  expect(sheet.boundingBox!.min.z).toBeGreaterThan(-.002);
  expect(sheet.boundingBox!.max.x).toBeLessThan(.19);
  expect(sheet.boundingBox!.min.x).toBeLessThan(-.06);
  const uv = sheet.getAttribute('uv');
  expect(uv.count).toBe(p.count);
  expect(sheet.index!.count).toBeLessThan(2800);
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > -.0001) expect(Math.abs(p.getZ(i))).toBeLessThan(.001);
    expect(uv.getX(i)).toBeGreaterThanOrEqual(0);
    expect(uv.getX(i)).toBeLessThanOrEqual(1);
  }
  sheet.dispose();
});

it('the two jaws straddle the paper and the bolt reaches the middle steel upright', () => {
  const geometry = clip();
  geometry.computeBoundingBox();
  const b = geometry.boundingBox!;
  expect(location.x + b.min.z).toBeLessThan(-13.318);
  expect(location.x + b.min.z).toBeGreaterThan(-13.39);
  expect(b.max.z).toBeGreaterThan(.004);
  expect(b.min.y).toBeLessThan(-.006);
  expect(b.max.y).toBeGreaterThan(.01);
  expect(geometry.index!.count).toBeLessThan(5100);
  geometry.dispose();
});

it('developer reveals the city and fogs it black when left in the tray too long', () => {
  const print = (k: number) => {
    const pixels = new Uint8ClampedArray([33,33,33,255,210,210,210,255]);
    silver(pixels,k);
    return pixels;
  };
  const blank = print(.01), clear = print(.69), fogged = print(1);
  expect(blank[0]).toBeGreaterThan(215);
  expect(clear[4]-clear[0]).toBeGreaterThan(121);
  expect(fogged[4]).toBeLessThan(100);
  expect(clear[3]).toBe(255);
});

it('keeps the bright red sparks legible against a dark sky on both kinds of print', () => {
  const pixels = new Uint8ClampedArray([51,53,58,255,218,71,88,255,97,223,196,255]);
  silver(pixels,.68);
  expect(pixels[4]-pixels[0]).toBeGreaterThan(81);
  expect(pixels[5]).toBeLessThan(pixels[4]*.65);
  expect(pixels[9]-pixels[1]).toBeGreaterThan(81);
  expect(pixels[8]).toBeLessThan(pixels[9]*.65);
});

it('separates a window from a black roof and lets the hot core show through the dye', () => {
  const strip = new Uint8ClampedArray([
    19,19,19,255, 117,117,117,255, 179,179,179,255,
    218,71,88,255, 255,157,155,255, 157,253,242,255,
  ]);
  silver(strip,.67);
  expect(strip[0]).toBeLessThan(72);
  expect(strip[4]).toBeGreaterThan(185);
  expect(strip[8]).toBeGreaterThan(strip[4]+14);
  expect(strip[12]).toBeGreaterThan(211);
  expect(strip[13]).toBeLessThan(140);
  expect(strip[17]).toBeGreaterThan(179);
  expect(strip[20]).toBeGreaterThan(174);
  expect(strip.filter((_,i) => i%4 === 3).every(a => a === 255)).toBe(true);
});

it('the warm bulb shines through both sides of the print around the centre post', () => {
  const top = bounce(.117,.018), bottom = bounce(.117,.24), post = bounce(.001,.018);
  expect(top).toBeGreaterThan(bottom);
  expect(top).toBeGreaterThan(post);
  expect(post).toBeGreaterThan(top*.48);
  expect(bounce(-.117,.018)).toBeCloseTo(top,3);
  expect(top).toBeLessThan(4);
});

it('submits both materials without covering a pixel or revealing a photograph until the handover', () => {
  const scene = new Group(), canvas = {width:640,height:360} as HTMLCanvasElement;
  const print = new Mount(canvas,border(1440,900));
  const parts = [...print.root.children];
  print.proof(scene);
  expect(scene.getObjectByName(print.root.name)).toBeUndefined();
  expect(scene.children[0].children).toEqual(parts);
  expect(scene.children[0].scale.lengthSq()).toBe(0);
  expect(parts.every(p => !p.frustumCulled)).toBe(true);
  print.unpack();
  expect(scene.children).toHaveLength(0);
  expect(print.root.children).toEqual(parts);
  print.proof(scene);
  print.stop();
  expect(scene.children).toHaveLength(0);
});

it('hangs from the same anchor, damps the swing and releases the picture on departure', () => {
  const canvas = {width:640,height:360} as HTMLCanvasElement;
  const mount = new Mount(canvas,border(1440,900)), scene = new Group();
  scene.add(mount.root);
  const top = mount.root.position.clone();
  mount.step(.1);
  for (let i = 0; i < 180; i++) mount.step(1/60);
  expect(mount.root.position.distanceTo(top)).toBeLessThan(1e-7);
  expect(mount.root.children).toHaveLength(2);
  mount.stop();
  expect(scene.children).toHaveLength(0);
  expect(canvas.width).toBe(1);
});
