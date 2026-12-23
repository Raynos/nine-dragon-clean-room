// K2: he holds one spot. The bot that knows how holds each of the four; the ones that stand there, walk off or only cut lose
// it; and a step back is a step: one length, and then he stands.
import { describe, expect, it } from 'vitest';
import { open, play, type Bout } from '../../src/kit/bout';
import { bouts, type Deck, type Door, type Holds, type Nine, type Step } from '../../src/kit/bouts/stands';
import { EXCHANGE } from '../../src/kit/exchange';
import { KitPad } from '../../src/kit/pad';
import { STAND } from '../../src/kit/stand';
import { M } from '../../src/metrics';

const room = (id: string) => bouts.find((b) => b.id === id)!;
type Far = { x: number; z: number; t: number };

describe('a doorway, alone (M3, M4)', () => {
  it('is held by one who stops them, and nobody gets by while he fills it', { timeout: 60_000 }, async () => {
    const { game } = await play(room('door'), { secs: 90 }), g = game as Door;
    expect(g.ended).toBe('done');
    expect(g.beaten).toBeGreaterThanOrEqual(12);
    expect(g.stand.stopped).toBeGreaterThan(4);
  });
  it('is lost by one who stands there, and by one who walks off', { timeout: 60_000 }, async () => {
    for (const how of ['idle', 'leaves']) { const { game } = await play(room('door'), { how, secs: 60 }); expect(game.ended, how).toBe('failed'); }
  });
  it('nobody is ever pressed through him, whoever pushes from behind', { timeout: 180_000 }, async () => {
    const through: Record<number, number> = {};
    // (7, 25, 29 and 58: a man followed him in, blow by blow, and stood behind him by the frame, and nobody said that he was in)
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 25, 29, 58]) { through[seed] = 0; await play(room('door'), { seed, secs: 40, each: ({ fight }, g) => {
      const st = (g as Holds).stand, h = st.rel(fight.hero.pos);
      if (st.held && !fight.fighter.act) for (const f of fight.foes) { const r = st.rel(f.pos); if (f.open && !(f as { past?: boolean }).past && f.grounded && r.out < h.out - 0.4 && Math.abs(r.side - h.side) < 0.5) through[seed]++; }
    } }); }
    expect(Object.entries(through).filter(([, n]) => n)).toEqual([]);
  });
});

describe('nine metres of floor (M11)', () => {
  it('forty get past behind his back, and thieves that get through stop them', { timeout: 60_000 }, async () => {
    let stopped = 0;
    const { game } = await play(room('nine'), { secs: 100, each: (_s, g) => { if ((g as Nine).run.some((r) => r.stuck)) stopped++; } }), g = game as Nine;
    expect(g.ended).toBe('done'); expect(g.through).toBe(40);
    expect(stopped).toBeGreaterThan(30); // (it is not a doorway: some get in, and he has to go after them)
  });
  it('is lost when he walks off: they go for the rope, the masks and the lamp', { timeout: 60_000 }, async () => {
    const { game } = await play(room('nine'), { how: 'leaves', secs: 60 }), g = game as Nine;
    expect(g.ended).toBe('failed'); expect(g.stand.holds.some((h) => h !== null)).toBe(true); expect(g.stand.past).toBeGreaterThan(2); expect(g.through).toBeLessThan(20);
  });
});

describe('the middle of a bridge (M17)', () => {
  it('is held until the last is over', { timeout: 60_000 }, async () => {
    const { game } = await play(room('deck'), { secs: 90 }), g = game as Deck;
    expect(g.ended).toBe('done'); expect(g.stand.past).toBe(0);
  });
  it('one who only cuts does not hold it: nothing goes through a shield', { timeout: 60_000 }, async () => {
    const { game } = await play(room('deck'), { how: 'mashes', secs: 60 });
    expect(game.ended).toBe('failed');
  });
  it('each blow he does not stop drives him one step, of one length, and he does not slide on', { timeout: 60_000 }, async () => {
    const steps: { from: Far; at?: Far; after?: Far }[] = [];
    await play(room('deck'), { how: 'idle', secs: 30, each: ({ hero, fight }, g, t) => {
      const st = (g as Holds).stand, now = { x: hero.pos.x, z: hero.pos.z, t };
      if (st.driven > steps.length) steps.push({ from: now });
      const last = steps.at(-1);
      if (!last || fight.fighter.floored || !fight.fighter.alive) return;
      // (held for a blow, he has not begun it yet)
      if (Math.abs(hero.vel.z) < 0.05 && last.from.z - hero.pos.z < 0.02) last.from = now;
      if (!last.at && t - last.from.t > STAND.secs + 0.05) last.at = now;
      if (last.at && !last.after && t - last.at.t > 0.3) last.after = now;
    } });
    const whole = steps.filter((s) => s.at);
    expect(whole.length).toBeGreaterThan(1);
    for (const s of whole) { expect(s.from.z - s.at!.z).toBeGreaterThan(STAND.step * 0.8); expect(s.from.z - s.at!.z).toBeLessThan(STAND.step * 1.15); expect(Math.abs(s.from.x - s.at!.x)).toBeLessThan(0.05); }
    for (const s of whole.filter((x) => x.after)) expect(Math.abs(s.at!.z - s.after!.z)).toBeLessThan(0.06);
  });
});

describe('the corner beside the door', () => {
  // (a man stood in it, unseen and out of reach, and the room never ended)
  it('nobody stays there', { timeout: 60_000 }, async () => {
    const s = await open(room('door') as unknown as Bout, 1), game = room('door').begin(s), hand = new KitPad();
    // (both of them where they really stood, in seed 1)
    s.hero.teleport({ x: -0.15, y: 0, z: -0.3 });
    const f = game.stand.send('cleaver', 3, game.stand.spot(0.62, -1.19));
    let since = 0, longest = 0;
    for (let t = 0; t < 12 && !game.ended; t += M.tick) {
      hand.now += M.tick; s.fight.fighter.hp = s.fight.fighter.maxHp;
      s.fight.tick(hand, { yaw: Math.PI, pitch: -0.1 }); game.tick();
      const r = game.stand.rel(f.pos);
      since = f.alive && r.out < 1.2 && r.out > 0 && Math.abs(r.side) > 1 ? since + M.tick : 0; longest = Math.max(longest, since);
    }
    expect(longest).toBeLessThan(2);
  });
});

describe('one step, and Zhen (M6)', () => {
  it('forty seconds, two short cuts and the long thrust, twice over', { timeout: 60_000 }, async () => {
    let far = 0;
    const { game, t } = await play(room('step'), { secs: 90, each: ({ hero }) => { far = Math.max(far, Math.hypot(hero.pos.x, hero.pos.z)); } }), g = game as Step;
    expect(g.ended).toBe('done'); expect(g.her.mind.n).toBe(EXCHANGE.blows.length);
    expect(t).toBeGreaterThan(EXCHANGE.lasts); expect(t).toBeLessThan(EXCHANGE.lasts + 6);
    expect(g.threads).toBeGreaterThan(0);
    expect(far).toBeLessThan(1.6);
  });
  it('nobody can skip it: not by standing there, walking off, cutting, or pressing everything', { timeout: 120_000 }, async () => {
    for (const how of ['idle', 'leaves', 'mashes']) {
      let far = 0;
      const { game, t } = await play(room('step'), { how, secs: 75, each: ({ hero }) => { far = Math.max(far, hero.pos.x); } }), g = game as Step;
      expect(g.ended === 'done' && t < EXCHANGE.lasts, how).toBe(false);
      if (how !== 'leaves') expect(g.ended, how).not.toBe('done');
      expect(far, `${how}: off the step`).toBeLessThan(0.8);
    }
  });
});

it('a stand that lets go of him is found out: without the solid man they walk through', { timeout: 60_000 }, async () => {
  // (as it was: the ones behind pushed the front man through him in three seconds)
  const { Stand } = await import('../../src/kit/stand'), P = Stand.prototype as unknown as { solid: () => void }, was = P.solid;
  P.solid = () => {};
  try { const { game, t } = await play(room('deck'), { how: 'idle', secs: 30 }); expect((game as Deck).stand.past).toBeGreaterThan(0); expect(t).toBeLessThan(30); } finally { P.solid = was; }
});
