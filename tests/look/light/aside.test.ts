// On a phone one thread bakes the light and answers the short questions as well (src/look/light/worker.ts, `aside`): the answers are those a thread of its own would give.
import { expect, it, vi } from 'vitest';
import { LAMP } from '../../../src/look/light/bake';
import { Boxes } from '../../../src/look/light/boxes';
import { lookRound } from '../../../src/look/light/round';

const walls = (): Float32Array => Float32Array.from([-20, -1, -20, 20, 0, 20, 2, 0, -5, 2.4, 3, 5, -6, 0, -5, -5.6, 3, 5]), small = { cell: 2, nx: 8, ny: 4, nz: 8 };
const lamps = (...at: readonly (readonly [number, number, number])[]): Float32Array => { const l = new Float32Array(at.length * LAMP); at.forEach((p, i) => { l.set([...p, 9, 1, 1, 1, 0], i * LAMP); }); return l; };

it('answers by the list of lamps it was asked about, also while a bake for another list is under way', async () => {
  const said: { did: string; age?: number; lamp?: number; map?: Float32Array }[] = [], g = globalThis as unknown as { postMessage: unknown; self: unknown; onmessage: ((e: { data: unknown }) => void) | null };
  vi.stubGlobal('onmessage', null); vi.stubGlobal('self', { location: { href: 'x' } }); vi.stubGlobal('postMessage', (m: (typeof said)[number]) => { said.push(m); });
  try {
    await import('../../../src/look/light/worker'); const tells = (data: unknown): void => { g.onmessage!({ data }); }, old = lamps([0, 2, 0]), young = lamps([-3, 1, 1], [4, 2, 0]), boxes = new Boxes(walls());
    const open = (age: number, l: Float32Array): object => ({ do: 'open', age, fine: small, coarse: small, boxes: walls(), lamps: l });
    tells(open(1, old)); tells({ ...open(1, old.slice()), quick: true, aside: true }); tells({ do: 'rests', on: true }); tells({ do: 'bake', which: 'coarse', low: [-4, 0, -4], power: Float32Array.from([1]), sun: { dir: [0, 1, 0], colour: [0, 0, 0], sky: [0, 0, 0] }, burns: Float32Array.from([1]) });
    /* (the bake is out, and the short questions already go by the new list) */ tells({ ...open(2, young), quick: true, aside: true }); tells({ do: 'round', lamps: [1], at: [4, 2, 0], aside: true });
    const a = said.find((m) => m.did === 'round')!; expect([a.age, a.lamp]).toEqual([2, 1]); expect([...a.map!]).toEqual([...lookRound(boxes, 4, 2, 0, 9)]); expect(said.some((m) => m.did === 'bake')).toBe(false);
    tells({ do: 'set', lamp: 1, at: [0, 1, 3], aside: true }); tells({ do: 'round', lamps: [1], at: [0, 1, 3], aside: true }); expect([...said.at(-1)!.map!]).toEqual([...lookRound(boxes, 0, 1, 3, 9)]);
    /* (told aside once, the walls need not come again) */ const { boxes: _, ...bare } = open(3, young) as { boxes: Float32Array }; tells({ ...open(3, young), quick: true, aside: true }); tells({ do: 'boxes', boxes: walls().slice(0, 12), where: [-7, 0, -6, -5, 4, 4], aside: true }); tells({ do: 'rests', on: false }); await vi.waitFor(() => expect(said.some((m) => m.did === 'bake')).toBe(true)); tells(bare); tells({ do: 'round', lamps: [0], at: [-3, 1, 1] });
    await vi.waitFor(() => expect(said.at(-1)!.did).toBe('round')); expect([...said.at(-1)!.map!]).toEqual([...lookRound(new Boxes(walls().slice(0, 12)), -3, 1, 1, 9)]);
  } finally { vi.unstubAllGlobals(); }
});
