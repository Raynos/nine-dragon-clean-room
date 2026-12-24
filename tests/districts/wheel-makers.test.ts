// The wheel makers' street (D23), while it waits: the street kit takes its plan, and its shapes can be made.
import { expect, test } from 'vitest';
import { QUARTER } from '../../src/districts/wheel-makers/plan';
import { ground, shapes, stood } from '../../src/districts/wheel-makers/shapes';
import { faults } from '../../src/look/street/plan';

test('the street kit takes the plan as it is', () => { expect(faults(QUARTER.plan)).toEqual([]); });
test('it is made, and what stands in it stops him', async () => { expect(ground().length).toBeGreaterThan(5); expect(stood().length).toBeGreaterThan(20); expect(Object.keys(await shapes({} as never)).length).toBeGreaterThan(0); }, 60_000);
