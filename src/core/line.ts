// How fast is his line? Told by files the page has just fetched; nothing is fetched for it.
interface Fetched { readonly responseStart: number; readonly responseEnd: number; readonly transferSize?: number }
/** Mbit a second, from the first byte of the first of these files to the last byte of the last: the way there and back is not in it. Infinity: one of them lay in the browser's own store, or the browser doesn't tell */
export function mbit(files: readonly (Fetched | undefined)[]): number {
  if (!files.length || files.some((f) => !f?.transferSize || !f.responseStart)) return Infinity;
  const all = files as readonly Fetched[], ms = Math.max(...all.map((f) => f.responseEnd)) - Math.min(...all.map((f) => f.responseStart)); return ms > 0 ? all.reduce((n, f) => n + f.transferSize!, 0) * 8 / 1000 / ms : Infinity;
}
/** what the page knows of a file it fetched */
export const fetched = (url: string): Fetched | undefined => (typeof performance === 'undefined' || typeof location === 'undefined' ? undefined : (performance.getEntriesByName(new URL(url, location.href).href).at(-1) as PerformanceResourceTiming | undefined));
