// Finer pictures for what is on the screen already, sent while he plays without his feeling it. Unpacking is done by three's helpers in other threads; here is what
// is left for the page: never more than MOST bytes go to the graphics card in one picture of the game, none in a picture that comes late, none while he
// fights or turns quickly. The new picture is laid down beside the old one slice by slice, and takes its place by a copy on the card itself, which costs the page nothing.
import * as THREE from 'three/webgpu';
import { onceHeMoves } from '../core/moves';
import { grows } from './let-go';

export const MOST = 1.5e6, /** radians a second */ TURNS = 1.2, AHEAD = 4;
/** what comes first: faces, then what stands round him, then paving and walls, then the streets beside */
export const RANK = { face: 0, near: 1, walls: 2, beside: 3 } as const;
/** `fights` is told by the page (pages/one/page.ts) */ export const play = { fights: false };

interface Chip { renderer: THREE.WebGPURenderer; camera: THREE.Camera }
let chip: Chip | null = null;
/** the page's renderer and its lens. Without them a picture goes up whole, by three itself */
export const sendsWith = (renderer: THREE.WebGPURenderer, camera: THREE.Camera): void => { chip = { renderer, camera }; };

/** Is this a good picture of the game to send something in? */
export class Pace {
  private readonly last: number[] = []; private usual = 16.7; private n = 0; private readonly was = new THREE.Quaternion(); private has = false;
  /** `ms`: how long the last picture took */
  good(ms: number, lens?: THREE.Quaternion): boolean {
    if (this.last.push(ms) > 60) this.last.shift(); if (this.n++ % 15 === 0) this.usual = [...this.last].sort((a, b) => a - b)[this.last.length >> 1]!;
    const turned = lens && this.has ? this.was.angleTo(lens) / Math.max(ms, 1) * 1000 : 0; if (lens) { this.was.copy(lens); this.has = true; }
    return ms <= Math.max(20, this.usual * 1.5) && turned < TURNS && !play.fights;
  }
}
const pace = new Pace(); let waits: (() => void) | null = null, before = 0, runs = false;
const tick = (t: number): void => {
  const ms = t - before; before = t; if (pace.good(ms, chip?.camera.quaternion) && waits) { const go = waits; waits = null; go(); }
  if (jobs.length || waits) requestAnimationFrame(tick); else runs = false;
};
/** the next good picture of the game: only one thing is let through in each */
export const good = (): Promise<void> => new Promise((r) => { waits = r; if (!runs) { runs = true; before = performance.now(); requestAnimationFrame(tick); } });

type Steps = { data: Uint8Array; width: number; height: number }[];
interface Part { level: number; /** rows of blocks */ from: number; rows: number; across: number }
/** The steps of a picture in slices of at most `most` bytes; small steps go together. Null: it is not made of blocks of 4 x 4 */
export function slices(steps: Steps, most = MOST): Part[][] | null {
  const out: Part[][] = [[]]; let left = most;
  for (const [level, { data, width, height }] of steps.entries()) {
    const wide = Math.ceil(width / 4), high = Math.ceil(height / 4), across = data.length / high; if (across !== wide * 8 && across !== wide * 16) return null;
    for (let from = 0; from < high;) { let rows = Math.min(high - from, Math.floor(left / across)); if (rows < 1) { if (out.at(-1)!.length) { out.push([]); left = most; continue; } rows = 1; } out.at(-1)!.push({ level, from, rows, across }); from += rows; left -= rows * across; }
  }
  return out;
}

interface Backend { isWebGPUBackend?: boolean; device: GPUDevice; get(t: THREE.Texture): { texture?: GPUTexture } }
const backend = (): Backend | null => { const b = chip?.renderer.backend as unknown as Backend | undefined; return b?.isWebGPUBackend ? b : null; };
/** its place on the card, with nothing in it yet. Null: this browser draws without WebGPU */
export function laid(t: THREE.Texture): GPUTexture | null {
  const b = backend(); if (!b) return null; const { source } = t; source.dataReady = false; try { t.needsUpdate = true; chip!.renderer.initTexture(t); } finally { source.dataReady = true; } return b.get(t).texture ?? null;
}
/** fills it, slice by slice */
export async function sends(steps: Steps, parts: Part[][], to: GPUTexture, layer = 0): Promise<void> {
  const { queue } = backend()!.device;
  for (const some of parts) { await good(); for (const { level, from, rows, across } of some) queue.writeTexture({ texture: to, mipLevel: level, origin: [0, from * 4, layer] }, steps[level]!.data as Uint8Array<ArrayBuffer>, { offset: from * across, bytesPerRow: across, rowsPerImage: rows }, [Math.ceil(steps[level]!.width / 4) * 4, rows * 4, 1]); }
}
const NONE = new Uint8Array(0);
const hollow = (like: THREE.CompressedTexture, t: THREE.Texture): THREE.CompressedTexture => { const steps = (like.mipmaps as unknown as Steps).map(({ width, height }) => ({ data: NONE, width, height })), x = new THREE.CompressedTexture(steps as never, steps[0]!.width, steps[0]!.height, like.format, like.type); x.colorSpace = t.colorSpace; x.name = t.name; return x; };
/** `finer` takes the place of what `t` shows now, in every material at once */
export async function swaps(t: THREE.CompressedTexture, finer: THREE.CompressedTexture): Promise<void> {
  const steps = finer.mipmaps as unknown as Steps, parts = backend() && slices(steps); if (!parts) { await good(); grows(t, finer); return; }
  const beside = hollow(finer, t), from = laid(beside);
  try {
    if (!from) throw new Error('no place on the card'); await sends(steps, parts, from); await good(); if (!grows(t, hollow(finer, t))) return;
    const to = laid(t)!, { device } = backend()!, say = device.createCommandEncoder(); steps.forEach(({ width, height }, mipLevel) => { say.copyTextureToTexture({ texture: from, mipLevel }, { texture: to, mipLevel }, [Math.ceil(width / 4) * 4, Math.ceil(height / 4) * 4, 1]); }); device.queue.submit([say.finish()]);
  } finally { beside.dispose(); }
}

interface Job { rank: number; get(): Promise<unknown>; put(x: never): Promise<unknown>; coming?: Promise<unknown> }
const jobs: Job[] = []; let works: Promise<void> | null = null;
const work = async (): Promise<void> => {
  for (await onceHeMoves(); jobs.length; await onceHeMoves()) {
    for (const j of jobs.slice(0, AHEAD)) if (!j.coming) { j.coming = j.get(); j.coming.catch(() => { /* (said when it is its turn) */ }); }
    const j = jobs[0]!; try { const x = await j.coming; jobs.splice(jobs.indexOf(j), 1); await j.put(x as never); } catch (e) { const i = jobs.indexOf(j); if (i >= 0) jobs.splice(i, 1); console.warn('something finer did not come:', e); }
  }
};
/** Once he can move: `get` fetches it, a few ahead, and `put` shows it, one after the other, by `rank` and then in the order they are given; of the streets beside, the newest first */
export function finer<T>(rank: number, get: () => Promise<T>, put: (x: T) => Promise<unknown>): void {
  /* (of the streets beside, the last to come in is the nearest) */ const at = jobs.findIndex((j) => j.rank > rank || (j.rank === rank && rank === RANK.beside && !j.coming)); jobs.splice(at < 0 ? jobs.length : at, 0, { rank, get, put: put as Job['put'] }); works ??= work().finally(() => { works = null; });
}
