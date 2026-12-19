// Canyons, not tunnels: how much of each stratum is tall, what crosses overhead, what you can see from it, and
// that no line runs clear through the cube.
import { describe, expect, it } from 'vitest';
import { crossings } from '../../src/city/crossings';
import { pathLength, polyArea, samplePath, wellAt } from '../../src/city/geom';
import { CANYON, HERO, SHOP, listed } from '../../src/city/open';
import { PLAN } from '../../src/city/plan';
import { blocker, CityQuery } from '../../src/city/query';
import type { StratumId, Street, Vec3 } from '../../src/city/types';
import { M } from '../../src/metrics';

const q = new CityQuery(PLAN);
const over = crossings(q);
const streetsOf = (s: StratumId): Street[] => PLAN.districts.filter((d) => d.stratum === s).flatMap((d) => d.streets);
const metres = (ss: readonly Street[]): number => ss.reduce((n, s) => n + pathLength(s.path), 0);

describe('open height', () => {
  it('names only streets that exist', () => {
    const ids = new Set(PLAN.districts.flatMap((d) => d.streets.map((s) => s.id)));
    expect(listed().filter((id) => !ids.has(id))).toEqual([]);
  });

  it('is at least 25 m over half the Roads and the Maze, with tight lanes between', () => {
    for (const s of ['roads', 'maze'] as const) {
      const all = streetsOf(s), tall = metres(all.filter((t) => t.open >= CANYON)) / metres(all), tight = metres(all.filter((t) => t.open <= 8)) / metres(all);
      console.log(`${s}: ${(tall * 100).toFixed(0)}% of ${metres(all).toFixed(0)} m opens 25 m or more, ${(tight * 100).toFixed(0)}% is 4 to 8 m`);
      expect(tall, s).toBeGreaterThanOrEqual(0.5);
      expect(tight, s).toBeGreaterThanOrEqual(0.15);
    }
    for (const t of PLAN.districts.flatMap((d) => d.streets)) {
      expect(t.open, t.id).toBeGreaterThanOrEqual(4);
      expect(t.gap, t.id).toBeGreaterThanOrEqual(t.width);
      expect(t.gap, t.id).toBeLessThanOrEqual(M.wellMax);
    }
  });

  it('gives each Roads and Maze District a hero street of 40 to 80 m, crossed at three heights or more', () => {
    const bad: string[] = [];
    for (const d of PLAN.districts.filter((k) => k.stratum === 'roads' || k.stratum === 'maze')) {
      const heroes = d.streets.filter((s) => s.open >= HERO);
      if (!heroes.length) bad.push(`${d.id} has no hero street`);
      for (const s of heroes) {
        if (s.open > 80) bad.push(`${s.id} is ${s.open} m`);
        const bands = new Set(over.filter((c) => c.street === s.id).map((c) => Math.floor(c.over / 8)));
        for (const p of samplePath(s.path, 3)) for (let y = p[1] + 5; y < p[1] + s.open; y += 1) if (q.deckAt(p[0], y, p[2], 1)) bands.add(Math.floor((y - p[1]) / 8));
        if (bands.size < 3 && pathLength(s.path) > 50) bad.push(`${s.id} is crossed at ${bands.size} heights`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('gives each lower stratum two big volumes or more beside the Throat', () => {
    for (const s of ['old-streets', 'metro', 'floor'] as const) {
      const ds = PLAN.districts.filter((d) => d.stratum === s);
      const big = [
        ...ds.flatMap((d) => d.places.filter((p) => p.clear >= 20 && p.well !== 'throat' && polyArea(p.poly) >= 400).map((p) => p.id)),
        ...ds.flatMap((d) => d.streets.filter((t) => t.open >= 20 && pathLength(t.path) >= 60).map((t) => t.id)),
      ];
      expect(big.length, `${s}: ${big.join(', ')}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('is really open: a hero street shows its walls to their top', () => {
    const bad: string[] = [];
    for (const s of PLAN.districts.flatMap((d) => d.streets).filter((t) => t.open >= HERO)) {
      const pts = samplePath(s.path, 6);
      const shut = pts.filter((p) => q.at(p[0], Math.min(499, p[1] + s.open - 1), p[2]).solid);
      if (shut.length > pts.length * 0.1) bad.push(`${s.id}: ${shut.length} of ${pts.length} points are roofed`);
    }
    expect(bad).toEqual([]);
  });
});

describe('what crosses overhead', () => {
  it('each one to stand on is one hook from the one below it', () => {
    const stand = over.filter((c) => c.from);
    expect(stand.length).toBeGreaterThan(200);
    for (const c of stand) {
      const eye = c.from![1] + M.grappleFrom, dy = c.at[1] + 0.2 - eye;
      expect(dy, c.id).toBeLessThanOrEqual(M.grappleRange - 3);
      expect(c.at[1] - c.from![1], c.id).toBeGreaterThanOrEqual(5);
    }
  });
});

describe('what a canyon shows', () => {
  it('another street, from most places in it', () => {
    const decks = PLAN.districts.flatMap((d) => d.streets.flatMap((s) => samplePath(s.path, 8).map((p) => ({ s, p }))));
    let seen = 0, n = 0;
    for (const s of [...streetsOf('roads'), ...streetsOf('maze')].filter((t) => t.open >= CANYON)) {
      for (const p of samplePath(s.path, 20)) {
        n++;
        const eye: Vec3 = [p[0], p[1] + M.pivotTall, p[2]];
        const near = decks.filter((k) => k.s !== s && Math.hypot(k.p[0] - p[0], k.p[2] - p[2]) < 45 && Math.abs(k.p[1] - p[1]) < 45 && Math.abs(k.p[1] - p[1]) > 5);
        // (its edge, and someone standing on it)
        if (near.some((k) => { const b = blocker(q, eye, [k.p[0], k.p[1] + 1.2, k.p[2]], 1); return !b || b.by === k.s.id; })) seen++;
      }
    }
    console.log(`another street in sight from ${((seen / n) * 100).toFixed(0)}% of ${n} canyon points`);
    expect(seen / n).toBeGreaterThanOrEqual(0.5);
  });

  it('never the far side of the cube: no straight line runs 300 m clear, but for the lines up to the Spire', () => {
    let worst = { len: 0, at: '' };
    const eyes = PLAN.districts.flatMap((d) => d.streets.filter((s) => s.open >= 20).flatMap((s) => samplePath(s.path, 25).map((p): Vec3 => [p[0], p[1] + M.pivotTall, p[2]])));
    const far = (from: Vec3, dir: Vec3): number => {
      for (let t = 2; t < 520; t += 2) {
        const p: Vec3 = [from[0] + dir[0] * t, from[1] + dir[1] * t, from[2] + dir[2] * t];
        const spot = q.at(...p);
        if (spot.solid || spot.fill === 'outside' || spot.fill === 'view-cut' || spot.fill === 'sky' || q.deckAt(...p, 2)) return t;
      }
      return 520;
    };
    for (const e of eyes) for (let a = 0; a < 24; a++) for (const pitch of [-0.25, 0, 0.25]) {
      const c = Math.cos(pitch), d: Vec3 = [Math.cos((a * Math.PI) / 24) * c, Math.sin(pitch), Math.sin((a * Math.PI) / 24) * c];
      const len = far(e, d) + far(e, [-d[0], -d[1], -d[2]]);
      if (len > worst.len) worst = { len, at: `(${e.map((v) => v.toFixed(0)).join(', ')}) towards ${d.map((v) => v.toFixed(2)).join(', ')}` };
    }
    console.log(`longest clear line: ${worst.len} m from ${worst.at}`);
    expect(worst.len, worst.at).toBeLessThan(300);
  });

  it('and only the Throat is a hole through every stratum: from under the Maze no other air goes up past it', () => {
    // straight up from any street or Well floor: how far the air goes
    const tall: string[] = [];
    const up = (x: number, y: number, z: number): number => { let h = 1; while (y + h < 500 && !q.at(x, y + h, z).solid) h += 2; return h; };
    for (const s of PLAN.districts.flatMap((d) => d.streets)) for (const p of samplePath(s.path, 12)) {
      // (the Maze's canyon and the Roads look up at the sky; nothing under 190 m may, straight overhead)
      if (q.wellAt(p[0], p[1] + 2, p[2])?.id !== 'throat' && p[1] < 190 && up(...p) > 140) tall.push(`${s.id} ${up(...p)} m at ${p.map((v) => v.toFixed(0))}`);
    }
    for (const w of PLAN.wells.slice(1).filter((k) => k.sections[0].y < 190)) {
      const c = wellAt(w, w.sections[0].y)!, x = c.reduce((n, p) => n + p[0], 0) / c.length, z = c.reduce((n, p) => n + p[1], 0) / c.length;
      if (up(x, w.sections[0].y + 1, z) > 190) tall.push(`${w.id} ${up(x, w.sections[0].y + 1, z)}`);
    }
    expect(tall).toEqual([]);
    expect(SHOP).toBeGreaterThan(M.ledgeDoubleJump);
  });
});
