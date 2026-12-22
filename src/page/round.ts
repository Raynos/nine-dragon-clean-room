// Light and rain for a city many streets deep, kept round whoever walks in it (B17). Three things belong together and none may be
// forgotten: floors that stop a lamp under them, a field of light that goes with him, and a map of the rain under his own roof. A
// page with lamps or rain calls this once, before the first lamp is hung.
import type { Vec } from '../core/hook';
import type { LampField } from '../look/lamps';
import type { Showers } from '../look/showers';
import { followField } from '../look/street-light';

/** `frames`: the page's list of what is done once a frame. `lamps`: a field made by fieldRound (look/street-light.ts) */
export function roundHim(frames: ((dt: number, feet: Vec) => void)[], lamps: LampField, showers: Pick<Showers, 'near'>): void {
  if (lamps.lamps.length) throw new Error('hang the lamps after this: those already there shine through floors');
  lamps.floors = true;
  frames.push((_, feet) => { followField(lamps, feet); showers.near(feet); });
}
