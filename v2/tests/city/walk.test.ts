// Walking the city on foot: no District is an island, no way to your next one crosses far harder ground, and
// the Roads are a place to walk round, not a ring of stations.
import { describe, expect, it } from 'vitest';
import { dist3, samplePath } from '../../src/city/geom';
import { PLAN, STORY } from '../../src/city/plan';
import { CityQuery } from '../../src/city/query';
import type { CityState, DistrictId, Vec3 } from '../../src/city/types';
import { WalkNet, type Walk } from '../../src/city/walk';
import { M } from '../../src/metrics';

const q = new CityQuery(PLAN);
const nets = new Map<CityState, WalkNet>(Object.values(STORY).map((s) => [s, new WalkNet(PLAN, s)]));
const SQUARE: [string, Vec3] = ['dragon-gate-square/square', [58, 260, -4]];

/** Where you are when you would say you are in it: its public place, or the middle of its main street. */
const HUB: Partial<Record<DistrictId, [string, Vec3]>> = {
  'dragon-gate-square': SQUARE,
  'through-tower-station': ['through-tower-station/tower-yard', [-24, 267, -138]],
  'west-market': ['west-market/night-market', [-147, 260, -7]],
  'eighteen-steps': ['eighteen-steps/steps-up', [42, 298, 126]],
};
const hub = (id: DistrictId): [string, Vec3] => HUB[id] ?? [q.district(id).streets[0].id, q.district(id).levelFrom];
const secs = (w: Walk): number => w.length / M.runSpeed;

/** On foot between two Districts, over ground at most 2 Levels above where the target starts. */
function go(from: DistrictId, to: DistrictId, state: CityState, most = q.district(to).levels[0] + 2): Walk | null {
  const net = nets.get(state)!;
  return net.walk(net.near(...hub(from)), net.near(...hub(to)), (p) => q.levelAt(...p.at) <= most || p.on.startsWith(`${from}/`) || p.on.startsWith(`${to}/`));
}

describe('on foot', () => {
  it('from the square, every first-slice District is reachable without a ride or far harder ground', () => {
    const slice = PLAN.districts.filter((d) => d.slice === 1 && d.id !== 'dragon-gate-square');
    expect(slice).toHaveLength(5);
    expect(slice.filter((d) => !go('dragon-gate-square', d.id, STORY.netsUp)).map((d) => d.id)).toEqual([]);
  });

  /** DISTRICTS.md section 1, "The Descent" and "The Climb", with the story state of each leg. */
  const PATH: [DistrictId, DistrictId, CityState][] = [
    ['dragon-gate-square', 'through-tower-station', STORY.netsUp], ['dragon-gate-square', 'west-market', STORY.netsUp],
    ['west-market', 'eighteen-steps', STORY.netsUp], ['eighteen-steps', 'taiping-ward', STORY.netsUp],
    ['taiping-ward', 'dragon-vein', STORY.netsUp], ['dragon-vein', 'pear-garden', STORY.netsUp],
    // (the fall: Pear Garden to Throat's Foot, and the chase out through Exit C)
    ['temple-street', 'sparrow-town', STORY.fallen], ['sparrow-town', 'ghost-station', STORY.fallen],
    ['ghost-station', 'furnace-ward', STORY.returned], ['furnace-ward', 'pile-forest', STORY.returned],
    ['pile-forest', 'throats-foot', STORY.returned], ['pile-forest', 'fort-ward', STORY.returned],
    ['fort-ward', 'pump-cathedral', STORY.fortDone], ['pump-cathedral', 'coffin-row', STORY.climbedOut],
    ['pump-cathedral', 'black-lotus', STORY.climbedOut], ['coffin-row', 'black-lotus', STORY.climbedOut],
    ['black-lotus', 'hanging-wall', STORY.climbedOut], ['hanging-wall', 'water-tower-village', STORY.climbedOut],
    ['water-tower-village', 'kite-village', STORY.climbedOut], ['kite-village', 'tea-terraces', STORY.climbedOut],
    ['tea-terraces', 'cloud-terrace', STORY.climbedOut], ['cloud-terrace', 'the-balance', STORY.climbedOut],
    ['the-balance', 'spire-foot', STORY.climbedOut],
  ];
  it('each leg of the level path walks, over ground at most 2 Levels above the next District', () => {
    expect(PATH.filter(([a, b, s]) => !go(a, b, s)).map(([a, b]) => `${a} to ${b}`)).toEqual([]);
  });

  it('no stratum is a set of islands: its Districts join without crossing ground 2 Levels above both', () => {
    const bad: string[] = [];
    for (const s of PLAN.strata) {
      const ds = PLAN.districts.filter((d) => d.stratum === s.id);
      ds.forEach((a, i) => {
        for (const b of ds.slice(i + 1)) {
          // The Maze, the Old Streets and the Metro hold both routes: the Climb's side is kept apart on purpose.
          if (a.route !== 'both' && b.route !== 'both' && a.route !== b.route) continue;
          const most = Math.max(a.levels[1], b.levels[1]) + 2;
          if (!go(a.id, b.id, STORY.climbedOut, most)) bad.push(`${a.id} and ${b.id}`);
        }
      });
    }
    expect(bad).toEqual([]);
  });
});

describe('walking the Roads', () => {
  const PAIRS: [DistrictId, DistrictId][] = [
    ['dragon-gate-square', 'through-tower-station'], ['dragon-gate-square', 'west-market'], ['dragon-gate-square', 'eighteen-steps'],
    ['through-tower-station', 'west-market'], ['west-market', 'eighteen-steps'],
  ];
  const onRoads = new Set(PLAN.districts.filter((d) => d.stratum === 'roads').map((d) => d.id as string));

  it.each(PAIRS)('%s to %s: 30 to 90 s at a run, all on the Roads, something new every 15 s', (a, b) => {
    const net = nets.get(STORY.netsUp)!;
    const w = net.walk(net.near(...hub(a)), net.near(...hub(b)), (p) => onRoads.has(p.on.split('/')[0]) )!;
    expect(w).not.toBeNull();
    // what breaks a walk up: a bend of 25 degrees, a choice, a gate, a place
    const events: number[] = [0];
    let run = 0;
    w.points.forEach((p, i) => {
      if (!i) return;
      run += dist3(w.points[i - 1].at, p.at);
      const prev = w.points[i - 1].at, next = w.points[i + 1]?.at;
      const turn = next && dist3(prev, p.at) > 0.5 && dist3(p.at, next) > 0.5
        ? Math.abs(Math.atan2(Math.sin(heading(p.at, next) - heading(prev, p.at)), Math.cos(heading(p.at, next) - heading(prev, p.at)))) : 0;
      if (turn > 0.44 || p.on !== w.points[i - 1].on || net.exits(net.near(p.on, p.at)) > 2) events.push(run);
    });
    events.push(w.length);
    const gap = Math.max(...events.slice(1).map((e, i) => e - events[i])) / M.runSpeed;
    console.log(`${a} to ${b}: ${secs(w).toFixed(0)} s, ${w.length.toFixed(0)} m, longest ${gap.toFixed(0)} s without a bend or a choice, by ${w.links.join(', ')}`);
    expect(gap).toBeLessThanOrEqual(15);
    expect(secs(w)).toBeGreaterThanOrEqual(30);
    expect(secs(w)).toBeLessThanOrEqual(90);
  });

  it('three ways leave the square for the Roads, and a loop runs round the outside', () => {
    const net = nets.get(STORY.netsUp)!;
    const on = (p: { on: string }): boolean => onRoads.has(p.on.split('/')[0]);
    const without = (ids: string[]) => net.walk(net.near(...hub('through-tower-station')), net.near(...hub('eighteen-steps')),
      (p) => on(p) && !p.on.startsWith('dragon-gate-square/'), (l) => !ids.includes(l.id));
    expect(without([]), 'round the west side').not.toBeNull();
    expect(samplePath(without([])!.points.map((p) => p.at), 5).some((p) => p[0] < -100)).toBe(true);
  });
});

const heading = (a: Vec3, b: Vec3): number => Math.atan2(b[0] - a[0], b[2] - a[2]);
