// Both the pictures requested before renderer startup and the scanned surfaces
// need a Basis decoder. Share only when Three picked exactly the same formats.
// A forced plain texture or a different adapter keeps its own settings.
import type { CompressedTexture, WebGPURenderer } from 'three/webgpu';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { decoders, type Idle } from '../draw/idle';

export type Decode = (file: ArrayBuffer, label: string) => Promise<CompressedTexture>;
const SILENT = 45_000;
const pools = new Map<string, Pool>();

class Pool {
  private readonly idle: Idle;
  private requests = 0;
  private release!: () => void;
  readonly drained = new Promise<void>(done => { this.release = done; });
  failed = false;
  constructor(private readonly key: string, private readonly by: KTX2Loader) {
    this.idle = decoders(by);
  }

  async read(file: ArrayBuffer, label: string): Promise<CompressedTexture> {
    this.requests++;
    this.idle.works();
    let bell: ReturnType<typeof setTimeout> | undefined;
    try {
      return await new Promise<CompressedTexture>((done, no) => {
        bell = setTimeout(() => no(new Error(`the decoder says nothing: ${label}`)), SILENT);
        this.by.parse(file, done, no);
      });
    } catch (e) {
      this.failed = true;
      throw e;
    } finally {
      clearTimeout(bell);
      if (!--this.requests) {
        if (!this.failed) this.idle.rests();
        else {
          pools.delete(this.key);
          // A failure while reading the header can precede worker initialisation.
          // Three increments its active-loader count only when init has begun.
          if (this.by.transcoderPending) this.by.dispose();
          this.release();
        }
      }
    }
  }
}

/** Probe once per caller. detectSupport does not load the transcoder or create
 * a worker. The shared pool takes its first loader when it gets real bytes. */
export function decoder(renderer: WebGPURenderer): Decode {
  const make = () => new KTX2Loader().detectSupport(renderer);
  let first: KTX2Loader | undefined = make();
  const key = JSON.stringify(first.workerConfig);
  const read: Decode = (file, label) => {
    let pool = pools.get(key);
    if (!pool) {
      pool = new Pool(key, first ?? make());
      pools.set(key, pool);
    }
    first = undefined;
    // A bad file must not interrupt another texture or bring up an extra
    // worker before the old one has finished on a memory-limited phone.
    if (pool.failed) return pool.drained.then(() => read(file, label));
    return pool.read(file, label);
  };
  return read;
}
