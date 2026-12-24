/** A piece of work is done while a place loads. The start of the page counts them (pages/one/index.html): as long as there are new ones, however slowly, it is not opened anew. Only what comes to an end may count: pictures do not, for they go on being drawn while a shader hangs */
export const works = (): void => { const g = globalThis as { works?: number }; g.works = (g.works ?? 0) + 1; };

/** What a place is made of while it loads, for the loading screen (pages/one/loading.ts): cells and pieces of its streets, people cut and dressed, shaders the chip has made, lamps whose light is in. Only counted: nobody here knows how many there will be */
export type Kind = 'streets' | 'people' | 'shaders' | 'lamps';
/** so many more of them are there. It may go on in play: whoever shows it counts from where he began */
export const did = (kind: Kind, n = 1): void => { const g = globalThis as { made?: Partial<Record<Kind, number>> }, all = (g.made ??= {}); all[kind] = (all[kind] ?? 0) + n; };
