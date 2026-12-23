// An arrow at the edge of a phone's picture lies on none of the buttons, and not on the stick: it lay on the blade, upright (23 December 2026).
import { expect, it } from 'vitest';
import { offTasks, offThumbs } from '../../src/mmo/hud/over';
import { thumbLayout } from '../../src/ui/thumbs';

const safe = { top: 0, right: 0, bottom: 0, left: 0 }, EDGE = 26, TOP = 118, LOW = 92;
for (const [w, h] of [[390, 844], [375, 667], [844, 390], [667, 375]] as const) for (const left of [false, true]) it(`stays off both thumbs, ${w}x${h}${left ? ', left hand' : ''}`, () => {
  const { buttons, rest } = thumbLayout(w, h, safe, left), cx = w / 2, cy = (TOP + h - LOW) / 2, on: string[] = [];
  for (let a = 0; a < 360; a += 3) {
    const dx = Math.cos((a * Math.PI) / 180), dy = Math.sin((a * Math.PI) / 180), k = Math.min((w / 2 - EDGE) / Math.max(1e-3, Math.abs(dx)), (h - LOW - cy) / Math.max(1e-3, Math.abs(dy))), x = cx + dx * k, y = offThumbs(x, cy + dy * k, w, h, left);
    // (the arrow is 32 px wide, and its distance ends 32 px under its middle)
    for (const [id, d] of [...['jump', 'dodge', 'parry', 'grapple', 'attack'].map((id) => [id, buttons[id as 'jump']] as const), ['stick', rest] as const]) { const px = Math.max(x - 18, Math.min(x + 18, d.x)), py = Math.max(y - 18, Math.min(y + 30, d.y)); if (Math.hypot(px - d.x, py - d.y) < d.r - 4) on.push(`${a}° on ${id}`); }
  }
  expect(on).toEqual([]);
});

it('stands under the box with his tasks, not behind it', () => {
  const box = { left: 1036, right: 1260, top: 206, bottom: 375 };
  expect(offTasks(1226, 350, box)).toBeGreaterThan(box.bottom + 20); expect(offTasks(1226, 520, box)).toBe(520); expect(offTasks(600, 300, box)).toBe(300); expect(offTasks(1226, 350, null)).toBe(350);
});
