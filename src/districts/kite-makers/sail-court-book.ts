// The district can be visible from well outside its street and it may be
// dressed before the open city has begun. Borrow only the live visit. No
// zone interaction or timer is needed to see what happened to the bundle.
import { nameOf } from '../../zone/finds';
import type { Visit } from '../../zone/visit';

const parcel = nameOf('kite-makers', 'find', 'ground');
type Book = Pick<Visit, 'won' | 'hour' | 'city'>;
const visits = new WeakMap<object, { visit: Book; patched(): boolean }>();

export function lend(scene: object, visit: Book): () => void {
  let count = -1, repaired = false;
  const entry = {
    visit,
    patched() {
      // A hero's finds only grow. Switching heroes starts a new visit.
      const list = visit.won.finds;
      if (list.length !== count) { count = list.length; repaired = list.includes(parcel); }
      return repaired;
    },
  };
  visits.set(scene, entry);
  return () => { if (visits.get(scene) === entry) visits.delete(scene); };
}
export const onRoof = (scene: object) => visits.get(scene);
