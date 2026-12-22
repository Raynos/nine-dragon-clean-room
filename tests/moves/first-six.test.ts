// The first six lessons, one at a time: what each does to a man in the street, what the same press does without it, and which
// blow of Zhen's it answers.
import { describe, expect, it } from 'vitest';
import { angDiff } from '../../src/core/rng';
import type { Foe } from '../../src/foes/foe';
import { Hints } from '../../src/play/hints';
import { drags, moveHints } from '../../src/moves/hints';
import { School } from '../../src/moves/school';
import movesPart from '../../src/zone/parts/moves';
import { STOP } from '../../src/moves/arts/stop';
import { ZHEN, zhen, Zhen, type Cut } from '../../src/moves/zhen';
import { USUAL } from '../../src/core/keys';
import { box } from '../bot';
import { BLOW, ground, knowing, man, type Ground } from './ground';

const HEAVY = { ...BLOW, heavy: true, knock: 7 };
/** look and stick straight at him */
const at = (g: Ground, f: Foe, stick = 0) => { g.look.yaw = Math.atan2(f.pos.x - g.hero.pos.x, f.pos.z - g.hero.pos.z) - Math.PI; g.hand.move.x = 0; g.hand.move.y = stick; };
/** from him to the hero, against where he faces: 0 in front of him, + to his left (degrees) */
const side = (g: Ground, f: Foe) => (angDiff(f.facing, Math.atan2(g.hero.pos.x - f.pos.x, g.hero.pos.z - f.pos.z)) * 180) / Math.PI;
const hits = (g: Ground) => g.of('hit').filter((e) => !e.hit.blocked).length;
/** Zhen, this far off, with only this in her hand */
const facing = async (id: string[], cut: Cut, z = -2.4) => { const g = await ground(knowing(...id)), f = g.put(zhen([cut]), 0, z); at(g, f); return { g, f, mind: f.mind as Zhen }; };

describe('the Slide', () => {
  const dash = async (...ids: string[]) => {
    const g = await ground(knowing(...ids)), f = g.put(man([HEAVY]), 0, -2.6);
    at(g, f); g.warned(f, 0.4); at(g, f, 1); g.hand.tap('dodge'); g.run(0.1); g.hand.move.y = 0; g.run(0.7);
    return { g, f };
  };
  it('goes under a blow and comes up behind him, near enough to cut', async () => {
    const { g, f } = await dash('slide');
    expect([g.did, g.of('hurt')]).toEqual([['slide'], []]);
    expect(Math.abs(side(g, f))).toBeGreaterThan(90);
    expect(g.m.to(f).gap).toBeLessThan(1.8);
    g.hand.tap('attack'); g.run(0.4);
    expect(g.of('hit')[0].hit.behind).toBe(true);
  });
  it('is only a dodge before the Rail King has taught it, and leaves him too far off', async () => {
    const { g, f } = await dash();
    expect(g.did).toEqual([]);
    expect(g.m.to(f).gap).toBeGreaterThan(2);
  });
  it('starts on the tick after the press', async () => {
    const g = await ground(knowing('slide')), f = g.put(man([HEAVY]), 0, -2.6);
    at(g, f); g.warned(f, 0.4); at(g, f, 1); g.hand.tap('dodge'); const z = g.hero.pos.z; g.run(1 / 60 + 1e-6);
    expect(z - g.hero.pos.z).toBeGreaterThan(0.1);
  });
  const beam = [box(0, 51.95, -3, 4, 1, 0.6)];
  it.each([['slide', true], ['', false]] as const)('under a beam 0.95 m up, knowing "%s": %s', async (id, through) => {
    const g = await ground(knowing(id), { boxes: beam });
    g.run(0.1, () => { g.hand.move.y = 1; return g.hero.pos.z < -1; }); g.run(0.2);
    g.hand.tap('dodge'); g.run(1.2);
    expect(g.hero.pos.z < -4).toBe(through);
    expect(g.hero.pos.y).toBeGreaterThan(49.9);
    expect(g.hero.cap.halfH).toBeCloseTo(0.55);
  });
  it('takes him past Zhen\'s shoulder to her open side, and his cut lands', async () => {
    const { g, f, mind } = await facing(['slide'], 'shoulder', -2.2);
    g.warned(f, 0.35); at(g, f, 1); g.hand.tap('dodge'); g.run(0.1); g.hand.move.y = 0;
    g.until(() => !g.m.arts.find((a) => a.id === 'slide')!.busy); 
    expect(mind.guard.covers(f.facing, Math.atan2(g.hero.pos.x - f.pos.x, g.hero.pos.z - f.pos.z))).toBe(false);
    g.hand.tap('attack'); g.run(0.35);
    expect([g.of('hurt').length, hits(g)]).toEqual([0, 1]);
  });
});

describe('the Stop', () => {
  const stand = async (ids: string[], a = HEAVY, stick = 0) => {
    const g = await ground(knowing(...ids)), f = g.put(man([a]), 0, -2.4);
    at(g, f); g.warned(f, 0.3); g.hand.press('parry'); g.hand.move.x = stick; g.run(0.5);
    return { g, f };
  };
  it('stops a heavy blow that no parry does, at the cost of breath, and he reels', async () => {
    const { g, f } = await stand(['stop']);
    expect([g.did, g.of('hurt').length, f.st]).toEqual([['stop'], 0, 'stagger']);
    expect(g.of('parry')).toHaveLength(1);
    const without = await stand([]);
    expect([without.g.did, without.g.of('hurt').length]).toEqual([[], 1]);
  });
  it('needs him to stand still, and to have the breath', async () => {
    expect((await stand(['stop'], HEAVY, 1)).g.did).toEqual([]);
    const g = await ground(knowing('stop')), f = g.put(man([HEAVY]), 0, -2.4);
    at(g, f); g.warned(f, 0.2); g.hand.press('parry'); g.hero.stamina = STOP.heavy - 12; g.run(0.4);
    expect(g.of('hurt')).toHaveLength(1);
  });
  it('is not for a charge until Mrs Yiu has shown him the Sink', async () => {
    const charge = { ...HEAVY, strike: 'dash' as const, reach: 0.7, speed: 12, far: 6, from: [0, 6] as const };
    expect((await stand(['stop'], charge)).g.of('hurt')).toHaveLength(1);
    expect((await stand(['sink'], charge)).g.of('hurt')).toHaveLength(0);
  });
  it('stops Zhen\'s long thrust, which no parry does, and she gives no ground', async () => {
    for (const [ids, hurt] of [[['stop'], 0], [[], 1]] as const) {
      const { g, f } = await facing([...ids], 'long', -3.4), z = f.pos.z;
      g.warned(f, 0.3); g.hand.press('parry'); g.run(0.9);
      expect(g.of('hurt')).toHaveLength(hurt);
      expect(Math.abs(f.pos.z - z)).toBeLessThan(0.02);
    }
  });
});

describe('the Listen', () => {
  const behind = async (ids: string[], secs: number) => {
    const g = await ground(knowing(...ids)), f = g.put(man([{ ...BLOW, recover: 3 }]), 0, 2.2);
    g.warned(f, 0.65); g.run(0.64 - secs > 0 ? 0.64 - secs : 0);
    g.hand.press('parry'); g.run(0.9);
    return g;
  };
  it('hears a blow from behind after a second of standing still, and he turns to it', async () => {
    const g = await ground(knowing('stop', 'listen')), f = g.put(man([{ ...BLOW, recover: 3 }]), 0, 2.2);
    g.hand.press('parry');
    g.until(() => g.did.length > 0 || g.of('hurt').length > 0);
    expect([g.did, g.of('hurt')]).toEqual([['listen'], []]);
    expect(Math.abs(angDiff(g.hero.facing, g.m.to(f).yaw))).toBeLessThan(0.2);
  });
  it('is nothing in less than a second, nor for somebody who only knows the Stop', async () => {
    expect((await behind(['stop', 'listen'], 0.5)).of('hurt')).toHaveLength(1);
    const g = await ground(knowing('stop')); g.put(man([{ ...BLOW, recover: 3 }]), 0, 2.2);
    g.hand.press('parry'); g.until(() => g.of('hurt').length > 0);
    expect(g.of('hurt')).toHaveLength(1);
  });
  it('meets the cut under Zhen\'s robe, that the Stop does not see', async () => {
    for (const [ids, hurt] of [[['stop', 'listen'], 0], [['stop'], 1]] as const) {
      const { g, mind } = await facing([...ids], 'robe');
      mind.guard.locked = g.fight.time + 0.7; // (she lets him stand there a moment first)
      g.hand.press('parry'); g.until(() => g.did.length > 0 || g.of('hurt').length > 0);
      expect(g.of('hurt')).toHaveLength(hurt);
    }
  });
});

describe('the Inch', () => {
  it('reaches somebody that an ordinary cut would step in to, and he does not move', async () => {
    for (const [ids, moved] of [[['inch'], false], [[], true]] as const) {
      const g = await ground(knowing(...ids)), f = g.put(man([]), 0, -2.9);
      at(g, f); g.hand.tap('attack'); g.run(0.5);
      expect(hits(g)).toBe(1);
      expect(Math.abs(g.hero.pos.z) > 0.3).toBe(moved);
    }
  });
  it('steps in like any other with the stick held', async () => {
    const g = await ground(knowing('inch')), f = g.put(man([]), 0, -2.9);
    at(g, f, 1); g.hand.tap('attack'); g.run(0.2);
    expect(g.did).toEqual([]);
  });
  /** he stands at the end of his reach, so many degrees round to her left, and cuts */
  const lands = async (ids: string[], deg: number, just: boolean) => {
    const { g, f, mind } = await facing(ids, 'turning', -3.2);
    if (!just) g.warned(f, 0.22);
    g.hero.teleport({ x: 0, y: 50, z: f.pos.z + 2.8 }); g.look.yaw = 0;
    if (just) { f.facing = Math.atan2(-f.pos.x, -f.pos.z) - (deg * Math.PI) / 180; mind.guard.struck(); }
    g.hand.tap('attack'); g.run(just ? 0.4 : 0.6);
    return [hits(g) > 0, g.of('hurt').length];
  };
  it('lands on Zhen before she has turned to him, where a cut that steps in comes too late', async () => {
    expect((await lands(['inch'], 72, true))[0]).toBe(true);
    expect((await lands([], 72, true))[0]).toBe(false);
    expect((await lands([], 90, true))[0]).toBe(true);
  });
  it('lands on her back as she winds up the turning cut, and it does not reach him; a step in walks into it', async () => {
    expect(await lands(['inch'], 0, false)).toEqual([true, 0]);
    expect(await lands([], 0, false)).toEqual([false, 1]);
  });
});

describe('the Wrap', () => {
  const bind = async (ids: string[], button: 'heavy' | 'attack' = 'heavy') => {
    const { g, f, mind } = await facing(ids, 'cut');
    g.warned(f, 0.12); g.hand.tap('parry'); g.until(() => g.of('parry').length > 0, 1); g.hand.tap(button);
    return { g, f, mind };
  };
  it('keeps Zhen\'s sword for a second: no blow comes, and nothing guards', async () => {
    const { g, f, mind } = await bind(['wrap']);
    g.until(() => mind.guard.held, 1);
    const from = g.fight.time, tells = g.of('tell').length;
    expect(g.did).toEqual(['wrap']);
    const n = hits(g);
    g.hand.tap('attack'); g.run(0.5);
    expect(hits(g)).toBeGreaterThan(n);
    g.until(() => !mind.guard.held, 2);
    expect(g.fight.time - from).toBeGreaterThan(0.95);
    expect(g.fight.time - from).toBeLessThan(1.3);
    expect([g.of('tell').length, f.act]).toEqual([tells, null]);
  });
  it('is one button on glass: held down it is the Wrap, let go it is the counter', async () => {
    for (const [secs, did] of [[0.3, ['wrap']], [0.08, []]] as const) {
      const { g, f } = await facing(['wrap'], 'cut'); g.fight.thumb = true;
      g.warned(f, 0.12); g.hand.tap('parry'); g.until(() => g.of('parry').length > 0, 1);
      g.hand.press('attack'); g.run(secs); g.hand.release('attack'); g.run(0.4);
      expect(g.did).toEqual(did);
      expect(g.of('swing').map((e) => e.move)).toEqual([did.length ? 'wrap' : 'counter']);
    }
  });
  it('is the plain counter without Brother Shek, and with the light button; and she guards against that', async () => {
    for (const [ids, b] of [[[], 'heavy'], [['wrap'], 'attack']] as const) {
      const { g, mind } = await bind([...ids], b); g.run(0.4);
      expect([g.did, mind.guard.held]).toEqual([[], false]);
      expect(g.of('hit')[0].hit.move).toBe('counter');
    }
  });
});

describe('the False Cut', () => {
  const lie = async (ids: string[]) => {
    const { g, f, mind } = await facing(ids, 'long', -2.2);
    f.mind!.fight = () => true; // (she only guards)
    g.hand.tap('heavy'); g.run(0.12); g.hand.tap('attack'); g.run(0.35);
    return { g, mind };
  };
  it('draws out Zhen\'s parry, and the light cut is there first', async () => {
    const { g } = await lie(['false-cut']);
    expect([g.did, hits(g)]).toEqual([['false-cut'], 1]);
    expect(g.of('hit')[0].hit.move).toBe('false cut');
  });
  it('is an honest blow without Lady Sung, and Zhen turns it', async () => {
    const { g } = await lie([]); g.run(0.5);
    expect([g.did, hits(g)]).toEqual([[], 0]);
    expect(g.of('hit').length).toBeGreaterThan(0);
  });
  it('opens a shield in the street', async () => {
    const shield = man([], { guard: { arc: 140, through: 0.1 } as never });
    const g = await ground(knowing('false-cut')), f = g.put(shield, 0, -2); at(g, f);
    g.hand.tap('attack'); g.run(0.6); expect(hits(g)).toBe(0);
    g.hand.tap('heavy'); g.run(0.12); g.hand.tap('attack'); g.run(0.35);
    expect(hits(g)).toBe(1);
  });
  it('is too late once the heavy blow is on its way down', async () => {
    const { g } = await facing(['false-cut'], 'long', -2.2);
    g.hand.tap('heavy'); g.run(0.34); g.hand.tap('attack'); g.run(0.1);
    expect(g.did).toEqual([]);
  });
});

describe('Zhen, as the lessons find her', () => {
  /** plays on against her with every button there is, and writes down how her point and her feet were at each blow */
  const watch = async (change: (z: Zhen, foe: Foe) => void = () => {}) => {
    const g = await ground(knowing('slide', 'stop', 'listen', 'inch', 'wrap', 'false-cut'), { level: 20 }), f = g.put(zhen(['cut', 'long', 'turning', 'shoulder', 'robe']), 0, -2.6), mind = f.mind as Zhen;
    const up = new Map<number, number>(), struck: number[] = []; let back = 0;
    change(mind, f);
    const keys = ['attack', 'heavy', 'dodge', 'parry'] as const;
    for (let i = 0; i < 60 * 60; i++) {
      at(g, f, g.m.to(f).gap > 3 || i % 40 < 12 ? 1 : 0);
      const key = keys[Math.floor(i / 23) % 4];
      if (key === 'dodge') g.hand.move.y = 1; // (never away from her: he would be off the floor in a minute)
      if (i % 23 === 0) g.hand.tap(key);
      const p = { ...f.pos }, h = { ...g.hero.pos };
      g.fighter.hp = g.fighter.maxHp; f.hp = f.maxHp; g.tick();
      const d = Math.hypot(h.x - p.x, h.z - p.z) || 1;
      back = Math.max(back, -((f.pos.x - p.x) * (h.x - p.x) + (f.pos.z - p.z) * (h.z - p.z)) / d);
      const a = f.act;
      if (a && !a.tell.struck && mind.look.tip > 0.95) up.set(a.tell.id, up.get(a.tell.id) ?? g.fight.time);
    }
    for (const e of g.of('strike')) struck.push(e.t - (up.get(e.tell.id) ?? Infinity));
    return { struck, back, g };
  };
  it('lifts her point before every blow, and nothing sends her back', async () => {
    const { struck, back, g } = await watch();
    expect(struck.length).toBeGreaterThan(12);
    expect(Math.min(...struck)).toBeGreaterThan(ZHEN.tip - 0.05);
    expect(back).toBeLessThan(0.005);
    expect(new Set(g.did).size).toBeGreaterThan(1);
  });
  it('does not make room for a man who walks into her: he stops', async () => {
    const walk = async (roots: boolean) => {
      const g = await ground(knowing()), f = g.put(zhen([]), 0, -2.4), z = f.pos.z; if (!roots) (f.mind as { move?: unknown }).move = undefined;
      f.hold(9); at(g, f, 1); g.run(2.5); return { back: z - f.pos.z, gap: g.m.to(f).gap };
    };
    const w = await walk(true), o = await walk(false);
    expect(w.back).toBeLessThan(0.005); expect(w.gap).toBeGreaterThan(0.2);
    expect(o.back).toBeGreaterThan(0.3); // (as she was: the check sees it)
  });
  it('(and the check sees one who does neither)', async () => {
    const { struck, back } = await watch((z, f) => { const tick = z.tick.bind(z); z.tick = () => { tick(); z.look.tip = 0; }; const b = z.blow.bind(z); z.blow = (x) => { f.vel.x = x.dx * 6; f.vel.z = x.dz * 6; return b(x); }; });
    expect(Math.min(...struck)).toBe(-Infinity);
    expect(back).toBeGreaterThan(0.01);
  });
  it('covers all but her left, from 60 degrees round to her back', async () => {
    const { mind } = await facing([], 'cut'), r = (d: number) => (d * Math.PI) / 180;
    expect([0, 50, -90, -170, 70, 120, 175].map((d) => mind.guard.covers(1, 1 + r(d)))).toEqual([true, true, true, true, false, false, false]);
  });
});

describe('the button of a lesson', () => {
  const play = async (secs: number, finds = false) => {
    const school = new School(movesPart.fresh()); school.teach('wrap');
    const g = await ground(school), f = g.put(man([{ ...BLOW, recover: 0.3 }]), 0, -2.3), hints = new Hints(moveHints(g.m, () => ({ on: 'desktop', keys: USUAL })), school), up = drags(g.fight, hints), at_: number[] = [];
    at(g, f);
    for (let i = 0; i < secs * 60; i++) {
      if (f.act && !f.act.tell.struck && f.act.tell.strikeAt - g.fight.time < 0.12) g.hand.tap('parry');
      if (finds && g.fighter.counter > 0.5) g.hand.tap('heavy');
      g.fighter.hp = g.fighter.maxHp; f.hp = f.maxHp; g.tick(); hints.tick(1 / 60);
      if (up()) at_.push(i / 60);
    }
    return { at_, school };
  };
  it('is shown once, when he has had six seconds of chances and not found it', async () => {
    const { at_, school } = await play(45);
    expect(at_).toHaveLength(1); expect(at_[0]).toBeGreaterThan(6);
    expect(school.shows('wrap')).toBe(false);
  });
  /** he does nothing at all, and this is what comes at him: which button comes up, and after how many blows that hit him */
  const idle = async (id: string, blow: { heavy?: boolean; unseen?: boolean }) => {
    const school = new School(movesPart.fresh()); school.teach(id);
    const g = await ground(school), f = g.put(man([{ ...BLOW, recover: 0.3, ...blow }]), 0, -2.3), hints = new Hints(moveHints(g.m, () => ({ on: 'desktop', keys: USUAL })), school);
    let hit = 0; g.fight.on((e) => { if (e.type === 'hurt') hit++; });
    at(g, f);
    for (let i = 0; i < 60 * 60; i++) { g.fighter.hp = g.fighter.maxHp; f.hp = f.maxHp; g.tick(); hints.tick(1 / 60); if (hints.now) return { id: hints.now.id, hit }; }
    return null;
  };
  it('of the Break, after two light blows that hit him; and not while only heavy ones do', async () => {
    expect(await idle('break', {})).toEqual({ id: 'break', hit: 2 });
    expect(await idle('break', { heavy: true })).toBe(null);
  });
  it('of the Listen, after two that he did not see; and not while he sees them', async () => {
    expect(await idle('listen', { unseen: true })).toEqual({ id: 'listen', hit: 2 });
    expect(await idle('listen', {})).toBe(null);
  });
  it('and never, if he finds it first', async () => { expect((await play(45, true)).at_).toEqual([]); });
});
