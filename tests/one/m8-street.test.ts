// The street of the hats: each place of its fight has ground under it and room round it, and the helmet lies there when it is asked for.
import { expect, it } from 'vitest';
import type { PlaceParts } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import type { Solid } from '../../src/core/place';
import { plain } from '../../src/one/m8/hats';
import { street } from '../../src/one/m8/street';

it('every place of the fight stands free and on something', async () => {
  const parts = await (street as unknown as () => Promise<PlaceParts & { ground: { solids: Solid[] } }>)(), all = parts.ground.solids, g = plain();
  const places: Record<string, Vec> = { start: g.start.at, s1: g.shields[0].at, s2: g.shields[1].at, b1: g.batons[0].at, b2: g.batons[1].at, rifle: g.rifle.at, foot: g.foot, exit: g.exits[0], ...Object.fromEntries(g.doors.flatMap((d) => [[d.id, d.at], [`${d.id} out`, d.out.at], ...(d.back ? [[`${d.id} back`, d.back.at]] : [])])) };
  for (const [name, p] of Object.entries(places)) {
    const over = all.filter((s) => Math.abs(p.x - s.x) < s.hx + 0.3 && Math.abs(p.z - s.z) < s.hz + 0.3), inside = over.filter((s) => s.y + s.hy > p.y + 0.05 && s.y - s.hy < p.y + 1.7), under = all.some((s) => Math.abs(p.x - s.x) <= s.hx && Math.abs(p.z - s.z) <= s.hz && Math.abs(s.y + s.hy - p.y) < 0.03);
    expect(inside, `${name} is free`).toEqual([]); expect(under, `${name} has ground`).toBe(true);
  }
  const helmet = parts.things!.find((t) => t.name === 'the cut helmet')!; expect(helmet.visible).toBe(false); parts.states!.show('hats helmet', 'lies'); expect(helmet.visible).toBe(true);
});
