// Her body in the grey room: a stand-in for the finished one (L18), on the clips of clips.ts. It reads the fight and decides nothing.
import type { Vec } from '../core/hook';
import { BLOW } from '../hero/anim/animator';
import { phaseOf } from '../hero/anim/blows';
import type { FacePose } from '../hero/anim/face';
import type { GangRole } from '../hero/gang';
import { create, type Hero } from '../hero/hero';
import type { HeroState } from '../hero/state';
import { Worn } from '../faces/worn';
import { M } from '../metrics';
import { learn, type ZhenClip } from './clips';
import { ROLL, TOUCH, type OneHand } from './zhen';

const PLUM = [0.12, 0.026, 0.075] as const, DARK = [0.03, 0.026, 0.036] as const, SILVER = [0.42, 0.42, 0.46] as const;
/** Zhen, wherever she is on this body: measures, seed and clothes (the films of M1 take her from here) */
export const ZHEN: GangRole = {
  seed: 701, params: { sex: 1, age: 38, height: 1.72, build: -0.35, muscle: 0.5, skin: 0.32, legRatio: 0.35, face: { jawWidth: -0.2, chin: 0.3, cheek: 0.6, brow: 0.2, browTilt: 0.4, fat: -0.5 } },
  outfit: { coat: { col: [...PLUM], trim: [...SILVER], hem: 0.12, flare: 0.16, sleeve: 1.7, sash: [...DARK], belt: null }, trousers: [...DARK], boots: { col: [...DARK], top: 1.2, sole: 0.02 }, bracers: null, scarf: null, hat: null, sword: true, hook: false, hair: { col: [0.012, 0.011, 0.012], style: 'long' } },
};
const CALM: FacePose = { smile: 0.18 }, MEANS: FacePose = { browDown: 0.35, squint: 0.2 };
/** her sword stays where it met his so long, and is so long coming down (s) */
const MEET = [0.2, 0.3] as const;

export class ZhenBody {
  readonly body: Hero;
  readonly st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true, tied: true };
  private cut = 9; private from = 0; private last: unknown = null; private phase = ''; private phaseT = 0;
  constructor(public her: OneHand, body?: Hero) {
    learn();
    this.body = body ?? create(ZHEN.params, ZHEN.seed, 'hero', { outfit: ZHEN.outfit });
  }
  /** the fight begins again, with another mind and the same body */
  begins(her: OneHand): void { this.her = her; this.cut = 9; this.last = null; this.phase = ''; this.phaseT = 0; }
  /** her finished head: it comes from files, and she stands there without it until then */
  async wears(): Promise<void> { await Worn.on(this.body, 'zhen'); }
  private clip(): { name: ZhenClip; u: number } | null {
    const { her } = this, { f } = her, a = f.act, now = f.fight.time, met = now - her.met.at, coming = a && !a.tell.struck ? null : her.coming, side = (s: number): ZhenClip => (s > 0.3 ? 'zhen turns left' : s < -0.3 ? 'zhen turns right' : 'zhen turns');
    if (her.phase === 'touch' && this.phaseT > 0.12) return { name: `zhen touch ${Math.min(3, her.shown)}` as ZhenClip, u: phaseOf(this.phaseT - 0.12, 0.16, TOUCH - 0.5, TOUCH) };
    if (coming) return { name: side(coming.side), u: Math.min(1, 1 - coming.left / 0.12) };
    // (her own blow is seen from its first moment, whatever she has just turned)
    if (met < MEET[0] + MEET[1] && !(a && !a.tell.struck)) return { name: side(her.met.side), u: phaseOf(met + 0.01, 0.01, MEET[0], MEET[0] + MEET[1]) };
    if (her.phase === 'rolls') return { name: 'zhen rolls', u: phaseOf(this.phaseT, 0.5, 0.7, ROLL) };
    if (a) { const { wind } = a.tell.attack, left = a.tell.strikeAt - now; return { name: `zhen ${a.a.id}` as ZhenClip, u: a.tell.struck ? phaseOf(wind + Math.max(0, a.t), wind, 0.09, wind + 0.09 + a.a.recover) : Math.max(0, 1 - left / (a.tell.strikeAt - a.tell.t0)) }; }
    return Math.hypot(f.vel.x, f.vel.z) > 0.4 ? null : { name: 'zhen rest', u: 1 };
  }
  /** `at`: where she is in this picture, between two ticks */
  draw(dt: number, him: Vec, at: Vec = this.her.f.pos): void {
    const { st, her } = this, { f } = her;
    if (her.phase !== this.phase) { this.phase = her.phase; this.phaseT = 0; } else this.phaseT += dt;
    if (f.struck !== this.last) { this.last = f.struck; if (f.struck) { this.cut = 0; this.from = Math.atan2(-f.struck.x, -f.struck.z); } } else this.cut += dt;
    st.pos.x = at.x; st.pos.y = at.y - M.bodySkin; st.pos.z = at.z; st.facing = f.facing; st.vel.x = f.vel.x; st.vel.z = f.vel.z; st.vel.y = 0; st.grounded = true;
    st.clip = this.clip(); st.action = null;
    st.blow = this.cut < BLOW.dur ? { from: this.from, t: this.cut, power: 0.8 } : null;
    st.face = her.earnest ? MEANS : CALM; st.lookAt = { x: him.x, y: him.y + 1.5, z: him.z };
    this.body.update(dt, st);
  }
  /** the point of her sword, in the world */
  point(to: { x: number; y: number; z: number }): void {
    const g = this.body.sockets.gripR; g.updateWorldMatrix(true, false);
    const e = g.matrixWorld.elements; to.x = e[4] * 0.825 + e[12]; to.y = e[5] * 0.825 + e[13]; to.z = e[6] * 0.825 + e[14];
  }
}
