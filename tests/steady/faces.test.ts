// Whoever speaks is seen to speak: in ten places with hardly room for two and a camera, from wherever round them the hero may
// stand when it begins, on a phone held either way and on a desktop, whether they are short or tall. After a second and a half
// their whole face is in the picture, over the words, with neither a wall nor the hero's back before it.
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import type { Vec } from '../../src/core/hook';
import { G_PLATFORM, G_VEIL, G_WORLD, type Physics } from '../../src/core/physics';
import { TalkCam } from '../../src/game/talk-cam';
import { M } from '../../src/metrics';
import { box, rig } from '../bot';
import { heroIn, inSolid } from '../combat/seen';
import { TIGHT } from './runs';

const SIZES = [['402x874', 402 / 874], ['874x402', 874 / 402], ['1440x900', 1440 / 900]] as const;
/** How much of a face is in the picture with nothing before it, worked out apart from the camera's own reckoning: [0 to 1], and what is wrong */
function faceSeen(cam: SpringCamera, phys: Physics, aspect: number, hero: Vec, at: Vec, tall: number): { share: number; why: string } {
  const e = cam.eye, { yaw, pitch } = cam.look, f = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)], r = [Math.cos(yaw), 0, -Math.sin(yaw)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const tv = Math.tan((cam.fov * Math.PI) / 360), c = at.y + tall * 0.93, why = new Set<string>(); let ok = 0, n = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    if (i && j) continue;
    n++;
    const p = [at.x + r[0] * i * 0.08 - e.x, c + j * 0.1 - e.y, at.z + r[2] * i * 0.08 - e.z], on = (v: number[]): number => p[0] * v[0] + p[1] * v[1] + p[2] * v[2], ahead = on(f), x = on(r) / (ahead * tv * aspect), y = on(u) / (ahead * tv);
    if (ahead < 0.1 || Math.abs(x) > 0.9 || y > 0.95 || y < (aspect < 1 ? -0.4 : -0.1)) { why.add(`at ${x.toFixed(2)}, ${y.toFixed(2)} of the picture`); continue; }
    let hid = false;
    if (cam.heroShown) for (let k = 1; k < 80 && !hid; k++) {
      const t = k / 80, up = e.y + p[1] * t - hero.y, off = Math.hypot(e.x + p[0] * t - hero.x, e.z + p[2] * t - hero.z);
      hid = up > 0 && up < 1.9 && off < (up > 1.55 ? 0.38 : 0.3);
    }
    if (hid) { why.add('behind the hero'); continue; }
    const d = Math.hypot(p[0], p[1], p[2]);
    if (phys.cast(e.x, e.y, e.z, p[0] / d, p[1] / d, p[2] / d, d - 0.1, G_WORLD | G_PLATFORM | G_VEIL)) { why.add('behind a wall'); continue; }
    ok++;
  }
  return { share: ok / n, why: [...why].join('; ') };
}

/** every talk there may be in these places: how many of them show the face, and what is wrong with the others */
async function talks(over: boolean): Promise<{ n: number; solid: number; bad: string[]; both: Record<string, number[]> }> {
  const bad: string[] = [], both: Record<string, number[]> = {}; let n = 0, solid = 0;
  for (const [place, d] of Object.entries(TIGHT)) {
    const { phys } = await rig(d.walls.map(([x, y, z, hx, hy, hz]) => box(x, y, z, hx, hy, hz)));
    for (const [x, z] of d.them) {
      const at = { x, y: 0.02, z }, spots: Vec[] = [{ x: d.him[0], y: 0.02, z: d.him[1] }];
      for (let i = 0; i < 12; i++) for (const r of [1.2, 2, 2.8]) {
        const a = (i / 12) * 2 * Math.PI, h = { x: x + Math.sin(a) * r, y: 0.02, z: z + Math.cos(a) * r };
        // (there is room for him there, and no wall between the two at the height of their mouths)
        if (!phys.holds(M.bodyRadius, { ...h, y: 0.9 }, G_WORLD) && !phys.cast(x, 1.5, z, Math.sin(a), 0, Math.cos(a), r, G_WORLD)) spots.push(h);
      }
      for (const [size, aspect] of SIZES) for (const tall of [1.5, 1.66, 1.85]) for (const h of spots) {
        const cam = new SpringCamera(phys), talk = new TalkCam(cam, phys);
        cam.yaw = Math.atan2(h.x - x, h.z - z);
        for (let i = 0; i < 45; i++) { cam.shot.boom = 1; if (over) talk.update(1 / 30, 'they', at, h, aspect, tall); cam.update(1 / 30, h, aspect); }
        const f = faceSeen(cam, phys, aspect, h, at, tall);
        n++; if (inSolid(cam, phys)) solid++;
        const b = both[`${place}, ${aspect < 1 ? 'tall' : 'wide'}`] ??= [0, 0]; b[1]++; if (heroIn(cam, phys, aspect, h) > 0) b[0]++;
        if (f.share < 0.99) bad.push(`${size}, ${place}, ${tall} m tall, from ${(h.x - x).toFixed(1)}, ${(h.z - z).toFixed(1)}: ${f.share.toFixed(2)} ${f.why}`);
      }
    }
  }
  return { n, solid, bad, both };
}

it('every face that speaks is clear of the hero, the walls and the words', async () => {
  const { n, solid, bad, both } = await talks(true);
  if (process.env.SAY) console.log(`SAY ${n} talks, ${bad.length} wrong, ${solid} in a wall\n${bad.join('\n')}\n${Object.entries(both).map(([k, [a, b]]) => `BOTH ${k}: ${a} of ${b}`).join('\n')}`);
  expect(n).toBeGreaterThan(500); expect(solid).toBe(0); expect(bad).toEqual([]);
  // (and the hero is in the picture too, where there is room for it: 92 in 100, 70 before 22 December. Not in a lift or a room 2.4 m square on a phone held upright)
  const shown = Object.values(both).reduce((a, b) => a + b[0], 0), narrow = Object.entries(both).filter(([k]) => k.startsWith('a passage 1.2 m')).flatMap(([, [a, b]]) => [a / b]);
  expect(shown / n).toBeGreaterThan(0.88); expect(Math.min(1, ...narrow)).toBeGreaterThan(0.75);
}, 120_000);
it('and the test sees what is wrong: left to the camera he plays with, his own back is before most of them', async () => {
  const { n, bad } = await talks(false);
  expect(bad.length / n).toBeGreaterThan(0.3); expect(bad.join()).toMatch(/behind the hero/);
}, 120_000);
