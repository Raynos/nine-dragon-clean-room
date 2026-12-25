// Waters he stands in to his chest, with a bank he can only leap up. On foot he goes about in them below its edge, and nothing said that a leap brings him out (the floating market, 24 December 2026).
// A district puts its water in here while it is there; the page asks (src/play/hemmed.ts says the word).
import type { Vec } from '../core/hook';
import type { Physics } from '../core/physics';
import { findLip } from '../move/feel-walls';

/** each says whether he is in it */ export const baths = new Set<(p: Vec) => boolean>();
export const bathed = (p: Vec): boolean => { for (const is of baths) if (is(p)) return true; return false; };
/** an edge right before him, on whichever side, higher than a step and no higher than his leap and his hands bring him, with room to stand on it (m) */
export const banked = (phys: Physics, p: Vec): boolean => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => !!findLip(phys, p, Math.sin(k * Math.PI / 4), Math.cos(k * Math.PI / 4), .6, 2.2, .9)?.stand);
