// The rank of shields on the footbridge (src/one/m17/rank.ts): whoever plants his feet brings all thirteen over, whoever only stands there doesn't.
import { expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import { Rng } from '../../src/core/rng';
import { open } from '../../src/kit/bout';
import { block } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { Rank, type RankEvent } from '../../src/one/m17/rank';

/** a bridge 2.2 m wide that goes to +z, between its railings */
const bridge = { id: 'rank', level: 17, yard: () => ({ solids: [block(-1.1, 1.1, -1, 0, -2, 64, 'floor'), block(-1.3, -1.1, 0, 3, -2, 64), block(1.1, 1.3, 0, 3, -2, 64)], spawn: { x: 0, y: 0, z: 21 }, facing: Math.PI }) } as unknown as Parameters<typeof open>[0];
/** how often he sees a push coming, how far off he is (s), whether he goes forward to where he stood */
const WHO = { knows: { heeds: 0.97, off: 0.05, forward: true }, fresh: { heeds: 0.72, off: 0.1, forward: true }, clumsy: { heeds: 0.5, off: 0.14, forward: true }, stands: { heeds: 0, off: 0, forward: false }, mashes: { heeds: 0, off: 0, forward: true } } as const;
async function played(seed: number, who: keyof typeof WHO, tries = 0) {
  const o = WHO[who], s = await open(bridge, seed), hand = new Hand(), look = { yaw: Math.PI, pitch: 0 }, rng = new Rng(seed), told: RankEvent['type'][] = []; let t = 0, down = -1, due: { act: object | null; at: number } = { act: null, at: 0 };
  const w = new Rank(s.fight, { at: (z) => ({ at: { x: 0, y: 0, z }, yaw: 0 }), from: 15, he: 21, last: 23, end: 57, many: 13, tries, on: (e) => told.push(e.type) });
  for (; w.state === 'on' && t < 150; t += M.tick) {
    const a = w.foe.act, time = s.fight.time; hand.now += M.tick; hand.move.x = hand.move.y = 0; look.yaw = 0;
    if (a && due.act !== a) due = { act: a, at: rng.next() < o.heeds ? a.tell.strikeAt - 0.12 + (rng.next() * 2 - 1) * o.off : Infinity };
    if (a && time >= due.at && down < 0) { hand.press('parry'); down = t; due.at = Infinity; } if (down >= 0 && t - down > 0.7) { hand.release('parry'); down = -1; }
    if (who === 'mashes' && Math.floor(t * 5) !== Math.floor((t - M.tick) * 5)) hand.tap('attack'); if (o.forward && down < 0 && w.his - w.s > 1.9) hand.move.y = 0.8;
    s.fight.tick(hand, look); w.tick();
  }
  const n = (e: RankEvent['type']): number => told.filter((x) => x === e).length; return { state: w.state, t: Math.round(t), held: n('held'), pushed: n('pushed'), cries: w.cries, his: +w.his.toFixed(1), last: +w.folk[0]!.toFixed(1), hp: Math.round((100 * s.fight.fighter.hp) / s.fight.fighter.maxHp) };
}
it('lets the people over only behind somebody who plants his feet', { timeout: 110_000 }, async () => {
  const all: Record<string, Awaited<ReturnType<typeof played>>[]> = {}; for (const who of Object.keys(WHO) as (keyof typeof WHO)[]) { all[who] = []; for (let seed = 1; seed <= 4; seed++) all[who]!.push(await played(seed, who, who === 'clumsy' ? 1 : 0)); console.log(who, all[who]!.map((x) => JSON.stringify(x)).join('\n  ')); }
  const won = (who: string): number => all[who]!.filter((x) => x.state === 'over').length; expect(won('knows')).toBe(4); expect(won('fresh')).toBeGreaterThanOrEqual(3); expect(won('clumsy')).toBeGreaterThanOrEqual(2); expect(won('stands')).toBe(0); expect(won('mashes')).toBe(0);
});
