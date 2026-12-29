import { expect, test } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { Mmo } from '../../src/mmo/state';
import { Wide, WIDE } from '../../src/ways/wide';
import { CARDS, whose } from '../../src/zone/city/district';
import { doors, road } from '../../src/zone/city/road';
import part from '../../src/zone/open/road';
import { all, follows, nav, spot, ways } from '../zone/follows';

const place = (x: number, z: number, y = 250.03): Vec => ({ x, y, z });
const path = [[190.8,133.3],[167.8,139.6],[165.8,137.6],[165.9,136.6],[167.1,135.3],
  [165.9,138.1],[166.6,139.7],[166.5,132],[167.1,135.5],[166.5,140.9],[165.8,139.5],
  [165.8,138.5],[166.1,135.9]].map(([x,z]) => place(x!, z!));
const goal = place(74,143.4,250.05), done = (id: string) => /^m\d+$/.test(id) && Number(id.slice(1)) < 18;
const join = CARDS.find(c => c.id === 'station-road-bridge')!.joins![0]!.at;

test('approach the lock from the Station Road bridge on the earned M17 exit', async () => {
  const hero = { pos: path[0]!, grounded: true }, mmo = new Mmo();
  mmo.log('test', [{ id: 'm18', name: 'Quiet', kind: 'main', state: 'running', lines: [], at: goal }]);
  const wide = new Wide(nav, ways, WIDE.reach), gates = doors(CARDS, done);
  const run = await part.begin({ game: { hero }, mmo, fight: { nav }, visit: { quests: { done } } } as never);
  const rows: Vec[] = [];
  for (const p of path) {
    hero.pos = p;
    while (!wide.tick(p));
    for (let i = 0; i < 3; i++) { run!.tick!(.25); nav.work(4500); }
    const r = mmo.roads[0];
    rows.push({ ...r!.at });
  }
  for (const id of nav.loaded) nav.drop(id);
  expect(road(path[0]!, goal, CARDS, gates)?.[0]?.to).toBe('letter-walk');
  // At 534.4 s the hand made the corner at z 132. The old tracker
  // turned back there, then twice more on the way to the north rail.
  expect(rows[7]!.z).toBeLessThan(132);
  for (const i of [8, 9, 12]) expect(rows[i]!.z).toBeLessThan(133);
  expect(whose(join, null)?.id).toBe('tower-walk');
  expect(all.nearest(join, .5)).toBeTruthy();
  const direct = (over: boolean) => doors(CARDS, id => id === 'm18' ? over : done(id))
    .get('station-road-bridge')!.some(d => d.to === 'new-tower');
  expect(direct(false)).toBe(false);
  expect(direct(true)).toBe(true);
});

test.each(['lock', 'southern grating'])('follow both ways to the %s with the east gate locked', async target => {
  const other = target === 'lock' ? goal : spot('tower-walk', 'middle');
  for (const [from, to] of [[path[0]!,other],[other,path[0]!]] as const) {
    const trip = await follows(from, to, to, done, undefined, 4500);
    expect(trip.left, JSON.stringify(trip)).toBeLessThan(3.1);
    expect(trip.steps).toBeLessThan(460);
  }
}, 60_000);
