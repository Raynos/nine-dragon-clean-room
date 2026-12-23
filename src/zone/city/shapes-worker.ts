// Draws the shapes of the districts that shapes.ts asks for. Each district is a script of its own: all of them in one were 3.6 MB, which everybody had to load
// again after every change to any of them.
import { asThere, buffers, pack, type Answer, type Shapes, type Wish } from './shapes';

const all = import.meta.glob<Shapes>('../../districts/*/shapes.ts', { import: 'shapes' });
const post = (a: Answer, own: Transferable[] = []): void => { (self as unknown as { postMessage(a: Answer, own: Transferable[]): void }).postMessage(a, own); };
self.onmessage = async ({ data }: MessageEvent<Wish>) => {
  const { id, phone, n } = data;
  try { const shapes = await all[`../../districts/${id}/shapes.ts`]!(); /* (nothing may wait from here on: another district would set the cards for itself meanwhile) */ asThere(data); const made = pack(shapes({ phone })); post({ n, made }, buffers(made)); } catch (e) { post({ n, wrong: String(e) }); }
};
