// People of a place who say something when he asks: one line at a time, over and over in their order. A place has them where its Ground lists `talkers`; they stand there as its people do. Nothing comes
// of it and nothing is kept.
import type { Vec } from '../../core/hook';
import { speaks } from '../aside/aside';
import type { Part } from '../open';

export interface TalkerAt { id: string; at: Vec; /** m */ reach?: number; /** what the button says */ word: string; says: readonly string[] }
export default {
  id: 'talkers',
  begin(o) {
    const { talkers } = o.ground; if (!talkers?.length) return; const next = new Map<string, number>();
    o.offers(talkers.map((t) => ({ id: `talker-${t.id}`, at: t.at, reach: t.reach ?? 1.8, word: t.word, shut: 'Not while they\'re after you', press: () => { const i = next.get(t.id) ?? 0; next.set(t.id, (i + 1) % t.says.length); o.mmo.note({ type: 'say', text: t.says[i]! }); void speaks(o, 'asks', t.says[i]!, t.at); } }))); return {};
  },
} satisfies Part;
