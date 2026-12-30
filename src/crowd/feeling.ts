// The mouth and eyebrows follow the same beats as the hands in poses.ts.
// Faces which are handed over to another person start in that person's mood.
import type { FacePose } from '../hero/anim/face';
import { MAT } from '../hero/geo';
import { MORPHS } from '../hero/head';
import type { Job } from '../town/jobs';
import type { Cut } from './cut';
import { offEye } from './compress';
import { offerTime } from './offer';
import type { Bend, Pose } from './poses';

// Travel per metre of the two packed shapes, in face coordinates. The
// corners move up, out and back while the cheek rolls up and forward.
// BU-3DFE landmarks put a large smile in the 13–16 mm range at the
// commissure. The old speech shapes alone reached only half that range.
export const SMILE = { corner: [1.42, 1.64, -1.18], cheek: [.17, 1.67, 1.04] } as const;

const lift = (t: number, period: number, a: number, b: number, c: number, d: number): number => {
  const x = t % period, k = Math.min(1, Math.max(0, Math.min((x - a) / (b - a), (d - x) / (d - c))));
  return k * k * (3 - 2 * k);
};

/** A material is read at the nearest integer. On the face and the
 * eyebrows the first sixteenth of the distance to the next integer is
 * unused. In a float32 that gives us sixteen exact bits at material 10.
 * Keep four displacement fields there, in fractions of a millimetre.
 * No ninth vertex buffer, extra picture, or copy through the worker.
 * These are the actual shapes from the sculpt in hero/head.ts. */
export function keepFeeling({ mat, head }: Cut, shapes: Float32Array[]): void {
  const smileL = shapes[MORPHS.indexOf('smileL')], smileR = shapes[MORPHS.indexOf('smileR')];
  const browL = shapes[MORPHS.indexOf('browUpL')], browR = shapes[MORPHS.indexOf('browUpR')];
  const eyeL = shapes[MORPHS.indexOf('squintL')], eyeR = shapes[MORPHS.indexOf('squintR')];
  const nibble = (n: number): number => Math.min(15, Math.max(0, Math.round(n)));
  for (let i = head[0], j = 0; i < head[1]; i++, j += 3) {
    if (mat[i] !== MAT.face && mat[i] !== MAT.hair) continue;
    const corner = Math.abs(smileL[j] + smileR[j]);
    const cheek = smileL[j + 1] + smileR[j + 1] - corner * (5.2 / 5.8);
    const brow = browL[j + 1] + browR[j + 1], lid = eyeL[j + 1] + eyeR[j + 1];
    const word = nibble(corner * 2250) + 16 * nibble(cheek * 4750) + 256 * nibble(brow * 2250) + 4096 * nibble(lid * 3800);
    mat[i] += word / 1048576;
  }
}

export class Feeling {
  private readonly face: FacePose = {};
  private seen = 0;
  private caught = 0;

  /** Same time as the doll. The face's own easing, blinks and eye darts
   * come later. Someone spoken for keeps that performance entirely. */
  at(t: number, dt: number, pose: Pose | Bend | null, job: Job | null, looking: boolean, serving: boolean, habit: number, fresh: boolean, stare = 0): FacePose {
    this.seen = looking ? (fresh ? 0 : this.seen) + dt : 0;
    this.caught = looking && stare > 0 ? (fresh ? 0 : this.caught) + dt : 0;
    const f = this.face, breath = .5 + .5 * Math.sin(t * 1.64);
    f.smile = f.smileL = f.smileR = f.frown = f.browUp = f.browUpL = f.browUpR = f.browSad = 0;
    f.jaw = f.shut = f.wideEyes = f.press = f.round = 0;
    f.squint = .04 + habit * .09; f.browDown = .04 + .08 * breath;
    if (this.caught > 0) {
      // Eyes lead the intake of breath. The jaw settles first, then the
      // brows. A slight smile comes back while they are still following it.
      const k = Math.min(1, stare) * (.83 + .17 * habit), caught = this.caught;
      const first = Math.exp(-1.75 * caught), intake = caught * 4.7;
      f.squint = f.browDown = 0; f.wideEyes = k * (.087 + .48 * first);
      f.browUp = k * (.14 + .47 * first);
      f.jaw = k * (.036 + .023 * breath + .14 * intake * Math.exp(1 - intake));
      f.smile = k * (.11 + .16 * habit) * (1 - first);
    } else if (pose === 'gasps' || pose === 'startled' || pose === 'stares' || pose === 'flings') {
      f.browDown = 0; f.browUp = .66; f.wideEyes = .51; f.squint = 0;
      f.jaw = (pose === 'stares' ? .09 : .28) + .07 * breath;
    } else if (pose === 'flees' || pose === 'grips' || pose === 'shields' || job === 'duck') {
      f.browDown = .64; f.frown = .48; f.squint = .39; f.press = .38;
    } else if (pose === 'compress') {
      const press = 1 - offEye(t, habit);
      f.browUpL = .29 - .16 * press; f.browSad = .14 + .12 * press;
      f.frown = .13; f.shut = .32 * press; f.squint = .16 + .43 * press;
      f.press = .18 + (.19 + .16 * breath) * press;
    } else if (pose === 'waits') {
      f.browSad = .21 + .09 * breath;
      f.frown = .13; f.press = .26 + .17 * breath;
      f.squint = .17 + .1 * (1 - breath);
    } else if (pose === 'laughs') {
      const laugh = lift(t, 4.6, 0, .3, 3.5, 4);
      f.smile = .23 + .59 * laugh; f.squint = .13 + .44 * laugh;
      f.jaw = .04 + laugh * (.35 + .16 * Math.sin(t * 23));
      f.browUp = .22 * laugh; f.browDown = 0;
    } else if (pose === 'calls' || pose === 'haggles' || pose === 'scolds' || pose === 'scolds under' || pose === 'chats' || pose === 'talk' || pose === 'tells') {
      let say = 1;
      if (pose === 'calls') {
        say = Math.max(lift(t, 9.7, 0, .35, 1.35, 1.7), lift(t, 9.7, 1.95, 2.25, 3.5, 3.95));
        f.browUp = .51 * say; f.smile = .17; f.squint = .16 * say;
      } else if (pose === 'haggles') {
        say = lift(t, 10.4, .3, .62, 6.3, 6.72);
        const no = lift(t, 10.4, 2.7, 3.02, 4.3, 4.72);
        f.frown = .45 * no; f.browDown = .54 * no; f.browUpR = .53 * (1 - no);
      } else if (pose === 'scolds' || pose === 'scolds under') {
        const period = pose === 'scolds' ? 3.1 : 3.4;
        say = lift(t, period, 0, .2, period - 1.2, period - .8);
        f.browDown = .44 + .33 * say; f.frown = .39; f.squint = .28;
      } else {
        if (pose === 'chats') say = lift(t, 11.3, .45, 1.36, 5.88, 7.01);
        f.browUpL = say * (.18 + .26 * breath); f.smile = .17;
      }
      // Clusters of syllables with an occasional pause between them.
      const phrase = .5 + .5 * Math.sin(t * 2.83 + Math.sin(t * 1.3));
      const beat = Math.max(0, .49 + .34 * Math.sin(t * 17) + .17 * Math.sin(t * 28));
      f.jaw = say * (pose === 'calls' ? .15 + .36 * beat : .39 * beat * Math.min(1, phrase * 3));
      f.round = .28 * say * breath;
    } else if (pose === 'offers' && !(looking && serving)) {
      // Inspecting the rind, a one-sided smile on the turn, a question
      // before the free hand comes up. The mouth shuts to wait for a bid.
      const u = offerTime(t, habit), shows = lift(u, 1, .17, .31, .72, .8);
      const price = lift(u, 1, .435, .49, .58, .64);
      f.browDown = .22 * (1 - shows);
      f.press = .19 * (1 - shows);
      f.squint += .092 * (1 - shows) + .041 * price;
      f.smile = .21 * shows;
      f.smileR = shows * (.048 + .102 * habit);
      f.browUpL = .31 * price;
      f.jaw = .022 * shows + .09 * price;
    } else if (pose === 'listen' || pose === 'hears') {
      f.browUpR = .13 + .36 * lift(t, 4.1, .4, .66, .79, 1.17); f.smileR = .13 + .08 * breath;
    } else if (job === 'wave' || job === 'cheer' || pose === 'child runs') {
      f.smile = .5; f.browUp = .34; f.jaw = .06 + .18 * breath;
    } else if (looking && serving) {
      // At customer eye contact the brow lifts first, then the smile settles.
      const hello = Math.exp(-this.seen * 1.9);
      f.smile = .19 + .34 * hello; f.browUp = .45 * hello; f.browDown = 0;
      if (habit > .5) f.smileL = .08; else f.smileR = .08;
    } else if (pose === 'eat' || pose === 'bowl') {
      const bite = lift(t, 3.4, .68, .99, 1.36, 1.61);
      const chew = lift(t, 3.4, 1.49, 1.65, 2.7, 3.19);
      f.jaw = .27 * bite + .055 * chew * (1 + Math.sin(t * 10.5));
      f.press = .41 * chew;
    } else if (pose === 'push' || pose === 'sack' || pose === 'cart' || job === 'carry') {
      f.browDown = .31 + .15 * breath; f.frown = .22; f.squint = .21; f.press = .37;
    } else if (looking) {
      f.browUpL = .09 + .24 * Math.exp(-this.seen * 2);
      if (habit < .44) f.smile = .13; else f.squint = .18;
    }
    return f;
  }
}
