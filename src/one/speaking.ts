import type { Object3D } from 'three/webgpu';
import type { FacePose } from '../hero/anim/face';
import { MOUTH, mouthAt, mouthPose, type MouthKey, type MouthTrack } from '../scene/mouth';
import type { Said } from '../talk/talk';
import type { Voices } from '../talk/voice';

type Utterance = Pick<Said, 'voice' | 'text' | 'han'>;
type Stage = { line: () => Said | null; voices: Pick<Voices, 'mouth'> | null };
const stages = new WeakMap<Object3D, Stage>();

/** A car or lift can carry its cast between places. Resolve their lines at
 * the scene they are actually in, including a scene kept for the return. */
export function speaksHere(on: Object3D, line: Stage['line'], voices: Stage['voices']): void {
  stages.set(on, { line, voices });
}

/** A line with no sound still has closures, rounded and wide vowels, and
 * pauses. Use the same ease, lead and end behaviour as the film tracks. */
function silent(text: string): MouthTrack {
  const keys: MouthKey[] = [];
  let t = 0;
  // Jaw, corners out, lips round, forward, upper, lower, press, lip to teeth.
  function shape(duration: number, jaw = 0, wide = 0, round = 0, funnel = 0, upper = 0, lower = 0, press = 0, fv = 0) {
    keys.push([t, jaw, wide, round, funnel, upper, lower, press, fv]);
    t += duration;
  }
  for (const part of text.toLowerCase().match(/sh|ch|th|ee|oo|[a-z]|[.!?,…]+\s*|\s+|[^\s'’]/gu) ?? []) {
    if (/^[.!?…]/.test(part)) shape(.25);
    else if (/^,/.test(part)) shape(.14);
    else if (/^\s/.test(part)) shape(.034, 5);
    else if (/[bmp]/.test(part)) shape(.082, 0, 0, 0, 0, 0, 0, 87);
    else if (/[vf]/.test(part)) shape(.076, 6, 15, 0, 0, 21, 0, 0, 67);
    else if (/[iey]/.test(part)) shape(.097, 33, 47, 0, 0, 13);
    else if (/[ouw]/.test(part)) shape(.102, 43, 0, 53, 35);
    else if (part === 'a') shape(.109, 64, 24, 0, 0, 7, 14);
    else if (/sh|ch/.test(part)) shape(.092, 16, 0, 19, 42, 17);
    else if (/[a-z]/.test(part)) shape(.061, 12, 14);
    else { shape(.108, 39, 19); shape(.08, 6, 0, 19); }
  }
  return { keys, words: [], length: t };
}

export class Speaking {
  private line: Utterance | null = null;
  private time = 0;
  private readonly lips = mouthPose();
  private reading?: MouthTrack;
  /** Position within the current spoken line. At 1 the caption may still
   * be up, but the actor has finished and is waiting for an answer. */
  progress = 0;

  face(scene: Object3D, dt: number, feel: FacePose | null, hero = false): FacePose | null {
    let stage: Stage | undefined;
    for (let o: Object3D | null = scene; o && !stage; o = o.parent) stage = stages.get(o);
    const said = stage?.line();
    if (!said || (said.who === 'tao') !== hero) { this.line = null; this.progress = 0; return feel; }
    const result = this.say(stage, said, this.line === said ? this.time : 0, feel);
    this.time += dt;
    return result;
  }

  /** A film can play a take directly on this stage, independently of
   * the dialogue overlay. Its own clock still runs without speakers. */
  film(scene: Object3D, said: Utterance, at: number, feel: FacePose): FacePose {
    return this.say(stages.get(scene), said, at, feel);
  }

  private say(stage: Stage | undefined, said: Utterance, at: number, feel: FacePose | null): FacePose {
    if (said !== this.line) { this.line = said; this.reading = undefined; }
    this.time = at;
    const lips = this.lips;
    lips.funnel = lips.upper = lips.lower = 0;
    const heard = stage?.voices?.mouth(said.voice, lips);
    if (heard == null) {
      const track = this.reading ??= silent(said.han || said.text);
      mouthAt(track, this.time, lips);
      this.progress = Math.min(1, this.time / (track.length || 1));
    } else {
      this.progress = heard;
      // Preserve the shaped SH in “sharp” and the lifted lip of an S.
      // A take driven only by the spectrum has neither channel.
      lips.funnel = Math.max(lips.funnel, .43 * lips.round);
      lips.upper = Math.max(lips.upper, .17 * lips.wide + .18 * lips.fv);
    }
    const out: FacePose = { ...feel };
    for (const key of MOUTH) {
      const rest = feel?.[key] ?? 0;
      // The track is normalized to the loudest vowel in this take. Ease
      // out toward it so an ordinary request never opens like a shout.
      const weight = key === 'jaw' ? .96 - .4 * lips.jaw : key === 'round' ? .72 : 1;
      out[key] = rest + (1 - rest) * lips[key] * weight;
    }
    return out;
  }
}
