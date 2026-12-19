// Two tiers chosen once, before the world is built (bible law 10, section 1.2).
// Every look system reads this one object; nothing else decides quality.

export interface Tier {
  name: 'phone' | 'desktop';
  /** device pixel ratio cap */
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
  /** planar reflection of the wet ground: resolution scale, 0 = env cube only */
  reflScale: number;
  /** bays further than this from the playable ground draw as the flat LOD */
  bayDetailDist: number;
  /** how far small dressing (AC units, cages, laundry, pipes) is placed at all */
  dressDist: number;
  /** bump from the noise texture's derivatives */
  bump: boolean;
  /** steps of interior detail in window rooms */
  roomDetail: number;
}

export const PHONE: Tier = {
  name: 'phone', maxDpr: 2, lights: 12, clustered: true, traa: false, gtao: false, msaa: 4,
  rain: 2200, splashes: 260, reflScale: 0.4, bayDetailDist: 26, dressDist: 55, bump: true, roomDetail: 1,
};

export const DESKTOP: Tier = {
  name: 'desktop', maxDpr: 2, lights: 48, clustered: true, traa: true, gtao: true, msaa: 0,
  rain: 6000, splashes: 700, reflScale: 0.6, bayDetailDist: 60, dressDist: 110, bump: true, roomDetail: 2,
};

/** Pick by `?tier=`, else a small touch screen is a phone. A headless browser has a
 *  mouse, so shot scripts must pass `?tier=phone`. */
export function pickTier(search = typeof location !== 'undefined' ? location.search : ''): Tier {
  const q = new URLSearchParams(search);
  const want = q.get('tier');
  if (want === 'phone') return { ...PHONE };
  if (want === 'desktop') return { ...DESKTOP };
  const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  const small = typeof innerWidth !== 'undefined' && Math.min(innerWidth, innerHeight) < 600;
  return touch && small ? { ...PHONE } : { ...DESKTOP };
}
