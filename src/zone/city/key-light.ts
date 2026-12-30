// The small lamp beside the lens in a talk, as on a film set: whoever has a lamp only at his back had a black face in his own close-up.
//
// It hangs in the list of the city's lights all the time, after the four of the rooms (indoors.ts) and dark, for a lamp that is added makes both grids of the light
// anew. Nothing stands in its way: it is before the face, nearer than anything else, and it reaches three steps.
import type { CityLight, Source } from '../../look/light/light';
import { TEXELS } from '../../look/light/round';
import type { Vec } from '../../core/hook';

/** s until it is there, and gone */ export const FADES = 0.35;
const AWAY = -900, REACH = 3.2, /** its colour times its power: about what a street lamp leaves on a face a few steps off */ POWER = 2.6, WARM = [1, 0.86, 0.7] as const, /** how much less of it in full day */ DAY = 0.5;
/** after the four of the rooms in every list of lamps */
export const KEY: Source = { at: [12, AWAY, 0], colour: WARM, power: POWER, reach: REACH, circuit: 0, inside: true };
const FREE = new Float32Array(TEXELS).fill(REACH);

/** where it hangs for these faces, seen from there: a good step before them, over the lens's line and to its left, so that a nose still throws its shade */
export function keyAt(eye: Vec, faces: readonly Vec[], up = 0.4): [number, number, number] {
  const n = faces.length || 1, m = faces.reduce((a, f) => ({ x: a.x + f.x / n, y: a.y + f.y / n, z: a.z + f.z / n }), { x: 0, y: 0, z: 0 }), dx = eye.x - m.x, dz = eye.z - m.z, l = Math.hypot(dx, dz) || 1, out = Math.min(1.15, l * 0.8);
  return [m.x + (dx / l) * out - (dz / l) * 0.5, m.y + up, m.z + (dz / l) * out + (dx / l) * 0.5];
}

export class KeyLight {
  private much = 0; private at: [number, number, number] | null = null;
  /** once a picture. `lamp`: its place in the list; `talk`: the picture of the talk there is, or none (game/talk-view.ts) */
  draw(dt: number, light: Pick<CityLight, 'near' | 'carry' | 'fill'>, lamp: number, talk: { eye: Vec; faces: readonly Vec[]; /** 1 if it is left out */ much?: number; /** over their eyes (m) */ up?: number } | null): void {
    if (lamp < 0 || (!talk && !this.much)) return; const to = talk ? talk.much ?? 1 : 0; this.much += Math.sign(to - this.much) * Math.min(Math.abs(to - this.much), dt / FADES); if (talk) this.at = keyAt(talk.eye, talk.faces, talk.up);
    const k = this.much * POWER * (1 - DAY * (light.fill.value as number)), [x, y, z] = this.much && this.at ? this.at : KEY.at; light.near.shade(lamp, FREE, true); light.carry(lamp, x, y, z); light.near.tint(lamp, WARM[0] * k, WARM[1] * k, WARM[2] * k);
  }
}
