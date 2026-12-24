// A face stands above the talk's box, never behind it. The box says how high it reaches (src/talk/box.ts): a choice takes far more room than a line, the more
// so on a phone. Whoever sets the picture of a talk sends it through here with the faces in it, and it is tilted by no more than it has to be; where the room
// over the box is too low for a whole face, the angle opens as well. The lens stays where it is, so nothing can come between.
import type { Lens } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import { endless } from '../core/ends';

/** where the box and the replies over it begin, as a share of the picture's height from its top; 1: there is none */
export const talkBox = { top: 1 };

/** the crown and the chin, from the eyes (m) */
const CROWN = 0.17, CHIN = -0.14;
/** so much of the picture's half height stays free over the crown and under the chin */
const OVER = 0.05, UNDER = 0.06;
/** no wider than this (degrees), and how briskly it follows a box that grows (1/s) */
const WIDEST = 68, FOLLOWS = 9;

export class AboveBox {
  private top = 1;
  /** @param faces the eyes of everybody whose face has to be seen; @param cut the picture is a new one, or the first */
  over(dt: number, lens: Lens, faces: readonly Vec[], cut = false): Lens {
    this.top = cut ? talkBox.top : this.top + (talkBox.top - this.top) * (1 - Math.exp(-FOLLOWS * dt));
    if (this.top > 0.995 || !faces.length) return lens;
    const low = 1 - 2 * this.top + UNDER, high = 1 - OVER, { eye, look } = lens; let tv = Math.tan((lens.fov * Math.PI) / 360); const most = Math.max(tv, Math.tan((WIDEST * Math.PI) / 360));
    const at = (f: Vec, up: number): number => Math.atan2(f.y + up - eye.y, Math.max(0.05, Math.hypot(f.x - eye.x, f.z - eye.z)));
    const chin = Math.min(...faces.map((f) => at(f, CHIN))), crown = Math.max(...faces.map((f) => at(f, CROWN)));
    // (the picture looks up by `pitch`: the crown wants it over one height, the chin under another)
    let least = 0, room = 0, turns = 0;
    for (;;) { if (++turns > 1000) { endless('the lens over the box of a talk', 1000); return lens; } least = crown - Math.atan(high * tv); room = chin - Math.atan(low * tv); if (least <= room || tv >= most) break; tv = Math.min(most, tv * 1.03); }
    // (too near even so: the chin matters less than the eyes, but the box may not have them)
    const pitch = least <= room ? Math.min(room, Math.max(least, look.pitch)) : (least + room) / 2;
    return { ...lens, look: { yaw: look.yaw, pitch }, fov: (Math.atan(tv) * 360) / Math.PI };
  }
}
