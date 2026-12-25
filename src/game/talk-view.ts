// The lens of a talk that may be begun from anywhere: with somebody at a wall, on steps, on a chair or in a queue, while others walk by. Nobody
// sets a picture by hand. A place makes one for each talk and gives it as the beat's lens:
//   const view = new TalkView(game), talk = game.talk(id);
//   return { ...talk, hands: 'none', lens: (dt) => view.lens(dt, { who: them, speaks: 'who', others }), stop() { view.stop(); talk.stop(); } };
import type { Game, Lens } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import { clearWay, talksTo } from '../town/clearing';
import { AboveBox } from './above-box';
import { between, type Other, type Seen, TalkLens } from './talk-lens';

/** somebody in the talk: their feet, and how high their eyes are over them (m): 1.55 if it is left out, about 1.2 on a chair */
export interface InTalk { readonly pos: Vec; readonly eyes?: number }
export interface Now {
  /** whoever of them has the word; while he has it himself, whoever he answers */ who: InTalk;
  /** whose words are on the screen. Left out: `who`'s */ speaks?: 'who' | 'hero' | null;
  /** he has something to choose now */ choices?: boolean;
  /** everybody else near by, those of the talk who have not got the word among them. `vel` for whoever walks, `r` for an umbrella or a load */ others?: readonly Other[];
  /** how the talk's lamp hangs here, if not as ever */ light?: Pick<Filmed, 'much' | 'up'>;
}
const EYES = 1.55, HIS = 1.5, NEAR = 0.06, REACH = 12;
const eyes = (p: Vec, to: Vec, up: number): Vec => { const d = Math.hypot(to.x - p.x, to.z - p.z) || 1; return { x: p.x + ((to.x - p.x) / d) * 0.06, y: p.y + up, z: p.z + ((to.z - p.z) / d) * 0.06 }; };

/** the picture of the talk there is now: from where, and the faces in it */
let shown: Filmed | null = null;
/** the same of a scene that holds its own lens: it says so in each picture, and says null when it is over. `much`: so much of the lamp, 1 is a talk's; `up`: so high over their eyes it hangs (m). Under a wide hat it has to hang low */
export interface Filmed { eye: Vec; faces: readonly Vec[]; much?: number; up?: number }
let filmed: Filmed | null = null;
export function films(now: Filmed | null, /** whose metres these are */ at?: Pick<Game, 'cityOf'>): void { filmed = now && inCity(now, at); }
/** The lamp hangs in the city. A place with metres of its own told it theirs, and so it hung somewhere far off, and the face stayed black */
const inCity = (now: Filmed, at?: Pick<Game, 'cityOf'>): Filmed => (at?.cityOf ? { ...now, eye: at.cityOf(now.eye), faces: now.faces.map((f) => at.cityOf!(f)) } : now);
/** for the light on them (zone/city/key-light.ts); null: nobody talks */
export const talkShown = (): Filmed | null => shown ?? filmed;
/** Does somebody of the crowd at `p` stand before a face of the talk that is on the screen, or in its lens? With an umbrella they take more room, and more
 *  height. A crowd that does not walk asks this and leaves them out of the picture; the lens itself knows only of those it is told about (`others`) */
export function beforeTalk(p: Vec, umbrella = false): boolean {
  if (!shown) return false; const { eye, faces } = shown, r = umbrella ? 0.8 : 0.36, high = umbrella ? 2.5 : 1.85;
  return (Math.hypot(p.x - eye.x, p.z - eye.z) < r + 0.15 && Math.abs(p.y + 1 - eye.y) < 1.6) || faces.some((f) => between(eye, f, p, r, 0, high) || (umbrella && Math.hypot(p.x - f.x, p.z - f.z) < 0.7));
}

export class TalkView {
  readonly talk: TalkLens; private readonly above = new AboveBox(); private pose: unknown = null; private high = 0;
  private him: InTalk | null = null;
  constructor(private readonly game: Pick<Game, 'hero' | 'cam' | 'camera' | 'cityOf'>) { this.talk = new TalkLens(game.hero.place.phys); }
  /** once a picture. Null: they stand in each other, and his own lens has it */
  lens(dt: number, { who, speaks = 'who', choices = false, others = [], light }: Now): Lens | null {
    const { talk, game: { hero, cam, camera } } = this, h = hero.pos, a = who.pos, foot: Seen = { eye: { ...cam.eye }, look: { ...cam.look }, yaw: cam.yaw, fov: cam.fov, roll: 0 };
    // (a head that nods is no reason for the picture to nod)
    const up = who.eyes ?? EYES; this.high = this.him === who ? this.high + (up - this.high) * (1 - Math.exp(-3 * dt)) : up; this.him = who;
    const now = { id: who, who: { feet: a, eyes: eyes(a, h, this.high) }, hero: { feet: h, eyes: eyes(h, a, HIS) }, speaks, choices, brief: false, others: others.filter((o) => Math.hypot(o.x - h.x, o.z - h.z) < REACH) };
    talk.update(dt, now, foot, camera.aspect); cam.yaw = foot.yaw; if (!talk.pose) { shown = null; talksTo(a); return null; }
    shown = inCity({ eye: foot.eye, faces: talk.view === 'hero' ? [now.hero.eyes] : talk.view === 'who' ? [now.who.eyes] : [now.who.eyes, now.hero.eyes], ...light }, this.game);
    // (whoever of the crowd walks between all the same goes out in a fine grain)
    talksTo(a); clearWay(foot.eye, talk.view === 'hero' ? now.hero.eyes : now.who.eyes);
    const cut = this.pose !== talk.pose; this.pose = talk.pose;
    return this.above.over(dt, { eye: foot.eye, look: foot.look, fov: foot.fov, near: NEAR, hero: !talk.pose.own }, talk.view === 'hero' ? [now.hero.eyes] : [now.who.eyes], cut && talk.cuts > 0);
  }
  stop(): void { shown = null; talksTo(null); clearWay({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); }
}
