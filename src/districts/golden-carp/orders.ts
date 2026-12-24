// Kwok's orders (story-v2/bosses-and-zone.md, "Kwok, the Carp"): he calls, twenty-six voices answer, and a second later it happens. Three words, and for each one side of the aisle where one is
// safe. Plain numbers, no renderer: orders-view.ts draws it, src/zone/open/kwok.ts lets it hurt.
import { KITCHEN } from './where';

export type Order = 'fire' | 'soup' | 'plates';
const { x0, x1, boards: [b0, b1] } = KITCHEN;
/** what each covers, from x to x in the house's own metres; what he calls; the share of a full health that it costs */
export const ORDERS: Readonly<Record<Order, { from: number; to: number; calls: string; takes: number }>> = {
  fire: { from: x0, to: 1.5, calls: '大火！ Fire!', takes: .16 },
  soup: { from: 1.5, to: b0, calls: '熱湯！ Hot soup!', takes: .14 },
  plates: { from: b1, to: x1, calls: '上菜！ Plates!', takes: .12 },
};
export const TIMES = { /** s from the call to what comes, and how long that is there */ warns: 1.5, burns: .8, /** s between two calls, in each round */ rests: [6.5, 7.5, 5.5], /** s from the first to the second of two in one breath */ next: 1.1 } as const;
export interface Coming { readonly what: Order; /** s since he called it; below 0: called in the same breath, and later */ t: number; done: boolean }

export class Orders {
  readonly all: Coming[] = []; private rest = 3; private turn = 0;
  /** `calls`: he says it aloud. In the third round nobody hears anything, and it happens all the same */
  constructor(private readonly calls: (what: readonly Order[], aloud: boolean) => void, /** it is there now, and touches whoever stands in it */ private readonly comes: (what: Order) => void) {}
  /** 1 to 3 by his health; `share` of it is left */
  static round(share: number): 1 | 2 | 3 { return share > .66 ? 1 : share > .33 ? 2 : 3; }
  tick(dt: number, share: number, him: { x: number }): void {
    for (const c of this.all) { const was = c.t; c.t += dt; if (was < TIMES.warns && c.t >= TIMES.warns) this.comes(c.what); if (c.t > TIMES.warns + TIMES.burns) c.done = true; }
    if (this.all.some((c) => c.done)) this.all.splice(0, this.all.length, ...this.all.filter((c) => !c.done));
    if (this.all.length || (this.rest -= dt) > 0) return; const round = Orders.round(share), first = this.next(him);
    // two in one breath are never the same, so that there is always somewhere to go
    const what: Order[] = round === 2 ? [first, first === 'fire' ? 'soup' : 'fire'] : [first]; what.forEach((w, i) => { this.all.push({ what: w, t: -i * TIMES.next, done: false }); }); this.calls(what, round < 3); this.rest = TIMES.rests[round - 1]!;
  }
  /** behind the boards nobody is safe for long: the plates go out where he stands; else fire and soup in turn */
  private next({ x }: { x: number }): Order { return x > b1 - .3 ? 'plates' : this.turn++ % 2 ? 'soup' : 'fire'; }
}
/** is he in it? */
/** (the coal hoist's men beaten, half the range is cold: from its middle on to the hall it is safe) */ export const COLD = (KITCHEN.z0 + KITCHEN.z1) / 2;
export const touches = (what: Order, { x, y, z }: { x: number; y: number; z: number }, cold = false): boolean => { const o = ORDERS[what]; return x > o.from && x < o.to && z > KITCHEN.z0 && z < (cold && what === 'fire' ? COLD : KITCHEN.z1) && y > -.5 && y < 1.1; };
