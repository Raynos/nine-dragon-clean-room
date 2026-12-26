// On a phone the next district is built only shortly before he is there (BESIDE, held-back.ts), and on a slow line its files alone took ten seconds: 3.7 MB for the Night Market at 3 Mbit a second (25 December 2026).
// So they are fetched while he is still well away, one after the other, and left in the browser's own store, where the district finds them. Nothing is unpacked or kept here.
// ahead.json says which files of the catalogue each district asks for: tools/look/catalogue/ahead.mjs writes it down from the page itself. A file that is missing there only comes later, as before.
import list from './ahead.json';
import { stepFor } from '../../look/pictures';
import type { Near } from './held-back';

const files = import.meta.glob<string>('../../look/catalogue/**/*.{bin,ktx2}', { query: '?url', import: 'default', eager: true }), FILES = list as Readonly<Record<string, readonly string[]>>;
/** m: so far off its files are asked for. He runs 6.4 m a second */ export const EARLY = 75;
/** where a district's files lie; those that are in the page itself have no way to come */
export const filesOf = (id: string): string[] => (FILES[id] ?? []).flatMap((f) => { const url = files[`../../look/catalogue/${f}`]; return url && !url.startsWith('data:') ? [stepFor(url, true)] : []; });
const kept = async (url: string): Promise<void> => { const a = await fetch(url, { priority: 'low' }); if (!a.ok) throw new Error(`${a.status} for ${url}`); await a.arrayBuffer(); };

export class FilesAhead {
  private readonly had = new Set<string>(); private on = false;
  constructor(private readonly gets: (url: string) => Promise<void> = kept) {}
  /** asked again and again: the next file of whoever is nearest and not in. One at a time, so that what he needs now is not held up; what didn't come is asked for once more by the district itself */
  tick(near: readonly Near[]): void {
    if (this.on) return;
    for (const { id } of near.filter((n) => !n.in && n.d < EARLY).sort((a, b) => a.d - b.d)) { const url = filesOf(id).find((u) => !this.had.has(u)); if (!url) continue; this.on = true; this.had.add(url); this.gets(url).catch(() => undefined).finally(() => { this.on = false; }); return; }
  }
}
