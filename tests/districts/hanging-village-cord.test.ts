import { expect, it } from 'vitest';
import { BELOW, BOARDS, hangingWalk } from '../../src/districts/hanging-village/below';
import { ROPES, ROW, ropeAt } from '../../src/districts/hanging-village/where';
import { postLashing } from '../../src/districts/hanging-village/houses';
import { ties } from '../../src/districts/hanging-village/way';
import { Shape } from '../../src/look/parts/shape';

it('rail bindings have no crack above the pole and no back face inside it', () => {
  for (const radius of [.035,.042,.048,.062]) {
    const s = new Shape(), edges = new Map<string,number>();
    postLashing(s,[0,0,0],radius,2);
    let outer = 0;
    const edge = (a: readonly number[],b: readonly number[]) => {
      const key = [a.join(','), b.join(',')].sort().join('/');
      edges.set(key,(edges.get(key) ?? 0) + 1);
    };
    s.each((a,b,c) => {
      edge(a,b); edge(b,c); edge(c,a);
      outer = Math.max(outer, Math.hypot(a[0],a[2]), Math.hypot(b[0],b[2]), Math.hypot(c[0],c[2]));
    });
    const open = [...edges].filter(([,n]) => n === 1);
    expect(open.length).toBeGreaterThan(0);
    for (const [key] of open) for (const xyz of key.split('/')) {
      const [x,,z] = xyz.split(',').map(Number);
      expect(Math.hypot(x,z)).toBeLessThan(radius*Math.cos(Math.PI/6));
    }
    expect(outer-radius).toBeGreaterThan(.038);
    expect(outer-radius).toBeLessThan(.051);
    const g = s.build(), uv = g.getAttribute('uv');
    const run = Math.max(...Array.from({ length: uv.count }, (_,i) => uv.getX(i)));
    expect(run).toBeGreaterThan(1.5);
    expect(run).toBeCloseTo(Math.round(run), 4);
    g.dispose();
  }
});

it('houses sharing a rope make one binding in each row', () => {
  const s = new Shape(), seen = new Set<string>();
  ties(s);
  s.each((a,b,c) => {
    seen.add([a,b,c].map(v => v.map(x => Math.round(10000*x)).join(',')).sort().join('/'));
  });
  expect(seen.size).toEqual(s.triangles);
});

it('no guy or free end enters the core of a great rope', () => {
  const s = new Shape();
  ties(s);
  let least = Infinity;
  s.each((a,b,c) => {
    for (const [x,y,z] of [a,b,c]) for (let i = 0; i < ROPES.length; i++) {
      const [cx, , cz] = ropeAt(i,y);
      least = Math.min(least, Math.hypot(x-cx, z-cz));
    }
  });
  expect(least).toBeGreaterThan(.125);
});

it('each hanger runs straight from the bottom bearer to a beam overhead', () => {
  const s = new Shape(), spans = new Set<string>();
  hangingWalk(s);
  s.each((a,b,c) => {
    const [foot, , head] = [a,b,c].sort((u,v) => u[1]-v[1]);
    if (head![1] < ROW-.35 || foot![1] > BELOW-.05) return;
    const [x, , z] = foot!;
    const board = BOARDS.find(b => {
      const n = Math.max(1, Math.round((b.to - b.from)/2.1));
      const u = (z - b.from - .25) * n / (b.to - b.from - .5);
      return x > b.front-b.deep && x < b.front && u > -.05 && u < n+.05 && Math.abs(u-Math.round(u)) < .05;
    })!;
    const face = x > board.front - board.deep/2;
    spans.add([board.from, face, Math.round(z-board.from)].join('/'));
    expect(Math.abs(head![0] - (face ? board.hung-.11 : board.front-board.deep+.14))).toBeLessThan(.026);
    expect(Math.abs(head![2]-z)).toBeLessThan(.05);
  });
  expect(spans.size).toBe(BOARDS.reduce((n, b) => n+2*(Math.max(1, Math.round((b.to-b.from)/2.1))+1), 0));
});
