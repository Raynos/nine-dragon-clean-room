// A stall keeps its colour when its form changes. Near by its cloth is one mesh, farther off a place in a BatchedMesh, and three multiplies the colour of such a place into every material by itself.
// The material had that colour in it already, so from 10 m on every cloth of the city wore its dye twice: nearly black. Here three's own last step (setupDiffuseColor) is reckoned out for both.
import { expect, it } from 'vitest';
import * as TSL from 'three/tsl';
import * as THREE from 'three/webgpu';
import { clothSkin, says } from '../../src/things/cloth';
import { Layers } from '../../src/things/layers';

type V = readonly number[]; type Node = Record<string, unknown> & { constructor: { name: string } };
const both = (a: V, b: V, f: (a: number, b: number) => number): V => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => f(a[a.length > 1 ? i : 0] ?? 1, b[b.length > 1 ? i : 0] ?? 1));
const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v)), smooth = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** what a node of a shader comes to, where all sheets are one grey and nothing changes from one dot to the next */
function reckon(node: unknown, given: Record<string, V>): V {
  const n = node as Node, of = (k: string): V => reckon(n[k], given), a = (): V => of('aNode'), b = (): V => of('bNode'), name = n.constructor.name;
  if (name === 'ConstNode') { const v = n.value as number | { toArray(): number[] }; return typeof v === 'number' ? [v] : v.toArray(); }
  if (name === 'AttributeNode') return given[n._attributeName as string]!; if (name === 'PropertyNode' || name === 'VaryingNode') return given[n.name as string]!; if (name === 'TextureNode') return [.5, .4, .3, .5];
  if (name === 'ShaderCallNodeInternal') return [3, 2, 5]; /* (where it is in the world) */ if (name === 'UniformArrayElementNode') return [.5, .5, .5];
  if (name === 'SplitNode') { const v = of('node'); return [...(n.components as string)].map((c) => v['xyzw'.indexOf(c)]!); } if (name === 'JoinNode') return (n.nodes as unknown[]).flatMap((c) => [...reckon(c, given)]);
  if (name === 'ConvertNode') { const v = of('node'), many = { vec2: 2, vec3: 3, vec4: 4 }[n.convertTo as string] ?? 1; return many === 1 ? v.slice(0, 1) : Array.from({ length: many }, (_, i) => (v.length === 1 ? v[0]! : v[i] ?? 1)); }
  if (name === 'ConditionalNode') return of('condNode')[0] ? of('ifNode') : of('elseNode');
  if (name === 'OperatorNode') { const f = { '*': (x: number, y: number) => x * y, '/': (x: number, y: number) => x / y, '+': (x: number, y: number) => x + y, '-': (x: number, y: number) => x - y, '>': (x: number, y: number) => Number(x > y) }[n.op as string]; if (f) return both(a(), b(), f); }
  if (name === 'MathNode') {
    const one = { floor: Math.floor, abs: Math.abs, fract: (v: number) => v - Math.floor(v), oneMinus: (v: number) => 1 - v, sqrt: Math.sqrt, sin: Math.sin, fwidth: () => .001, dFdx: () => .001, dFdy: () => .001 }[n.method as string]; if (one) return a().map(one);
    const c = (): V => of('cNode'); switch (n.method) { case 'max': return both(a(), b(), Math.max); case 'step': return both(a(), b(), (edge, v) => Number(v >= edge)); case 'dot': return [both(a(), b(), (x, y) => x * y).reduce((s, v) => s + v, 0)]; case 'mix': { const t = c(), d = both(b(), a(), (y, x) => y - x); return both(a(), both(d, t, (x, y) => x * y), (x, y) => x + y); }
      case 'smoothstep': { const [lo, hi] = [a(), b()]; return c().map((v, i) => smooth(lo[i] ?? lo[0]!, hi[i] ?? hi[0]!, v)); } case 'clamp': { const [lo, hi] = [b(), c()]; return a().map((v, i) => clamp(v, lo[i] ?? lo[0], hi[i] ?? hi[0])); } }
  }
  throw new Error(`no rule for ${name} ${String(n.op ?? n.method ?? '')}`);
}
/** the colour with which three goes on to light it */
function lastColour(m: THREE.MeshStandardNodeMaterial, object: THREE.Mesh, given: Record<string, V>): V {
  const t = TSL as unknown as { stack(): { nodes: Node[] }; setCurrentStack(s: unknown): void }, s = t.stack(); t.setCurrentStack(s);
  try { (m as unknown as { setupDiffuseColor(b: unknown): void }).setupDiffuseColor({ object, geometry: object.geometry, isOpaque: () => true }); } finally { t.setCurrentStack(null); }
  return reckon(s.nodes.find((n) => n.constructor.name === 'AssignNode')!.sourceNode, given).slice(0, 3);
}

it('a cloth has the same colour near by and from afar', () => {
  const grey = new THREE.DataTexture(new Uint8Array(4), 1, 1), sheets = { paint: grey, creases: grey, wear: grey }, one = TSL.uniform(1), near = clothSkin(sheets, one, [[.5, .5, .5]], true), far = clothSkin(sheets, one, [[.5, .5, .5]]);
  const box = new THREE.BoxGeometry(), mesh = new THREE.Mesh(box, near), all = new Layers(far, 4, { vertices: 24, indices: 36 }); all.form(box);
  for (const dye of [[.3, .05, .04], [.04, .09, .2], [.5, .3, .03], [.02, .02, .02]] as const) {
    all.stand(new THREE.Matrix4(), new THREE.Color(...dye), says(0));
    // (a sheet, one with pale stripes, what lies on a counter, a pole or a board)
    for (const [aLit, pale] of [[[0, 0, 0, 0], 0], [[0, 0, 1, .5], 0], [[.5, 1, 0, 0], 0], [[0, 1, 0, 0], 1]] as const) {
      const corner = { aCloth: [.9, .2, pale, 0], aLit, aHue: [.7, .65, .6, 0], uv: [.4, .7] }, a = lastColour(near, mesh, { ...corner, aOwn: [...dye.map(Math.sqrt), says(0) / 2] }), b = lastColour(far, all as unknown as THREE.Mesh, { ...corner, vBatchColor: [...dye, says(0)] });
      for (let i = 0; i < 3; i++) { expect(a[i]).toBeGreaterThan(0); expect(Math.abs(b[i]! / a[i]! - 1), `${String(dye)} ${String(aLit)}: near ${String(a)}, far ${String(b)}`).toBeLessThan(.05); }
    }
  }
});
