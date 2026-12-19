// The look's quality settings, one row per tier of v2/src/render/tier.ts (bible law
// 10, section 1.2). Chosen once, before the world is built; every look system
// reads this object and nothing else decides quality.
import type { Tier } from '../render/tier';

export interface LookTier {
  name: Tier['name'];
  maxDpr: number;
  /** real point lights in the pool (the rest of the lamps live in the baked field) */
  lights: number;
  /** clustered lighting (needs compute, so never on the WebGL2 backend) */
  clustered: boolean;
  /** TRAA + GTAO on desktop; MSAA 4 + FXAA on the phone */
  traa: boolean;
  gtao: boolean;
  msaa: number;
  /** rain streaks and ground splashes */
  rain: number;
  splashes: number;
  /** planar reflection of the wet ground: resolution scale of the mirror pass */
  reflScale: number;
  /** bays further than this from playable ground draw as the flat LOD */
  bayDetailDist: number;
  /** how far small dressing (AC units, cages, laundry, pipes) is placed at all */
  dressDist: number;
  /** bump from screen derivatives of the surface height */
  bump: boolean;
}

const ROWS: Record<Tier['name'], Omit<LookTier, 'name' | 'maxDpr'>> = {
  phone: { lights: 12, clustered: false, traa: false, gtao: false, msaa: 4, rain: 2200, splashes: 260, reflScale: 0.4, bayDetailDist: 22, dressDist: 34, bump: true },
  desktop: { lights: 48, clustered: true, traa: true, gtao: true, msaa: 0, rain: 6000, splashes: 700, reflScale: 0.6, bayDetailDist: 55, dressDist: 75, bump: true },
};

export function lookTier(tier: Tier): LookTier {
  return { name: tier.name, maxDpr: tier.maxDpr, ...ROWS[tier.name] };
}
