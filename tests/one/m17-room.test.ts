// The other couples dance close to theirs. At their own pace nobody ever comes too near, wherever on his ring he is: a brush counts against the
// player. Only who pushes along its outer edge may touch somebody now and then.
import { expect, it } from 'vitest';
import { Ball, TONIGHT } from '../../src/districts/four-towers/guests';
import { round } from '../../src/districts/four-towers/party';
import { ELSEWHERE, RING } from '../../src/one/m17/ballroom';

it('no couple comes too near, wherever on his ring he dances', () => {
  const out: string[] = [], bad: string[] = [];
  for (const phone of [false, true]) for (const r of [RING.from, RING.r, 7.3, RING.to]) for (const v of [RING.goes, RING.goes + RING.leads, RING.goes - RING.leads]) {
    Object.assign(TONIGHT, { on: true, without: ELSEWHERE }); const ball = new Ball(phone); let deg = 236, least = 9, brushed = 0;
    for (let i = 0; i < 60 * 60; i++) { deg += v / 60 / r * 180 / Math.PI; const p = round(deg, r); ball.now(1 / 60, { ...p, y: 412.03 }); let d = 9; for (const g of ball.here) if (/ball-(he|she)-/.test(g.who.id)) d = Math.min(d, Math.hypot(g.pos.x - p.x, g.pos.z - p.z)); if (i > 60) { least = Math.min(least, d); if (d < RING.brush) brushed++; } }
    out.push(`${phone ? 'phone ' : ''}r ${r} at ${v.toFixed(2)} m/s: ${least.toFixed(2)} m, too near ${(brushed / 60).toFixed(1)} s`); if (brushed > (v === RING.goes || r < RING.to ? 0 : 120)) bad.push(out.at(-1)!);
  }
  console.log(out.map((l) => `ROOM ${l}`).join('\n')); expect(bad).toEqual([]);
});
