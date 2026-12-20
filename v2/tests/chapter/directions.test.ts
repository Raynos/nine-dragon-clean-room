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

  it('keeps a walking pin while riding and refreshes it after stepping off the train', async () => {
    const s = await walk('pin through train'), { game: g, hero, rides, tick } = s;
    g.log.raise('bounty'); tick(15);
    const d = g.directions, radio = d.sites().find(p => p.kind === 'radio' && p.district === 'square')!;
    const pin = d.preview(radio).path!;
    d.follow(pin);
    const start = pin.target.left;
    const train = rides.get('monorail'), car = train.cars[1].pose;
    hero.teleport({ x: car.x, y: car.y + .08, z: car.z });
    tick(20);
    expect(g.riding).toBe(true);
    expect(d.active).toBe(pin);
    expect(d.guiding).toBeNull();
    expect(d.pinReason).toContain('when you step off');
    expect(d.words).toBe(g.words);
    expect(d.target()).toEqual(g.target());
    expect(d.route()).toEqual(g.route());
    const platform = d.sites().find(p => p.kind === 'rail' && p.district === 'square')!;
    hero.teleport({ ...platform.at, y: platform.at.y + .1 });
    tick(20);
    expect(g.riding).toBe(false);
    expect(d.pinReason).toBeNull();
    expect(d.guiding).toBe(pin);
    expect(d.target()!.left).not.toBe(start);
    expect(d.route()?.walk.length).toBeGreaterThan(2);
  });

  it('keeps a pin clearable in the atlas while the evacuation owns navigation', async () => {
    const { game: g, tick } = await walk('pin and evacuation');
    for (const flag of CONNECTION_FLAGS) g.log.raise(flag);
    tick(16);
    const d = g.directions, radio = d.sites().find(p => p.kind === 'radio' && p.district === 'square')!;
    const pin = d.preview(radio).path!;
    d.follow(pin);
    for (const id of ['dead-drop', 'price-on-your-arm', 'red-pole', 'eighteen-down', 'the-surgeon', 'hawk', 'the-engineer']) {
      g.log.save.done.push(id);
      delete g.log.save.on[id];
    }
    const finale = 'forty-thousand';
    g.log.start(finale);
    expect(g.log.tracked()?.quest.alone).toBe(true);
    expect(d.active).toBe(pin);
    expect(d.guiding).toBeNull();
    expect(d.words).toBe(g.words);
    expect(d.target()).toEqual(g.target());
    expect(d.preview(radio).reason).toContain('Finish the evacuation');
    const ending = g.log.get(finale).steps.length - 1;
    g.log.save.on[finale] = ending;
    g.log.sceneOver('the-last-car');
    tick(18);
    expect(d.guiding).toBe(pin);
    d.follow(null);
    expect(d.active).toBeNull();
    expect(d.target()).toEqual(g.target());
  });
});
