// The way on foot as the arrow shows it: somebody who only ever goes straight at the next corner comes from the square to Red Door and back, over the floors the enemies walk on.
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { CARDS } from '../../src/zone/city/district';
import { Mmo } from '../../src/mmo/state';
import { Wide } from '../../src/ways/wide';
import part from '../../src/zone/open/road';
import { CRADLE } from '../../src/districts/the-well/hoist';
import { all, follows, gap, nav, spot, ways } from './follows';

it('leads up from the Night Market, round the railings of its stair', async () => { const up = await follows({ x: 8.2, y: 226.03, z: 88.55 }, spot('dragon-gate', 'stop')); expect(up.left, JSON.stringify(up)).toBeLessThan(3.1); });
it('leads from the square to Red Door, and back', async () => {
  const a = spot('dragon-gate', 'stop'), b = spot('red-door', 'stop'), there = await follows(a, b); expect(there.left, JSON.stringify(there)).toBeLessThan(3.1); expect(there.names).toContain('Station Road'); expect(there.names.at(-1)).toBe('Red Door');
  const back = await follows(b, a); expect(back.left, JSON.stringify(back)).toBeLessThan(3.1);
}, 60_000);
// (a crack before the workshop's back door ended the floor there: he ran against a fence on Riverside with the arrow 160 m ahead, 23 December 2026)
it('leads along the whole of West Market, longer than the floors that are in, and back', async () => {
  const a = CARDS.find((c) => c.id === 'dragon-gate')!.spots.stop!.at, b = spot('kitchen-line', 'from the tables'), there = await follows(a, b); expect(there.left, JSON.stringify(there)).toBeLessThan(3.1); expect(there.steps).toBeLessThan(3000);
  const back = await follows(b, a); expect(back.left, JSON.stringify(back)).toBeLessThan(3.1); expect(back.steps).toBeLessThan(3000);
}, 60_000);
it('leads from the quay along the river\'s bank into the Foundry and down to the Black Streets, and back', async () => {
  const a = CARDS.find((c) => c.id === 'riverside-street')!.joins![0]!.at, b = spot('black-streets', 'stop'), there = await follows(a, b); expect(there.left, JSON.stringify(there)).toBeLessThan(3.1); expect(there.names).toContain('The Foundry'); expect(there.steps).toBeLessThan(4000);
  const back = await follows(b, a); expect(back.left, JSON.stringify(back)).toBeLessThan(3.1); expect(back.steps).toBeLessThan(4000);
}, 60_000);
// (at the slab between Temple Street and Lady Sung's street he ran to and fro without end, 23 December 2026: the floors didn't know it)
it('leads from the stair\'s foot over the slab to Lady Sung\'s street and down to the quay, and back', async () => {
  const a = spot('temple-street', 'north'), b = CARDS.find((c) => c.id === 'riverside-street')!.joins![0]!.at, there = await follows(a, b); expect(there.left, JSON.stringify(there)).toBeLessThan(3.1); expect(there.steps).toBeLessThan(1500);
  const back = await follows(b, a); expect(back.left, JSON.stringify(back)).toBeLessThan(3.1);
}, 60_000);
// (Kitchen Line's card named a gate to the Hanging Village, 83 m below it, and the arrow led there, 23 December 2026)
it('leads to the nearest travel stop when nobody can walk to the goal, and says so', async () => {
  /* (the stair and the lantern car: the only two ways up to it) */ const ways = CARDS.filter((c) => c.id === 'last-stair' || c.id === 'sky-cable') as { open?: true }[], a = spot('kitchen-line', 'from the tables'), stop = spot('kitchen-line', 'stop'); expect(ways.every((c) => c.open)).toBe(true); for (const c of ways) delete c.open;
  try { const there = await follows(a, spot('engine-row', 'stop'), stop); expect(gap(there.at, stop), JSON.stringify(there)).toBeLessThan(3.1); expect(there.names).toEqual(['a travel stop']); } finally { for (const c of ways) c.open = true; }
}, 60_000);
// (at the foot of the stair from Coffin Row up to The Well he ran against the railing's end for 50 s: the arrow had already passed on to the corner behind it, 23 December 2026)
it('leads him round a railing\'s end, where his body needs more room than the floors say', async () => {
  const pos = { x: -130.3, y: 215.2, z: -30.2 }, goal = spot('dragon-gate', 'stop'), mmo = new Mmo(); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
  const round = new Wide(nav, ways); while (!round.tick(pos)); const run = await part.begin({ game: { hero: { pos, grounded: true } }, mmo, fight: { nav }, visit: { quests: { done: () => false } } } as never);
  /* (the railing on both sides of its end, as rays found it in the game; he is 0.4 m thick and is pushed out of it) */ const RAIL = [[-133.5, -27.2], [-135.4, -26], [-136.5, -25.7], [-137.2, -25], [-138, -24.72], [-131, -21.4]] as const, dt = 1 / 20; let t = 0;
  for (; t < 30 && pos.z < -21.6; t += dt) {
    run!.tick!(dt); nav.work(1e6); const to = mmo.roads[0]?.at; if (!to || t < 1) continue; const d = Math.hypot(to.x - pos.x, to.z - pos.z) || 1; pos.x += (to.x - pos.x) / d * 4 * dt; pos.z += (to.z - pos.z) / d * 4 * dt;
    for (const [i, [bx, bz]] of RAIL.entries()) {
      if (!i) continue; const [ax, az] = RAIL[i - 1]!, k = Math.max(0, Math.min(1, ((pos.x - ax) * (bx - ax) + (pos.z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))), x = pos.x - ax - (bx - ax) * k, z = pos.z - az - (bz - az) * k, off = Math.hypot(x, z); if (off < 0.4) { pos.x += x / off * (0.4 - off); pos.z += z / off * (0.4 - off); }
    }
    pos.y = nav.nearest(pos, 1.2)?.y ?? pos.y;
  }
  for (const id of nav.loaded) nav.drop(id); expect(t, JSON.stringify(pos)).toBeLessThan(6);
});
// (on The Well's terrace, 5 m over the street, the arrow pointed through the houses at the next gate, 23 December 2026)
it('leads him down from a roof by a leap, where there is no way on foot', async () => {
  const pos = { x: -9.5, y: 216.4, z: 37.7 }, goal = spot('dragon-gate', 'stop'), mmo = new Mmo(); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
  const round = new Wide(nav, ways); while (!round.tick(pos)); const run = await part.begin({ game: { hero: { pos, grounded: true } }, mmo, fight: { nav }, visit: { quests: { done: () => false } } } as never);
  for (let i = 0; i < 12; i++) { run!.tick!(0.25); nav.work(1e6); } for (const id of nav.loaded) nav.drop(id); const { at } = mmo.roads[0]!; expect(gap(pos, at), JSON.stringify(at)).toBeLessThan(12); expect(at.y).toBeGreaterThan(210);
});
// (and there he turned on the spot without end: the first corner of the leap lay straight below him, 23 December 2026)
it('leads him out over the edge, not at a corner straight below him', async () => {
  for (const [x, z] of [[-12.5, 40], [-12.5, 39], [-9.5, 37.7]] as const) {
    const pos = { x, y: 216.4, z }, goal = spot('dragon-gate', 'stop'), mmo = new Mmo(); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
    const round = new Wide(nav, ways); while (!round.tick(pos)); const run = await part.begin({ game: { hero: { pos, grounded: true } }, mmo, fight: { nav }, visit: { quests: { done: () => false } } } as never);
    // (also after he has stood there a while and it has asked anew)
    for (let i = 0; i < 40; i++) { run!.tick!(0.25); nav.work(1e6); if (i < 8) continue; const { at } = mmo.roads[0]!; expect(pos.y - at.y > 1.5 && Math.hypot(at.x - x, at.z - z) < 1.3, `from ${x}, ${z}: ${JSON.stringify(at)}`).toBe(false); } for (const id of nav.loaded) nav.drop(id);
  }
}, 60_000);
// (a step into the porters' hoist on The Well's street and it lifts him to the terrace: the way led through its cradle, 23 December 2026)
it('leads past the hoist on The Well\'s street, not into it', () => {
  for (const [x, z] of [[-28, 25], [-23.5, 31], [-26.5, 30.5]] as const) {
    const way = all.path(all.nearest({ x, y: 211, z }, 2)!, all.nearest({ x: 3.5, y: 211, z: 42 }, 2)!, 400_000)!; expect(way?.length).toBeGreaterThan(0);
    let last: { x: number; z: number } = { x, z }; for (const b of way) { for (let k = 0; k <= 20; k++) expect(Math.hypot(last.x + (b.x - last.x) * k / 20 - CRADLE.x, last.z + (b.z - last.z) * k / 20 - CRADLE.z), JSON.stringify(b)).toBeGreaterThan(1); last = b; }
  }
});
// (the floors answer after seconds, and till then the arrow knew only the next piece of ground: from Mrs Yiu's platform it lay over the rope of the crooked bridge, and from her gangway beyond the open shaft. He fell twice, 25 December 2026)
it('never sends him over an edge while the floors haven\'t answered', async () => {
  for (const id of ways.ids) nav.gates(id, ways.gates(id)); const bridge = { x: 2, y: 211.02, z: 1.3 }, goals = [spot('the-well', 'contract'), spot('dragon-gate', 'stop'), spot('red-door', 'stop'), spot('coffin-row', 'stop')], over: string[] = [], ground = (x: number, y: number, z: number): Vec | null => all.nearest({ x, y, z }, 0.6); let came = 0;
  for (const goal of goals) {
    const hero = { pos: { ...bridge }, grounded: true }, mmo = new Mmo(); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]); const round = new Wide(nav, ways); while (!round.tick(hero.pos));
    const phys = { cast: (x: number, y: number, z: number, _x: number, down: number, _z: number, max: number) => { if (!down) return null; const on = ground(x, y - 0.9, z); return on && y - on.y <= max ? { t: y - on.y } : null; } };
    const run = await part.begin({ game: { hero }, mmo, fight: { nav, phys }, visit: { quests: { done: () => false } } } as never);
    for (let k = 0; k < 160; k++) {
      while (!round.tick(hero.pos)); run!.tick!(0.25); /* (nav.work is never called: no answer) */ const at = mmo.roads[0]?.at ?? hero.pos, d = Math.hypot(at.x - hero.pos.x, at.z - hero.pos.z); if (d < 0.3) continue;
      const go = Math.min(d, 1), on = ground(hero.pos.x + (at.x - hero.pos.x) / d * go, hero.pos.y, hero.pos.z + (at.z - hero.pos.z) / d * go); if (!on) { over.push(`to ${goal.x} ${goal.y} ${goal.z}: at ${JSON.stringify(hero.pos)} the arrow lies at ${JSON.stringify(at)}`); break; } hero.pos = { ...on }; came = Math.max(came, gap(on, bridge));
    }
    run!.end?.(); for (const id of nav.loaded) nav.drop(id);
  }
  expect(over).toEqual([]); /* (and it still leads him off the platform) */ expect(came).toBeGreaterThan(12);
}, 60_000);
// (on the main tower's stair, in nobody's box: 590 m in one load and 720 m by way of The Well in the next, 25 December 2026)
it('tells the same way from the same place, wherever he was before', async () => {
  const stair = { x: -18.7, y: 129.05, z: 27.5 }, goal = { x: -8.9, y: 249.05, z: 74.7 }, said = new Set<string>(); let least = Infinity;
  for (const was of [null, spot('dragon-gate', 'stop'), spot('low-bridge', 'stop'), spot('kitchen-line', 'stop')]) {
    const pos = { ...(was ?? stair) }, mmo = new Mmo(); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
    const run = await part.begin({ game: { hero: { pos, grounded: true } }, mmo, fight: { nav }, visit: { quests: { done: () => false } } } as never);
    run!.tick!(1); Object.assign(pos, stair); run!.tick!(1); const [r] = mmo.roads; least = r!.long; said.add(`${Math.round(r!.long)} ${r!.name}`); run!.end?.();
  }
  expect([...said]).toEqual([`${Math.round(least)} The Well`]); expect(least).toBeLessThan(700);
});
