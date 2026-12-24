// Beaten in the ring he goes down on one knee, and stays there until he is given a hand.
import type { Hero } from '../../hero/hero';
import type { HeroState } from '../../hero/state';
import type { Foe } from '../../foes/foe';

/** s until he is down, and until he stands again */ const DOWN = 0.9, UP = 0.8;
export class Knee {
  private t = 0; private risen: number | null = null;
  constructor(body: Hero, foe: Foe) {
    const own = body.update.bind(body);
    body.update = (dt: number, st: HeroState) => {
      if (foe.yielded) {
        this.t += dt; if (this.risen !== null) this.risen += dt; const { risen } = this, there = Math.min(this.t, DOWN); st.action = st.clip = st.stance = null; st.armed = false; st.grounded = true;
        if (risen !== null && risen > UP) { st.mode = 'move'; st.down = null; } else { st.mode = 'down'; st.down = { t: there + (risen ?? 0), up: risen === null ? Infinity : there, knee: true }; }
      }
      own(dt, st);
    };
  }
  up(): void { this.risen ??= 0; }
}
