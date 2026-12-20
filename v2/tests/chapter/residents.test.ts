import { beforeAll, expect, it } from 'vitest';
import type { Teller } from '../../src/audio/voices/teller';
import { ORDER, type District } from '../../src/ground/atlas';
import type { Live } from '../../src/town/crowd';
import { NEIGHBOURS, type LocalEvents } from '../../src/town/neighbours';
import { STREET_LINES, TALK } from '../../src/town/lines';
import { settle } from '../../src/town/settle';
import { stackLives } from '../../src/town/stack-lives';
import { StreetTalk } from '../../src/town/talk';
import { walk } from './walk';

const near = new Map<District, Live[]>();
let nav: Awaited<ReturnType<typeof walk>>['nav'];
beforeAll(async () => {
  nav = (await walk('neighbours')).nav;
  for (const [i, life] of stackLives().entries()) {
    const pair = settle(life, nav).residents.filter(r => r.id.includes('/neighbour-'));
    near.set(ORDER[i], pair.map((who, seat) => ({
      who, pos: who.stops[0].spot, vel: { x: 0, y: 0, z: 0 }, far: 3 + seat, facing: 0,
      idle: true, doing: 'stand', look: null, act: null, job: null,
    })));
  }
}, 60000);

it.each(ORDER)('the %s neighbours can get to work, take shelter and get home', d => {
  const pair = near.get(d)!;
  expect(pair.map(p => p.who.voice)).toEqual(NEIGHBOURS[d].voices);
  expect(pair.map(p => p.who.from)).toEqual([18, 49]);
  for (const { who } of pair) {
    expect(who.stops).toHaveLength(3);
    expect(who.walks).toHaveLength(3);
    let round = 0;
    for (const [i, { spot, secs }] of who.stops.entries()) {
      expect(nav.nearest(spot, .65), who.id + ' at stop ' + i).toBeTruthy();
      expect(who.walks[i].length).toBeGreaterThan(2);
      round += secs + who.walks[i].length / who.pace;
    }
    expect(round).toBeCloseTo(180);
  }
});

const saves: Record<District, string> = { square:'blackout', station:'station', market:'fishPump', steps:'stepsFire', ward:'battery', vein:'surge' };
function listen(pair: Live[], events?: LocalEvents, hush = false) {
  const said: string[] = [];
  const teller = { next() {}, tick() {}, hush() {}, ready: () => true, say: (id:string) => said.push(id) };
  const talk = new StreetTalk(teller as unknown as Teller);
  for (const dt of [3.2, .1, .5]) {
    talk.tick(dt, pair, { hero: pair[0].pos, rain: 0, done: () => false, events, hush });
  }
  return said;
}
it.each(ORDER)('the two regulars at %s remember each outcome, with their own voices', d => {
  const pair = near.get(d)!;
  const stories = TALK.filter(t => t.landing === d);
  expect(stories.map(t => t.result)).toEqual(Object.keys(NEIGHBOURS[d].yard));
  for (const t of stories) {
    const events = t.result === 'before' ? {} : { [saves[d]]: { [d === 'station' ? 'lastJam' : 'last']:t.result } };
    expect(listen(pair, events)).toEqual(t.say);
    expect(t.say.map(id => STREET_LINES[id].who)).toEqual(NEIGHBOURS[d].voices);
    expect(t.say.every(id => STREET_LINES[id].takes.length === 2 && STREET_LINES[id].sub)).toBe(true);
  }
  expect(listen(pair, {}, true)).toEqual([]);
  const stranger = { ...pair[1], who: { ...pair[1].who, id:'another-neighbour' } };
  for (const heard of [listen(pair), listen([pair[0], stranger], {}), listen([pair[0], { ...pair[1], idle:false }], {})]) {
    expect(heard.some(id => id.startsWith('street-'))).toBe(false);
  }
});

it('gives a story priority and lets an interrupted pair finish afterwards', () => {
  const pair = near.get('square')!;
  const said: string[] = [];
  const teller = { next() {}, tick() {}, hush() {}, ready: () => true, say: (id:string) => said.push(id) };
  const talk = new StreetTalk(teller as unknown as Teller);
  const street = { hero: pair[0].pos, rain: 0, done: () => false, events: {}, hush: false };
  for (const dt of [3.2, .1]) talk.tick(dt, pair, street);
  talk.tick(.2, pair, { ...street, hush:true });
  expect(talk.speaker).toBeNull();
  expect(said).toEqual(['street-square-before-0']);
  for (const dt of [11, .1, .5]) talk.tick(dt, pair, street);
  expect(said.slice(1)).toEqual(['street-square-before-0', 'street-square-before-1']);
  for (const dt of [1, 11, .1, .5]) talk.tick(dt, pair, street);
  expect(said.filter(id => id.startsWith('street-square-'))).toHaveLength(3);
});
