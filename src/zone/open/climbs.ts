// The first sign of a hidden climb (`climb` on a district's card, src/zone/city/climb.ts): one strip of red cloth, tied where the way goes on, the same all over the city.
// No mark on the map and no word tells of it: whoever has found one knows the next.
import { cloth, dyed, plain, type RGB } from '../../look/things/make';
import type { Shape } from '../../look/parts/shape';
import { CARDS } from '../city/district';
import { Props } from '../stories/props';
import type { Part } from '../open';

const RED: RGB = [0.62, 0.035, 0.02], LONG = 2.4, WIDE = 0.34, SEEN = 90;
function strip(s: Shape): void {
  const red = dyed(RED, { wet: 0.15 }), knot = dyed([0.4, 0.02, 0.015]);
  for (const [x, long, z] of [[-0.03, LONG, 0.05], [0.1, LONG * 0.72, 0.09]] as const) cloth(s, (u, v) => { const t = 1 - v; return [x + (u - 0.5) * WIDE * (0.45 + 0.55 * Math.min(1, t * 4)) + Math.sin(t * 5 + x * 9) * 0.035, -t * (long - (u > 0.5 ? 0.16 : 0)), z + Math.sin(t * 7 + u * 2) * 0.05 * t]; }, 5, 14, red, { wide: WIDE, tall: long });
  s.box([-0.09, -0.08, -0.02], [0.09, 0.07, 0.11], knot, { bevel: 0.03 }); s.tube([[-0.3, 0, 0], [0.3, 0, 0]], 0.012, plain([0.05, 0.045, 0.04]), 5);
}
export default {
  id: 'climbs', places: ['city'],
  begin(o) {
    if (o.inside) return; const all = CARDS.filter((c) => c.climb); if (!all.length) return; const signs = new Props(o.game), { hero } = o.game; let wait = 0;
    const each = all.map((c) => { const { at: [x, y, z], turn } = c.climb!.sign; return signs.add(strip, { x, y, z }, turn * Math.PI / 180); });
    return { tick(dt) { if ((wait -= dt) > 0) return; wait = 0.5; for (const g of each) g.visible = Math.hypot(hero.pos.x - g.position.x, hero.pos.y - g.position.y, hero.pos.z - g.position.z) < SEEN; }, end() { signs.stop(); } };
  },
} satisfies Part;
