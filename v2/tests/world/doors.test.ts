// What the story shuts is shut in solid form, and opens.
import { describe, expect, it } from 'vitest';
import { PLAN, STORY } from '../../src/city/plan';
import { isPaved } from '../../src/world/columns';
import { town, Walker } from './town';

const ways = PLAN.links.filter((l) => isPaved(l) && l.needs.length);
describe('story doors', () => {
  it.each(ways.flatMap((l) => [[`${l.id} up`, l.id, false], [`${l.id} down`, l.id, true]] as [string, string, boolean][]))('%s: shut until the story opens it, then a way through', async (_name, id, down) => {
    const l = ways.find((k) => k.id === id)!, path = down ? [...l.path].reverse() : [...l.path];
    const shut = (Object.keys(STORY) as (keyof typeof STORY)[]).find((s) => l.needs.some((n) => !STORY[s][n]))!;
    const walk = async (story: keyof typeof STORY): Promise<boolean> => {
      const h = new Walker(await town(story), path[0]);
      h.put(path[0]);
      for (const p of path.slice(1)) if (h.to(p, 2, 4 + Math.hypot(p[0] - h.hero.pos.x, p[2] - h.hero.pos.z) / 3)) return false;
      return true;
    };
    expect(await walk(shut), `${id} in ${shut}`).toBe(false);
    expect(await walk('climbedOut'), `${id} in climbedOut`).toBe(true);
  }, 30_000);
});
