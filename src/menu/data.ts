// A menu as data: a page is a title and some rows, and a row is one of seven kinds. menu.ts draws them all and works
// them by keyboard, gamepad and touch, so a new page never has to think of any of the three.

/** opens another page */
export interface Go { go: string; note?: string; open: () => Page; main?: boolean; off?: boolean }
/** does something at once */
export interface Act { act: string; note?: string; do: () => void; main?: boolean; off?: boolean; /** what cannot be taken back is held this long (s). Nothing here asks "are you sure" */ hold?: number }
export interface Slide { slide: string; lo: number; hi: number; step: number; get: () => number; set: (v: number) => void; /** how it is written. Usually a per cent */ say?: (v: number) => string }
export interface Pick { pick: string; note?: string; of: readonly (readonly [value: string, text: string])[]; get: () => string; set: (v: string) => void }
/** waits for a key. `set` says what came of it */
export interface Key { key: string; get: () => string; set: (code: string) => string }
export interface Text { text: string; quiet?: boolean; /** a warning */ bad?: boolean }
export interface Head { head: string }
export type Row = Go | Act | Slide | Pick | Key | Text | Head;

export interface Page {
  /** its name, for good: tests and the walk find it by this */
  id: string;
  title: string;
  han?: string;
  /** asked again after everything that is done here */
  rows: () => Row[];
  /** the first page of all: nothing lies behind it */
  first?: boolean;
  /** what going back does, when it is more than the page before */
  back?: () => void;
}
/** rows that can be chosen */
export type Live = Exclude<Row, Text | Head>;
export const isLive = (r: Row): r is Live => !('text' in r) && !('head' in r) && !(('go' in r || 'act' in r) && r.off);
