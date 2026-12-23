// The big event of the district he is in, if it has one (src/zone/big.ts says what that is). It is made when he comes in and goes with him.
import { Big, type BigEvent } from '../big';
import type { Part } from '../open';

const files = import.meta.glob<BigEvent>('../../districts/*/event.ts', { import: 'event' }), all = (): boolean => typeof location !== 'undefined' && new URLSearchParams(location.search).get('events') === 'all';
export default {
  id: 'big',
  async begin(o) {
    const get = o.inside && files[`../../districts/${o.ground.id}/event.ts`]; if (!get) return; const event = await get(); if (event.shut && !all()) return;
    let big: Big | null = null; const staged = await event.makes(o, () => { big?.mends(); }), b = big = new Big(o, event, staged); return { tick(dt) { b.tick(dt); }, draw(dt) { b.draw(dt); }, end() { b.end(); } };
  },
} satisfies Part;
