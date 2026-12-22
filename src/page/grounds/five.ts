// The plan file's five test shapes (src/plan/five.ts), compiled and stood on their own bare ground.
import type { Solid, Tone } from '../../core/place';
import { compile } from '../../plan/compile';
import { five } from '../../plan/five';
import { data, shown } from '../../plan/height';
import { solids } from '../../plan/solids';
import type { Built, Ground, Station } from '../ground';

type Id = keyof typeof five;
const S = (id: string, name: string, x: number, y: number, z: number, facing: number): Station => ({ id, name, at: { x, y: data(y) + 0.1, z }, facing });
const EAST = Math.PI / 2;
/** where he stands first; heights as the documents write them */
const SPOTS: Record<Id, Station[]> = {
  'main tower': [S('street', 'A street round the well', 40, -110, 4, Math.PI), S('low', 'The lowest street', 40, -150, 4, Math.PI), S('top', 'The top street', 40, -39, 4, Math.PI), S('well', 'The bottom of the well', 22, -246, 4, -EAST)],
  'great arch': [S('deck', 'On the bridge', -165, 87.8, -61, EAST), S('under', 'Under the arch', 20, -186, -20, Math.PI)],
  train: [S('tunnel', 'The west tunnel', -198, 28, -0.7, EAST), S('legs', 'On the rim, between the legs', 47, -36, 4, Math.PI)],
  'Red Door': [S('shelf', 'On the shelf', 158.5, -58, 20, 0), S('roof', 'On the roof', 173, -8, 39, 0)],
  'station hall': [S('hall', 'In the hall', -53, -246, -60, Math.PI), S('street', 'Over the hall', -30, -186, -110, -EAST)],
};
const TONE: Partial<Record<string, Tone>> = { deck: 'floor', rock: 'fail' };

export function buildCase(id: Id): Built {
  const plan = five[id](), { graph, faults } = compile(plan);
  if (faults.length) throw new Error(`${id} does not stand: ${faults.map((f) => `${f.what}: ${f.why}`).join('; ')}`);
  const out: Solid[] = solids(graph).map((b) => ({ ...b, tone: TONE[graph.pieces[b.piece].kind] ?? 'wall', ...(graph.pieces[b.piece].kind === 'rock' ? {} : { of: graph.pieces[b.piece].owner }) }));
  // (the plan gives a hall its roof and piers. Its floor and its sides are rock, and rock is the caller's)
  for (const h of plan.halls ?? []) {
    if (!h.foot) continue;
    const [x0, z0, x1, z1] = h.foot, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, y = h.floor, tall = h.high / 2;
    out.push({ tone: 'floor', x: mx, y: y - 1, z: mz, hx: hx + 2, hy: 1, hz: hz + 2 });
    for (const s of [-1, 1]) out.push({ tone: 'wall', x: mx + s * (hx + 1), y: y + tall, z: mz, hx: 1, hy: tall, hz: hz + 2 }, { tone: 'wall', x: mx, y: y + tall, z: mz + s * (hz + 1), hx, hy: tall, hz: 1 });
  }
  const spots = SPOTS[id];
  // the ground as far as the shape goes and 40 m more
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const b of out) { const r = Math.hypot(b.hx, b.hz); x0 = Math.min(x0, b.x - r); x1 = Math.max(x1, b.x + r); z0 = Math.min(z0, b.z - r); z1 = Math.max(z1, b.z + r); }
  const edge = (v: number, d: number): number => Math.max(-256, Math.min(256, 2 * Math.round((v + d) / 2)));
  return {
    geo: { solids: out, anchors: [], updrafts: [], labels: [], spawn: spots[0].at }, stations: spots,
    land: { height: plan.ground, x0: edge(x0, -40), z0: edge(z0, -40), x1: edge(x1, 40), z1: edge(z1, 40) },
  };
}
export const grounds: Ground[] = (Object.keys(five) as Id[]).map((id) => ({ id: id.toLowerCase().replaceAll(' ', '-'), name: `Test shape: ${id}, from ${shown(SPOTS[id][0].at.y).toFixed(0)} m`, make: () => buildCase(id) }));
