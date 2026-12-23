// Where the files of the whole city lie: the city itself, its floors for whoever walks (tools/zone/ways.mjs) and its land (tools/zone/land.mjs).
const HERE = import.meta.url, WAYS = import.meta.glob<string>('./ways/*.ways', { query: '?url', import: 'default', eager: true }), LAND = import.meta.glob<string>('./land/*.land', { query: '?url', import: 'default', eager: true }), RAISED = import.meta.glob<readonly string[]>('./land/*.raised.json', { import: 'default', eager: true });
/** Where the city's file lies: on the site beside this script's own folder, so that it is found from the main address as well. On a development server
 *  in .vite/films (`gh release download films -p '<file>' -D .vite/films`, once), or in the folder of this machine that `?from=` names */
export const folder = (): string => (import.meta.env.DEV ? new URLSearchParams(location.search).get('from') || new URL('../../../.vite/films', HERE).href : new URL('../films', HERE).href);
/** null: its floors have not been felt */
export const waysFile = (city: string): string | null => WAYS[`./ways/${city}.ways`] ?? null;
/** null: nobody has looked which of its pieces lie in the plane of the ground */
export const raisedIn = (city: string): readonly string[] | null => RAISED[`./land/${city}.raised.json`] ?? null;
export const landFile = (city: string): string | null => LAND[`./land/${city}.land`] ?? null;
