// Every kind there is, found by folder: a file here that exports `kind` is one. Adding one edits nothing else.
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import type { Foe } from '../foe';
import type { OwnKind } from '../mind';

const files = import.meta.glob<{ kind?: OwnKind }>('./*.ts', { eager: true });
const order = ['gang', 'company', 'machine', 'works', 'cutoff', 'hired', 'zhen'];
/** by the levels they are met at, one family after another */
export const OWN: Readonly<Record<string, OwnKind>> = Object.fromEntries(Object.values(files).flatMap((m) => (m.kind ? [m.kind] : []))
  .sort((a, b) => order.indexOf(a.family) - order.indexOf(b.family) || a.levels[0] - b.levels[0] || a.id.localeCompare(b.id)).map((k) => [k.id, k]));
export const OWN_IDS = Object.keys(OWN);

/** one of them, there */
export function send(fight: Fight, id: string, level: number, at: Vec, o: ConstructorParameters<typeof Foe>[5] = {}): Foe {
  const own = OWN[id];
  if (!own) throw new Error(`no such kind of foe: ${id}. There are ${OWN_IDS.join(', ')}`);
  // (the plain foe's own list wants a name it knows; with `own` nothing of that one is used)
  return fight.spawn('cleaver_boy', level, at, { ...o, own });
}
