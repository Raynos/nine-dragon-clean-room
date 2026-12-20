// Marks are measured from the outward face of a wall, yaw 0 facing +Z. The
// Build supplies every room's shell and collision. This adds the visible fit-out.
import { Geo, S, V3, xform, type KitChunk, type Look } from './index';
import type { PlaceMark } from './place';
import { meal } from './dining';
import { blade, waterMain } from './street-fronts';
import { awning, pendant, streetShop } from './street-shops';
import type { Trade } from './street-plan';

const COLORS: Record<string, number> = { red: 0xa2251d, jade: 0x236552, ochre: 0xd59932, blue: 0x275575 };
const TRADES = new Set<Trade>(['noodles', 'radio', 'mei', 'tea', 'produce', 'laundry']);

/** Return false for a mark that should be handled by the usual set-piece pass. */
export function streetExtras(look: Look, chunk: KitChunk, mark: PlaceMark): boolean {
  if (!mark.kind.startsWith('street-')) return false;
  const { yaw, id = '' } = mark, [x, y, z] = mark.at, [w, h, d] = mark.size ?? [1, 1, 1];
  const g = new Geo(), origin = xform(x, y, z, yaw);
  let detail = false;
  switch (mark.kind) {
    case 'street-meal': meal(g, x, y, z); detail = true; break;
    case 'street-lamp': {
      // At the globe. Size [power, reach, drop from ceiling].
      const cool = id === 'cool';
      pendant(g, x, y + d, z, d, cool);
      look.lamp({ x, y: y - 0.39, z, r: cool ? 0.5 : 1, g: cool ? 0.85 : id === 'amber' ? 0.43 : 0.68,
        b: cool ? 1 : id === 'amber' ? 0.16 : 0.39, power: w, radius: h });
      detail = true;
      break;
    }
    case 'street-shop': {
      // Size [width, 3.5, depth]. Threshold centre at floor. Local counter centre
      // [-.68, .47, -.32], or z=.81 under the noodle canopy. Width - 4, depth .74.
      const cloth = new Geo(), trade = id as Trade;
      if (!TRADES.has(trade) || w < 6 || d < 3) return false;
      streetShop(look, chunk, {
        x, y, wall: z, yaw, width: w, depth: d, id: trade, recess: mark.recess, counterX: -0.68, counterZ: id === 'noodles' ? 0.81 : -0.32,
      }, 0, g, cloth);
      chunk.addGeo(cloth, undefined, 0.15, [1, 1, 1], 'kit', 'veil');
      detail = true;
      break;
    }
    case 'street-awning': {
      // At the top rear edge. Size [width, .45, reach], stretches toward +Z.
      awning(g, 0, 0, 0, w, d, COLORS[id] ?? COLORS.red, id === 'red' || id === 'ochre');
      chunk.addGeo(g, origin, 0.15, [1, 1, 1], 'kit', 'veil');
      return true;
    }
    case 'street-blade': {
      // At the board's bottom, on the wall. Size [standoff, height, .16].
      blade(look, chunk, g, id, x, y + h / 2, z, yaw, h, 0, w);
      break;
    }
    case 'street-pipes': {
      // Local origin on the floor. Size [run, height, depth]. The main at
      // the left end has a valve. Smaller cables pass underneath it.
      const a = -w / 2, b = w / 2;
      g.push(origin);
      waterMain(g, a + 0.28, 0, 1, 0, h - 0.6, 0.123, 0x913b27, true);
      g.hex(0x913b27).surf(S.paintedMetal).tube([
        V3(a + 0.28, h - 0.68, 0.199), V3(a + 0.28, h - 0.42, 0.199), V3(a + 0.37, h - 0.28, 0.199),
        V3(a + 0.54, h - 0.22, 0.199), V3(b, h - 0.22, 0.199),
      ], 0.123, 9, true);
      for (let i = 0; i < 3; i++) {
        g.hex(i === 1 ? 0x726c60 : 0x363330).surf(i === 1 ? S.bareMetal : S.rubber)
          .cyl(i === 1 ? 0.066 : 0.032, i === 1 ? 0.066 : 0.032, w, 7, a, h - 0.19 - i * 0.092, d * (0.48 + 0.132 * i), 'x');
      }
      for (let u = a + 0.55; u < b; u += 1.52) {
        g.hex(0x595449).surf(S.bareMetal).box(0.083, 0.073, d, u, h - 0.46, d / 2).box(0.068, 0.46, 0.068, u, h - 0.23, d * 0.91);
        g.hex(0x927454).cyl(0.152, 0.152, 0.08, 8, u, h - 0.22, 0.199, 'x');
      }
      g.pop();
      detail = true;
      break;
    }
    case 'street-wire': {
      // A cable run starts at the pin and travels in local +X. Size [run, sag, 0].
      g.push(origin).hex(0x282624).surf(S.rubber);
      for (const i of [0, 1, 2]) {
        const curve = Array.from({ length: 13 }, (_, k) => {
          const t = k / 12;
          return V3(w * t, -4 * t * (1 - t) * h * (1 + 0.21 * i), i * 0.051);
        });
        g.tube(curve, i ? 0.016 : 0.029, 4);
      }
      g.pop();
      detail = true;
      break;
    }
    default: return false;
  }
  chunk.addGeo(g, undefined, Math.abs(x * 0.618 + z * 0.411) % 1, [1, 1, 1], 'kit', detail);
  return true;
}
