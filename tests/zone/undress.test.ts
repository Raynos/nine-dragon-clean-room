// What a district hides of the city's painted things has no body either (src/zone/city/undress.ts): or he bumps into what nobody sees, as at the
// boxing hall's stair, where unseen bicycle racks let nobody down. Floors, steps, walls and railings stay, for the district draws its own over them.
import { expect, test } from 'vitest';
import { CARDS, type Box } from '../../src/zone/city/district';
import { bodiless } from '../../src/zone/city/undress';

const row = (x: number, y: number, z: number, l: number, h: number, w: number) => [x, y, z, l, h, w, 0, 0, 0, 1], size = ({ min, max }: Box): number => (max.x - min.x) * (max.z - min.z);
/** round a place: what goes, and what stays */
const things = (x: number, y: number, z: number) => ({
  goes: { bench: row(x, y, z, 1.6, .08, .4), box: row(x, y, z, .9, .6, .5), sign: row(x, y, z, .5, 1.2, .05), wire: row(x, y, z, 3.4, .03, .02) },
  stays: { floor: row(x, y, z, 2, .12, 2), wall: row(x, y, z, 2, 1.2, .12), post: row(x, y, z, .2, 1.6, .2), rail: row(x, y, z, 1.6, .08, .1), step: row(x, y, z, .3, .16, 1.4), 'the next step': row(x + .3, y + .16, z, .3, .16, 1.4) },
  bars: { rack: [x - .3, y, z, x + .3, y, z, .04, 0, 3], handrail: [x - .8, y, z, x + .8, y, z, .05, 0, 3] },
});
test('no card hides a thing that he still bumps into, and none loses a floor, a stair, a wall or a railing', () => {
  const cards = CARDS.filter((c) => c.covers?.some((b) => b.max.x - b.min.x > 4 && b.max.z - b.min.z > 4 && b.max.y - b.min.y > .5)); expect(cards.length).toBeGreaterThan(4);
  for (const c of cards) {
    const b = c.covers!.filter((q) => q.max.x - q.min.x > 4 && q.max.z - q.min.z > 4 && q.max.y - q.min.y > .5).sort((p, q) => size(q) - size(p))[0]!, t = things((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2);
    // (only what this box hides whole: some are lower than a man)
    const fits = (r: readonly number[]): boolean => r[4]! < b.max.y - b.min.y, went = (r: readonly number[]): boolean => bodiless({ rows: r === t.stays.step ? [r, t.stays['the next step']] : [r], bars: [] }, [c]).rows.has(0);
    for (const [name, r] of Object.entries(t.goes)) if (fits(r)) expect(went(r), `${c.id}: a ${name} goes`).toBe(true);
    for (const [name, r] of Object.entries(t.stays)) if (name !== 'the next step') expect(went(r), `${c.id}: a ${name} stays`).toBe(false);
    expect([...bodiless({ rows: [], bars: Object.values(t.bars) }, [c]).bars], `${c.id}: the rack goes, the handrail stays`).toEqual([0]);
    // (a step whose neighbour lies outside is still a step)
    const last = row(b.max.x - .2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2, .3, .16, 1.4); expect(bodiless({ rows: [last, [b.max.x + .1, ...last.slice(1)]], bars: [] }, [c]).rows.size, `${c.id}: the last step stays`).toBe(0);
    const far = things(b.max.x + 400, b.max.y, b.max.z); expect(bodiless({ rows: Object.values(far.goes), bars: [far.bars.rack] }, [c]).rows.size, `${c.id}: elsewhere nothing goes`).toBe(0);
  }
});
