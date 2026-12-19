// The two tiers. Read once, before anything is built, and printed on the frame.

export interface Tier {
  name: 'phone' | 'desktop';
  /** the frame governor holds the game to this, in every view */
  fps: 30 | 60;
  /** the display's pixel ratio, this at most: on the desktop 1.5 cannot be told from 2 in play, and is half the pixels */
  maxDpr: number;
  /** and no more pixels than this in the picture: a large screen is drawn a little smaller than it is */
  pixels: number;
  shadowMap: number;
}
export const TIERS: Record<Tier['name'], Tier> = {
  phone: { name: 'phone', fps: 30, maxDpr: 2, pixels: 2.0e6, shadowMap: 1024 },
  desktop: { name: 'desktop', fps: 60, maxDpr: 1.5, pixels: 3.7e6, shadowMap: 2048 },
};

/** `?tier=phone|desktop` wins; else a touch screen whose short side is a phone's */
export function pickTier(query: URLSearchParams, device: { coarse: boolean; width: number; height: number }): Tier {
  const asked = query.get('tier');
  if (asked === 'phone' || asked === 'desktop') return TIERS[asked];
  return TIERS[device.coarse && Math.min(device.width, device.height) < 600 ? 'phone' : 'desktop'];
}

/** the pixel ratio a window of this size starts with; render/frames.ts PixelGovernor goes down from it, never over it */
export const fullRatio = (tier: Tier, width: number, height: number, device: number): number => Math.min(device, tier.maxDpr, Math.sqrt(tier.pixels / Math.max(1, width * height)));
