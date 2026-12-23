// Mission 5 from its first beat to its last, by a bot and without a picture: its real beats, places, gate, foes and Foreman Wu (src/one/m5-play.ts). The talk box and the finished
// heads are left out. What the page does around a beat (pages/one/page.ts, game.ts) is done here in the same order. And nine o'clock by itself: what goes dark, and what comes back.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { M } from '../../src/metrics';
import { NINE, Show } from '../../src/one/m5-nine';
import { TOWER } from '../../src/one/m5-places';
import { mission } from '../../src/one/m5-play';
import { HeroBody } from '../../src/yard/bodies';
import { Desk, LONGEST, noPictures, order } from './m5-desk';

// (a ball for a finished head: like one it hangs on the group, is never left out by the lens, and its bounds are those of the pose it was made in)
vi.mock('../../src/faces/worn', async () => { const { Mesh, SphereGeometry } = await import('three/webgpu'); return { Worn: { on: async (body: HeroBody['body']) => { const at = body.rig.restPos[body.rig.id.eyeL], ball = new Mesh(new SphereGeometry(0.12, 6, 4).translate(0, at.y, 0)); ball.name = 'finished'; ball.frustumCulled = false; body.group.add(ball); return null; } } }; });
vi.mock('../../src/one/fong', () => ({ marketOf: async () => null }));

describe('mission 5, played', () => {
  beforeAll(noPictures);
  it('goes from the table with the envelopes to the parapet, and opens mission 6', async () => {
    const d = new Desk(), took: string[] = []; d.run.begin();
    for (const id of order) { const t = d.t; expect(d.run.beat.id).toBe(id); const on = await d.until(() => d.run.over || d.run.beat.id !== id && d.run.phase === 'on', LONGEST[id] ?? 60), p = d.game?.hero.pos; took.push(`${id} ${(d.t - t).toFixed(0)} s`); expect(on, `${took.join(', ')}; he stands at ${p && [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(', ')}, ${d.run.phase}, lost ${d.events.filter((e) => e.type === 'lost').length}`).toBe(true); }
    console.log(took.join(', '), 'lost:', d.events.filter((e) => e.type === 'lost').map((e) => (e as { id: string }).id).join() || 'never');
    expect(d.run.over).toBe(true); expect(d.visit.quests.done('m5')).toBe(true); expect(d.talks).toBe(5); expect(d.stayed).toBe(true); expect([...d.heard].filter(([, how]) => how !== 'seen').map((x) => x.join(', '))).toEqual([/* (her line is spoken over the picture of the window) */ 'sixth-window: fei, never in the picture']); expect(new Set([...d.heard.keys()].map((k) => k.split(':')[0])).size).toBe(5); d.visit.quests.start('m6'); expect(d.visit.quests.step('m6')).toBeTruthy();
  }, 150_000);
  it('puts him back at the same step when he is beaten', async () => {
    for (const id of ['gate', 'wu']) {
      const d = new Desk(); d.run.begin(id); expect(await d.until(() => d.run.phase === 'on', 5), id).toBe(true); await d.until(() => false, 1.5); const step = d.visit.quests.step('m5')?.id, f = d.game!.fight.fighter; f.hp = 0; f.alive = false;
      expect(await d.until(() => d.events.some((e) => e.type === 'again'), 8), `${id} is lost`).toBe(true); expect(await d.until(() => d.run.phase === 'on', 5)).toBe(true); expect(d.run.beat.id).toBe(id); expect(d.visit.quests.step('m5')?.id).toBe(step); expect(d.game!.lost).toBe(false); expect(f.hp).toBeGreaterThan(0);
    }
  }, 60_000);
});
describe('nine o\'clock', () => {
  const play = (s: Show, line: string | null, secs: number, over = false): void => { for (let t = 0; t < secs; t += M.tick) s.tick(M.tick, line, over); }, lit = (s: Show): number => { let n = 0; for (let f = 1; f <= TOWER.all; f++) for (let w = 1; w <= TOWER.wide; w++) if (s.at(f, w) > 0.5) n++; return n; };
  it('goes dark from the top to the bottom in four seconds, and one window comes back', () => {
    const s = new Show(); play(s, 'brother', 6); expect(lit(s)).toBe(TOWER.lit * TOWER.wide); play(s, 'watch', NINE.waits + 0.1); const half = NINE.sweep / 2; play(s, 'watch', half); expect(s.at(TOWER.lit, 1)).toBe(0); expect(s.at(1, 1)).toBe(1); play(s, 'watch', half); expect(lit(s)).toBe(0);
    play(s, 'tell', 4); play(s, 'ten-past', 3); expect(lit(s)).toBe(0); play(s, null, NINE.window + 0.4); expect(lit(s)).toBe(1); expect(s.at(TOWER.lit, TOWER.his)).toBe(1); play(s, 'there', 2); expect(lit(s)).toBe(1);
  });
  it('is never late for "There he is", however fast one taps', () => { const s = new Show(); for (const l of ['brother', 'watch', 'tell', 'ten-past', 'there']) play(s, l, 0.1); expect(lit(s)).toBe(1); });
  it('plays by itself when the talk is skipped, and ends', () => { const s = new Show(); play(s, 'brother', 1); play(s, null, 5, true); expect(lit(s)).toBe(0); play(s, null, 4, true); expect(lit(s)).toBe(1); play(s, null, 5, true); expect(s.over).toBe(true); });
});
