import { Vector3 } from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import { keeperIn, type Keeper, type KiteHand, type Silk, type KitePose } from '../../zone/neighbourhood/dragon-gate/silk';
import { Parcel } from './kite-sash';
import { KiteFlight } from './kite-flight';

interface Salute { caught(silk: Silk): void; both(): void }

/** A catch is part of the ordinary fixed-step flight. The rig may move
 * its knot to the rendered rib between steps without changing the result. */
export class KiteDay {
  private readonly flight = new KiteFlight();
  readonly pair = this.flight.pair;
  readonly paper: KitePose[] = [...this.pair];
  private readonly parcels = this.pair.map(sail => new Parcel(sail));
  private clock = 0;
  private readonly crown = new Vector3();
  private readonly axis = new Vector3();
  private readonly tip = new Vector3();
  private rib = -1;
  private forward = false;
  private readonly hand: KiteHand;
  private previous?: Keeper;
  private complete = false;

  constructor(private readonly game: Game, private readonly sky: Salute) {
    const { pos, vel } = game.hero;
    this.hand = { pos, vel, open: 0, facing: 0, st: 'move', grounded: true };
  }

  begin(): string | undefined {
    this.rib = -1;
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
    this.clock += dt;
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
    this.onRib();
    const shop = this.previous;
    for (let i = 0; i < 2; i++) {
      const sail = this.pair[i]!;
      this.paper[i] = this.parcels[i]!.show(this.game, sail, shop?.parcel?.(sail.silk) ?? null, this.clock);
    }
  }

  private onRib(): void {
    if (!this.pair[0].held && !this.pair[1].held) return;
    const h = this.hand, canopy = this.game.him.umbrella;
    if (canopy?.visible) {
      h.crown = canopy.localToWorld(this.crown.set(0,.84,0));
      h.axis = this.axis.setFromMatrixColumn(canopy.matrixWorld,1).normalize();
      const tips = canopy.frame?.layout.tips;
      if (tips?.length) {
        // The fixed step knows when the wind stops lifting. The
        // animated ribs need a little longer to finish closing.
        h.open = this.game.him.anim.umbrella;
        // Once the knot has slid out to a tip it stays on that same
        // moving vertex through gusts, the dive and the handoff.
        const cloth = canopy.geometry.getAttribute('position');
        if (this.rib < 0) {
          // When he turns to look along the shaft, the leading rib
          // takes the wish. Otherwise the outer rib on the bank does.
          // Keep it tied to the same cane if the player changes view.
          this.forward = !!this.game.eyeLevel;
          const side = this.pair[0].held ? -1 : 1;
          const angle = this.forward ? this.game.him.group.rotation.y : h.facing + side*.18;
          const x = this.forward ? Math.sin(angle) : -side*Math.cos(angle);
          const z = this.forward ? Math.cos(angle) : side*Math.sin(angle);
          let best = -Infinity;
          for (const i of tips) {
            const p = this.tip.fromBufferAttribute(cloth,i).applyMatrix4(canopy.matrixWorld);
            const dot = p.x*x + p.z*z;
            if (dot > best) { best = dot; this.rib = i; }
          }
        }
        this.tip.fromBufferAttribute(cloth,this.rib).applyMatrix4(canopy.matrixWorld);
        this.flight.seat(h,this.tip,this.forward);
        return;
      }
    } else h.crown = h.axis = undefined;
    this.flight.seat(h);
  }
}
