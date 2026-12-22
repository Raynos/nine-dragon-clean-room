// The roof of the first mission, beat by beat, on a car that stands still as the page's does: a bot plays them.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Cue, Game } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import { Rides, toCar } from '../../src/core/rides';
import { five, ho, ROOF, ten, three } from '../../src/foes/m1';
import { M } from '../../src/metrics';
import { cableLine, CABLE_CAR } from '../../src/move/cars';
import { Climber } from '../../src/move/climber';
import { Deck, DeckFight } from '../../src/move/deck';
import { Ring } from '../combat/ring';
import { floor, yard } from '../move/hands';

export async function roof(seed = 1) {
  const place = await yard([floor(0, 200)]);
  const spec = cableLine('cable', [{ x: 0, y: 60, z: -90 }, { x: 0, y: 60, z: 90 }], [{ id: 'a', at: { x: 0, y: 60, z: 0 } }, { id: 'b', at: { x: 0, y: 60, z: 80 } }]); delete spec.sway;
  const rides = new Rides(place.phys, [spec]), ride = rides.rides[0], deck = new Deck(ride, 0, CABLE_CAR.roof), at = deck.point(0, -4), hero = new Climber(place, { ...at, y: at.y + 0.05 }, 0);
  let all: DeckFight;
  const fight = new Fight({ level: 1, seed, hero, place, nav: deck, aboard: () => all.aboard, moved: () => { rides.tick(hero); all.moved(); } });
  all = new DeckFight(fight, deck);
  const ring = new Ring(fight), cues: string[] = [], worn: unknown[] = [], sounds: string[] = [];
  const game = { id: 'car', scene: new THREE.Scene(), hero, fight, deck, rides, drift: { gone: 0, speed: 4, to: 4 }, marks: {}, put: () => {}, cue: (n: string) => cues.push(n), sound: (n: string) => sounds.push(n), wears: (f: unknown) => worn.push(f) } as unknown as Game;
  const cue = { place: game, game, fresh: true } as unknown as Cue;
  ring.run(0.3);
  /** the beat to its end: how it ended, and after how long */
  const play = async (beat: typeof three, secs: number, each?: (t: number) => void) => {
    const p = await beat(cue);
    for (let t = 0; t < secs; t += M.tick) { ring.tick(); each?.(t); const s = p.tick(M.tick); if (s !== 'on') { p.stop(); return { s, t }; } }
    p.stop(); return { s: 'on', t: secs };
  };
  return { ring, fight, deck, hero, game, cues, worn, sounds, play, local: (f: { pos: { x: number; y: number; z: number } }) => toCar(deck.pose, f.pos), whole: () => { fight.fighter.hp = fight.fighter.maxHp; } };
}

it('three come up at the far end, clip on, fight one at a time, and hang on their lines when they are thrown', async () => {
  const r = await roof(), first = new Map<unknown, { z: number; clipped: boolean }>(); r.ring.play(); let most = 0;
  let calls = false;
  const end = await r.play(three, 150, () => {
    // (called out as the first hook goes on, and not before)
    if (!r.cues.length) calls = !r.fight.foes.some((f) => f.line);
    r.whole(); const up = r.fight.foes.filter((f) => f.act && f.alive); most = Math.max(most, up.length);
    for (const f of r.fight.foes) if (f.act && !first.has(f)) first.set(f, { z: r.local(f).z, clipped: !!f.line });
  });
  expect(end.s).toBe('done'); expect(r.worn.length).toBe(3); expect(most).toBe(1);
  // (nobody lifts his stick before his hook is on)
  expect([...first.values()].every((x) => x.clipped)).toBe(true);
  expect(r.cues[0]).toBe('clip'); expect(calls).toBe(true); expect(r.cues.filter((c) => c === 'first-on-his-line').length).toBe(r.sounds.length > 3 ? 1 : 0);
  // the first one swings wide and slow, and nothing else
  const his = r.ring.of('tell').filter((e) => e.tell.foe === (r.worn[0] as typeof e.tell.foe));
  for (const e of his) { expect(e.tell.attack.id).toBe('swing'); expect(e.tell.strikeAt - e.tell.t0).toBeGreaterThan(1.1); }
  expect(end.t).toBeGreaterThan(12); expect(end.t).toBeLessThan(110);
}, 60_000);
it('one of the three climbs back up his line, once', async () => {
  const r = await roof(2); let up = 0, was = false; r.ring.play();
  const p = await three({ place: r.game, game: r.game, fresh: true } as unknown as Cue);
  for (let t = 0; t < 4; t += M.tick) { r.ring.tick(); p.tick(M.tick); r.whole(); }
  const him = r.fight.foes.find((f) => f.line?.climbs)!; expect(him).toBeDefined();
  for (let n = 0; n < 2; n++) {
    him.hurl(6, 0, 5); let held = false;
    for (let t = 0; t < 8; t += M.tick) { r.ring.tick(); p.tick(M.tick); r.whole(); held ||= !!him.line?.held; if (was && !him.line?.held) up++; was = !!him.line?.held; }
    expect(held).toBe(true); expect(him.alive).toBe(true);
  }
  expect(up).toBe(1);
}, 60_000);
it('the line stops, five come over the plank, and the first lifts his stick for a full second', async () => {
  const r = await roof(3); r.ring.play(); let walked = 0;
  const end = await r.play(five, 200, () => { r.whole(); for (const f of r.fight.foes) if (r.local(f).x > r.deck.hx + 1) { walked++; expect(r.local(f).y).toBeGreaterThan(CABLE_CAR.roof - 2.6); } });
  expect(r.game.drift.to).toBe(0); expect(r.worn.length).toBe(5); expect(walked).toBeGreaterThan(200); expect(end.s).toBe('done');
  const tells = r.ring.of('tell'), his = tells.filter((e) => e.tell.foe === (r.worn[0] as typeof e.tell.foe));
  expect(his.length).toBeGreaterThan(0);
  for (const e of his) { expect(e.tell.attack.id).toBe('high'); expect(e.tell.strikeAt - e.tell.t0).toBeGreaterThan(0.95); }
}, 90_000);
it('he is beaten, and the same beat begins again with nobody left over from before', async () => {
  const r = await roof(6), cue = { place: r.game, game: r.game, fresh: true } as unknown as Cue;
  for (const [beat, men] of [[three, 3], [ten, 10], [ho, 1]] as const) {
    const p = await beat(cue); let s = 'on';
    for (let t = 0; t < 7 && s === 'on'; t += M.tick) { r.ring.tick(); if (t > 5 && beat !== ho) r.fight.fighter.alive = false; s = p.tick(M.tick); }
    p.stop(); const again = await beat(cue);
    expect(r.fight.foes.filter((f) => !f.gone).length).toBe(men); if (beat !== ho) expect(s).toBe('lost');
    r.fight.fighter.revive(); r.fight.fighter.hp = r.fight.fighter.maxHp;
    for (let t = 0; t < 1; t += M.tick) { r.ring.tick(); expect(again.tick(M.tick)).toBe('on'); }
    again.stop(); expect(r.fight.foes.filter((f) => !f.gone && f.alive).length).toBe(0);
  }
}, 60_000);
it('ten drop from the pylon within three seconds, ten hooks go on, and none of them gives up', async () => {
  const r = await roof(4); let there = Infinity, gaveUp = false; r.ring.play();
  const end = await r.play(ten, 240, (t) => { r.whole(); if (r.sounds.length >= 10) there = Math.min(there, t); gaveUp ||= r.fight.foes.some((f) => f.yielded); });
  expect(r.worn.length).toBe(10); expect(there).toBeLessThan(4.2); expect(gaveUp).toBe(false); expect(end.s).toBe('done');
}, 90_000);
it.each(['stands', 'cuts', 'steps aside'])('Ho goes over the side by himself, whatever he does: he %s', async (does) => {
  const r = await roof(5), away = () => { if (does === 'cuts') r.ring.hand.tap('attack'); if (does === 'steps aside') r.ring.hand.move.x = 1; };
  let clacks = 0;
  const end = await r.play(ho, 12, () => { away(); clacks = r.sounds.length; }), f = r.worn[0] as Parameters<typeof r.local>[0], l = r.local(f);
  expect(end.s).toBe('done'); if (does !== 'cuts') expect(end.t - 1).toBeGreaterThan(ROOF.says); expect(clacks).toBe(0); expect(r.cues).toEqual(['ho-out']);
  expect(l.x).toBeGreaterThan(r.deck.hx - 0.3); expect(Math.abs(l.z - 2.5)).toBeLessThan(0.7);
}, 30_000);
