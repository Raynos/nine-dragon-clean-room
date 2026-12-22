// The film of a deep street (row L3): darkPicture's own (dark.ts DARK) with the lens further open and a thinner glow. There faces, walls and floor
// can be read in the dark, and frames still land at 18 to 29% average grey and 20 to 59% nearly black.
// Only for places as dark as a street by night under tall houses. The night market is bright enough without it and would leave the band.
//
//   const dark = darkPicture(...); deepFilm(dark.tone); air.dress(dark, true);      // before `dress`, which takes these numbers as the place's own
/* eslint-disable @typescript-eslint/no-explicit-any */
/** times DARK's numbers */
export const DEEP = { exposure: 1.6, contrast: 1.08, glow: .45, corners: .2, saturation: .92 } as const;
export function deepFilm(tone: Record<string, any>): void {
  for (const [k, by] of Object.entries(DEEP)) { const node = tone[k]; if (node) (node.value as number) *= by; }
}
