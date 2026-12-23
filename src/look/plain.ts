// A picture that does not come never stops the page. three asks for each one once and then gives up, and whatever waits for it does too: a whole place did
// not open for one sheet of paper. Here it is asked for four times, waits as long as there is no network, and after that a plain one stands in its place.
import * as THREE from 'three/webgpu';

type Load = (url: string, done?: (x: HTMLImageElement) => void, on?: (e: ProgressEvent) => void, failed?: (e: unknown) => void) => HTMLImageElement;
/** what is cut out by its own picture (leaves, hair, cloth) is not seen at all then; the rest is a plain grey, and a relief is flat. The sheets of src/look/green are cut by their mesh:
 *  they have no holes, and would be black */
export const plainOf = (url: string): string => (/(leaves|cloth|awnings)\b[^/]*\.ktx2/i.test(url) ? '#77736c' : /leaf|leaves|card|hair|awning|cloth|fringe|sign|mask/i.test(url) ? '#0000' : /normal|relief|[-_]n\b/i.test(url) ? '#8080ff' : '#77736c');
export const plain = (url: string): HTMLImageElement => { const c = Object.assign(document.createElement('canvas'), { width: 4, height: 4 }), g = c.getContext('2d')!; g.fillStyle = plainOf(url); g.fillRect(0, 0, 4, 4); return c as unknown as HTMLImageElement; };
const online = (): Promise<void> => new Promise((r) => { if (navigator.onLine) r(); else addEventListener('online', () => r(), { once: true }); });

const RESTS: readonly number[] = [400, 1200, 3000];
/** the same for what is no plain picture: asked for four times, then its last fault is thrown */
export async function asked<T>(get: () => Promise<T>, rests = RESTS): Promise<T> {
  for (const rest of rests) { try { return await get(); } catch { await new Promise((r) => setTimeout(r, rest)); await online(); } }
  return get();
}
/** from now on, for every picture of the page. `rests`: ms before it is asked for again */
export function picturesCome(rests = RESTS, stand: (url: string) => HTMLImageElement = plain, loader: { load: Load } = THREE.ImageLoader.prototype as unknown as { load: Load }): void {
  const { load } = loader;
  loader.load = function (this: unknown, url, done, on, failed) {
    let n = 0; const go = (): HTMLImageElement => load.call(this, url, done, on, () => {
      const rest = rests[n++]; if (rest !== undefined) { void new Promise((r) => setTimeout(r, rest)).then(online).then(go); return; }
      console.warn(`this picture did not come, and a plain one stands in its place: ${url}`); try { done?.(stand(url)); } catch (e) { failed?.(e); }
    }); return go();
  };
}
