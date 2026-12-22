// No foe who is after the hero stands about: every kind, in the places where it comes easily, over many seeds.
import { describe, expect, it } from 'vitest';
import { Restless } from '../../src/foes/idle';
import { brawl, EVERY, join, PLACES, standing, type Idle } from './idle';

/** nobody does nothing for longer than this (s) */
const MOST = 2;
const said = (all: Map<string, Idle>): string[] => [...all].filter(([, i]) => i.secs > MOST).map(([k, i]) => `${k}: ${i.secs.toFixed(1)} s, ${i.where}`);

const longest = (what: string, all: Map<string, Idle>) => console.info(`${what}: ${[...all].sort((a, b) => b[1].secs - a[1].secs).slice(0, 5).map(([k, i]) => `${k} ${i.secs.toFixed(1)}`).join(', ')}`);

describe('nobody stands about', () => {
  for (const place of Object.keys(PLACES)) it(place, async () => {
    const all = new Map<string, Idle>();
    for (const [i, id] of EVERY.entries()) join(all, await standing(id, place, i, i % 2 ? 2 : 6, 12));
    longest(place, all);
    expect(said(all)).toEqual([]);
  }, 300_000);

  it('three of them and an ordinary player, twenty times', async () => {
    const all = new Map<string, Idle>();
    for (let seed = 1; seed <= 20; seed++) join(all, await brawl(seed, 1 + (seed % 6), 30));
    longest('three of them', all);
    expect(said(all)).toEqual([]);
  }, 300_000);

  it('without the rule the same count finds the shooter who waits for ever behind his back', async () => {
    const was = Restless.prototype.stale;
    Restless.prototype.stale = () => false;
    try { expect((await standing('tollgun', Object.keys(PLACES)[0], 1, 3, 15)).get('tollgun')!.secs).toBeGreaterThan(10); } finally { Restless.prototype.stale = was; }
  }, 60_000);
});
