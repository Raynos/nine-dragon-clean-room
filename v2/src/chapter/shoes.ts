import type { Game } from '../game/game';
import type { Offer } from './chapter';
import type { Passer } from '../town/game';
import { storyWave } from './encounters';

const CART = 'eighteen-steps:cart', DOOR = 'eighteen-steps:workshop-exit';
export const SHOE_FLAGS = ['shoes-open', 'shoes-returned'] as const;

/** Yee's family can go through Fei's back room before the guards notice.
 * If they want the cart as evidence instead, the guards hear the claim. */
export class Shoes {
  constructor(private g: Game) {}
  get active() { return this.g.log.step('empty-shoes')?.goal.do === 'activity'; }
  get public() { return this.g.log.flag('claim-cart'); }
  get cleared() { return this.g.log.flag('shoes-returned'); }
  get objective() {
    const { g } = this;
    if (!this.active) return null;
    if (!this.public) return { at: g.at(DOOR), text: 'Slide back Fei’s workshop panel to let the family through' };
    return { at: g.at(CART), text: g.log.flag('shoes-open') ? 'Give the lantern cart back to the family' : 'Drive the Visors off the impounded cart' };
  }
  tick() {
    const {g} = this;
    if (this.active && this.public && !g.log.flag('shoes-open') && !g.box && !g.framed) {
      storyWave(g, CART);
      if (g.fight.dens.cleared(CART)) g.log.raise('shoes-open');
    }
  }
  offer(add: Offer) {
    if (!this.active || this.cleared) return;
    const {g} = this;
    if (this.public && !g.log.flag('shoes-open')) return;
    add(g.at(this.public ? CART : DOOR), 1.85, this.public ? 'Cut the impound straps' : 'Unbolt the workshop', () => {
      g.log.raise('shoes-returned');
      g.bark('fei.belt');
    }, { hold: .65 });
  }
  get people(): Passer[] {
    const resident = this.g.chapter?.stepsFire.resident, people: Passer[] = [];
    if (resident) people.push({ person: {id:'steps-tenant'}, pos:resident, facing: -1.74,
      job: this.g.chapter?.stepsFire.state.helped ? undefined : 'duck', walking: false, plain: true, age: 52, sex: 1 });
    const at = this.g.at('eighteen-steps:workshop');
    if (this.cleared && !this.public) return people;
    people.push({person:{id:'lantern-daughter'}, pos: {x:at.x+.92,y:at.y,z:at.z+.71}, facing: -1.7,
      walking: false, age: 41, sex: 1, plain: true, holds: true});
    return people;
  }
}
