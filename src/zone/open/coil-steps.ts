// Pin the wire as its white lead passes through the fork. Three circuits
// restore the little fan. A player passing through keeps the whole stair.
import type { Playing } from '../../../pages/one/types';
import { bench, FORK, shaftOf, work, type Shaft } from '../../districts/coil-steps/where';
import type { Part } from '../open';

// A press still has to be on the offered side of the landing. Allow
// a little more room to move once someone has taken the treadle.
const REACH = .91;

export class Turns {
  caught = 0;
  missed = false;
  private last: number;
  private idle = 0;
  private rest = 0;
  constructor(readonly shaft: Shaft) {
    // Leave enough lead for the first call, even when somebody takes
    // the treadle just as the mark passes the fork.
    this.last = Math.floor(shaft.turns + .5);
    if (shaft.turns > this.last + .44) this.last++;
  }
  get done(): boolean { return this.caught === 3; }
  get ready(): boolean {
    const p = this.shaft.turns;
    return !this.done && Math.round(p) > this.last && Math.abs(p - Math.round(p)) < FORK;
  }
  tick(dt: number): boolean {
    this.idle += dt;
    this.rest = Math.max(0, this.rest - dt);
    this.shaft.turns += dt / (this.missed ? 2.35 : this.shaft.fitted ? 1.51 : 1.99 - this.caught * .12);
    return this.idle >= 16;
  }
  pin(): 'miss' | 'caught' | null {
    if (this.done || this.rest > 0) return null;
    const here = Math.round(this.shaft.turns);
    if (here <= this.last) return null;
    const caught = this.ready;
    this.idle = 0;
    this.rest = .35;
    this.last = here;
    this.missed = !caught;
    if (!caught) return 'miss';
    this.caught++;
    if (this.done) this.shaft.fitted++;
    return 'caught';
  }
}

export default {
  id: 'coil-steps', places: ['coil-steps'],
  begin(o) {
    const { game, mmo, fight, clock } = o, { hero } = game;
    let retired = false, active: Playing | undefined;
    const tell = (text: string) => mmo.note({ type: 'say', text });
    const safe = () => !retired && !hero.dead && hero.grounded && !hero.busy && !hero.how &&
      !fight.fighting && !fight.fighter.down && o.near(work, 1.44);
    const name = () => clock.between(6, 20) ? 'Ah So' : 'Uncle Chung';
    function take() {
      const shaft = shaftOf(hero);
      if (!shaft || shaft.running || active || !safe() || !o.calm || !o.near(work, REACH)) return;
      const turns = new Turns(shaft);
      let stopped = false;
      const here = () => !stopped && shaftOf(hero) === shaft && safe();
      const playing: Playing = {
        hands: 'all',
        get count() { return 'Fan coil ' + turns.caught + '/3 · ' + (turns.ready ? 'Pin now' : turns.missed ? 'Slower turn' : 'Watch the stripe'); },
        use: () => ({
          at: work, word: turns.ready ? 'Pin now' : 'Wait for brass',
          press() {
            if (!here() || active !== playing) return;
            const pin = turns.pin();
            if (!pin) return;
            game.sound(pin === 'miss' ? 'rattle' : 'lever', bench);
            if (pin === 'miss') tell(name() + ' · Early. I’ll ease off the treadle.');
          },
        }),
        tick(dt) {
          if (!here()) return 'lost';
          if (turns.done) return 'done';
          return turns.tick(dt) ? 'lost' : 'on';
        },
        skip() { stopped = true; },
        stop() {
          stopped = true;
          if (active !== playing) return;
          active = undefined;
          shaft.running = false;
          shaft.turns %= 1;
        },
      };
      if (!o.plays(playing, result => {
        if (result !== 'done' || retired || !turns.done) return;
        tell(name() + (shaft.fitted === 1 ? ' · There. Feel that breeze? The little fan lives.' : ' · Hear it pick up? That’s the fast winding.'));
      })) return;
      active = playing;
      shaft.running = true;
      tell(name() + ' · Pin the white stripe at the top three times. Step away to leave.');
    }
    o.marks([{ id: 'winder', kind: 'activity', at: work, name: 'Winding bench', over: null }]);
    o.offers([{ id: 'winder', at: work, reach: REACH, word: 'Wind a fan coil', press: take }]);
    return { end() { retired = true; active?.stop(); } };
  },
} satisfies Part;
