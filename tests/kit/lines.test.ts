// K1: men on lines, two on one rope, and what the hook and the sword bring down. The bot that uses the room finishes each; the
// ones who stand there, stay on the floor that goes or stand in the cart's way pay for it.
import { describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import type { Foe } from '../../src/foes/foe';
import { play, type Scene } from '../../src/kit/bout';
import { bouts, type Home, type Roof, type Stall, type Steps, type Store, type Sze } from '../../src/kit/bouts/lines';
import type { Cart, Fell, Sandbag, Street } from '../../src/kit/brought';
import { LINES, type LineEvent } from '../../src/kit/lines';
import { M } from '../../src/metrics';

const room = (id: string) => bouts.find((b) => b.id === id)!;

describe('three on the roof (M1)', () => {
  it('each is thrown off the side, drops two metres and hangs; one of them climbs back, and nobody dies', { timeout: 60_000 }, async () => {
    const seen: LineEvent[] = [], low = new Map<Foe, number>(), climbed = new Map<Foe, Vec>();
    const { game, fight } = await play(room('roof'), { secs: 90, each: (s, g, t) => {
      if (t === 0) (g as Roof).rail.onEvent((e) => { seen.push(e); if (e.type === 'up') climbed.set(e.foe!, { ...e.at }); });
      for (const f of s.fight.foes) if (f.line?.held) low.set(f, Math.min(low.get(f) ?? 0, f.pos.y));
    } }), g = game as Roof;
    expect(g.ended).toBe('done'); expect(g.sent).toBe(3);
    expect(fight.foes.filter((f) => f.alive).length).toBe(3); expect(g.rail.hanging.length).toBe(3);
    expect(g.back).toBe(1); expect(seen.filter((e) => e.type === 'taut').length).toBe(4);
    for (const y of low.values()) { expect(y).toBeLessThan(-1.7); expect(y).toBeGreaterThan(-LINES.drop - 0.6); }
    // (he stands on the roof again, and not beside it)
    for (const p of climbed.values()) { expect(Math.abs(p.x)).toBeLessThan(1.7); expect(p.y).toBeGreaterThan(-0.1); }
  });
  it('nobody hangs inside the roof, and one who stays hangs there', { timeout: 60_000 }, async () => {
    let inside = 0;
    await play(room('roof'), { secs: 60, each: ({ fight }) => { for (const f of fight.foes) if (f.line?.held && !f.line.climbs && Math.abs(f.pos.x) < 1.7 + M.bodyRadius && f.pos.y < -0.3) inside++; } });
    expect(inside).toBe(0);
  });
  it('is lost by one who stands there', { timeout: 60_000 }, async () => { expect((await play(room('roof'), { how: 'idle', secs: 60 })).game.ended).toBe('failed'); });
});

describe('the floor goes (M6)', () => {
  it('whoever is left of the squad swings to his window and climbs in, and is out of it', { timeout: 60_000 }, async () => {
    let lowest = 0;
    const { game, fight, hero } = await play(room('home'), { secs: 60, each: ({ fight: f }, g) => { if ((g as Home).gone) for (const q of f.foes) if (q.alive) lowest = Math.min(lowest, q.pos.y); } }), g = game as Home;
    expect(g.ended).toBe('done'); expect(g.swung).toBeGreaterThan(0); expect(lowest).toBeLessThan(-3);
    for (const f of fight.foes.filter((q) => q.alive)) { expect(f.pos.x).toBeGreaterThan(6.2); expect(f.pos.y).toBeGreaterThan(-0.2); }
    expect(hero.pos.x).toBeLessThan(-5);
  });
  it('takes him along if he stays', { timeout: 60_000 }, async () => { expect((await play(room('home'), { how: 'stays', secs: 40 })).game.ended).toBe('failed'); });
});

describe('one rope, and Old Sze (M15)', () => {
  it('over the edge he hangs, is up again in three seconds, and finds her braced; at the end she comes with him', { timeout: 60_000 }, async () => {
    let went = -1, down = 0, braced = 0, hurt = 0, hp = 0;
    const { game, hero } = await play(room('rope'), { secs: 120, each: (s, g, t) => {
      const r = (g as Sze).rope;
      if (r.mine === 1 && r.has) { if (went < 0) { went = t; hp = s.fight.fighter.hp; } down = t - went; if (r.t > 1.2) { const q = r.rel(r.foe!.pos); braced = Math.max(braced, r.path.wide - q.o); expect(r.foe!.act).toBeNull(); } }
      if (r.mine === 1 && !r.has && down && !hurt) hurt = hp - s.fight.fighter.hp + 1e-6;
    } }), g = game as Sze;
    expect(g.ended).toBe('done');
    expect(down).toBeGreaterThan(2.6); expect(down).toBeLessThan(3.4);
    expect(braced).toBeLessThan(0.9); // (at the edge, where the rope dragged her)
    expect(hurt).toBeLessThan(1);     // (the drop costs him nothing)
    expect(g.rope.both).toBeGreaterThan(3); expect(g.rope.over).toBe(true); expect(hero.pos.y).toBeLessThan(-1.5);
  });
  it('ends his blow from above where it catches him, so that he can climb at once', { timeout: 60_000 }, async () => {
    let falls = false, caught = 0;
    await play(room('rope'), { secs: 60, each: (s, g) => {
      const r = (g as Sze).rope, { fighter } = s.fight; if (!r.has && !falls && s.hero.pos.y < -0.3) { falls = true; fighter.plunge = { from: s.hero.pos.y, foe: null, t: 0 }; }
      if (falls && r.has) { caught++; expect(fighter.plunge).toBeNull(); }
    } });
    expect(caught).toBeGreaterThan(0);
  });
  it('is lost by one who stands there; and does not end for one who always climbs', { timeout: 60_000 }, async () => {
    expect((await play(room('rope'), { how: 'idle', secs: 120 })).game.ended).toBe('failed');
    expect((await play(room('rope'), { how: 'climbs', secs: 45 })).game.ended).not.toBe('done');
  });
});

describe('what the hook and the sword bring down (M2, M3, M4)', () => {
  const fell = (list: Fell[]) => (s: Scene, g: unknown, t: number): void => { if (t === 0) (g as Stall).brought.onFell((e) => list.push(e)); };
  it('a striped roof lies on two of them for more than three seconds', { timeout: 60_000 }, async () => {
    const { game } = await play(room('stall'), { secs: 60 }), g = game as Stall;
    expect(g.ended).toBe('done'); expect(g.under).toBeGreaterThanOrEqual(2);
  });
  it('a loaded cart clears the steps below it, and whoever stands in its way', { timeout: 60_000 }, async () => {
    const list: Fell[] = [], { game } = await play(room('steps'), { secs: 60, each: fell(list) }), g = game as Steps;
    expect(g.ended).toBe('done'); expect(g.struck).toBe(3); expect(list.some((e) => e.how === 'struck' && e.foe === null)).toBe(false);
    const cart = g.brought.get('cart') as Cart; expect(cart.state).toBe('down'); expect(cart.pos.y).toBeCloseTo(0, 1);
    const mine: Fell[] = []; await play(room('steps'), { how: 'stands', secs: 8, each: fell(mine) });
    expect(mine.some((e) => e.how === 'struck' && e.foe === null)).toBe(true);
  });
  it('a painted street comes down between two of them; a cut looses the bag, and he goes up its rope', { timeout: 60_000 }, async () => {
    const list: Fell[] = []; let parted = 0, through = 0, high = 0; const was = new Map<Foe, number>(), add = fell(list);
    const { game } = await play(room('store'), { secs: 60, each: (s, g, t) => {
      add(s, g, t);
      const street = (g as Store).brought.get('street') as Street; high = Math.max(high, s.hero.pos.y);
      if (street.state !== 'down') return;
      const up = s.fight.foes.filter((f) => f.alive), side = (f: Foe): number => Math.sign(street.rel(f.pos).side);
      if (up.some((f) => side(f) > 0) && up.some((f) => side(f) < 0)) parted += M.tick;
      for (const f of up) { const now = side(f), old = was.get(f); if (old && now !== old && Math.abs(street.rel(f.pos).along) < street.o.half - 0.3) through++; was.set(f, now); }
    } }), g = game as Store;
    expect(g.ended).toBe('done'); expect(parted).toBeGreaterThan(2); expect(through).toBe(0);
    expect((g.brought.get('bag') as Sandbag).state).toBe('down'); expect(g.bagged).toBeGreaterThan(0); expect(high).toBeGreaterThan(4);
  });
  it('are lost by one who stands there', { timeout: 60_000 }, async () => { for (const id of ['stall', 'steps', 'store']) expect((await play(room(id), { how: 'idle', secs: 60 })).game.ended, id).toBe('failed'); });
});
