// The small files with the few things one place needs (tools/look/catalogue/few.mjs) have the same shapes as the lists they come from, byte for byte. A list that was made again leaves its old shapes
// in there: then   node tools/look/catalogue/few.mjs   cuts them anew.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

type Level = { v: [number, number]; i: [number, number] };
const read = (name: string): Buffer => readFileSync(new URL(`../../src/look/catalogue/${name}`, import.meta.url)), told = <T>(name: string): T => JSON.parse(read(name).toString()) as T;
const few = told<Record<string, Record<string, Record<string, Level[]>>>>('few.json');
const cut = (b: Buffer, [at, long]: [number, number]): Buffer => b.subarray(at, at + long);

describe.each(Object.entries(few))('%s', (place, lists) => {
  test.each(Object.keys(lists))('its things out of %s are as that list has them', (list) => {
    const { props } = told<{ props: Record<string, { near: Level[] }> }>(`${list}.json`), own = read(`${list}.bin`), here = read(`few/${place}.bin`);
    for (const [name, levels] of Object.entries(lists[list]!)) {
      const there = props[name]?.near ?? []; expect(levels, name).toHaveLength(there.length);
      there.forEach((l, n) => { for (const k of ['v', 'i'] as const) expect(cut(here, levels[n]![k]).equals(cut(own, l[k])), `${name} ${n} ${k}`).toBe(true); });
    }
  });
});
test('a place that has a chest has it open as well: it becomes the other one when he opens it (src/zone/laid.ts)', () => { for (const [place, lists] of Object.entries(few)) if (lists.finds?.['iron-chest']) expect(Object.keys(lists.finds), place).toContain('iron-chest-open'); });
