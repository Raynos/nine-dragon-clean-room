// The air check itself: it must fail what floats, however it is dressed up, and pass what honestly stands.
import { expect, it } from 'vitest';
import { inflateSync } from 'node:zlib';
import { picture } from '../../tools/air/picture.ts';
import { check, type Finding, type Report } from '../../tools/air/stand.ts';
import type { Made } from '../../tools/air/shapes.ts';
import { balcony, BROKEN, HONEST, Site, SPOTS } from './cases';
import { honestCity } from './city';
import { FLOOR, rejectedDrawn, rejectedSolid } from './rejected';

const said = (r: Report): string => r.findings.slice(0, 5).map((f) => `${f.why} at ${f.at.map((v) => v.toFixed(1)).join(', ')}: ${f.say}`).join('\n') || 'nothing';
const across = (f: Finding): number => Math.max(f.box[3] - f.box[0], f.box[5] - f.box[2]);

// ---- the city that was rejected
it('fails the rejected city by what was solid in it: whole streets far from anything that stands', () => {
  const r = check(rejectedSolid(), { floor: FLOOR });
  expect(r.ok).toBe(false);
  const webs = r.findings.filter((f) => f.why === 'too thin for its span' && across(f) > 60);
  expect(webs.length, said(r)).toBeGreaterThan(0);
  expect(r.findings.filter((f) => f.why === 'floats' && f.size > 15).length, said(r)).toBeGreaterThan(5);
});
it('fails the rejected city by what it drew', () => {
  const r = check(rejectedDrawn(), { floor: FLOOR });
  expect(r.ok).toBe(false);
  expect(r.findings.filter((f) => f.why === 'floats' && f.size > 40).length, said(r)).toBeGreaterThan(5);
  expect(r.findings.filter((f) => f.why !== 'floats' && across(f) > 40).length, said(r)).toBeGreaterThan(5);
});

// ---- small things, each at five places and turns
it.each(BROKEN.map((c) => [c.name, c] as const))('refuses %s', (_, c) => {
  for (const [x, z, yaw] of SPOTS) {
    const s = new Site(x, z, yaw); c.draw(s); const r = check(s.heap.done(), { open: c.open && [s.put(c.open)] });
    expect(r.ok, `at ${x}, ${z}, turned ${yaw}`).toBe(false);
    expect(r.findings.some((f) => c.why!.test(f.why)), `at ${x}, ${z}, turned ${yaw}: ${said(r)}`).toBe(true);
  }
});
it.each(HONEST.map((c) => [c.name, c] as const))('passes %s', (_, c) => {
  for (const [x, z, yaw] of SPOTS) { const s = new Site(x, z, yaw); c.draw(s); const r = check(s.heap.done(), { open: c.open && [s.put(c.open)] }); expect(r.ok, `at ${x}, ${z}, turned ${yaw}: ${said(r)}`).toBe(true); }
});
it('takes the rock round a room it is told of for rock, and the room for air', () => {
  for (const [x, z, yaw] of SPOTS) {
    const s = new Site(x, z, yaw), room = [...s.put([0, -20, 0]), 10, 5, 10, Math.cos(yaw), Math.sin(yaw)], made = (draw: (s: Site) => void): Report => { const t = new Site(x, z, yaw); draw(t.land()); return check(t.heap.done(), { caves: [room] }); };
    // two beams one over the other, let into the wall, and a post on the floor
    const held = made((t) => t.box(-12.5, -8, -18, -17.5, -1, 1).box(-12.5, -8, -22, -21.5, -1, 1).box(3, 4, -25.2, -21, 3, 4)); expect(held.ok, `turned ${yaw}: ${said(held)}`).toBe(true);
    // one that ends 30 cm short of the wall
    const short = made((t) => t.box(-9.7, -5, -18, -17.5, -1, 1)); expect(short.findings.map((f) => f.why), `turned ${yaw}`).toEqual(['floats']);
  }
});
// ---- what a deck is made of. Only a warning when it is asked for `later`, as for the planned city
it('refuses the decks that are too thin for their load as concrete, or only lists them when asked, and none that is fair or of steel', () => {
  for (const [x, z, yaw] of SPOTS) {
    const look = (draw: (s: Site) => void, made?: Made): Report => { const s = new Site(x, z, yaw); draw(s); return check({ ...s.heap.done(), ...(made ? { made: () => made } : {}) }); }, at = `at ${x}, ${z}, turned ${yaw}`;
    for (const [out, thick, storeys] of [[3, 0.3, 10], [4, 0.3, 10], [4, 0.1, 3], [6, 0.3, 10]]) { const [w] = look((s) => balcony(s, out, thick, storeys)).weak; expect(w, `${storeys} storeys ${out} m out on ${thick} m, ${at}`).toBeDefined(); expect(w).toMatchObject({ of: 'rc', guessed: true }); expect(w.need).toBeGreaterThan(thick); }
    const steel = look((s) => balcony(s, 4, 0.3, 10), 'steel'); expect(steel.weak, `of steel, ${at}`).toEqual([]); expect(steel.ok, `of steel, ${at}: ${said(steel)}`).toBe(true);
    const s = new Site(x, z, yaw); balcony(s, 4, 0.3, 10); const later = check(s.heap.done(), { later: true }); expect(later.ok, `later, ${at}: ${said(later)}`).toBe(true); expect(later.weak.length).toBeGreaterThan(0);
    expect(look((s) => balcony(s, 2, 0.3, 3)).weak, `three storeys on 2 m, ${at}`).toEqual([]);
    // a solid stair of boxes one in the other, over a gap, with a load on it: as deep as its steps, not as its lowest
    expect(look((s) => { s.land().box(-9, -3, -1, 10, -3, 3).box(3, 9, -1, 10, -3, 3); for (let i = 0; i < 12; i++) s.box(-5 + i * 0.3, 5, 10, 10.18 + i * 0.18, -2.5, 2.5); s.box(-1, 4, 12.16, 16, -2, 2); }).weak, `a stair, ${at}`).toEqual([]);
  }
  for (const c of HONEST) for (const [x, z, yaw] of SPOTS.slice(3)) { const s = new Site(x, z, yaw); c.draw(s); expect(check(s.heap.done(), { open: c.open && [s.put(c.open)] }).weak, c.name).toEqual([]); }
});
it('refuses a world with no land under it', () => { const s = new Site(); s.box(-5, 5, 0, 12, -5, 5); expect(check(s.heap.done()).ok).toBe(false); });

// ---- a needle in a whole city
it('passes a whole honest city, and finds one block that hangs in it, to the metre, with a picture', () => {
  const clean = honestCity(14).done(), a = check(clean); expect(a.ok, said(a)).toBe(true); expect(a.counts.pieces).toBeGreaterThan(8000);
  const heap = honestCity(14); heap.box({ x: 31.4, y: 88.2, z: -71.3, hx: 0.6, hy: 0.6, hz: 0.6 });
  const s = heap.done(), b = check(s); expect(b.findings.map((f) => f.why), said(b)).toEqual(['floats']);
  const f = b.findings[0]; [31.4, 88.2, -71.3].forEach((v, k) => expect(Math.abs(f.at[k] - v)).toBeLessThan(1));
  const { png, seen } = picture(s, b, f); expect(seen).toBeGreaterThan(0.2);
  // the picture opens, and the block is in it, in red
  let red = 0; const { w, h, px } = open(png); for (let i = 0; i < w * h; i++) if (px[i * 3] > 110 && px[i * 3 + 1] < 90 && px[i * 3 + 2] < 80) red++; expect(red).toBeGreaterThan(500);
});

function open(png: Buffer): { w: number; h: number; px: Uint8Array } {
  let at = 8; const w = png.readUInt32BE(16), h = png.readUInt32BE(20), data: Buffer[] = []; while (at < png.length) { const n = png.readUInt32BE(at); if (png.toString('latin1', at + 4, at + 8) === 'IDAT') data.push(png.subarray(at + 8, at + 8 + n)); at += n + 12; }
  const raw = inflateSync(Buffer.concat(data)), px = new Uint8Array(w * h * 3); for (let y = 0; y < h; y++) px.set(raw.subarray(y * (w * 3 + 1) + 1, (y + 1) * (w * 3 + 1)), y * w * 3); return { w, h, px };
}
