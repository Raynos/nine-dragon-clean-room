// What a tailor makes: his own coat's cut in other cloth and another edge. It changes how he looks and nothing else, so nobody is weaker for liking
// blue. The red scarf stays: by that everybody knows him. Rules and dye only: the tailor's place and the look at oneself are open/clothes.ts.
import type * as THREE from 'three/webgpu';
import { COURIER_OUTFIT, type RGB } from '../../hero/garments';
import type { Hero } from '../../hero/hero';
import type { Offer, Shop } from '../../mmo/state';
import clothesPart, { type Clothes } from '../parts/clothes';
import type { PictureId } from '../../ui/icons';
import type { Visit } from '../visit';

export interface Cloth { name: string; does: string; coat: RGB; edge: RGB; coins: number }
const OWN = 'own';
export const CLOTHS: Readonly<Record<string, Cloth>> = {
  [OWN]: { name: 'His own coat', does: 'Night blue, red edge', coat: COURIER_OUTFIT.coat.col, edge: COURIER_OUTFIT.coat.trim!, coins: 0 },
  slate: { name: 'Slate coat', does: 'Grey, white edge', coat: [0.105, 0.115, 0.125], edge: [0.42, 0.4, 0.36], coins: 40 },
  rust: { name: 'Rust coat', does: 'Rust brown, black edge', coat: [0.15, 0.05, 0.022], edge: [0.02, 0.018, 0.018], coins: 40 },
  jade: { name: 'Jade coat', does: 'Deep green, brass edge', coat: [0.014, 0.075, 0.055], edge: [0.34, 0.2, 0.06], coins: 80 },
  plum: { name: 'Plum coat', does: 'Dark plum, silver edge', coat: [0.075, 0.018, 0.062], edge: [0.36, 0.38, 0.42], coins: 80 },
  ink: { name: 'Ink coat', does: 'Black, gold edge', coat: [0.012, 0.012, 0.015], edge: [0.46, 0.29, 0.07], coins: 160 },
};
export const clothesOf = (visit: Visit): Clothes => visit.file.hero.get(clothesPart);

/** `shows`: he has it on now. The window shuts, and he looks at himself */
export function tailor(who: Pick<Shop, 'id' | 'name' | 'keeper' | 'word'>, visit: Visit, shows: () => void): Shop {
  const c = clothesOf(visit), has = (id: string): boolean => id === OWN || c.has.includes(id), on = (id: string): boolean => (c.on ?? OWN) === id;
  const wear = (id: string): boolean => { if (!has(id) || on(id)) return false; c.on = id === OWN ? null : id; shows(); return true; };
  return {
    ...who,
    get stock(): Offer[] {
      return Object.entries(CLOTHS).map(([id, k]) => ({ id, name: k.name, picture: id === OWN ? 'post-coat' : `coat-${id}` as PictureId, price: has(id) ? 0 : k.coins, does: k.does, about: 'Looks only: your gear stays as it is', not: on(id) ? 'You wear it' : null, ...(has(id) && !on(id) ? { wear: () => wear(id) } : {}) }));
    },
    buy(id) { if (!CLOTHS[id] || has(id) || !visit.earner.spend(CLOTHS[id].coins)) return false; c.has = [...c.has, id]; return wear(id); },
  };
}

/** what his coat was before anybody dyed it, by its colours in memory */
const FIRST = new WeakMap<THREE.BufferAttribute, Float32Array>();
/** Dyes the coat on his body. Its cloth is blue and its edge is red, and shade only makes both darker: so each point is told by which is stronger, and
 *  keeps its shade. Null: his own */
export function dye(him: Pick<Hero, 'costume' | 'meshes'>, id: string | null): void {
  const to = CLOTHS[id ?? OWN] ?? CLOTHS[OWN], from = CLOTHS[OWN];
  for (const { mesh, first, end } of him.costume.filter((c) => c.part === 'coat')) {
    const at = (him.meshes.find((m) => m.name === mesh) as THREE.Mesh | undefined)?.geometry.getAttribute('color') as THREE.BufferAttribute | undefined; if (!at) continue;
    let was = FIRST.get(at); if (!was) FIRST.set(at, (was = Float32Array.from(at.array)));
    for (let v = first; v < end; v++) { const n = v * at.itemSize, edge = was[n] > was[n + 2], [a, b] = edge ? [from.edge, to.edge] : [from.coat, to.coat]; for (let i = 0; i < 3; i++) at.array[n + i] = (was[n + i] / a[i]) * b[i]; }
    at.needsUpdate = true;
  }
}
