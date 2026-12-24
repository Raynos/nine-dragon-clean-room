// The scanned surfaces, held as two layered pictures: one of colour and height, one of slope, roughness and shade.
// Every surface is a layer, so one material draws them all and a mesh may mix them freely. A place asks for the
// surfaces it uses; a later place can add more, and only the new layers are sent to the graphics chip.
//
// Memory on the graphics chip: 1.4 MB a layer and picture at 1,024 pixels, so 67 MB for all 24. The phone leaves out
// the sharpest step and holds a quarter of that.
//
// On the site the sharpest step is a file of its own (tools/cut-pictures.ts), 12.3 of the 17.6 MB. The game begins without
// it, and a laptop fetches it once he can move: `sharpen`.
import * as THREE from 'three/webgpu';
import { decoders, type Idle } from '../../draw/idle';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { texture } from 'three/tsl';
import { whole } from '../../core/ktx-cut';
import { gently } from '../../core/moves';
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
export const SCANS = list.sets as ScanSet[];
export const layerOf = (id: string): number => {
  const at = SCANS.findIndex((s) => s.id === id);
  if (at < 0) throw new Error(`no scanned surface called ${id}`);
  return at;
};

const urls = import.meta.glob('./files/*.ktx2', { query: '?url', import: 'default', eager: true }) as Record<string, string | [low: string, sharp: string]>;
const KINDS = ['colour', 'relief'] as const, NONE = new Uint8Array(0);
type Kind = (typeof KINDS)[number];
type Steps = { data: Uint8Array; width: number; height: number }[];
const got = async (url: string): Promise<Uint8Array<ArrayBuffer>> => { const r = await fetch(url); if (!r.ok) throw new Error(`a scanned surface: ${r.status}`); return new Uint8Array(await r.arrayBuffer()); };

/** One picture's layers joined into one, step by step from the sharpest. Exported for its test. */
export function place(into: { data: Uint8Array }[], from: { data: ArrayLike<number> }[], layer: number): void {
  into.forEach((step, n) => {
    const size = from[n].data.length;
    if (step.data.length < (layer + 1) * size) throw new Error(`layer ${layer} does not fit`);
    step.data.set(from[n].data, layer * size);
  });
}

export class Scans {
  readonly colour!: THREE.CompressedArrayTexture;
  readonly relief!: THREE.CompressedArrayTexture;
  /** what a material reads them by: `sharpen` changes the picture behind it, for all materials at once */ readonly nodes: Partial<Record<Kind, ReturnType<typeof texture>>> = {};
  /** the files without their sharpest step, until that has come */ private readonly low = new Map<string, Uint8Array<ArrayBuffer>>();
  private readonly here = new Set<string>();
  private readonly sent = new Set<Kind>();
  private readonly renderer: THREE.WebGPURenderer; private readonly loader: KTX2Loader; private readonly idle: Idle;
  /** bytes on the graphics chip */ bytes = 0;
  /** steps of sharpness left out: 0 on a laptop, 1 on a phone */
  private constructor(renderer: THREE.WebGPURenderer, private readonly skip: number) {
    this.renderer = renderer; this.loader = new KTX2Loader().detectSupport(renderer); this.idle = decoders(this.loader);
  }

  static async load(renderer: THREE.WebGPURenderer, ids: readonly string[], phone = false): Promise<Scans> {
    const s = new Scans(renderer, phone ? 1 : 0);
    await s.add(ids);
    return s;
  }

  /** Fetch these surfaces unless they are here already. */
  async add(ids: readonly string[]): Promise<void> {
    const fresh = [...new Set(ids)].filter((id) => !this.here.has(id));
    await Promise.all(fresh.map(async (id) => {
      const layer = layerOf(id), [colour, relief] = await Promise.all(KINDS.map((kind) => this.fetch(id, kind)));
      this.put('colour', colour, layer); this.put('relief', relief, layer);
      this.here.add(id);
    }));
  }

  private async fetch(id: string, kind: Kind): Promise<THREE.CompressedTexture> {
    const url = urls[`./files/${id}.${kind}.ktx2`];
    if (!url) throw new Error(`the ${kind} of ${id} has not been packed`);
    const two = typeof url !== 'string', file = await got(two ? url[0] : url); if (two && !this.skip) this.low.set(`${id}.${kind}`, file.slice());
    const t = await this.decoded(file);
    if (!two) t.mipmaps!.splice(0, this.skip);
    return t;
  }
  private decoded(file: Uint8Array<ArrayBuffer>): Promise<THREE.CompressedTexture> { return new Promise<THREE.CompressedTexture>((done, no) => { this.loader.parse(file.buffer, (t) => done(t as THREE.CompressedTexture), no); }).finally(() => { this.idle.rests(); }); }

  /**
   * Fetches the sharpest step of all that is here and shows it. The new pictures go to the graphics chip one layer at a time, `turn` between
   * two of them, and take the place of the old ones when they are whole: until then nothing changes. If one does not come, all stays as it is.
   */
  async sharpen(turn: () => Promise<unknown>): Promise<void> {
    if (!this.low.size || this.here.size !== SCANS.length) return;
    for (const kind of KINDS) {
      let all: THREE.CompressedArrayTexture | null = null; const was = this[kind];
      const files = SCANS.map(({ id }) => [id, `./files/${id}.${kind}.ktx2`] as const);
      // (four on their way at a time: the streets he walks into want the line too)
      const one = async ([id, at]: (typeof files)[number]): Promise<THREE.CompressedTexture> => { const sharp = await got((urls[at] as [string, string])[1]); return gently(() => this.decoded(whole(this.low.get(`${id}.${kind}`)!, sharp)), 30); };
      for (let i = 0; i < files.length; i += 4) for (const [j, more] of files.slice(i, i + 4).map((f) => { const p = one(f); /* (one fails while another is waited for: whoever waits hears of it) */ p.catch(() => {}); return p; }).entries()) {
        const t = await more;
        const steps = t.mipmaps as unknown as Steps; if (!all) { all = this.empty(kind, t, steps); all.onUpdate = null; }
        place(all.mipmaps as never, steps, i + j); t.dispose(); all.addLayerUpdate(i + j); all.needsUpdate = true; this.renderer.initTexture(all); await turn();
      }
      for (const s of all!.mipmaps as unknown as Steps) s.data = NONE;
      this.bytes += all!.userData.bytes - was.userData.bytes; (this as unknown as Record<Kind, THREE.CompressedArrayTexture>)[kind] = all!; this.nodes[kind]!.value = all!; was.dispose();
      for (const [id] of files) this.low.delete(`${id}.${kind}`);
    }
  }
  private empty(kind: Kind, from: THREE.CompressedTexture, steps: Steps): THREE.CompressedArrayTexture {
    const all = steps.map(({ data, width, height }) => ({ data: new Uint8Array(data.length * SCANS.length), width, height })), into = new THREE.CompressedArrayTexture(all as never, steps[0].width, steps[0].height, SCANS.length, from.format, from.type);
    into.userData.bytes = all.reduce((n, s) => n + s.data.length, 0);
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
