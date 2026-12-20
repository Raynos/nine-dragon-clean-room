import { SQUARE_Y } from '../ground/atlas';
import type { Game } from '../game/game';
import type { Offer } from './chapter';
import type { Passer } from '../town/game';
import { storyWave } from './encounters';

const CART = 'eighteen-steps:cart', DOOR = 'eighteen-steps:workshop-exit';
export const LANTERN_CART = { x:-3.27, y:SQUARE_Y-10, z:95 };
export const SHOE_FLAGS = ['shoes-open', 'shoes-returned'] as const;

/** Yee's family can go through Fei's back room before the guards notice.
 * If they want the cart as evidence instead, the guards hear the claim. */
export class Shoes {
  private departure = -Infinity;
  private origin = { x:3, z:93 };
  constructor(private g: Game) {
    const { x,y,z } = LANTERN_CART;
    g.fight.phys.addStatic([{ x, y:y+.71, z, hx:.56, hy:.71, hz:.78 }]);
  }
  get passed() { return this.cleared ? this.g.time - this.departure : 0; }
  get panel() { return this.public ? 0 : Math.min(1, this.passed * 1.65); }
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
      this.origin = { ...g.folk.of('yee').pos };
      this.departure = g.time;
      g.log.raise('shoes-returned');
      g.bark('fei.belt');
    }, { hold: .65 });
  }
  get people(): Passer[] {
    const resident = this.g.chapter?.stepsFire.resident, people: Passer[] = [];
    if (resident) people.push({ person: {id:'steps-tenant'}, pos:resident, facing: -1.74,
      job: this.g.chapter?.stepsFire.state.helped ? undefined : 'duck', walking: false, plain: true, age: 52, sex: 1 });
    const at = this.g.at('eighteen-steps:workshop');
    const daughter = {x:at.x+.92, z:at.z+.71};
    // The exit is dark beyond the doorway. When the cart is released instead,
    // Yee and his daughter set up shop beside it and stay through a reload.
    const family = (id:string, from:{x:number;z:number}, end:{x:number;z:number}, delay:number) => {
      const dx=end.x-from.x, dz=end.z-from.z, length=Math.hypot(dx,dz);
      const f=Math.min(1,Math.max(0,(this.passed-delay)*1.55/length));
      if (f===1&&!this.public) return;
      people.push({person:{id},pos:{x:from.x+dx*f,y:at.y,z:from.z+dz*f},
        walking:f>0&&f<1, facing:f<1?Math.atan2(dx,dz):-2.2, pace:1.55,
        ...(id==='yee'?{}:{age:41,sex:1,plain:true,holds:true})});
    };
    if (this.cleared) family('yee',this.origin,this.public?{x:-2.2,z:94.32}:{x:2.82,z:88.36},.45);
    family('lantern-daughter',daughter,this.public?{x:-1.93,z:95.68}:{x:3.2,z:88.36},1.37);
    return people;
  }
}
