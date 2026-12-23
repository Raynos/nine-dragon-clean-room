import { readFileSync } from 'node:fs';
import { Scene } from 'three/webgpu';
import { describe, expect, it, vi } from 'vitest';
import type { Game, Playing as Played } from '../../pages/one/types';
import { Mover } from '../../src/actors/mover';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { GridNav } from '../../src/foes/nav';
import { M } from '../../src/metrics';
import { SideBot } from '../../src/side/bot';
import type { Wise } from '../../src/side/game';
import { GAMES, make } from '../../src/side/kinds';
import type { Playing } from '../../src/side/playing';
import { Rng } from '../../src/core/rng';
import type { Offer } from '../../src/zone/open';
import { Side, type SideOf } from '../../src/zone/stories/side';
import type { Role, Tools } from '../../src/zone/stories/story';
import { story as doors } from '../../src/one/stories/stair-street/seven-doors';

const PLAIN: Role = doors.roles['gallery-neighbour'], AT = { x: 40, y: 12, z: -60 }, TURN = Math.PI / 2;
/** the game on ground of its own that is turned a quarter and lies elsewhere, 12 m up; somebody who has understood it presses what the street offers him */
async function plays(name: string, more: Partial<SideOf> = {}, secs = 200, takes: (p: Played, then?: (how: 'done' | 'lost') => void) => boolean = () => false) {
  const g = make(GAMES[name].parts[0], new Rng(1)), phys = await Physics.create();
  const turned = (s: Solid): Solid => ({ ...s, x: AT.x + s.z, y: AT.y + s.y, z: AT.z - s.x, hx: s.hz, hz: s.hx }) as Solid, floor: Solid = { tone: 'floor', x: AT.x - 20, y: AT.y - 0.5, z: AT.z, hx: 60, hy: 0.5, hz: 45 };
  const place = new Place(phys, { solids: [floor, ...g.solids.map(turned)], anchors: [], updrafts: [], labels: [], spawn: AT }), hero = new Mover(place, { x: AT.x + 12, y: AT.y + 0.1, z: AT.z });
  const fight = new Fight({ place, hero, level: 9, seed: 3, nav: new GridNav(phys, { min: { x: AT.x - 16, y: AT.y - 1, z: AT.z - 14 }, max: { x: AT.x + 14, y: AT.y + 5, z: AT.z + 14 } }) });
  const cues: string[] = [], heard: Record<string, string>[] = [], scene = new Scene(); let done = 0;
  const game = { scene, hero, fight, armed: true, light: {}, camera: {}, cam: {}, put: (m: { at: typeof AT }) => hero.teleport({ ...m.at }), hand: { isHeld: () => false } } as unknown as Game;
  const t = {
    o: { game, fight, input: { move: { x: 0, y: 0 } }, plays: takes, visit: { quests: { step: () => ({ id: 'step' }), chose: () => null, mark: () => true, heard: (h: Record<string, string>) => heard.push(h) } }, near: (p: typeof AT, r: number) => Math.hypot(p.x - hero.pos.x, p.y - hero.pos.y, p.z - hero.pos.z) < r },
    quest: { id: 'one' }, cast: { made: () => false, floor: (_x: number, _z: number, y: number) => y }, props: { group: scene, makes: async () => {} }, scene() {}, cue() {}, quiet: true, done: () => { done++; },
  } as unknown as Tools;
  const side = await Side.make(t, { game: name, at: AT, turn: TURN, wears: () => PLAIN, near: 5, cue: (n) => cues.push(n), ...more }), act = side.act();
  // (the bot thinks in the rules' metres, and walks in the city's)
  const eyes = { fight, get game() { const { game: r } = side; return { asking: r.asking, wise: (him: typeof AT): Wise => { const w = r.wise(side.local(him)); return w.to ? { ...w, to: side.world(w.to) } : w; } }; } } as unknown as Playing, look = { yaw: 0, pitch: 0 }, bot = new SideBot(eyes, look, 3);
  hero.teleport({ ...side.start }); let held = 0, last: Offer | null = null, most = 0, time = 0;
  for (; time < secs && !done; time += M.tick) {
    if (!side.game.over) bot.think(); const o = act.offers!()[0] ?? null; if (o !== last) { last = o; held = 0; }
    if (o) { const down = bot.hand.isHeld('interact'); if (o.hold) { const was = held; held = down ? held + M.tick : 0; if (was < o.hold && held >= o.hold) o.press(); } else if (bot.hand.consume('interact')) o.press(); }
    act.tick!(M.tick); if (Math.round(time / M.tick) % 6 === 0) act.draw!(M.tick * 6); most = Math.max(most, scene.children.filter((x) => x.visible).length);
    fight.tick(bot.hand, bot.eyes);
  }
  return { side, act, done: () => done, cues, heard, time, most, scene, hero, fight };
}

describe('a small game on real ground', () => {
  for (const name of ['cheuks-night-shift', 'three-swings', 'unseen-between-the-cars', 'one-lamp-at-a-time', 'one-bed-two-men/bunks', 'postmans-round', 'four-flats-race']) it(`${name} is played to its end, turned and 12 m up`, async () => {
    const r = await plays(name); expect(r.done(), `after ${r.time.toFixed(0)} s, ${r.side.game.tries} tries, he stands at ${JSON.stringify(r.side.local(r.hero.pos))}`).toBe(1);
  }, 60_000);
  it('a choice he made by what he did is kept when it is over, and the men are there when he is told', async () => {
    const told: [string, number][] = [], r = await plays('three-bows/door', { answers: (o, foes) => told.push([o, foes.length]), keeps: true }); expect(r.heard).toEqual([{ 'one.step': told[0][0] }]); expect(told).toHaveLength(1);
  }, 60_000);
  it('whom the story draws itself gets no body here', async () => {
    const all = (await plays('four-flats-race', {}, 0)).side, who = all.game.show().men.map((m) => m.id), few = (await plays('four-flats-race', { without: [who[0]] }, 0)).side; const has = (s: Side): number => (s as unknown as { bodies: unknown[] }).bodies.length;
    expect([who.length > 0, has(all) - has(few)]).toEqual([true, 1]);
  }, 60_000);
  // (a page's buttons, as far as the way out needs them)
  const page = (): void => { const el = (): object => ({ append() {}, setAttribute() {}, remove() {}, style: {} }); vi.stubGlobal('document', { createElement: el, body: el() }); };
  for (const name of ['half-a-house/wire', 'one-long-catch']) it(`${name} is played with his hands only, by the button a finger can press`, async () => {
    let played: Played | null = null, then: ((how: 'done' | 'lost') => void) | undefined; const how: string[] = [], word = 'Hold on';
    const r = await plays(name, { press: word, pins: { lens: () => ({}) as never, body: () => ({}) as never } }, 0, (p, after) => { played = p; then = after; return true; }), first = r.act.offers!()[0]; page(); expect(first.word).toBe(word); first.press(); /* (its own words are said in it, and it waits for them) */ expect((played as { speaks?: true } | null)?.speaks).toBe(true); expect(played).not.toBeNull();
    const p = played as unknown as Played; let time = 0; for (; time < 120 && !how.length; time += M.tick) { if (r.side.game.wise(r.side.local(r.hero.pos)).press && p.prompt) p.use!()!.press(); const is = p.tick(M.tick); if (is !== 'on') { p.stop(); how.push(is); then?.(is); } }
    expect([name, how, r.done()]).toEqual([name, ['done'], 1]); vi.unstubAllGlobals();
  }, 60_000);
  it('is heard on the page while it has the lens: a story\'s game waits for its own words, and nobody could leave it', () => {
    expect(readFileSync('pages/one/page.ts', 'utf8')).toMatch(/words\.tick\(dt, \{[^\n]*busy: film && !p\?\.speaks\b/);
  });
  it('nothing of it stays when he goes', async () => {
    const r = await plays('put-out-that-light/lamps', {}, 1); expect(r.scene.children.some((x) => x.visible)).toBe(true); (r.hero as { wade?: number }).wade = 0.4; r.act.end!(); r.side.stop(); expect(r.scene.children).toEqual([]); expect((r.hero as { wade?: number }).wade).toBe(1); expect(r.hero.umbrella).toBe(true);
  }, 60_000);
});
