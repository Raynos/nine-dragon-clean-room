// The scanned surfaces, held as two layered pictures: one of colour and height, one of slope, roughness and shade.
// Every surface is a layer, so one material draws them all and a mesh may mix them freely. A place asks for the
// surfaces it uses; a later place can add more, and only the new layers are sent to the graphics chip.
//
// Memory on the graphics chip: 1.4 MB a layer and picture at 1,024 pixels, so 70 MB for all 25. The phone leaves out
// the sharpest step and holds a quarter of that.
//
// On the site the sharpest step is a file of its own (tools/cut-pictures.ts), roughly two thirds of the bytes. The game begins without
// it, and a laptop fetches it once he can move: `sharpen`.
import * as THREE from 'three/webgpu';
import { decoder, type Decode } from '../decoder';
import { texture } from 'three/tsl';
import { whole } from '../../core/ktx-cut';
import { fetched, mbit } from '../../core/line';
import { asked } from '../plain';
import { finer, good, laid, RANK, sends, slices } from '../finer';
import list from './sets.json';

export interface ScanSet { id: string; kind: string; metres: number; note: string; mean: number[]; rough: number;
  /** it has rows or joints, so a shifted copy would break them */
  grid?: boolean;
  /** it has large blotches of its own, which must fade from afar or they give its repeats away */
  blotches?: boolean;
  /** makes a very dark scan lighter */
  lift?: number;
  /** painted or tinned iron: rust breaks out in patches larger than the scan */
  rusts?: boolean }
// Keep the public-domain scans and their attribution in sets.json. The last
// layer is an original periodic height field made by tools/look/scans/hemp.py.
export const SCANS: ScanSet[] = [...list.sets, {
  id: 'rope-hemp', kind: 'cordage', metres: .45, note: 'Three strands with counter-twisted yarn and loose fibres',
  grid: true, mean: [.471, .3249, .1851], rough: .795,
}];
// The same names are looked up once per corner while drawing a district.
const layers = new Map(SCANS.map((s, i) => [s.id, i]));
export const layerOf = (id: string): number => {
  const at = layers.get(id);
  if (at === undefined) throw new Error(`no scanned surface called ${id}`);
  return at;
};

const urls = import.meta.glob('./files/*.ktx2', { query: '?url', import: 'default', eager: true }) as Record<string, string | [low: string, sharp: string]>;
const KINDS = ['colour', 'relief'] as const, NONE = new Uint8Array(0);
type Kind = (typeof KINDS)[number];
type Steps = { data: Uint8Array; width: number; height: number }[];
const got = async (url: string): Promise<Uint8Array<ArrayBuffer>> => { const r = await fetch(url); if (!r.ok) throw new Error(`a scanned surface did not come: ${r.status} for ${url}`); return new Uint8Array(await r.arrayBuffer()); };

/** One picture's layers joined into one, step by step from the sharpest. Exported for its test. */
export function place(into: { data: Uint8Array }[], from: { data: ArrayLike<number> }[], layer: number): void {
  into.forEach((step, n) => {
    const size = from[n].data.length;
    if (step.data.length < (layer + 1) * size) throw new Error(`layer ${layer} does not fit`);
    step.data.set(from[n].data, layer * size);
  });
}

/** The files alone need no graphics chip: asked for while that is still starting, 1.4 to 2.1 s on a first visit in which nothing was fetched (24 December 2026). Each is handed on once */
const sent = new Map<string, Promise<Uint8Array<ArrayBuffer>>>(), first = (url: string | [low: string, sharp: string]): string => (typeof url === 'string' ? url : url[0]);
function asks(ids: readonly string[]): void { for (const id of ids) for (const kind of KINDS) { const url = urls[`./files/${id}.${kind}.ktx2`]; if (!url || sent.has(first(url))) continue; const p = got(first(url)); p.catch(() => undefined); sent.set(first(url), p); } }
/** On a slow line only the first LEAD of them come at once. The street is built without the others, and their 4 MB went before what it is built of: 1 s of a first visit at 20 and at 50 Mbit. On a fast one they come while the page
 *  has nothing to do; asked for later they cost a second there (24 December 2026). The first ones tell which it is. `SLOW`: Mbit a second */
const LEAD = 8, SLOW = 55; let turn: Promise<unknown> = Promise.resolve(), others: Promise<unknown> = turn;
/** is his line one of those? False until the first files have told */ let slow = false; export const slowLine = (): boolean => slow;
/** what the others wait for on a slow line, though never longer than `MOST` ms */
export function scansAfter(what: Promise<unknown>, MOST = 20_000): void { turn = Promise.race([what.catch(() => undefined), new Promise((r) => { setTimeout(r, MOST); })]); }
export function scansAhead(ids: readonly string[]): void {
  const lead = ids.slice(0, LEAD), rest = ids.slice(LEAD); asks(lead);
  const urlsOf = lead.flatMap((id) => KINDS.map((kind) => urls[`./files/${id}.${kind}.ktx2`])).filter((u) => !!u).map((u) => first(u!));
  others = Promise.allSettled(urlsOf.map((u) => sent.get(u))).then(() => ((slow = mbit(urlsOf.map(fetched)) < SLOW) ? turn : undefined)).then(() => { asks(rest); });
}
/** (each has been asked for four times by then: pages/one/index.html) */
const takes = (url: string): Promise<Uint8Array<ArrayBuffer>> => { const p = sent.get(url); sent.delete(url); return p ?? got(url); };
/** One busy answer for one wall ended the whole start with "This page could not start" (24 December 2026). So up to MOST of them may be missing: the likest one that is here stands in for each, and it is asked for again after
 *  these ms, the last of them over and over. With more missing it is the line, and the page opens anew */
const MOST = 6, LATER: readonly number[] = [5000, 15000, 30000, 60000];
/** the surface most like it among those that are here: of its own kind if there is one, then by colour */
export function likest(id: string, here: ReadonlySet<string>): string | undefined {
  const it = SCANS[layerOf(id)]!, far = (s: ScanSet): number => (s.kind === it.kind ? 0 : 10) + (!!s.grid === !!it.grid ? 0 : 1) + Math.hypot(...s.mean.map((c, i) => Math.sqrt(c) - Math.sqrt(it.mean[i]!)));
  return SCANS.filter((s) => s.id !== id && here.has(s.id)).sort((a, b) => far(a) - far(b))[0]?.id;
}

export class Scans {
  readonly colour!: THREE.CompressedArrayTexture;
  readonly relief!: THREE.CompressedArrayTexture;
  /** what a material reads them by: `sharpen` changes the picture behind it, for all materials at once */ readonly nodes: Partial<Record<Kind, ReturnType<typeof texture>>> = {};
  /** the files without their sharpest step, until that has come */ private readonly low = new Map<string, Uint8Array<ArrayBuffer>>();
  private readonly here = new Set<string>();
  private readonly sent = new Set<Kind>();
  private readonly renderer: THREE.WebGPURenderer; private readonly unpack: Decode;
  /** bytes on the graphics chip */ bytes = 0;
  /** steps of sharpness left out: 0 on a laptop, 1 on a phone */
  private constructor(renderer: THREE.WebGPURenderer, private readonly skip: number) {
    this.renderer = renderer; this.unpack = decoder(renderer);
  }

  static async load(renderer: THREE.WebGPURenderer, ids: readonly string[], phone = false): Promise<Scans> {
    const s = new Scans(renderer, phone ? 1 : 0);
    await s.add(ids);
    return s;
  }
  /** all that was asked for at the start is in, or one of them never came */ all: Promise<void> = Promise.resolve();
  /** The same, but it ends with the first of them. Materials can be made then, and a place built, while the others come in, each into its own layer: on a first visit that is a second and more in which the page
   *  had nothing to do. Whoever shows a picture waits for `all` */
  static async begin(renderer: THREE.WebGPURenderer, ids: readonly string[], phone = false): Promise<Scans> {
    const s = new Scans(renderer, phone ? 1 : 0); let one = (): void => undefined; const first = new Promise<void>((r) => { one = r; });
    s.all = s.brings(ids, one); s.all.catch(() => undefined); await Promise.race([first, s.all]); return s;
  }

  /** Fetch these surfaces unless they are here already. */
  async add(ids: readonly string[]): Promise<void> { await this.all; await this.brings(ids); }
  private async brings(ids: readonly string[], one?: () => void): Promise<void> {
    const fresh = [...new Set(ids)].filter((id) => !this.here.has(id));
    const late: { id: string; e: unknown }[] = [];
    await Promise.all(fresh.map(async (id, n) => {
      if (one && n >= LEAD) await others;
      try { await this.takesIn(id); } catch (e) { late.push({ id, e }); return; } one?.();
    }));
    if (!late.length) return; if (!this.here.size || late.length > MOST) throw late[0]!.e;
    for (const { id, e } of late) { const as = likest(id, this.here)!; console.warn(`${id} is drawn as ${as} until it comes`, e); this.stands(id, as); void this.comesLate(id); }
  }
  private async takesIn(id: string): Promise<void> {
    const layer = layerOf(id), [colour, relief] = await Promise.all(KINDS.map((kind) => this.fetch(id, kind)));
    this.put('colour', colour, layer); this.put('relief', relief, layer); this.here.add(id);
  }
  /** `as` is drawn in its place. (The page's own copy of all layers stays until the last one is in) */
  private stands(id: string, as: string): void {
    const to = layerOf(id), from = layerOf(as);
    for (const kind of KINDS) {
      const into = this[kind], steps = into.mipmaps as unknown as Steps; for (const { data } of steps) { const size = data.length / SCANS.length; data.copyWithin(to * size, from * size, (from + 1) * size); }
      if (this.sent.has(kind)) into.addLayerUpdate(to); into.needsUpdate = true;
    }
  }
  private async comesLate(id: string): Promise<void> {
    for (let n = 0; ; n++) { await new Promise((r) => { setTimeout(r, LATER[Math.min(n, LATER.length - 1)]); }); try { await this.takesIn(id); break; } catch { /* once more, later */ } }
    /* (nobody could begin with the sharpest step while one was missing) */ this.sharpen();
  }

  private async fetch(id: string, kind: Kind): Promise<THREE.CompressedTexture> {
    const url = urls[`./files/${id}.${kind}.ktx2`];
    if (!url) throw new Error(`the ${kind} of ${id} has not been packed`);
    const two = typeof url !== 'string', file = await takes(first(url)); if (two && !this.skip) this.low.set(`${id}.${kind}`, file.slice());
    const t = await this.decoded(file);
    if (!two) t.mipmaps!.splice(0, this.skip);
    return t;
  }
  private decoded(file: Uint8Array<ArrayBuffer>): Promise<THREE.CompressedTexture> { return this.unpack(file.buffer, 'scanned surface'); }

  /**
   * Fetches the sharpest step of all that is here, a layer at a time when it is their turn (finer.ts), into a new picture beside the old one, and shows it when
   * all its layers are up: until then nothing changes. If one does not come, all stays as it is.
   */
  sharpen(): void {
    if (!this.low.size || this.here.size !== SCANS.length) return;
    for (const kind of KINDS) {
      let all: THREE.CompressedArrayTexture | null = null, card: GPUTexture | null = null, up = 0;
      for (const [layer, { id }] of SCANS.entries()) finer(RANK.walls, async () => {
        const name = `${id}.${kind}`, sharp = await asked(() => got((urls[`./files/${name}.ktx2`] as [string, string])[1])), low = this.low.get(name)!; this.low.delete(name); return this.decoded(whole(low, sharp));
      }, async (t) => {
        const steps = t.mipmaps as unknown as Steps; if (!all) { await good(); const x = this.empty(kind, t, steps, true); card = laid(x); all = card ? x : this.empty(kind, t, steps); }
        const parts = card && slices(steps); if (parts) await sends(steps, parts, card!, layer);
        else { /* (without WebGPU three sends it, a layer in each picture of the game) */ await good(); place(all.mipmaps as never, steps, layer); all.addLayerUpdate(layer); all.needsUpdate = true; this.renderer.initTexture(all); }
        t.dispose(); if (++up < SCANS.length) return; await good();
        const was = this[kind]; for (const s of all.mipmaps as unknown as Steps) s.data = NONE;
        this.bytes += all.userData.bytes - was.userData.bytes; (this as unknown as Record<Kind, THREE.CompressedArrayTexture>)[kind] = all; this.nodes[kind]!.value = all; was.dispose();
      });
    }
  }
  /** room for all layers. `hollow`: only on the card, not in the page */
  private empty(kind: Kind, from: THREE.CompressedTexture, steps: Steps, hollow = false): THREE.CompressedArrayTexture {
    const all = steps.map(({ data, width, height }) => ({ data: hollow ? NONE : new Uint8Array(data.length * SCANS.length), width, height })), into = new THREE.CompressedArrayTexture(all as never, steps[0].width, steps[0].height, SCANS.length, from.format, from.type);
    into.userData.bytes = steps.reduce((n, s) => n + s.data.length * SCANS.length, 0);
    into.name = `Scans • ${kind}`;
    into.colorSpace = kind === 'colour' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    into.wrapS = into.wrapT = THREE.RepeatWrapping;
    into.magFilter = THREE.LinearFilter; into.minFilter = THREE.LinearMipmapLinearFilter;
    into.anisotropy = this.skip ? 4 : 8;
    return into;
  }

  private put(kind: Kind, from: THREE.CompressedTexture, layer: number): void {
    const steps = from.mipmaps as unknown as Steps;
    let into = this[kind];
    if (!into) {
      into = this.empty(kind, from, steps); this.bytes += into.userData.bytes; this.nodes[kind] = texture(into);
      (this as unknown as Record<Kind, THREE.CompressedArrayTexture>)[kind] = into;
      // the first time, everything is sent: naming layers before that would leave the unnamed ones black
      into.onUpdate = () => { this.sent.add(kind); /* (all are up, and no more can come: the page's own copy goes) */ if (this.here.size === SCANS.length) for (const s of into!.mipmaps as unknown as { data: Uint8Array }[]) s.data = NONE; };
    } else if (this.sent.has(kind)) into.addLayerUpdate(layer);
    place(into.mipmaps as never, steps, layer);
    into.needsUpdate = true;
    from.dispose();
  }
}
