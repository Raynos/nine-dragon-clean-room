// Zhen as mission 6 sees her when she is not in the finished fight: at work with her back to him, and in the exchange on the step (src/kit/exchange.ts),
// whose three blows are drawn with the finished fight's own clips. One body for all of it.
import type * as THREE from 'three/webgpu';
import type { Foe } from '../../foes/foe';
import type { Vec } from '../../core/hook';
import { ZHEN, ZhenBody } from '../../duel/body';
import type { OneHand } from '../../duel/zhen';
import { Worn } from '../../faces/worn';
import { create, type Hero } from '../../hero/hero';
import type { HeroState } from '../../hero/state';

export async function herBody(): Promise<Hero> {
  const b = create(ZHEN.params, ZHEN.seed, 'hero', { outfit: ZHEN.outfit });
  // (without her finished head she is there as well: a file that does not come may not stop the mission)
  await Worn.on(b, 'zhen').catch((e: unknown) => { console.warn('Zhen has no finished head:', e); }); return b;
}

/** the exchange's blows by the names her clips have: across, back, and the long thrust */
const NAMES: Readonly<Record<string, readonly string[]>> = { cut: ['across', 'back'], long: ['long'] };
/** her body on a foe whose mind is not the finished fight's: she reads from it what her clips need */
export class Fences {
  private readonly body: ZhenBody; private n = 0; private act: unknown = null;
  constructor(private readonly foe: Foe, hers: Hero) {
    const me = this, f = Object.create(foe, { act: { get() { const a = foe.act; if (!a) return null; if (a !== me.act) { me.act = a; me.n++; } const ids = NAMES[a.a.id] ?? ['across']; return Object.create(a, { a: { value: { ...a.a, id: ids[(me.n + 1) % ids.length] } } }); } } });
    this.body = new ZhenBody({ f, phase: 'comes', met: { side: 0, at: -9 }, coming: null, earnest: false, shown: 0 } as unknown as OneHand, hers);
  }
  draw(dt: number, him: Vec): void { this.body.draw(dt, him, this.foe.pos); }
}

/** she stands or walks somewhere, and has something else on her mind than him */
export class AtWork {
  private readonly st: HeroState; private t = 0;
  constructor(private readonly body: Hero, readonly at: { pos: Vec; facing: number }) { this.st = { pos: { ...at.pos }, facing: at.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true, tied: true }; }
  draw(dt: number): void { this.t += dt; const { st, at } = this; Object.assign(st.pos, at.pos); st.facing = at.facing; st.lookAt = { x: at.pos.x + Math.sin(at.facing + 0.5 * Math.sin(this.t * 0.7)) * 4, y: at.pos.y + 0.7, z: at.pos.z + Math.cos(at.facing + 0.5 * Math.sin(this.t * 0.7)) * 4 }; this.body.update(dt, st); }
}
export type Scene3 = THREE.Scene;
