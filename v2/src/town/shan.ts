// Shan's day off. Keep the spoken shapes, jaw and natural blink on their
// original tracks. A cut or a skipped line leaves no pending animation.
import type { FacePose } from '../hero/anim/face';
import type { Words } from '../quests/words';

type Expression = Pick<FacePose, 'smile' | 'smileL' | 'smileR' | 'squint' | 'browUp' | 'browUpL' | 'browUpR' | 'browDown' | 'browSad' | 'wideEyes'>;

export function bookFace(id: Words['id'], age: number, choosing: boolean): Expression | null {
  const beat = (at: number, width: number) => Math.exp(-(((age - at) / width) ** 2));
  const warmth = (strength: number, left = 0): Expression => ({ smile: strength, smileL: left, squint: 0.19 * strength });
  switch (id) {
    case 'shan.book': return { ...warmth(0.17, 0.18), browUpR: 0.18 + beat(0.58, 0.27) * 0.23 };
    case 'you.ear': return { smileL: 0.18, browUp: beat(0.41, 0.29) * 0.32 };
    case 'shan.other-ear': return warmth(0.27 + 0.34 * beat(0.33, 0.31), 0.11);
    case 'you.book': case 'shan.line': return { smile: 0.14, browDown: 0.16 * beat(0.56, 0.49) };
    case 'you.jobs': return { ...warmth(0.21, 0.14), browUpL: 0.19 };
    case 'shan.blank': case 'shan.deal': return { ...warmth(0.34 + beat(0.3, 0.21) * 0.17), browUpR: 0.26 };
    case 'you.off': return { smile: 0.14, browUp: 0.13 };
    case 'shan.sleep': return warmth(0.065 + 0.4 * beat(1.09, 0.52), 0.11);
    case 'you.sunrise': return { ...warmth(0.21), browUpR: 0.29 };
    // Rehearsing the knock. Leave him still listening, trying to hold the
    // impression for as long as it takes the Courier to choose an answer.
    case 'shan.door': {
      if (choosing) return { ...warmth(0.31, 0.16), browUpR: 0.41 + 0.043 * Math.sin(age * 1.47), browUpL: 0.07 };
      return { ...warmth(0.22, 0.11), browUpR: 0.27 + 0.19 * beat(0.96, 0.37), browDown: 0.15 * beat(1.74, 0.41) };
    }
    case 'you.fishing': return { ...warmth(0.25 + 0.25 * beat(1.12, 0.44)), browUpL: 0.26 };
    case 'shan.pier': return { smileL: 0.21, squint: 0.18, browUpR: 0.48 };
    case 'you.bucket': return { ...warmth(0.33 + 0.26 * beat(0.74, 0.24)), browUp: 0.19 };
    case 'shan.bucket': return warmth(0.35 + beat(0.44, 0.32) * 0.31, 0.1);
    case 'you.nothing': case 'shan.again': return { wideEyes: 0.16, browUp: 0.32 + beat(0.23, 0.18) * 0.25, smileR: 0.13 };
    case 'you.again': return { ...warmth(0.37, 0.14), browUpR: 0.26 };
    case 'shan.good': return warmth(0.29 + beat(0.32, 0.26) * 0.37, 0.08);
    case 'you.knocking': case 'shan.knock': return { smileL: 0.19, smile: 0.09, browSad: 0.13 };
    case 'you.beside': return { smile: 0.19, browSad: 0.16 * beat(0.42, 0.31) };
    case 'shan.beside': return { ...warmth(0.13 + 0.2 * beat(1.32, 0.57), 0.06), browSad: 0.14 };
    default: return null;
  }
}
