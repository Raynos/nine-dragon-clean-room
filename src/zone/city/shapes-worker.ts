// Draws the shapes of the districts that shapes.ts asks for. Each district is a script of its own: all of them in one were 3.6 MB, which everybody had to load
// again after every change to any of them.
import { asThere, buffers, pack, type Answer, type RoofWish, type Shapes, type Wish } from './shapes';
import { plain } from '../../look/far/cells';
import { fewer } from '../../look/doors/fewer';
import now from '../../../pages/city/now.json';
import { beforeDoors } from './before-doors';
import { roomsOf } from './cuts';

const all = import.meta.glob<Shapes>('../../districts/*/shapes.ts', { import: 'shapes' });
const post = (a: Answer, own: Transferable[] = []): void => { (self as unknown as { postMessage(a: Answer, own: Transferable[]): void }).postMessage(a, own); };
const roofs = async ({ n, roofs: rows, what }: RoofWish): Promise<void> => {
  try { const { clothes, things } = await import('./roof-shapes'), made = plain(what === 'things' ? things(rows) : clothes(rows)); post({ n, roofs: made }, [made.index.buffer, ...made.attrs.map((a) => a.array.buffer)] as ArrayBuffer[]); } catch (e) { post({ n, wrong: String(e) }); }
};
self.onmessage = async ({ data }: MessageEvent<Wish | RoofWish>) => {
  if ('roofs' in data) return roofs(data);
  const { id, phone, breaks, n } = data;
  try { const [shapes, rooms] = await Promise.all([all[`../../districts/${id}/shapes.ts`]!(), roomsOf(now.city)]); /* (nothing may wait from here on: another district would set the cards for itself meanwhile) */ asThere(data); fewer.phone = phone; const made = pack(beforeDoors(shapes({ phone, breaks }), rooms, id)); post({ n, made }, buffers(made)); } catch (e) { post({ n, wrong: String(e) }); }
};
