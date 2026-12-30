// An arrow at the edge of a phone's picture lies on none of the buttons, and not on the stick: it lay on the blade, upright (23 December 2026).
import { expect, it } from 'vitest';
import { aboveControls, besideTasks, farAt, offTasks, offThumbs, pointerBox, underSaid } from '../../src/mmo/hud/over';
import { onThumbs } from '../../src/mmo/hud/signs';
import { thumbLayout } from '../../src/ui/thumbs';

const safe = { top: 0, right: 0, bottom: 0, left: 0 }, EDGE = 26, TOP = 118, LOW = 92;

it('lifts the projected 27 m marker over the active discs as he rounds the turn to the cable car', () => {
  for (const left of [false,true]) {
    const { buttons } = thumbLayout(402,874,safe,left);
    const controls = [buttons.grapple,buttons.attack,buttons.jump,buttons.dodge,buttons.parry].map(d =>
      ({left:d.x-d.r,right:d.x+d.r,top:d.y-d.r,bottom:d.y+d.r}));
    for (const [px,y] of [[372.1,789],[320.6,796.1]] as const) {
      const x = left ? 402-px : px, marker = pointerBox(x,y,'27 m',402);
      const dy = aboveControls(marker,controls,()=>false);
      expect(dy).toBeLessThan(0);
      expect(marker.foot+dy).toBeLessThan(buttons.grapple.y-buttons.grapple.r);
      expect(aboveControls(marker,[],()=>false)).toBe(0);
      expect(aboveControls(pointerBox(x,410,'23 m',402),controls,()=>false)).toBe(0);
      expect(aboveControls(marker,controls,()=>true)).toBe(0);
    }
  }
});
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
it('keeps the tip and outline of a turning destination arrow clear of the tracker on the glide down', () => {
  const tracker = { left:202, right:392, top:127.5, bottom:195.5 };
  for (const y of [187,217.6,219.5,226,235]) {
    const at = offTasks(217.5,y,tracker), arrow = pointerBox(217.5,at,'40 m',402);
    expect(arrow.foot-arrow.high).toBeGreaterThan(tracker.bottom);
    if (y===235) expect(at).toBe(y);
  }
});
it('stands left of the box with his tasks on a phone held across, never behind it nor under it on the jump button', () => {
  // (24 December 2026, mission 1 at 844x390: an arrow to a guard behind him lay in the box)
  const box = { left: 512, right: 722, top: 60, bottom: 144 };
  for (const x of [515, 600, 700]) { const to = besideTasks(x, 118, box); expect(to.x + 18, `${x}`).toBeLessThan(box.left); expect(to.y).toBe(118); }
  expect(besideTasks(300, 118, box)).toEqual({ x: 300, y: 118 }); expect(besideTasks(600, 298, box)).toEqual({ x: 600, y: 298 }); expect(besideTasks(600, 118, null)).toEqual({ x: 600, y: 118 });
});
it('a shop\u2019s sign goes while it lies on a button, and stays beside them, over them and on a desk', () => {
  for (const left of [false, true]) { const x = (n: number): number => (left ? 390 - n : n), on = (n: number, y: number, w = 390, h = 844): boolean => onThumbs(x(n), y, 17, 56, w, h, left); expect(on(326, 790)).toBe(true); expect(on(326, 500)).toBe(false); expect(on(100, 790)).toBe(false); }
  expect(onThumbs(1200, 780, 17, 56, 1280, 800)).toBe(false);
});
it('the metres of four digits stand whole in the picture', () => {
  for (const text of ['5 m', '190 m', '1120 m']) for (const x of [26, 195, 364]) { const half = text.length * 4.3, starts = half > 20 ? x - 20 : x - half, l = starts + farAt(x, text, 390); expect(l).toBeGreaterThanOrEqual(3.9); expect(l + 2 * half).toBeLessThanOrEqual(386.1); }
});
it('no arrow to a man lies on a lesson: it stands under the box, and beside it nothing moves', () => {
  const lesson = { left: 528, right: 752, top: 137, bottom: 182 };
  for (const x of [510, 625, 725]) expect(underSaid(x, 150, [lesson]), `${x}`).toBeGreaterThan(lesson.bottom + 20);
  expect(underSaid(380, 150, [lesson])).toBe(150); expect(underSaid(625, 400, [lesson])).toBe(400); expect(underSaid(625, 150, [])).toBe(150);
});
