// A picture that does not come never stops the page. three asks for each one once and then gives up, and whatever waits for it does too: a whole place did
// not open for one sheet of paper. Here it is asked for four times, waits as long as there is no network, and after that a plain one stands in its place.
import * as THREE from 'three/webgpu';

type Load = (url: string, done?: (x: HTMLImageElement) => void, on?: (e: ProgressEvent) => void, failed?: (e: unknown) => void) => HTMLImageElement;
/** what is cut out by its own picture (leaves, hair, cloth) is not seen at all then; the rest is a plain grey, and a relief is flat */
export const plainOf = (url: string): string => (/leaf|leaves|card|hair|awning|cloth|fringe|sign|mask/i.test(url) ? '#0000' : /normal|relief|[-_]n\b/i.test(url) ? '#8080ff' : '#77736c');
const plain = (url: string): HTMLImageElement => { const c = Object.assign(document.createElement('canvas'), { width: 4, height: 4 }), g = c.getContext('2d')!; g.fillStyle = plainOf(url); g.fillRect(0, 0, 4, 4); return c as unknown as HTMLImageElement; };
const online = (): Promise<void> => new Promise((r) => { if (navigator.onLine) r(); else addEventListener('online', () => r(), { once: true }); });

/** from now on, for every picture of the page. `rests`: ms before it is asked for again */
export function picturesCome(rests: readonly number[] = [400, 1200, 3000], stand: (url: string) => HTMLImageElement = plain, loader: { load: Load } = THREE.ImageLoader.prototype as unknown as { load: Load }): void {
  const { load } = loader;
  loader.load = function (this: unknown, url, done, on, failed) {
    let n = 0; const go = (): HTMLImageElement => load.call(this, url, done, on, () => {
      const rest = rests[n++]; if (rest !== undefined) { void new Promise((r) => setTimeout(r, rest)).then(online).then(go); return; }
      console.warn(`this picture did not come, and a plain one stands in its place: ${url}`); try { done?.(stand(url)); } catch (e) { failed?.(e); }
    }); return go();
  };
}
