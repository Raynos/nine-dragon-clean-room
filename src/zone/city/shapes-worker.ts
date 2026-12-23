// Draws the shapes of the districts that shapes.ts asks for, one after the other.
import { asThere, buffers, pack, type Answer, type Shapes, type Wish } from './shapes';

const all = import.meta.glob<Shapes>('../../districts/*/shapes.ts', { import: 'shapes', eager: true });
const post = (a: Answer, own: Transferable[] = []): void => { (self as unknown as { postMessage(a: Answer, own: Transferable[]): void }).postMessage(a, own); };
self.onmessage = ({ data }: MessageEvent<Wish>) => {
  const { id, phone, n } = data;
  try { asThere(data); const made = pack(all[`../../districts/${id}/shapes.ts`]!({ phone })); post({ n, made }, buffers(made)); } catch (e) { post({ n, wrong: String(e) }); }
};
