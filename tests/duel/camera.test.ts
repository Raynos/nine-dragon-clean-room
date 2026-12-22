// The duel's camera (src/combat/framing.ts, `duel`): both of them whole in the picture, also while he dashes past her, and off the
// line between them, so that both blades are seen.
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { Framing } from '../../src/combat/framing';
import { angDiff } from '../../src/core/rng';
import { DuelBot, type Style } from '../../src/duel/bots';
import { WAYS, zhenOneHand } from '../../src/duel/zhen';
import { M } from '../../src/metrics';
import type { Vec } from '../../src/core/hook';
import { ring } from '../combat/ring';

/** forty seconds of the second fight. Shares (%) of the pictures: both whole in it; the same while he dashes; and her behind his back, within 10 degrees of the line. How much of the picture's height the nearer of them takes at the most (%). And how high the lens stands over the floor, in the middle of them all (m). `after`: it goes after them, or it hangs on him as in any other fight */
async function watch(style: Style, seed: number, aspect: number, duel: boolean, after = duel) {
  const r = await ring({ seed }), { fight } = r, foe = fight.spawn('cleaver_boy', 1, { x: 0, y: 50 + M.bodySkin, z: -4 }, { own: zhenOneHand(WAYS.second, () => {}), facing: 0 });
  foe.wake();
  const cam = new SpringCamera(fight.phys), framing = Object.assign(new Framing(cam, fight), { duel }), bot = new DuelBot(fight, foe, style, seed), n = { all: 0, whole: 0, him: 0, gone: 0, longest: 0, dash: 0, dashed: 0, line: 0, apart: 0 }, high: number[] = []; let big = 0;
  const sees = (at: Vec, up: number) => {
    const { eye, look } = cam, dx = at.x - eye.x, dy = at.y + up - eye.y, dz = at.z - eye.z, sy = Math.sin(look.yaw), cy = Math.cos(look.yaw), sp = Math.sin(look.pitch), cp = Math.cos(look.pitch), tv = Math.tan((cam.fov * Math.PI) / 360);
    const ahead = -sy * cp * dx + sp * dy - cy * cp * dz;
    return ahead > 0.1 && Math.abs(cy * dx - sy * dz) < ahead * tv * aspect && Math.abs(sy * sp * dx + cp * dy + cy * sp * dz) < ahead * tv;
  };
  for (let i = 0; i < 2400 && !fight.fighter.down; i++) {
    bot.think(); fight.tick(bot.hand, bot.look);
    const feet = r.hero.pos; framing.update(M.tick, feet, aspect); cam.update(M.tick, after ? framing.hangs(feet, M.tick) : feet, aspect);
    if (i < 60) continue;
    const whole = [feet, foe.pos].every((p) => sees(p, 0.1) && sees(p, 1.7)), dash = r.hero.st === 'dodge';
    n.all++; if (sees(feet, 0.45) && sees(feet, 1.8)) { n.him++; n.gone = 0; } else n.longest = Math.max(n.longest, ++n.gone); high.push(cam.eye.y - feet.y); if (whole) n.whole++;
    for (const p of [feet, foe.pos]) big = Math.max(big, 1.75 / (2 * Math.hypot(p.x - cam.eye.x, p.z - cam.eye.z) * Math.tan((cam.fov * Math.PI) / 360)));
    if (dash) { n.dash++; if (whole) n.dashed++; }
    if (Math.hypot(foe.pos.x - feet.x, foe.pos.z - feet.z) > 0.8) { n.apart++; if (Math.abs(angDiff(Math.atan2(cam.eye.x - feet.x, cam.eye.z - feet.z), Math.atan2(feet.x - foe.pos.x, feet.z - foe.pos.z))) < Math.PI / 18) n.line++; }
  }
  if (style === 'left' || style === 'learns') expect(n.dash).toBeGreaterThan(20);
  return { him: (100 * n.him) / n.all, longest: n.longest / 60, whole: (100 * n.whole) / n.all, dash: (100 * n.dashed) / n.dash, line: (100 * n.line) / n.apart, big: 100 * big, high: high.sort((a, b) => a - b)[high.length >> 1] };
}
const WIDE = 16 / 9, SEEDS = [1, 2, 3];
it.each(['left', 'learns'] as const)('both are whole in the picture and beside each other, dash and all (%s)', async (style) => {
  for (const seed of SEEDS) {
    const s = await watch(style, seed, WIDE, true); console.info('duel camera', style, seed, s);
    expect(s.whole).toBeGreaterThan(95); expect(s.dash).toBeGreaterThan(85); expect(s.line).toBeLessThan(12); expect(s.high).toBeLessThan(1.7); expect(s.big).toBeLessThan(80);
  }
});
it.each([['wide', WIDE], ['a phone held upright', 390 / 844]] as const)('he is never lost out of it, from his knees to his hat (%s)', async (name, aspect) => {
  for (const style of ['person', 'learns', 'front'] as const) for (const seed of SEEDS) {
    const s = await watch(style, seed, aspect, true); console.info('he', name, style, seed, s.him.toFixed(2), 'gone for', s.longest.toFixed(2), 'both', s.whole.toFixed(1));
    expect(s.him).toBeGreaterThan(98.5); expect(s.longest).toBeLessThan(0.25);
  }
}, 120000);
it('a lens that hangs on him alone is caught: his dash past her takes it right by her, and she fills the picture', async () => {
  const s = await watch('learns', 1, WIDE, true, false); console.info('hung on him', s);
  expect(s.big).toBeGreaterThan(90);
});
it('any other fight\'s camera is caught: it looks down on them from over their heads', async () => {
  const s = await watch('left', 1, WIDE, false); console.info('any fight\'s camera', s);
  expect(s.high).toBeGreaterThan(1.9);
});
