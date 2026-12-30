import { album, type Album, type Photograph, type Receipt } from './album';

export type Print = { status: Receipt | 'failed'; photo?: Photograph };
type Canvas = Pick<HTMLCanvasElement, 'toBlob' | 'width' | 'height'>;

export function inscription(p: Pick<Photograph,'subject'|'paper'>): string {
  if (p.subject !== 'swallows') return '';
  if (p.paper?.given) return 'Given to the kite seller at Dragon Gate';
  if (p.paper) return 'Take the print to the kite seller at Dragon Gate';
  return 'Develop at No. 20, West Market';
}

export function filename(p: Photograph): string {
  const place = p.place.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const time = new Date(p.taken).toISOString().replace(/[:.]/g,'-');
  return 'nine-dragon-' + (place ? place + '-' : '') + time + '.jpg';
}

// Request the snapshot before returning to the compositor. The browser owns
// the pixel copy. Only the encoded Blob survives, with no HUD or page text.
async function develop(source: Canvas, place: string, roll: Album, subject?: Photograph['subject']): Promise<Print> {
  try {
    const { width, height } = source, taken = Date.now();
    const id = taken.toString(36) + '-' + Math.random().toString(36).slice(2);
    const blob = await new Promise<Blob | null>(ok => source.toBlob(ok,'image/jpeg',.96));
    if (blob?.size) {
      const photo = { width,height,taken,id,place,blob, ...(subject && {subject}) };
      const status = await roll.keep(photo);
      return status === 'full' ? { status } : { status,photo };
    }
  } catch { /* A failed or blocked readback leaves the roll alone. */ }
  return { status:'failed' };
}

export class CameraBack {
  private readonly working = new Set<Promise<Print>>();
  constructor(readonly store: Album = album) {}

  expose(source: Canvas, place: string, subject?: Photograph['subject']): Promise<Print> | null {
    if (this.working.size >= 2) return null;
    const job = develop(source,place,this.store,subject);
    this.working.add(job);
    void job.then(() => this.working.delete(job));
    return job;
  }

  async roll(): Promise<readonly Photograph[]> {
    await Promise.all(this.working);
    return this.store.read();
  }
}
