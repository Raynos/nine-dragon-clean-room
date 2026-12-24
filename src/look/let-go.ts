// A picture that is up on the graphics chip needn't lie in the page as well. `letsGo` gives its bytes back once they are up, and fetches the file again when
// the picture is wanted anew: after it was taken off the chip (`dispose`), or after somebody has set `needsUpdate`. Until it is back three draws its own
// blank picture, as for every one that is still loading; whoever can wait asks `whole` first. A lost chip needs nothing: the page opens again (kept.ts).
import type * as THREE from 'three/webgpu';

interface Step { data: ArrayBufferView | null; width: number; height: number }
interface Away { /** its bytes come again, if it is off the chip */ comes(): Promise<void>; /** its bytes are there again: it is an ordinary picture until it is up */ back(): void; off(): boolean }
const NONE = new Uint8Array(0), away = new WeakMap<THREE.Texture, Away>();
const takes = (t: THREE.CompressedTexture, from: THREE.CompressedTexture): void => { const { width, height } = from.image as { width: number; height: number }; t.mipmaps = from.mipmaps; t.image = { width, height } as never; };

/** `again` brings the same picture once more; its steps are taken over */
export function letsGo<T extends THREE.CompressedTexture>(t: T, again: () => Promise<THREE.CompressedTexture>): T {
  const steps = (): Step[] => t.mipmaps as unknown as Step[], up = t.onUpdate as ((t: THREE.Texture) => void) | null;
  const lies = (): void => {
    const version = t.version; let coming: Promise<void> | null = null, off = false;
    for (const s of steps()) s.data = NONE;
    const comes = (): Promise<void> => coming ??= again().then((from) => {
      back(); takes(t, from); t.needsUpdate = true;
    }).catch((e: unknown) => { coming = null; throw e; });
    const asks = (): void => { comes().catch((e: unknown) => { console.warn(`a picture did not come again: ${t.name}`, e); }); };
    // (off the chip its version is 0 for whoever looks, which three takes for "still loading"; the first to look sends for it)
    const gone = (): void => { off = true; };
    Object.defineProperty(t, 'version', { get: () => { if (!off) return version; asks(); return 0; }, set: () => { asks(); }, enumerable: true, configurable: true });
    const back = (): void => { t.removeEventListener('dispose', gone); away.delete(t); Object.defineProperty(t, 'version', { value: version, writable: true, enumerable: true, configurable: true }); };
    t.addEventListener('dispose', gone); away.set(t, { comes: () => (off || coming ? comes() : Promise.resolve()), back, off: () => off });
  };
  // (three still notes this version down after it has told us)
  t.onUpdate = (x: THREE.Texture) => { up?.(x); if (!away.has(t)) queueMicrotask(lies); };
  return t;
}
/** when the picture has its bytes, or is up on the chip */
export const whole = (t: THREE.Texture): Promise<void> => away.get(t)?.comes() ?? Promise.resolve();
/** it was up and is off the chip again: nobody shows it now */
export const isOff = (t: THREE.Texture): boolean => !!away.get(t)?.off();
/** The same picture with one step more, `from`, takes the place of the one that is there, in every material at once. Off the chip nothing is done (false): whoever wants it again gets the sharper one from `again` */
export function grows(t: THREE.CompressedTexture, from: THREE.CompressedTexture): boolean { const a = away.get(t); if (a?.off()) return false; a?.back(); t.dispose(); takes(t, from); t.needsUpdate = true; return true; }
