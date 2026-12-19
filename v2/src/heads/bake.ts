// Run by tools/heads.ts when the site is built, and by the tests: never on the page.
import { makeBody } from '../hero/body';
import { faceTexture } from '../hero/facetex';
import { buildHead, type HeadBuild } from '../hero/head';
import { resolveParams, TIERS } from '../hero/params';
import { buildRig } from '../hero/skeleton';
import { pack, type Who } from './file';
import { whose, type Part, type Screen } from './who';

const close = (w: Who): boolean => w.tier === 'hero' || w.tier === 'heroPhone';
/** as create() builds it */
export function headOf(w: Who): HeadBuild {
  const p = resolveParams(w.params, w.seed), T = TIERS[w.tier];
  return buildHead(makeBody(buildRig(p, w.outfit.boots.sole, T.fingers), p, T.q), { normals: close(w), hair: w.outfit.hair });
}
/** everywhere the painter asks about, in its order, by having it paint on nothing (there is no canvas here) */
export function asksOf(w: Who, head: HeadBuild): number[] {
  const out: number[] = [], nothing: unknown = new Proxy(() => nothing, { get: () => nothing, set: () => true, apply: () => nothing });
  const g = globalThis as { OffscreenCanvas?: unknown }, had = g.OffscreenCanvas;
  g.OffscreenCanvas = class { constructor(readonly width: number, readonly height: number) {} getContext(): unknown { return nothing; } };
  try { faceTexture({ ...head.marks, uvOf: (x, y) => { out.push(x, y); return head.marks.uvOf(x, y); } }, resolveParams(w.params, w.seed), w.outfit.hair, TIERS[w.tier].faceTex, w.seed); } finally { g.OffscreenCanvas = had; }
  return out;
}
export const bakeHeads = (screen: Screen, part: Part): Uint8Array => pack(whose(screen, part).map((who) => { const head = headOf(who); return { who, head, asks: close(who) ? asksOf(who, head) : undefined }; }));
