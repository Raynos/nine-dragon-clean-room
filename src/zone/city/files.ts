// Where the files of the whole city lie: the city itself, its floors for whoever walks (tools/zone/ways.mjs) and its land (tools/zone/land.mjs).
const HERE = import.meta.url, WAYS = import.meta.glob<string>('./ways/*.ways', { query: '?url', import: 'default', eager: true }), LAND = import.meta.glob<string>('./land/*.land', { query: '?url', import: 'default', eager: true });
/** Where the city's file lies: on the site beside this script's own folder, so that it is found from the main address as well. On a development server
 *  in .vite/films (`gh release download films -p '<file>' -D .vite/films`, once), or in the folder of this machine that `?from=` names */
export const folder = (): string => (import.meta.env.DEV ? new URLSearchParams(location.search).get('from') || new URL('../../../.vite/films', HERE).href : new URL('../films', HERE).href);
/** one pack, cut into files of at most 1.9 MB: <city>.ways, then <city>.1.ways and so on. None: its floors have not been felt */
export function waysFiles(city: string): string[] { const urls: string[] = []; for (let n = 0, u; (u = WAYS[`./ways/${city}.${n ? `${n}.` : ''}ways`]); n++) urls.push(u); return urls; }
export const landFile = (city: string): string | null => LAND[`./land/${city}.land`] ?? null;
