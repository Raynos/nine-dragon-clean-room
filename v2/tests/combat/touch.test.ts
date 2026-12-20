// Fighting with two thumbs: the buttons come when they mean something and all can be reached, a whole fight can
// be won through them, and a thumb in portrait can hit a Toll Shooter who will not stand still.
import { describe, expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { AimHelp } from '../../src/combat/aim';
import { Bot, Hand, ORDINARY } from '../../src/combat/bot';
import { RULES, WEAPONS } from '../../src/combat/data';
import { Kit } from '../../src/combat/kit';
import { touchTurn, type Action } from '../../src/core/input';
import { angDiff, Rng } from '../../src/core/rng';
import { M } from '../../src/metrics';
import { ALWAYS, MOST, STICK_R, Thumbs, thumbLayout, type Insets, type ThumbAction, type ThumbSink } from '../../src/ui/thumbs';
import { ring, type Ring } from './ring';

const UP: Insets = { top: 62, right: 0, bottom: 34, left: 0 }, SIDE: Insets = { top: 0, right: 62, bottom: 21, left: 62 };
const PHONES = [['portrait', 402, 874, UP], ['landscape', 874, 402, SIDE]] as const;

/** One bot's hand on glass: a finger for the stick, and one right thumb that takes time to get from button to button. */
class GlassHand extends Hand implements ThumbSink {
  readonly thumbs: Thumbs;
  private on: ThumbAction | null = null;
  private until = 0;
  private free = 0;
  /** what the thumb is on its way to: a dodge, a hook and the bow are worth letting go of the blade for */
  private next: ThumbAction | null = null;
  refused = 0;
  constructor(w: number, h: number, safe: Insets) { super(); this.thumbs = new Thumbs(this, thumbLayout(w, h, safe)); }
  override press(a: Action) { this.want(a, a === 'fire' ? Infinity : 0.05); }
  override tap(a: Action) { if (a === 'heavy') this.want('attack', RULES.holdHeavy + 0.05); else this.want(a, 0.05); }
  override release(a: Action) { if (this.on === a) this.lift(); }
  private lift() { this.thumbs.up(2); this.on = null; this.free = this.now + 0.09; }
  private want(a: Action, secs: number) {
    const b = a as ThumbAction;
    if (this.on === b) { if (secs > 0.1) this.until = Math.max(this.until, this.now + secs); return; }
    if (!this.thumbs.shown.includes(b)) { this.refused++; return; }
    if (this.on || this.now < this.free) { if (b !== 'attack') { this.next = b; if (this.on) this.lift(); } return; }
    const d = this.thumbs.layout.buttons[b];
    this.on = b; this.until = this.now + secs;
    this.thumbs.down(2, d.x + 6, d.y - 5);
  }
  /** once a tick, after the bot has thought */
  settle() {
    if (this.on && this.now >= this.until) this.lift();
    if (this.next && !this.on && this.now >= this.free) { const n = this.next; this.next = null; this.want(n, 0.05); }
    const { x, y } = this.move, r = this.thumbs.layout.rest;
    this.thumbs.down(1, r.x, r.y);
    this.thumbs.move(1, r.x + x * STICK_R, r.y - y * STICK_R);
  }
  setTouchMove(x: number, y: number) { this.move.x = x; this.move.y = y; }
  addTouchLook() {}
  set(a: ThumbAction | 'sprint', down: boolean) { if (a === 'sprint') return; if (down) super.press(a); else super.release(a); }
}

describe('the buttons', () => {
  it('the cut is always there, the rest come with the level, each always in its own place', async () => {
    const r = await ring({ level: 1 }), kit = new Kit(r.fight);
    expect(kit.now().shown).toEqual([...ALWAYS, 'attack', 'parry']); // no bow yet at level 1
    const s = await ring({ level: 4 }), most = new Kit(s.fight);
    expect(most.now().shown).toEqual([...ALWAYS, 'attack', 'parry', 'holster', 'nextMelee']);
    s.hand.tap('holster'); s.run(0.1);
    expect(most.now().shown).toEqual([...ALWAYS, 'fire', 'aim', 'holster']);
    expect(most.now().shown.length).toBeLessThanOrEqual(MOST);
    const b = thumbLayout(402, 874, UP).buttons;
    for (const [a, d] of Object.entries(b)) if (a !== 'attack' && a !== 'fire') expect(d.r, a).toBeLessThan(b.attack.r * 0.7);
  });
  for (const [name, w, h, safe] of PHONES) it(`${name}: every one within a thumb's reach of the corner`, () => {
    for (const b of Object.values(thumbLayout(w, h, safe).buttons)) expect(Math.hypot(w - safe.right - b.x, h - b.y)).toBeLessThan(310);
  });
  it('a button that goes away lets go, and its thumb turns the camera', () => {
    const held = new Set<string>(); let turned = 0;
    const t = new Thumbs({ setTouchMove() {}, addTouchLook: (dx) => { turned += dx; }, set: (a, down) => void (down ? held.add(a) : held.delete(a)) }, thumbLayout(402, 874, UP));
    t.show([...ALWAYS, 'attack']);
    const b = t.layout.buttons.attack;
    t.down(1, b.x, b.y);
    expect(held.has('attack')).toBe(true);
    t.show(ALWAYS);
    expect(held.size).toBe(0);
    t.move(1, b.x - 30, b.y);
    expect(turned).toBe(-30);
  });
  it('keeps jump held while another thumb steers, and discards both fingers on rotation', () => {
    const held = new Set<string>(), cancelled: string[] = [];
    let turned = 0;
    const t = new Thumbs({
      setTouchMove() {}, addTouchLook: (dx) => { turned += dx; },
      set: (a, down) => void (down ? held.add(a) : held.delete(a)),
      cancel: (a) => { held.delete(a); cancelled.push(a); },
    }, thumbLayout(402, 874, UP));
    const b = t.layout.buttons.jump;
    t.down(1, b.x, b.y);
    t.down(2, 250, 300);
    t.move(1, b.x - 24, b.y);
    t.move(1, b.x - 48, b.y);
    t.move(2, 275, 300);
    expect(turned).toBe(25);
    expect(held.has('jump')).toBe(true);
    t.resize(thumbLayout(874, 402, SIDE, true));
    expect(held.size).toBe(0);
    expect(cancelled).toEqual(['jump']);
    t.move(2, 290, 300);
    expect(turned).toBe(25);
  });
  it('a tap is a cut at once; held on, the cut is followed by one heavy', async () => {
    const r = await ring({ level: 1 });
    r.hand.press('attack'); r.run(1.6); r.hand.release('attack');
    expect(r.of('swing').map((s) => s.heavy)).toEqual([false, true]);
    expect(r.of('swing')[0].t).toBeLessThan(0.2);
    r.hand.tap('attack'); r.run(0.6);
    expect(r.of('swing').map((s) => s.heavy)).toEqual([false, true, false]);
  });
});

describe('a fight on glass', () => {
  // With keys the same hand wins 20 and 19 of these 20. At level 5 one thumb for blade and dodge costs it some.
  for (const [name, w, h, safe] of PHONES) it(`${name}: mostly won at level 2 and at level 5, every press a thumb on a button that is there`, async () => {
    const used = new Set<string>(), wins: number[] = [], RUNS = 20;
    for (const [level, kinds] of [[2, ['cleaver_boy', 'cleaver_boy', 'toll_shooter']], [5, ['visor_blade', 'visor_gunner', 'painted_knife']]] as const) {
      let won = 0;
      for (let seed = 1; seed <= RUNS; seed++) {
        const r = await ring({ level, seed }), fs = r.face([...kinds], 9), kit = new Kit(r.fight), hand = new GlassHand(w, h, safe);
        const bot = new Bot(r.fight, ORDINARY, seed, undefined, hand);
        r.bot = bot;
        const think = bot.think.bind(bot);
        bot.think = () => { hand.thumbs.show(kit.now().shown); think(); hand.settle(); };
        r.run(90, () => r.fighter.down || fs.every((f) => !f.alive));
        if (r.fighter.alive) won++;
        for (const e of r.log) if (e.type === 'swing') used.add(e.heavy ? 'heavy' : 'cut'); else if (e.type === 'fire' || e.type === 'yank' || e.type === 'evade') used.add(e.type);
      }
      wins.push(won);
    }
    console.info(`${name}, by thumb: level 2 ${wins[0]}/${RUNS} won, level 5 ${wins[1]}/${RUNS}`);
    expect(wins[0] / RUNS).toBeGreaterThanOrEqual(0.9);
    expect(wins[1] / RUNS).toBeGreaterThan(0.6);
    expect([...used].sort()).toEqual(expect.arrayContaining(['cut', 'evade', 'fire', 'heavy']));
  }, 180_000);
});

/** A thumb aiming: it sees the foe a quarter of a second late, drags a share of what it thinks is left, and trembles. */
async function shooting(help: boolean, seed: number): Promise<{ fired: number; hit: number; firstHit: number }> {
  const r: Ring = await ring({ level: 2, seed }), [f] = r.face(['toll_shooter'], 12);
  f.begin = () => {}; (f as { hp: number }).hp = 1e9;
  r.fight.thumb = help;
  const cam = new SpringCamera(r.fight.phys), aim = new AimHelp(cam, r.fight), rng = new Rng(seed), sens = 0.0052;
  cam.yaw = rng.range(-0.3, 0.3); // roughly his way: the thumb finds him first
  const late: { yaw: number; pitch: number }[] = [];
  r.hand.tap('holster');
  for (let i = 0; i < 30 * 12; i++) {
    const e = r.fighter.eye, c = f.chest, x = c.x - e.x, z = c.z - e.z;
    late.push({ yaw: angDiff(cam.yaw, Math.atan2(-x, -z)), pitch: Math.atan2(c.y - e.y, Math.hypot(x, z)) - cam.pitch });
    const see = late.length > 8 ? late.shift()! : null;
    if (see) {
      const k = 0.1 / (sens * 0.75), px = (v: number) => Math.round((Math.max(-30, Math.min(30, v * k)) + rng.range(-1.5, 1.5)) * 3) / 3;
      const t = touchTurn(-px(see.yaw), -px(see.pitch), sens);
      cam.turn(t.x * aim.slow, t.y * aim.slow);
      if (Math.hypot(see.yaw, see.pitch) < 0.07) r.hand.press('fire'); else r.hand.release('fire');
    }
    // the other thumb keeps moving, as it must in a fight
    r.hand.move.x = Math.sin(i / 25) > 0 ? 0.7 : -0.7;
    for (let k = 0; k < 2; k++) { r.hand.now += M.tick; r.fight.tick(r.hand, cam); }
    aim.update(1 / 30);
  }
  const hits = r.of('hit').filter((h) => h.hit.weapon === 'crossbow');
  return { fired: r.of('fire').length, hit: hits.length, firstHit: hits[0]?.t ?? 99 };
}

describe('aiming by thumb', () => {
  it('hits a moving Toll Shooter at 12 m, and the help is what does it', async () => {
    const sum = async (help: boolean) => {
      let fired = 0, hit = 0, first = 0;
      for (let s = 1; s <= 8; s++) { const x = await shooting(help, s); fired += x.fired; hit += x.hit; first += x.firstHit / 8; }
      return { rate: hit / fired, hit, fired, first };
    };
    const w = await sum(true), o = await sum(false);
    console.info(`a thumb on a moving Toll Shooter at 12 m, both strafing: with help ${w.hit}/${w.fired} bolts hit (${(100 * w.rate).toFixed(0)}%), first after ${w.first.toFixed(1)} s; without ${o.hit}/${o.fired} (${(100 * o.rate).toFixed(0)}%), ${o.first.toFixed(1)} s`);
    expect(w.rate).toBeGreaterThan(0.6);
    expect(w.rate).toBeGreaterThan(o.rate);
    expect(w.hit / 8 / 12).toBeGreaterThan(0.8 * (WEAPONS.crossbow.mag / 8)); // bolts a second, reloads and all
  }, 180_000);
  it('never turns the view to a foe who stands still, nor when nobody is near the crosshair', async () => {
    const r = await ring({ level: 2 }), [f] = r.face(['toll_shooter'], 12);
    f.tick = () => {}; r.fight.thumb = true;
    const cam = new SpringCamera(r.fight.phys), aim = new AimHelp(cam, r.fight);
    cam.yaw = 0.7; // too far off for the draw to turn to him
    r.hand.tap('holster');
    for (const yaw of [0.7, 0.08]) {
      cam.yaw = yaw;
      for (let i = 0; i < 30; i++) { r.hand.now += M.tick; r.fight.tick(r.hand, cam); aim.update(1 / 60); }
      expect(cam.yaw).toBeCloseTo(yaw, 6);
    }
  });
});
