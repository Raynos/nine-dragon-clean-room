// What a figure far off can do, and what one is made of: shared by who makes them (tailor.ts) and who draws them (figures.ts).
import type { Job } from './jobs';

/** what a figure can do: frames each, and how it moves over the ground meanwhile (m/s) */
export const CLIPS: Record<'idle' | 'walk' | 'run' | 'nod' | 'shade' | 'shaded' | Job, { n: number; pace: number }> = {
  idle: { n: 12, pace: 0 }, walk: { n: 24, pace: 1.2 }, run: { n: 16, pace: 4.2 }, nod: { n: 12, pace: 0 }, /* under an umbrella, walking and standing: the right arm up */ shade: { n: 24, pace: 1.2 }, shaded: { n: 12, pace: 0 }, carry: { n: 24, pace: 1.5 }, parcel: { n: 16, pace: 4.6 },
  sit: { n: 12, pace: 0 }, cook: { n: 24, pace: 0 }, sell: { n: 16, pace: 0 }, watch: { n: 24, pace: 0 }, drum: { n: 24, pace: 0 }, lean: { n: 8, pace: 0 }, kite: { n: 16, pace: 0 }, cheer: { n: 16, pace: 0 }, point: { n: 8, pace: 0 }, duck: { n: 12, pace: 0 }, wave: { n: 24, pace: 0 }, ride: { n: 48, pace: 0 }, astride: { n: 16, pace: 0 },
};
export type Clip = keyof typeof CLIPS;
export const START = {} as Record<Clip, number>;
export let FRAMES = 0;
for (const c of Object.keys(CLIPS) as Clip[]) { START[c] = FRAMES; FRAMES += CLIPS[c].n; }

/** a person far off */
export interface Figure { parts: Record<'position' | 'normal' | 'aBone' | 'aDye' | 'color', Float32Array>; index: Uint32Array; tris: number; /** m */ tall: number; /** three texels a bone, a row a frame */ pic: Float32Array; wide: number; /** metres over the ground in one round of a clip */ step: Partial<Record<Clip, number>> }
