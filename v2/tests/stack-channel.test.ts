import { expect, it } from 'vitest';
import { bed, channelLamps, channelSigns, dryChannel, tide } from '../src/cityscape/dry-channel';
import { bendSigns, floodLamps, floodWall } from '../src/cityscape/flood-wall';
import { FLOORS, height } from '../src/ground/atlas';
import { Geo } from '../src/look/geo';
import type { Lamp } from '../src/look/lamps';
import { M } from '../src/metrics';

const ramp = FLOORS.find(f => f.id === 'f2')!;
const [left, right, start, end] = ramp.floor;

it.each([true, false])('keeps the entire walkable channel clear below Valve Bridge (phone %s)', phone => {
  const g = new Geo();
  dryChannel(g, phone);
  const mesh = g.build(), p = mesh.getAttribute('position'), index = mesh.index!;
  // A triangle has to fit in one half-space. Testing the vertices alone
  // could admit a cable across the path from one side to the other.
  const flags = new Uint8Array(p.count);
  let zMin = Infinity, zMax = -Infinity;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i) - height(ramp, x, z);
    zMin = Math.min(zMin, z);
    zMax = Math.max(zMax, z);
    if (x < left + M.lensRadius - .06) flags[i] |= 1;
    if (x > right - M.lensRadius + .06) flags[i] |= 2;
    if (y < .016) flags[i] |= 4;
    if (y > 7.9) flags[i] |= 8;
  }
  expect(zMin).toBeGreaterThanOrEqual(start);
  expect(zMax).toBeLessThanOrEqual(end);
  let covered = 0;
  for (let k = 0; k < index.count; k += 3) {
    const side = flags[index.getX(k)] & flags[index.getX(k+1)] & flags[index.getX(k+2)];
    if (!side) throw new Error('Channel obstruction on triangle ' + k/3);
    covered |= side;
  }
  expect(covered).toBe(15);
  expect(g.triangleCount).toBeLessThan(phone ? 7100 : 9900);
  mesh.dispose();
});

it('marks both approaches and puts each working lamp above the sloping bed', () => {
  expect(bed(start)).toBeGreaterThan(tide);
  expect(bed(end)).toBeLessThan(tide);
  expect(channelSigns.map(s => [s[1], s[6]])).toEqual([['Dry Channel', 0], ['Gauge Yard', Math.PI]]);
  for (const [,,x,y,z] of channelSigns) expect(y - height(ramp, x, z)).toBeGreaterThan(7);
  const lights: Lamp[] = [];
  channelLamps({lamp(l) { lights.push(l); return l; }});
  expect(lights).toHaveLength(18);
  for (const l of lights) {
    expect(Object.values(l).every(Number.isFinite)).toBe(true);
    expect(l.y - height(ramp, l.x, l.z)).toBeGreaterThan(3.5);
    expect(l.x).toBeGreaterThan(left);
    expect(l.x).toBeLessThan(right);
  }
});

it.each([true, false])('keeps the tiled turn, lamps and strainers on the banks and the stair junction open (phone %s)', phone => {
  const turn = FLOORS.find(f => f.id === 'f1')!;
  const [x0,x1,z0,z1] = turn.floor;
  const g = new Geo();
  floodWall(g,phone);
  expect(g.triangleCount).toBeLessThan(phone ? 2700 : 3400);
  const mesh = g.build(), p = mesh.getAttribute('position'), indices = mesh.index!;
  const bank = (i:number) => {
    const x = p.getX(i), z = p.getZ(i), d = p.getY(i) - turn.y[0];
    if (x < x0 || x > x1 || d < .3 || d > turn.h) return 0;
    if (z >= z0 && z < z0 + .15) return 1;
    if (z <= z1 && z > z1 - .15 && x < left) return 2;
    return 0;
  };
  for (let i = 0; i < indices.count; i += 3) {
    if (!(bank(indices.getX(i)) & bank(indices.getX(i+1)) & bank(indices.getX(i+2))))
      throw Error('Outside a bank at triangle ' + i/3);
  }
  for(const [,,x,y,z,w] of bendSigns){
    expect(Math.max(z-z0,0)).toBeLessThan(.15);
    expect(y-w/8).toBeGreaterThan(turn.y[0]);
    expect(x-w/2).toBeGreaterThan(x0);
    expect(x+w/2).toBeLessThan(x1);
  }
  const lights: Lamp[] = [];
  floodLamps({lamp(l){ lights.push(l); return l; }});
  expect(lights.filter(l=>l.z<0)).toHaveLength(3);
  expect(lights.filter(l=>l.z>0)).toHaveLength(5);
  mesh.dispose();
});
