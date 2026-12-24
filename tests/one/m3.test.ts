// Mission 3's places can be walked, its beats fit the story file, and its lamp blinks as the script says.
import { describe, expect, it } from 'vitest';
import { faults } from '../../src/look/street/plan';
import { gate, lit } from '../../src/one/m3/gate';
import { mission } from '../../src/one/m3';
import { Run } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';
import { M3 } from './m3-beats';
import { groundAt, PLAN, STAIR } from '../../src/look/terrace/stair';
import quest from '../../story/quests/m3.json';

describe('The Door', () => {
  it('has a street that can be dressed', () => { expect(faults(PLAN)).toEqual([]); });
  it('does every step of the story, in its order', () => {
    expect(M3.flatMap((b) => ('step' in b ? b.step : []))).toEqual(quest.steps.map((s) => s.id));
  });
  it('is a mission the runner takes, as the city opens with it: else the whole game does not start', () => {
    const run = (): unknown => new Run(mission.id, mission.beats, { visit: new Visit(new City(null), null), starts: Object.fromEntries(mission.beats.map((b) => [b.id, () => null as never])), places: mission.places as never });
    expect(run).not.toThrow(); expect(mission.beats.at(-1)!.id).toBe('knock');
  });
  it('knows how high its stair is', () => { expect(groundAt(1)).toBe(0); expect(groundAt(15)).toBe(STAIR.middle.y); expect(groundAt(40)).toBe(STAIR.foot.y); for (let z = 0; z < 44; z += 0.05) expect(groundAt(z) - groundAt(z + 0.05)).toBeLessThan(0.18); });
  it('blinks two short and one long', () => { let on = 0; const long: number[] = []; for (let t = 0; t < 4.4; t += 0.01) { if (lit(t)) on += 0.01; else if (on) { long.push(on); on = 0; } } expect(long.map((v) => v > 0.6)).toEqual([false, false, true]); });
  it('puts every mark on the floor of its place', async () => {
    const p = await gate({ gone: 0, speed: 0, to: 0 }); for (const [n, m] of Object.entries(p.marks)) { const under = p.ground.solids.filter((s) => Math.abs(m.at.x - s.x) <= s.hx && Math.abs(m.at.z - s.z) <= s.hz && s.y + s.hy <= m.at.y + 0.02).map((s) => s.y + s.hy); expect(m.at.y - Math.max(...under), n).toBeLessThan(0.4); }
  });
});
