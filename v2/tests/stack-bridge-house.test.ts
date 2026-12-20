import { expect, it } from 'vitest';
import { STEPS_FIRE } from '../src/chapter/steps-fire';
import { FAN, fanRotor, underpass } from '../src/cityscape/bridge-house';
import { Geo } from '../src/look/geo';
import { trolleyPose } from '../src/places/stack/trolley';

for (const phone of [true, false]) {
  const tier = phone ? 'phone' : 'desktop';
  it('keeps the sweep of the spinning blades inside the guard on ' + tier, () => {
    const g = new Geo();
    fanRotor(g, phone);
    let radius = 0, low = 0;
    for (let i = 0; i < g.pos.length; i += 3) {
      radius = Math.max(radius, Math.hypot(g.pos[i], g.pos[i+2]));
      low = Math.min(low, FAN.y + g.pos[i+1]);
    }
    expect(radius).toBeGreaterThan(2);
    expect(radius).toBeLessThan(2.309 - .054);
    expect(low).toBeGreaterThan(-4.1);
  });

  it('leaves the upper street, trolley and glide paths clear on ' + tier, () => {
    const g = new Geo();
    underpass(g, phone);
    const { launch, landing } = STEPS_FIRE;
    const violations: number[][] = [];
    for (let i = 0; i < g.pos.length; i += 3) {
      const x = g.pos[i], y = g.pos[i+1], z = g.pos[i+2];
      if (y >= -2 || !Number.isFinite(x+y+z)) violations.push([x,y,z]);
      if (y < -5.8) for (const lane of ['low','high'] as const) {
        if (Math.abs(trolleyPose(x, lane).z - z) < 1.54) violations.push([x,y,z]);
      }
      // At launch.x the player is still walking *on* the upper slab.
      // Clearance below it matters after crossing its east lip at x=-6.
      if (x <= -6 || x >= landing.x) continue;
      const t = (x-launch.x) / (landing.x-launch.x);
      const track = launch.z + (landing.z-launch.z) * t;
      if (Math.abs(z-track) < .91) violations.push([x,y,z]);
    }
    expect(violations.slice(0, 4)).toEqual([]);
  });
}
