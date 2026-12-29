import type { Shape, V3 } from '../../look/parts/shape';
import { BRASS, DARK, PAPER, WOOD, plain } from '../../look/things/make';
import { enamel, vermilion } from './girders';

const lit = plain([1, .794, .413], { glow: .219 });
const amber = plain([1, .641, .17], { glow: .473 });
const reed = plain([.733, .487, .186]);

// The maker works clockwise. Missing paper and a second hoop are visible
// even without a lamp, and the ribs still read across the upper crossing.
export function moon(s: Shape, x: number, y: number, z: number, r: number, stage: number, phone: boolean) {
  const steps = phone ? 12 : 20, edge: V3[] = [];
  const tip: V3 = [x, y, z + r * .28];
  for (let i = 0; i <= steps; i++) {
    const a = i / steps * Math.PI * 2;
    edge.push([x + Math.sin(a) * r, y + Math.cos(a) * r, z]);
    if (!i) continue;
    if ((i - 1) * 4 < stage * steps) {
      const material = stage === 4 ? lit : PAPER;
      const hub = ([u, v]: V3): V3 => [x + (u - x) * .091, y + (v - y) * .091, tip[2]];
      s.quad(edge[i]!, edge[i - 1]!, hub(edge[i - 1]!), hub(edge[i]!), material);
    }
  }
  s.tube(edge, .012 + r * .013, reed, phone ? 4 : 6);
  for (let i = 0; i < steps; i += phone ? 3 : 4) {
    const [u, v] = edge[i]!;
    s.tube([[u, v, z + .012], [x, y, tip[2] + .013]], .009, reed, 4);
  }
  s.tube([[x, y, tip[2] - .014], [x, y, tip[2] + .031]], r * .114, stage < 4 ? WOOD : vermilion, 7, true);
  if (stage !== 4) return;
  s.box([x - r * .09, y - r - .059, z - .02], [x + r * .09, y - r, z + .02], BRASS);
  for (const i of [-1, 0, 1])
    s.tube([[x + i * .021, y - r - .056, z], [x + i * .034, y - r - .172 + .035 * i, z]], .012, vermilion, 4);
}

export function signal(s: Shape, x: number, order: number) {
  s.box([x - .198, .491, -.006], [x + .198, 1.997, .039], enamel);
  for (let i = 0; i < 4; i++) {
    const y = .653 + .329 * i, active = i === order;
    s.tube([[x, y, .037], [x, y, .137]], .143, DARK, 10, true);
    s.tube([[x, y, .138], [x, y, .154]], .108, active ? amber : vermilion, 10, true);
    s.box([x - .13, y + .113, .032], [x + .13, y + .134, .207], BRASS);
    if (active) s.box([x - .139, y - .099, .158], [x + .139, y - .055, .182], PAPER);
  }
}
