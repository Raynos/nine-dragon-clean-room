import { describe, expect, it } from 'vitest';
import { CONNECTION_FLAGS } from '../../src/chapter/connections';
import { blocked, changes, elevation, section } from '../../src/chapter/directions';
import { FLOORS, ORDER } from '../../src/ground/atlas';
import { walk } from './walk';

describe('the courier’s map', () => {
  it('uses signed heights from Dragon Gate Square and includes the entire playable section', () => {
    expect([190,250,330].map(elevation)).toEqual(['-60 m','0 m','+80 m']);
    expect([...new Set(FLOORS.flatMap(f=>f.y.map(section)))].sort()).toEqual([0,1,2,3,4,5,6,7,8]);
  });

  it('plots a walking route to a roof, preserving the story while on a detour and on arrival', async () => {
    const {game:g, hero, tick} = await walk('radio climb');
    tick(15);
    const story = g.log.tracked(), next = g.target()!.at;
    const chart = g.directions, places = chart.sites();
    expect(places.every(p=>p.district === 'square')).toBe(true);
    const radio = places.find(s=>s.kind==='radio')!;
    const result = chart.preview(radio);
    expect(result.reason).toBeUndefined();
    expect(chart.active).toBeNull();
    chart.follow(result.path!);
    const path = chart.route()!.walk;
    expect(changes(path).at(-1)?.to).toEqual(section(radio.at.y));
    expect(chart.target()!.up).toBeGreaterThan(10);
    const length = path.slice(1).reduce((d,p,i)=>d+Math.hypot(p.x-path[i].x,p.y-path[i].y,p.z-path[i].z),0);
    expect(Math.abs(chart.target()!.left/length - 1)).toBeLessThan(.05);
    expect(g.target()!.at).toEqual(next);
    expect(g.log.tracked()).toEqual(story);
    hero.teleport({...result.path!.at,y:result.path!.at.y+.1});
    tick(16);
    expect(chart.active).toBeNull();
    expect(chart.target()!.at).toEqual(next);
  });
  it('handles a closed crossing even with both walk samples outside the gate', async () => {
    const {game:g,tick} = await walk('gate map');
    tick(15);
    const locked = g.directions.sites().find(s=>s.kind==='locked' && s.name==='Through-Tower Station')!;
    expect(g.directions.preview(locked).reason).toContain('station');
    const walkLine=[{x:13,y:250,z:-14},{x:13,y:250,z:-6}];
    expect(blocked(walkLine,g.connections!.closed)?.to).toBe('station');
    g.log.raise('bounty'); tick(3);
    expect(blocked(walkLine,g.connections!.closed)).toBeUndefined();
    expect(g.directions.sites().some(s=>s.kind==='crossing' && s.name===locked.name)).toBe(true);
  });
  it('offers a real walking route to all six work boards and all four platforms after the line opens', async () => {
    const {game:g,tick}=await walk('district atlas');
    for (const flag of CONNECTION_FLAGS) g.log.raise(flag);
    tick(20);
    const places=g.directions.sites(), boards=places.filter(s=>s.kind==='board'), rail=places.filter(s=>s.kind==='rail');
    expect(boards.map(s=>s.district)).toEqual(ORDER);
    expect(rail).toHaveLength(4);
    expect(places.filter(s=>s.kind==='locked')).toHaveLength(0);
    for (const site of [...boards,...rail]) {
      const path=g.directions.preview(site);
      expect(path.reason,site.district+' '+site.name).toBeUndefined();
      expect(path.path!.target.left).toBeGreaterThan(1);
    }
  });
});
