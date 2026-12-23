import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { drawnLines, lines, linesBurn, linesFollow } from '../../../src/look/light/lines';

// Every pixel of damp ground asks each of these lamps, so only those that draw a line now may be among them.
const LAMPS = [0, 20, 60].map((x) => ({ at: [x, 3, 0] as [number, number, number], colour: [1, .8, .5] as [number, number, number], power: 40, reach: 8 }));

describe('the lines of lamps in damp ground', () => {
  it('asks only the lamps near the eye', () => {
    const of = lines(LAMPS), mine = () => drawnLines(of);
    expect(mine().length).toBe(3);
    linesFollow(new THREE.Vector3(0, 2, 0)); expect(mine()).toHaveLength(2); expect(mine()[0]!.colour[0]).toBeCloseTo(40);
    linesFollow(new THREE.Vector3(70, 2, 0)); expect(mine().map((l) => l.at[0])).toEqual([60]);
  });
  it('draws none for a lamp that is out by day, and all of it again by evening', () => {
    const of = lines(LAMPS), mine = () => drawnLines(of); linesFollow(new THREE.Vector3(10, 2, 0));
    linesBurn((at) => (at[0] === 0 ? 0 : 1)); expect(mine().map((l) => l.at[0])).toEqual([20]);
    linesBurn(() => .5); expect(mine()).toHaveLength(2); expect(mine()[0]!.colour[0]).toBeCloseTo(20);
    linesBurn(() => 1); expect(mine()[0]!.colour[0]).toBeCloseTo(40);
  });
});
