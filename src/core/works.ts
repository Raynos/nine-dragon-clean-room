/** A piece of work is done while a place loads. The start of the page counts them (pages/one/index.html): as long as there are new ones, however slowly, it is not opened anew. Only what comes to an end may count: pictures do not, for they go on being drawn while a shader hangs */
export const works = (): void => { const g = globalThis as { works?: number }; g.works = (g.works ?? 0) + 1; };
