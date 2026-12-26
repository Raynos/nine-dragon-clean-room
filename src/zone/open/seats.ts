// Where he may simply sit: a bench, a stool beside others. A place has them where its Ground lists `seats`. Nothing comes of it and nothing is kept; he gets up when he moves, or by the same key.
import type { Vec } from '../../core/hook';
import type { Part, Zone } from '../open';

export interface SeatAt { id: string; /** its foot, where he sits */ at: Vec; /** the way he looks then (radians) */ facing: number; /** m: how high the seat is */ up: number; word: string }
export function sits(o: Zone, { at, facing, up }: Pick<SeatAt, 'at' | 'facing' | 'up'>): void {
      let t = 0; o.plays({
        hands: 'none', use: () => null, /* (the press that sat him down is not the one that gets him up) */ get prompt() { return t > .4 ? { press: 'interact' as const, text: 'Get up' } : null; },
        tick(dt) { t += dt; const { x, y } = o.input.move; return t > .4 && (Math.hypot(x, y) > .3 || o.input.consume('interact')) ? 'done' : 'on'; },
        body: () => ({ pos: { ...at }, facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'sit', seat: up, armed: false, action: null, clip: null, blow: null }), stop() { o.input.letGo(); o.input.consume('interact', 9); },
      });
}
export default {
  id: 'seats',
  begin(o) {
    const { seats } = o.ground; if (!seats?.length) return;
    o.offers(seats.map((s) => ({ id: `seat-${s.id}`, at: s.at, reach: 1.5, word: s.word, press: () => { sits(o, s); } }))); return {};
  },
} satisfies Part;
