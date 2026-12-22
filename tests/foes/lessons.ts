// What each kind asks of the player, as a small scene that can be true or false. Each is played twice: with the kind as it
// is, and with its mind taken out, so that it has the same body and the same blows and nothing of its own. The second time
// it has to be false, or the scene proves nothing about the kind.
import { expect, it } from 'vitest';
import type { Foe } from '../../src/foes/foe';
import { OWN } from '../../src/foes/kinds';
import { yard, type Yard } from './yard';

export interface Scene { id: string; says: string; boxes?: Parameters<typeof yard>[0] extends infer O ? O extends { boxes?: infer B } ? B : never : never; level?: number; play(y: Yard): boolean | Promise<boolean> }

const holding = (id: string): (() => void) => {
  const all = OWN as Record<string, (typeof OWN)[string]>, was = all[id];
  all[id] = { ...was, mind: () => ({}) };
  return () => { all[id] = was; };
};
export function lesson(s: Scene): void {
  it(`${s.id}: ${s.says}`, async () => {
    const run = async () => s.play(await yard({ boxes: s.boxes, level: s.level ?? 6 }));
    expect(await run(), 'as it is').toBe(true);
    const back = holding(s.id);
    try { expect(await run(), 'with nothing of its own').toBe(false); } finally { back(); }
  }, 60_000);
}
/** nothing hurts the hero for good while a scene is looked at */
export function unhurt(y: Yard): void { y.fighter.hp = y.fighter.maxHp; }
/** run on, the hero whole all the while */
export function watch(y: Yard, secs: number, each?: () => boolean | void): boolean {
  return y.run(secs, () => { unhurt(y); return each?.() === true; });
}
/** one plain light cut of the sword (or a heavy one's weight behind it), from that side of him */
export const cut = (y: Yard, f: Foe, o: { heavy?: boolean; from?: 'front' | 'behind' | 'left' | 'right' } = {}) => {
  const a = f.facing + { front: Math.PI, behind: 0, left: -Math.PI / 2, right: Math.PI / 2 }[o.from ?? 'front'];
  return f.hit({ amount: Math.round(f.maxHp / f.kind.hp / 8), poise: o.heavy ? 4 : 1, knock: o.heavy ? 8 : 2.6, heavy: !!o.heavy, dx: Math.sin(a), dz: Math.cos(a) });
};
