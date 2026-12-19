// The two tiers. Read once, before anything is built, and printed on the frame.

export interface Tier {
  name: 'phone' | 'desktop';
  /** the frame governor holds the game to this, in every view */
  fps: 30 | 60;
  maxDpr: number;
  shadowMap: number;
}
export const TIERS: Record<Tier['name'], Tier> = {
  phone: { name: 'phone', fps: 30, maxDpr: 2, shadowMap: 1024 },
  desktop: { name: 'desktop', fps: 60, maxDpr: 2, shadowMap: 2048 },
};

/** `?tier=phone|desktop` wins; else a touch screen whose short side is a phone's */
export function pickTier(query: URLSearchParams, device: { coarse: boolean; width: number; height: number }): Tier {
  const asked = query.get('tier');
  if (asked === 'phone' || asked === 'desktop') return TIERS[asked];
  return TIERS[device.coarse && Math.min(device.width, device.height) < 600 ? 'phone' : 'desktop'];
}
