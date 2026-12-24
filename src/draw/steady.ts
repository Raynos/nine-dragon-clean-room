// A picture that breaks off must not take the page with it. three.js counts how deep it is in a picture, and one that throws leaves that count where it was: the next
// picture then lists everything it draws anew, 1,300 things more every half second, until the memory is full, and he waits behind a cover that never lifts (23 December
// 2026: a light of the city he had left, src/zone/city/dress.ts). Here the count goes back, and whoever keeps failing is told once.

/** what this needs of three's renderer */
interface Inside { _callDepth?: number; _objects?: { _renderObjects?: { readonly size: number } & Partial<Iterable<Listed>> } }
interface Thing { name?: string; type?: string; visible?: boolean; parent?: Thing | null; isScene?: boolean }
interface Listed { object?: Thing; material?: { name?: string; type?: string }; camera?: { name?: string; type?: string } }
/** things three has a list of. All 26 stops of the city one after the other, on a computer: never more than 1,797, and 1,408 after the last (23 December 2026). More than this, and something is not
 *  given back when it goes (draw/ends.ts); a walk fails by it, since it is told as an error (tools/walk.mjs) */
export const MANY = 2500;
/** pictures in a row: about two seconds */
export const FAILS = 120;
/** pictures between two looks at the list */
export const LOOKS = 60;

/** what the list is full of: how many hang in no scene any more, how many are hidden, and most of all what, by what hangs in the scene itself and by material */
export function kinds(list: Iterable<Listed>, most = 8): string {
  let gone = 0, hidden = 0; const tops = new Map<string, number>(), by = new Map<string, number>(), more = (m: Map<string, number>, k: string): void => { m.set(k, (m.get(k) ?? 0) + 1); };
  for (const { object, material } of list) {
    let at: Thing | null | undefined = object, top = object, seen = true; while (at && !at.isScene) { if (at.visible === false) seen = false; top = at; at = at.parent; } if (!at) gone++; else if (!seen) hidden++;
    more(tops, `${at ? '' : 'gone '}${top?.name || top?.type || 'no name'}`); more(by, material?.name || object?.name || material?.type || 'no name');
  }
  const told = (m: Map<string, number>): string => [...m].sort((a, b) => b[1] - a[1]).slice(0, most).map(([k, n]) => `${n} ${k}`).join(', '); return `${gone} in no scene, ${hidden} hidden; under: ${told(tops)}; of: ${told(by)}`;
}

export class Steady {
  private fails = 0; private n = 0; private told = false; private gaveUp = false;
  constructor(private readonly renderer: unknown, private readonly o: { /** once: so many pictures in a row have failed, the last one with this */ fails(e: unknown): void; says?(line: string): void }) {}
  /** one picture. What it throws, this throws too */
  draws(picture: () => void): void {
    const r = this.renderer as Inside, depth = r._callDepth;
    try { picture(); this.fails = 0; this.gaveUp = false; } catch (e) { if (depth !== undefined) r._callDepth = depth; if (++this.fails >= FAILS && !this.gaveUp) { this.gaveUp = true; this.o.fails(e); } throw e; }
    if (++this.n % LOOKS || this.told) return; const list = r._objects?._renderObjects, many = list?.size ?? 0; if (many > MANY) { this.told = true; (this.o.says ?? console.error)(`too many things to draw: ${many}, and well under ${MANY} is right${list?.[Symbol.iterator] ? `. ${kinds(list as Iterable<Listed>)}` : ''}`); }
  }
}
