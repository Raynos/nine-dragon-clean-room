// The selected negative (initially the newest) is used twice. The big enlargement goes in the
// developer. Smaller contact prints go on the line, six either side.
import type { Photograph } from '../../photos/album';

export type Negative = Pick<Photograph, 'id' | 'blob' | 'subject' | 'paper'>;
type Contact = Box & Omit<Negative, 'blob'>;
export interface Reader {
  canvas(): HTMLCanvasElement;
  decode(blob: Blob): Promise<ImageBitmap | HTMLImageElement>;
}

export const browser: Reader = {
  canvas: () => document.createElement('canvas'),
  async decode(blob) {
    if (typeof createImageBitmap === 'function') return createImageBitmap(blob);
    const url = URL.createObjectURL(blob);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image;
    } finally { URL.revokeObjectURL(url); }
  },
};

export interface Box { x: number; y: number; w: number; h: number }
export interface Sheet {
  canvas: HTMLCanvasElement;
  contact: Contact[];
  source: Contact;
  enlargement: Box;
}

/** Keep the white margins of a real print. A tall sky shouldn't lose
 * the street at the bottom when it is laid in a wide tray. */
function expose(ctx: CanvasRenderingContext2D, image: CanvasImageSource & { width: number; height: number }, box: Box): void {
  const k = Math.min((box.w - 4) / image.width, (box.h - 4) / image.height);
  const w = image.width * k, h = image.height * k, x = box.x + (box.w - w) / 2, y = box.y + (box.h - h) / 2;
  ctx.fillStyle = '#28211a';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.drawImage(image, x, y, w, h);
}

/** One atlas for both meshes, at most one decoded original held at once.
 * Leave a paper gutter round each image for the lower mip levels. */
export async function contactSheet(
  roll: readonly Negative[], current: () => boolean, reader: Reader = browser, selected?: string,
): Promise<Sheet | null> {
  if (!roll.length || !current()) return null;
  const canvas = reader.canvas();
  let kept = false;
  try {
    canvas.width = Math.max(666, Math.min(4, roll.length) * 240);
    const rows = Math.ceil(roll.length / 4);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const enlargement = { x: 9, y: 9, w: 648, h: 462 }, contact: Contact[] = [];
    // Decode the requested frame first to size the enlargement. Put
    // the smaller prints back on the same pegs once all are readable.
    const first = roll.find(p => p.id === selected);
    const order = first ? [first, ...roll.filter(p => p !== first)] : roll;
    for (const photo of order) {
      if (!current()) return null;
      let image: ImageBitmap | HTMLImageElement | undefined;
      try {
        image = await reader.decode(photo.blob);
        if (!current()) return null;
        if (!(image.width > 0 && image.height > 0)) continue;
        const i = contact.length;
        if (!i) {
          // Three texels to the millimetre. Cut a portrait sheet from
          // the same stock, short enough to rock clear of the far wall.
          const aspect = image.width / image.height;
          const tall = aspect < 1;
          enlargement.h = tall ? 564 : 462;
          enlargement.w = tall ? 36 + Math.max(264,Math.round(528*aspect)) : 648;
          canvas.height = enlargement.h + 18 + rows * 316;
          ctx.fillStyle = '#fff';
          ctx.fillRect(0,0,canvas.width,canvas.height);
          ctx.imageSmoothingQuality = 'high';
        }
        const box = { x: 8 + i % 4 * 240, y: enlargement.h + 26 + Math.floor(i / 4) * 316, w: 224, h: 300 };
        expose(ctx, image, box);
        if (!i) expose(ctx, image, { x:27, y:27, w:enlargement.w-36, h:enlargement.h-36 });
        contact.push({ ...box, id:photo.id, subject:photo.subject, paper:photo.paper });
      } catch { /* Skip a damaged negative and carry on with the others. */ }
      finally { if (image && 'close' in image) image.close(); }
    }
    if (!contact.length) return null;
    kept = true;
    const source = contact[0]!;
    if (first) {
      const index = (id: string) => roll.findIndex(p => p.id === id);
      contact.sort((a,b) => index(a.id) - index(b.id));
    }
    return { canvas, contact, enlargement, source };
  } finally {
    if (!kept) canvas.width = canvas.height = 1;
  }
}
