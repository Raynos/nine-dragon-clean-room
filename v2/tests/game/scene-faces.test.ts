// "Don't go up there" on Dragon Gate Square's stairs: while a line is on the screen, the picture shows the face of whoever
// says it or of whom it is said to, on a tall phone, a wide phone and a desktop: in frame, turned to the lens, nothing and
// nobody in between; and what is behind them is the open square, not a wall.
import { expect, it } from 'vitest';
import { lengthOf, wordsOf } from '../../src/audio/voices/files';
import { dontGo } from '../../src/game/scenes';
import { floorUnder } from '../../src/scene/player';
import { Score } from '../../src/scene/score';
import { inFrame, wrap } from '../../src/scene/shot';
import { beginSunny } from './sunny';

const SCREENS: [string, number][] = [['402x874', 402 / 874], ['874x402', 874 / 402], ['1440x900', 1440 / 900]];
/** whom each line is said to, page by page where it changes */
const TO: Record<string, string[][]> = { 'yeung.up-there': [['courier']], 'ling.new-here': [['grandpa'], ['grandpa', 'courier'], ['courier']], 'ling.tease': [['courier']], 'yeung.stairs': [['girl', 'courier']] };
/** a face is seen from this far round, at most (rad): past it, it is an ear */
const ROUND = 1.2;
/** and this much of nothing behind it is the square (m): straight behind, and a little above that */
const CLEAR = 6, OPEN = 12, ABOVE = 0.18;
type P = { x: number; y: number; z: number };

it('every line of the first scene shows a face that says it or hears it, with the square behind', async () => {
  const s = await beginSunny(1), { phys } = s.game.fight, data = dontGo(), score = new Score(data, { take: () => 1, length: lengthOf, words: wordsOf });
  const cast = Object.keys(data.cast), bad: string[] = [], walls: string[] = [];
  let asked = 0;
  for (const [screen, aspect] of SCREENS) {
    const live = { aspect, base: data.origin as P & { yaw: number }, hero: { pos: s.hero.pos, facing: 0, vel: s.hero.vel }, floor: (p: P) => floorUnder(phys, p, data.climbs) };
    for (const line of score.lines) {
      const pages = line.subs ?? [[0, line.end - line.t, '']];
      pages.forEach(([from, to, words], n) => {
        const hears = TO[line.id]?.[Math.min(n, (TO[line.id]?.length ?? 1) - 1)] ?? [];
        // (a page is up from a moment before its words until a quarter second after: scene/subtitles.ts)
        for (const t of [line.t + from - 0.06, line.t + (from + to) / 2, line.t + to + 0.22]) {
          asked++;
          const lens = score.lens(t, live), why: string[] = [];
          let open = false;
          const shown = [line.who, ...hears].some((who) => {
            const eyes = score.point(`${who}:eyes`, t, live), dx = lens.eye.x - eyes.x, dy = lens.eye.y - eyes.y, dz = lens.eye.z - eyes.z, far = Math.hypot(dx, dy, dz);
            if (!inFrame(lens, { at: eyes, r: 0.11 }, aspect, 0.98)) { why.push(`${who} out of frame`); return false; }
            const round = Math.abs(wrap(score.facing(who, t, live) - Math.atan2(dx, dz)));
            if (round > ROUND) { why.push(`${who} turned ${Math.round((round * 180) / Math.PI)} degrees away`); return false; }
            if (phys.cast(lens.eye.x, lens.eye.y, lens.eye.z, -dx / far, -dy / far, -dz / far, far - 0.3)) { why.push(`${who} behind a wall`); return false; }
            // nobody else's head or chest on the line to them
            for (const other of cast) if (other !== who) for (const part of ['eyes', 'chest'] as const) {
              const q = score.point(`${other}:${part}`, t, live), k = ((q.x - lens.eye.x) * -dx + (q.y - lens.eye.y) * -dy + (q.z - lens.eye.z) * -dz) / (far * far);
              if (k > 0.05 && k < 0.97 && Math.hypot(lens.eye.x - dx * k - q.x, lens.eye.y - dy * k - q.y, lens.eye.z - dz * k - q.z) < 0.24) { why.push(`${who} behind ${other}`); return false; }
            }
            const flat = Math.hypot(dx, dz), up = Math.max(0, -dy / flat), behind = (rise: number, far: number): boolean => !phys.cast(eyes.x, eyes.y, eyes.z, -dx / flat, rise, -dz / flat, far);
            open ||= behind(up, CLEAR) && behind(up + ABOVE, OPEN);
            return true;
          });
          const at = `${screen} ${line.id} "${words}" at ${t.toFixed(2)} s`;
          if (!shown) bad.push(`${at}: ${why.join('; ')}`);
          else if (!open) walls.push(at);
        }
      });
    }
  }
  expect(asked).toBeGreaterThan(60);
  expect(bad).toEqual([]);
  expect(walls).toEqual([]);
}, 90_000);
