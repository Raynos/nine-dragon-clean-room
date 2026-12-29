// A real pair of level-matched attacks, the result at the blade and the
// answer in the regular hint box. No attack skips wind-up or hit-stop.
import { expect, it } from 'vitest';
import type { Tell, Weak } from '../../src/combat/events';
import { USUAL } from '../../src/core/keys';
import { press, type WayId } from '../../src/core/sheet';
import { fokIn } from '../../src/foes/bosses/fok';
import { fungIn } from '../../src/foes/bosses/fung';
import { Ropes, tsangIn } from '../../src/foes/bosses/tsang';
import { tsuiIn } from '../../src/foes/bosses/tsui';
import { yeungIn } from '../../src/foes/bosses/yeung';
import { HANDS } from '../../src/kit/less';
import { M } from '../../src/metrics';
import { WeakCuts } from '../../src/play/weak-cuts';
import { Habits } from '../../src/zone/habits';
import { yard, type Yard } from '../foes/yard';

const at = (x: number, z: number) => ({ x, y: 50, z });
const pos = at(0, -1.55);
const panes = [-8, -4, 0, 4, 8].map((x, i) => ({ at: at(x, -2), id: 'pane' + i }));
const levels = { yeung: 16, fung: 20, tsang: 3, tsui: 19, fok: 12 };
const heads = {
  yeung: (r: Yard) => yeungIn(r.fight, levels.yeung, pos, 0, {
    table: at(3.2, 0), ways: [-7, -2.6, 6].map(z => ({ from: at(-3.4, z), to: at(3.4, z) })),
  }),
  fung: (r: Yard) => fungIn(r.fight, levels.fung, pos, 0, { deck: { x: 0, z: 0, hx: 4, hz: 10 }, wheel: at(3.4, 2), middle: at(0, 0) }),
  tsang: (r: Yard) => {
    r.fighter.instead = HANDS;
    return tsangIn(r.fight, levels.tsang, pos, 0, { ropes: new Ropes(r.fight.phys, at(0, -1.2)) });
  },
  tsui: (r: Yard, did = { cut: 50, thrust: 40, parry: 30 } as Record<string, number>) =>
    tsuiIn(r.fight, levels.tsui, pos, 0, { racks: [at(-4, 1), at(4, -1)], did, habits: new Habits({ did: {} }, r.fight) }),
  fok: (r: Yard) => fokIn(r.fight, levels.fok, pos, 0, { windows: panes }),
};

const answers: Record<keyof typeof heads, WayId> = { yeung: 'parry', fung: 'walk', tsang: 'dodge', tsui: 'heavy', fok: 'interact' };
// Paired damage from the same fixture before the contact words were added.
const before = { yeung: [34, 32], fung: [63, 60], tsang: [2, 2], tsui: [11, 10], fok: [14, 13] };
it.each(Object.keys(heads) as (keyof typeof heads)[])('%s names a real stop and the second one lights a bound action', async name => {
  const r = await yard({ level: levels[name] });
  try {
    const { fight } = r, box = new WeakCuts(fight), { foe } = heads[name](r);
    foe.wake();
    const answersSeen: (WayId | undefined)[] = [];
    fight.on(e => { if (e.type === 'hit') answersSeen.push(box.now?.way); });
    for (let i = 0; i < 150 && answersSeen.length < 2; i++) {
      if (i % 24 === 0) r.hand.tap('attack');
      if (r.at(foe) > 1.7) r.to(foe.pos.x, foe.pos.z);
      else r.hand.move.x = r.hand.move.y = 0;
      r.tick(); box.tick(M.tick);
    }
    const contacts = r.of('hit').map(e => ({ move: e.hit.move, blocked: e.hit.blocked, amount: e.hit.amount, why: e.hit.weak?.word }));
    if (process.env.TRACE) console.info('DENIAL', name, JSON.stringify({ contacts, answersSeen, hint: box.now }));
    expect(contacts).toHaveLength(2);
    expect(contacts.map(c => c.amount)).toEqual(before[name]);
    expect(contacts.every(c => c.blocked)).toBe(true);
    expect(contacts.every(c => c.why && c.why !== 'Blocked')).toBe(true);
    expect(answersSeen).toEqual([undefined, answers[name]]);
    for (const device of ['desktop', 'touch', 'gamepad'] as const) expect(press(box.now!.way!, device, USUAL).caps[0]).toBeTruthy();
    const tip = { id: 'story', say: 'Wait.', way: 'interact' } as const;
    fight.tip = tip;
    expect(box.now).toBe(tip);
    box.tick(2.6); fight.tip = null;
    expect(box.now).toBeNull();
  } finally { r.fight.phys.world.free(); }
});

// Unit checks of the contact rule at later stages. Asking the mind about
// a blow does not apply damage, advance a quest or change anyone's health.
const front = { amount: 10, poise: 0, knock: 0, dx: 0, dz: -1, heavy: false };
const cue = (answer: { amount: number; weak?: Weak }) => answer.weak;

it('Yeung stops talking about tea when he sets his cup down and gives no guard cue while open', async () => {
  const r = await yard({ level: levels.yeung });
  try {
    const { foe, yeung } = heads.yeung(r);
    foe.wake();
    let answered: Tell | null = null;
    r.run(18, () => {
      const tell = foe.act?.tell;
      if (tell && tell !== answered && !tell.struck && tell.strikeAt - r.fight.time < .15) {
        r.hand.tap('parry');
        answered = tell;
      }
      return yeung.open > 0;
    });
    expect(r.of('parry').length).toBeGreaterThanOrEqual(3);
    expect(cue(yeung.blow(front))).toBeUndefined();
    yeung.open = 0; yeung.round = 2;
    expect(cue(yeung.blow(front))?.line).toContain('tea');
    yeung.round = 3;
    expect(cue(yeung.blow(front))?.line).toContain('third');
    r.fighter.drawn = 'ranged';
    expect(cue(yeung.blow(front))?.way).toBe('holster');
  } finally { r.fight.phys.world.free(); }
});

it('Yeung’s free cut after a spill has its own reply', async () => {
  const r = await yard({ level: levels.yeung });
  try {
    const { foe, yeung } = heads.yeung(r);
    foe.wake(); r.tick();
    r.hand.tap('heavy');
    expect(r.run(2, () => foe.act?.a.id === 'free')).toBe(true);
    expect(yeung.cup).toBe('dry');
    expect(cue(yeung.blow(front))).toMatchObject({ word: 'Spilt tea', way: 'parry' });
  } finally { r.fight.phys.world.free(); }
});

it('Fung forgets a quiet hand and never recommends waiting for wind after the wheel stops', async () => {
  const r = await yard({ level: levels.fung });
  try {
    const { foe, fung } = heads.fung(r);
    foe.wake(); r.tick();
    expect(cue(fung.blow(front))?.way).toBe('walk');
    expect(cue(fung.blow({ ...front, dz: 1 }))).toBeUndefined();
    expect(cue(fung.blow({ ...front, drop: true }))).toBeUndefined();
    fung.state = 'heaves';
    expect(cue(fung.blow(front))).toBeUndefined();
    fung.state = 'goes'; fung.part = 3; fung.clock = null;
    expect(cue(fung.blow(front))?.way).toBe('attack');
    r.fighter.drawn = 'ranged';
    expect(cue(fung.blow(front))?.way).toBe('fire');
    r.run(1, () => !fung.knows);
    expect(fung.knows).toBe(false);
    expect(cue(fung.blow(front))).toBeUndefined();
  } finally { r.fight.phys.world.free(); }
});

it('Tsang counts only remaining misses, leaves the flank open, and gives room for the count', async () => {
  const r = await yard({ level: levels.tsang });
  try {
    const { foe, tsang } = heads.tsang(r);
    foe.wake(); r.tick();
    tsang.misses = 2;
    expect(cue(tsang.blow(front))?.line).toContain('one more');
    expect(cue(tsang.blow({ ...front, dx: 1, dz: 0 }))).toBeUndefined();
    tsang.open = 1;
    expect(cue(tsang.blow(front))).toBeUndefined();
    tsang.open = 0; tsang.down = 2;
    expect(cue(tsang.blow(front))).toMatchObject({ word: 'Count', way: 'walk' });
    expect(tsang.blow(front).amount).toBe(0);
  } finally { r.fight.phys.world.free(); }
});

it('Tsang stops taking damage between rounds and one missed uppercut is enough', async () => {
  const r = await yard({ level: levels.tsang });
  try {
    const { foe, tsang } = heads.tsang(r);
    foe.wake();
    for (let i = 0; i < 25 / M.tick && tsang.round === 1 && !r.fighter.down; i++) {
      if (i % 22 === 0) r.hand.tap('attack');
      r.to(foe.pos.x, foe.pos.z);
      r.tick();
    }
    expect(tsang.round).toBe(2);
    expect(tsang.blow(front)).toMatchObject({ amount: 0, weak: { word: 'Bell', way: 'walk' } });
    tsang.round = 3;
    expect(r.run(10, () => foe.act?.a.id === 'rise')).toBe(true);
    const { facing } = foe;
    expect(cue(tsang.blow({ ...front, dx: -Math.sin(facing), dz: -Math.cos(facing) }))?.line).toContain('uppercut');
  } finally { r.fight.phys.world.free(); }
});

it('Fok follows a lamp, its wick, the shutter and a lit window, with no rejection in the light', async () => {
  const r = await yard({ level: levels.fok });
  try {
    const { foe, fok } = heads.fok(r);
    foe.wake(); r.tick();
    expect(fok.puts()).toBe(true);
    expect(cue(fok.blow(front))?.way).toBe('walk');
    r.to(0, 5);
    expect(r.run(2, () => fok.state === 'comes')).toBe(true);
    expect(cue(fok.blow(front))?.way).toBe('attack');
    r.hand.move.y = 0;
    expect(r.run(3, () => fok.lit)).toBe(true);
    expect(cue(fok.blow(front))).toBeUndefined();
    expect(r.run(5, () => !fok.lit)).toBe(true);
    expect(cue(fok.blow(front))?.line).toContain('pick up');
    fok.round = 2;
    expect(cue(fok.blow(front))?.way).toBe('parry');
    r.fighter.drawn = 'ranged';
    expect(cue(fok.blow(front))?.way).toBe('look');
    fok.round = 3; fok.lamp = null;
    expect(cue(fok.blow(front))?.way).toBe('interact');
    expect(fok.lights(panes[0]!)).toBe(true);
    expect(cue(fok.blow(front))).toMatchObject({ way: 'walk', line: expect.stringContaining('lit window') });
  } finally { r.fight.phys.world.free(); }
});

it('Tsui checks heavy, light and parry against the wall, then the two repeats against memory', async () => {
  const r = await yard({ level: levels.tsui });
  try {
    const { tsui } = heads.tsui(r, { heavy: 20, cut: 30, parry: 10 });
    expect(cue(tsui.blow(front))?.way).toBe('dodge');
    tsui.parried();
    expect(tsui.open).toBe(0);
    const other = heads.tsui(r, { heavy: 20, cut: 30, thrust: 10 }).tsui;
    expect(cue(other.blow(front))?.way).toBe('parry');
    other.parried();
    expect(cue(other.blow(front))).toBeUndefined();
    const third = heads.tsui(r, { heavy: 20, shot: 30, thrust: 10 }).tsui;
    third.o.habits.blow = 'heavy';
    expect(cue(third.blow({ ...front, heavy: true }))?.way).toBe('attack');
    r.fighter.drawn = 'ranged';
    expect(cue(third.blow({ ...front, bolt: true }))?.way).toBe('holster');
    r.fighter.drawn = 'melee';
    tsui.round = 2;
    expect(cue(tsui.blow(front))).toBeUndefined();
    expect(cue(tsui.blow(front))?.way).toBe('heavy');
    tsui.o.habits.blow = 'heavy';
    expect(cue(tsui.blow(front))).toBeUndefined();
    expect(cue(tsui.blow(front))?.way).toBe('parry');
    tsui.o.habits.blow = 'cut';
    expect(cue(tsui.blow(front))?.way).toBe('parry');
    expect(cue(tsui.blow(front))).toBeUndefined();
  } finally { r.fight.phys.world.free(); }
});

it('Tsui accepts the suggested new blow after three rounds of light attacks and parries', async () => {
  const r = await yard({ level: levels.tsui });
  try {
    const { foe, tsui } = heads.tsui(r, { jump: 40, hook: 30, shot: 20 });
    foe.wake();
    // Decline the separate close finisher. We need to meet the last-blow rule.
    let answered: Tell | null = null;
    for (let i = 0; i < 90 / M.tick && !tsui.asksNew && !r.fighter.down && !foe.yielded; i++) {
      const tell = foe.act?.tell;
      if (tell && tell !== answered && !tell.struck && tell.strikeAt - r.fight.time < .15) {
        r.hand.tap(tell.attack.does === 'dodge' ? 'dodge' : 'parry');
        answered = tell;
      } else if (i % 24 === 0 && !foe.broken && !r.fighter.finish) r.hand.tap('attack');
      if (r.at(foe) > 1.7) r.to(foe.pos.x, foe.pos.z);
      else r.hand.move.x = r.hand.move.y = 0;
      r.tick();
    }
    expect(tsui.asksNew).toBe(true);
    expect(cue(tsui.blow(front))).toMatchObject({ word: 'Used before', way: 'heavy' });
    const box = new WeakCuts(r.fight);
    for (let i = 0; i < 4 / M.tick && !box.now; i++) {
      if (i % 24 === 0 && !foe.broken && !r.fighter.finish) r.hand.tap('attack');
      r.tick(); box.tick(M.tick);
    }
    expect(box.now?.way).toBe('heavy');
    r.hand.move.x = r.hand.move.y = 0;
    for (let i = 0; i < 4 / M.tick && !foe.yielded; i++) {
      if (i % 30 === 12 && !foe.broken && !r.fighter.finish) r.hand.tap('heavy');
      r.tick(); box.tick(M.tick);
    }
    expect(foe.yielded).toBe(true);
    expect(tsui.o.habits.blow).toBe('heavy');
    expect(r.of('hit').at(-1)?.hit).toMatchObject({ heavy: true, blocked: false });
    expect(box.now).toBeNull();
  } finally { r.fight.phys.world.free(); }
});
