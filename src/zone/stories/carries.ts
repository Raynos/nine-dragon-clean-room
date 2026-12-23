// Somebody of a side story on his back, over real ground. The weight, what his hands may still do and how he bends under it are the kit's (kit/carry.ts);
// here it is one of the story's own people: the body that stood there a moment ago gets up on to him, and stands there again where he lets it down.
//
//   const back = new Carries(t);                     once, in the story's `begin`
//   back.up('who', 45)                               half a second on one spot; `true` behind it: he has them already (after a reload)
//   back.draw(dt)                                    in the draw of the act, whatever the step is: it costs nothing while nobody is up there
//   back.down({ x, z, facing })                      there; without a place on the clear floor before him. Null: no floor, or he is in the air
//   back.off()                                       nobody is up there any more, at once: `end` of the act and of the story
//
// While somebody is on his back he can't draw his sword and doesn't dodge, but he jumps, climbs, hooks and glides. A fall costs only him.
import type { Vec } from '../../core/hook';
import { lendHat, seat, setDown } from '../../kit/people';
import type { Spot } from './cast';
import type { Tools } from './story';

/** the wind on their clothes while he stands, and how much more of it a fall brings */
const WIND = { x: 0.6, y: 0, z: 0.3 }, FALLS = 0.4;
export class Carries {
  private is: string | null = null;
  constructor(private readonly t: Pick<Tools, 'cast' | 'o'>) {}
  /** who is up there now */
  get who(): string | null { return this.is; }
  /** he is still getting them up or down */
  get busy(): boolean { return this.t.o.game.hero.busy; }
  up(who: string, kilos: number, now = false): boolean {
    const { cast, o: { game } } = this.t; if (this.is || !cast.made(who) || !game.hero.take({ id: who, kilos, how: 'back' }, now)) return false;
    this.is = who; game.armed = false; /* (no longer one of those who stand about: the story's cast leaves the body to this) */ cast.hide(who); cast.get(who).body.group.visible = true; return true;
  }
  draw(dt: number): void {
    const { is, t: { cast, o: { game: { hero, him } } } } = this; if (!is) return; const { body } = cast.get(is), there = him.group.visible;
    // (with his hat on his own head its brim would be in their face)
    body.group.visible = there; lendHat(him, body); seat(body, him, 'onBack', hero.facing, dt, 0, { ...WIND, y: hero.grounded ? 0 : -hero.vel.y * FALLS });
  }
  down(at?: Spot): Vec | null {
    const { is, t: { cast, o: { game: { hero } } } } = this; if (!is) return null; const put = hero.giveBack(); if (!put) return null;
    const to = at ?? { ...put[0]!.at, facing: hero.facing + Math.PI }; this.leaves(); const s = cast.put(is, to); setDown(s.body, s.pos, s.facing); return { ...s.pos };
  }
  off(): void { if (!this.is) return; const { is, t: { cast, o: { game: { hero } } } } = this; hero.empty(); this.leaves(); cast.hide(is); }
  private leaves(): void { this.is = null; lendHat(this.t.o.game.him, null); }
}
