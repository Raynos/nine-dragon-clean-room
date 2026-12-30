import { Vector3 } from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import { keeperIn, type Keeper, type KiteHand, type Silk } from '../../zone/neighbourhood/dragon-gate/silk';
import { KiteFlight } from './kite-flight';

interface Salute { caught(silk: Silk): void; both(): void }

/** A catch is part of the ordinary fixed-step flight. The rig may move
 * its knot to the rendered rib between steps without changing the result. */
export class KiteDay {
  private readonly flight = new KiteFlight();
  readonly pair = this.flight.pair;
  private readonly crown = new Vector3();
  private readonly axis = new Vector3();
  private readonly hand: KiteHand;
  private previous?: Keeper;
  private complete = false;

  constructor(private readonly game: Game, private readonly sky: Salute) {
    const { pos, vel } = game.hero;
    this.hand = { pos, vel, open: 0, facing: 0, st: 'move', grounded: true };
  }

  begin(): string | undefined {
    const shop = keeperIn(this.game.scene);
    const red = !!shop?.available('red'), jade = !!shop?.available('jade');
    this.flight.begin(red, jade);
    if (red && jade) return 'Bank left or right to catch a kite';
    if (red) return 'Bank left to catch the red kite';
    if (jade) return 'Bank right to catch the jade kite';
    return undefined;
  }

  end(): void { this.flight.end(); }

  tick(dt: number, open: number): void {
    const { hero, scene } = this.game, h = this.hand;
    h.pos = hero.pos; h.vel = hero.vel; h.open = open;
    h.st = hero.st; h.facing = hero.facing; h.grounded = hero.grounded;
    const shop = keeperIn(scene);
    const red = shop?.hook('red') ?? null, jade = shop?.hook('jade') ?? null;
    const both = !!(red && jade);
    if (both && !this.complete && shop === this.previous) this.sky.both();
    this.previous = shop;
    this.complete = both;
    const got = this.flight.tick(dt,h,red,jade);
    if (!got || !shop?.available(got)) return;
    const line = this.pair[got === 'red' ? 0 : 1].tail;
    this.game.sound(got === 'red' ? 'kite-red' : 'kite-jade', line[line.length-1]);
    shop.take(got);
    this.sky.caught(got);
  }

  seat(): void {
    if (!this.pair[0].held && !this.pair[1].held) return;
    const h = this.hand, canopy = this.game.him.umbrella;
    if (canopy?.visible) {
      h.crown = canopy.localToWorld(this.crown.set(0,.84,0));
      h.axis = this.axis.setFromMatrixColumn(canopy.matrixWorld,1).normalize();
    } else h.crown = h.axis = undefined;
    this.flight.seat(h);
  }
}
