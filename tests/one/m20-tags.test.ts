// The signs of mission 20's choice and of the switch: one finger never lies on two of them, and none hangs on a thumb's button. (Across, "Hold out a hand" lay on "Cut", and that is chosen once and for good)
import { expect, it } from 'vitest';
import { apart } from '../../src/one/m20/tags';
import { thumbLayout } from '../../src/ui/thumbs';

const PHONES = [[390, 844], [844, 390], [360, 740], [932, 430], [667, 375]] as const, NONE = { top: 0, right: 0, bottom: 0, left: 0 };
it('hangs them clear of each other and of the thumbs, wherever their things are in the picture', () => {
  let n = 0; const wrong: string[] = [];
  for (const [w, h] of [...PHONES, [1280, 720], [1920, 1080]] as const) for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) {
    const half = Math.min(130, w * 0.24), phone = Math.min(w, h) < 500, at = [a, b, c].map((k, i): [number, number] => [w * (0.1 + 0.16 * k), h * (0.15 + 0.13 * ((k * (i + 2)) % 6))]), out = apart(at, half, w, h, phone); n++;
    out.forEach((p, i) => { for (const q of out.slice(i + 1)) if (Math.abs(p[0] - q[0]) < 2 * half && Math.abs(p[1] - q[1]) < 60) wrong.push(`${w}x${h} ${JSON.stringify(out)}`); if (p[1] < 40 || p[1] > h - 40 || p[0] < 40 || p[0] > w - 40) wrong.push(`${w}x${h} out of it`); });
    if (phone) for (const d of Object.values(thumbLayout(w, h, NONE, false).buttons)) for (const [x, y] of out) if (d && Math.abs(d.x - x) < d.r + Math.min(half, 75) && Math.abs(d.y - y) < d.r + 30) wrong.push(`${w}x${h} on a button ${x.toFixed(0)} ${y.toFixed(0)}`);
  }
  expect(n).toBeGreaterThan(1000); expect(wrong.slice(0, 5)).toEqual([]);
});
