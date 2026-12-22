// P17: gate, lift and drone obey the box in one yard, with foes near and a rifle's lamp on the lock. And what it must not do:
// work through a wall, from too far, twice in a row, or go on after a blow.
import { describe, expect, it } from 'vitest';
import { play } from '../../src/kit/bout';
import { bouts, type BoxRoom } from '../../src/kit/bouts/box';
import { Box, BOX, type BoxEvent, type Machine } from '../../src/hack/box';
import { Gate, Gated } from '../../src/hack/gate';
import { TAKEN } from '../../src/hack/taken';
import { box } from '../bot';
import { yard } from '../foes/yard';
import { watch } from '../foes/lessons';

const room = bouts[0];
/** a bare floor, the box, and one machine */
async function bench(at = { x: 0, y: 51, z: -8 }, o: { level?: number; boxes?: ReturnType<typeof box>[]; machine?: boolean } = {}) {
  const y = await yard({ level: o.level ?? 7, boxes: o.boxes }), done: string[] = [], events: BoxEvent['type'][] = [];
  const m: Machine = { id: 'm', at, text: 'Open', ready: () => true, obeys: () => { done.push('m'); } };
  const b = new Box(y.fight, o.machine === false ? [] : [m]); b.onEvent((e) => events.push(e.type));
  const run = (secs: number, held: boolean, each?: () => boolean | void): boolean => { if (held) y.hand.press('interact'); else y.hand.release('interact'); return watch(y, secs, () => { b.tick(y.hand, y.look); return each?.(); }); };
  return { y, b, done, events, run };
}

describe('the box', () => {
  it('a machine he can see obeys after 0.8 s, on the walk, and then the box rests 12 s', async () => {
    const { y, b, done, run } = await bench();
    run(0.2, false); expect(b.offer?.text).toBe('Open');
    run(0.7, true, () => y.to(3, -3)); expect(done).toEqual([]); expect(b.far).toBeGreaterThan(0.8);
    run(0.2, true, () => y.to(3, -3)); expect(done).toEqual(['m']);
    run(1, false); run(BOX.rest - 2, true); expect(done).toEqual(['m']); expect(b.offer).toBeNull();
    run(1.5, false); run(1, true); expect(done).toEqual(['m', 'm']);
  });
  it('not from 21 m, not behind his back, not through a wall', async () => {
    for (const [at, boxes] of [[{ x: 0, y: 51, z: -21 }, []], [{ x: 0, y: 51, z: 8 }, []], [{ x: 0, y: 51, z: -8 }, [box(0, 52, -4, 4, 3, 0.2)]]] as const) {
      const { b, done, run } = await bench(at, { boxes: [...boxes] }); run(0.1, false); run(2, true); expect(b.offer).toBeNull(); expect(done).toEqual([]);
    }
    const { done, run } = await bench({ x: 0, y: 51, z: -19 }); run(0.1, false); run(1, true); expect(done).toEqual(['m']);
  });
  it('a blow breaks it, and he has to press again', async () => {
    const { y, b, done, events, run } = await bench();
    run(0.1, false); run(0.6, true); expect(b.far).toBeGreaterThan(0.6);
    y.fighter.scathe('test', 0.05, { x: 0, y: 0, z: 1 }, 0);
    run(3, true); expect(events).toContain('broken'); expect(done).toEqual([]);
    run(0.1, false); run(1, true); expect(done).toEqual(['m']);
  });
  it('let go, it runs back; and a cut of his own stops it', async () => {
    const { y, b, done, run } = await bench();
    run(0.1, false); run(0.6, true); run(0.5, false); expect(b.far).toBe(0);
    run(0.5, true); const was = b.far; y.hand.tap('attack'); run(0.25, true); expect(b.far).toBeLessThan(was); expect(done).toEqual([]);
  });
});

describe('a drone that changes sides', () => {
  it('a gun drone shoots at them for 10 s, never at him, and then falls', { timeout: 60_000 }, async () => {
    const { y, b, run } = await bench(undefined, { machine: false }), drone = y.add('gundrone', 0, -8, 52), foe = y.add('shield', 3, -6);
    let hurt = 0; y.fight.on((e) => { if (e.type === 'hurt' && e.tell.foe === drone) hurt++; });
    run(0.1, false); expect(b.offer?.text).toBe('Take the drone');
    expect(run(1.6, true, () => !!b.taken)).toBe(true);
    y.hand.release('interact'); y.fight.shield = true;
    const full = foe.hp; let t = 0, least = foe.hp;
    expect(run(TAKEN.secs + 4, false, () => { t += 1 / 60; least = Math.min(least, foe.hp); return !b.taken; })).toBe(true);
    expect(t).toBeGreaterThan(TAKEN.secs - 0.1); expect(full - least).toBeGreaterThan(full * 0.1); expect(hurt).toBe(0);
    expect(drone.alive).toBe(false); expect(drone.pos.y).toBeLessThan(50.5);
  });
  it('a watcher blinds them: a man who looks up does not strike', { timeout: 60_000 }, async () => {
    const strikes = async (take: boolean): Promise<number> => {
      const { y, b, run } = await bench(undefined, { machine: false }); y.add('watcher', 0, -8, 53);
      run(0.1, false); if (take) expect(run(1.6, true, () => !!b.taken)).toBe(true);
      y.add('baton', 1, -5); let n = 0; y.fight.on((e) => { if (e.type === 'strike') n++; });
      run(9, false); return n;
    };
    const [without, with_] = [await strikes(false), await strikes(true)];
    expect(without).toBeGreaterThan(1); expect(with_).toBeLessThan(without);
  });
  it('is not to be had before he has it', async () => {
    const y = await yard({ level: 7 }); y.add('gundrone', 0, -8, 52); const b = new Box(y.fight, [], { drones: () => false });
    y.hand.press('interact'); watch(y, 2, () => { b.tick(y.hand, y.look); }); expect(b.taken).toBeNull();
  });
});

describe('a gate', () => {
  it('waits for whoever stands under it, and shut there is no way through', async () => {
    const y = await yard({ level: 7, boxes: [box(-16, 52, -5, 14.7, 2, 0.12), box(16, 52, -5, 14.7, 2, 0.12)] }), g = new Gate(y.fight.phys, { x: 0, y: 51.5, z: -5, hx: 1.3, hy: 1.5, hz: 0.12 }), nav = new Gated(y.fight.nav, [g]);
    const run = (secs: number, each?: () => void) => watch(y, secs, () => { each?.(); g.tick(y.fight); });
    const a = { x: 0, y: 50, z: -2 }, b = { x: 0, y: 50, z: -8 };
    expect(nav.path(a, b)).toBeNull(); run(3, () => y.to(0, -9)); expect(y.hero.pos.z).toBeGreaterThan(-5);
    g.open = true; run(1.1, () => y.to(0, 0)); expect(nav.path(a, b)).not.toBeNull();
    run(3, () => y.to(0, -5)); g.open = false; run(2, () => y.to(0, -5)); expect(g.far).toBe(1);
    run(3, () => y.to(0, -9)); expect(g.far).toBe(0); expect(y.hero.pos.z).toBeLessThan(-6);
  });
});

describe('the yard', () => {
  it('is won by one who holds the box while they are at him', { timeout: 120_000 }, async () => {
    let won = 0; const seen = new Set<string>();
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      let near = false;
      const { game } = await play(room, { seed, secs: 150, each: (s, g) => { const { box: b } = g as BoxRoom; if (b.asking && s.fight.foes.some((f) => f.open && f.awake && Math.hypot(f.pos.x - s.hero.pos.x, f.pos.z - s.hero.pos.z) < 9)) near = true; if (b.taken) seen.add('drone'); if ((g as BoxRoom).gate.open) seen.add('gate'); if ((g as BoxRoom).ride.isOpen(0)) seen.add('lift'); } });
      if (game.ended === 'done') won++;
      if (near) seen.add('near');
    }
    expect([...seen].sort()).toEqual(['drone', 'gate', 'lift', 'near']); expect(won).toBeGreaterThanOrEqual(4);
  });
  it('is not won by one who only taps, stands in the light, or leaves the box in his pocket', { timeout: 120_000 }, async () => {
    for (const how of ['taps', 'idle', 'fights']) { const { game } = await play(room, { how, secs: 60 }); expect(game.ended, how).not.toBe('done'); expect((game as BoxRoom).gate.open, how).toBe(false); }
  });
});
