// How long each new kind lasts, one on one, by the same measure as the old ones (tests/combat/ttk.test.ts).
import { expect, it } from 'vitest';
import { ORDINARY } from '../../src/combat/bot';
import { OWN, OWN_IDS } from '../../src/foes/kinds';
import { angDiff } from '../../src/core/rng';
import type { Foe } from '../../src/foes/foe';
import { yard, type Yard } from './yard';

/** over the hero's head all the while: a bow or the hook, not a sword alone */
const ALOFT = new Set(['watcher', 'gundrone', 'marksman', 'slinger']);

/** Those whose front nothing goes through: the bot never thinks of going round, so these are timed with somebody who does. He runs round it, out of reach, and cuts at its back whenever he is there. */
const ROUND = new Set(['loader']);
function goesRound(r: Yard, f: Foe): void {
  const p = r.hero.pos, dx = p.x - f.pos.x, dz = p.z - f.pos.z, d = Math.hypot(dx, dz) || 1, off = angDiff(f.facing + Math.PI, Math.atan2(dx, dz));
  if (Math.abs(off) < 0.75 && d < f.kind.radius + 1.7) {
    r.look.yaw = Math.atan2(dx, dz);
    r.to(f.pos.x, f.pos.z);
    if (Math.round(r.fight.time * 60) % 12 === 0) r.hand.tap('attack');
    return;
  }
  // round at arm's length, the short way, and wide while it is about to strike
  const a = Math.atan2(dx, dz) - Math.sign(off || 1) * 0.6, far = f.act && !f.act.tell.struck ? 4 : f.kind.radius + 1.3;
  r.to(f.pos.x + Math.sin(a) * far, f.pos.z + Math.cos(a) * far);
}

it('a plain foe falls in 1 to 7 seconds and a strong one in 9 to 24, at every level it is met', async () => {
  const rows: string[] = [], wrong: string[] = [];
  for (const k of OWN_IDS) {
    const { levels, strong } = OWN[k], row: string[] = [];
    for (const lv of [...new Set([levels[0], Math.round((levels[0] + levels[1]) / 2), levels[1]])]) {
      const runs: number[] = [];
      let won = 0;
      for (const seed of [1, 2, 3]) {
        const r = await yard({ level: lv, seed }), f = r.add(k, 0, -5);
        if (!ROUND.has(k)) r.play(ORDINARY, seed, { ranged: ALOFT.has(k), hook: ALOFT.has(k), heavy: true });
        r.run(60, () => { if (ROUND.has(k)) goesRound(r, f); return r.beaten(f) || r.fighter.down; });
        if (r.beaten(f)) { won++; runs.push(r.fight.time - (r.of('hit')[0]?.t ?? 0)); }
      }
      const mean = runs.reduce((s, x) => s + x, 0) / runs.length, [lo, hi] = strong ? [9, 24] : [0.9, 7];
      row.push(`${mean.toFixed(1)} (${won}/3)`);
      if (won < 2 || mean < lo || mean > hi) wrong.push(`${k} at ${lv}: ${mean.toFixed(1)} s, won ${won} of 3`);
    }
    rows.push(`${k.padEnd(12)} ${row.join('   ')}`);
  }
  console.info(`time to kill, at the first level it is met, the middle and the last\n${rows.join('\n')}`);
  expect(wrong).toEqual([]);
}, 240_000);
