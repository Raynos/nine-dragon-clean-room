import { describe, expect, it } from 'vitest';
import { Bot, ORDINARY } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { read, settleIn, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { standOn } from '../../src/game/where';
import { StackCity } from '../../src/ground/stack';
import { walk } from './walk';

type Walk = Awaited<ReturnType<typeof walk>>;
const city = new StackCity();
const feeder = { x: -56, y: 250, z: -30.5 };
const blackout = (w: Walk) => w.game.chapter!.blackout;
const raiders = (w: Walk) => w.game.fight.foes.filter((f) => f.den === 'square-feeder' && f.alive);

async function start(seconds = 0, at = feeder): Promise<Walk> {
  standOn(city);
  const save = freshSave();
  save.spot = { at, on: 'dragon-gate-square/S1' };
  save.seconds = seconds;
  const w = await walk('feeder', save);
  w.tick(20);
  return w;
}

function use(w: Walk, text: string): void {
  w.tick(3);
  expect(w.game.prompt?.text, JSON.stringify(w.hero.pos)).toContain(text);
  if (w.game.prompt!.hold) {
    w.hand.press('interact');
    const ticks = Math.ceil(w.game.prompt!.hold * 60);
    w.tick(ticks); // press and all but the last interval
    expect(w.game.prompt?.text).toContain(text);
    expect(w.game.prompt?.held).toBeCloseTo((ticks - 1) / ticks);
    w.tick();
    w.hand.release('interact');
  } else {
    w.hand.tap('interact');
    w.tick();
  }
}

function move(w: Walk, at: Vec): void {
  const path = w.nav.path(w.hero.pos, at);
  expect(path, 'Walkable route to ' + JSON.stringify(at)).not.toBeNull();
  for (const p of path ?? []) {
    for (let i = 0; i < 480 && Math.hypot(p.x - w.hero.pos.x, p.z - w.hero.pos.z) > .46; i++) {
      w.look.yaw = Math.atan2(w.hero.pos.x - p.x, w.hero.pos.z - p.z);
      w.hand.move.y = 1;
      w.tick();
    }
    expect(Math.hypot(p.x - w.hero.pos.x, p.z - w.hero.pos.z), JSON.stringify({ p, hero: w.hero.pos })).toBeLessThan(.55);
  }
  w.hand.move.y = 0;
  w.tick(8);
}

async function reload(w: Walk): Promise<Walk> {
  const loaded = read(write(w.game.kept()));
  if (!loaded || loaded === 'newer') throw new Error('Could not read the feeder save');
  loaded.save.spot.at = settleIn(loaded, w.nav);
  const next = await walk('feeder restored', loaded.save);
  next.tick(20);
  return next;
}

function volunteer(w: Walk): void { use(w, 'Volunteer for the feeder repair'); }

function guard(w: Walk): void {
  volunteer(w);
  move(w, blackout(w).crew);
  use(w, 'Defend the two line workers');
}

describe('Dragon Gate Square feeder blackout', () => {
  it('keeps the warning optional and behind the shop, then records an expired event and cycles again', async () => {
    const w = await start(20);
    w.game.visit('seven');
    w.game.save.seconds = 101;
    w.tick(60);
    expect(blackout(w).state.phase).toBe('idle');
    expect(raiders(w)).toHaveLength(0);
    w.game.leave();
    w.tick(25);
    expect(blackout(w).state).toMatchObject({ phase: 'warning', stallsOn: false, flatsOn: false });
    w.tick(12);
    expect(w.game.saying?.id).toBe('guard.event');
    expect(raiders(w)).toHaveLength(0);

    w.game.save.seconds = w.game.save.blackout!.run!.until + .1;
    w.tick(2);
    expect(blackout(w).state).toMatchObject({ phase: 'idle', last: 'failed', paid: 0 });
    const next = w.game.save.blackout!.next;
    expect(w.game.prompt?.text ?? '').not.toContain('Volunteer');
    w.game.save.seconds = next + .1;
    w.tick();
    expect(blackout(w).state.phase).toBe('warning');
    expect(raiders(w)).toHaveLength(0);
  });

  it('walks the coil from Covered Road to a stall, keeps it across saves and pays one circuit once', async () => {
    let w = await start();
    const coins = w.game.progress.save.coins;
    volunteer(w);
    use(w, 'Run a spare cable to the stalls');
    move(w, blackout(w).spool);
    use(w, 'Pick up the spare cable');
    const seconds = blackout(w).state.seconds;
    w = await reload(w);
    expect(blackout(w).state.phase).toBe('carry');
    expect(blackout(w).state.seconds).toBeLessThan(seconds);
    move(w, blackout(w).socket);
    use(w, 'Feed the cable into the stall socket');
    expect(blackout(w).state).toMatchObject({ phase: 'idle', last: 'cable', stallsOn: true, flatsOn: false, paid: 8 });
    expect(w.game.progress.save.coins).toBe(coins + 8);
    w = await reload(w);
    move(w, blackout(w).feeder);
    expect(w.game.prompt?.text ?? '').not.toContain('Volunteer');
    expect(blackout(w).state).toMatchObject({ last: 'cable', stallsOn: true, flatsOn: false });
    expect(w.game.progress.save.coins).toBe(coins + 8);
  });

  it('leaves the coil behind when the volunteer walks away and remembers that on return', async () => {
    const w = await start();
    const event = blackout(w), coins = w.game.progress.save.coins;
    volunteer(w);
    use(w, 'Run a spare cable to the stalls');
    move(w, event.spool);
    use(w, 'Pick up the spare cable');
    move(w, { x: -101, y: 250, z: -28 });
    expect(event.state).toMatchObject({ phase: 'idle', last: 'abandoned', paid: 0 });
    expect(w.game.note).toBe('Work stopped and the feeder stayed dark');
    move(w, event.feeder);
    expect(event.state.text).toBe('Work stopped and the feeder stayed dark');
    expect(w.game.progress.save.coins).toBe(coins);
    expect(raiders(w)).toHaveLength(0);
  });

  it('sends two workers across the gate and lets the hero fight their attackers', async () => {
    const w = await start();
    guard(w);
    const f = blackout(w), workers = f.people.filter((b) => b.person.id.startsWith('feeder-worker'));
    expect(workers).toHaveLength(2);
    w.tick(100);
    expect(f.people.filter((b) => b.walking)).toHaveLength(2);
    expect(f.people[1].pos).not.toEqual(workers[0].pos);
    const bot = new Bot(w.game.fight, ORDINARY, 'protect the line crew');
    for (let i = 0; i < 2_500 && f.state.phase === 'defend'; i++) {
      const dormant = raiders(w).filter((x) => !x.awake).sort((a, b) =>
        Math.hypot(a.pos.x - w.hero.pos.x, a.pos.z - w.hero.pos.z) - Math.hypot(b.pos.x - w.hero.pos.x, b.pos.z - w.hero.pos.z))[0];
      if (dormant) {
        w.look.yaw = Math.atan2(w.hero.pos.x - dormant.pos.x, w.hero.pos.z - dormant.pos.z);
        w.hand.move.y = 1;
        w.tick();
        bot.look.yaw = w.look.yaw;
      } else {
        w.hand.move.y = 0;
        bot.think();
        w.game.tick(bot.hand, bot.look);
      }
    }
    expect(f.state).toMatchObject({ phase: 'idle', last: 'crew', stallsOn: false, flatsOn: true, paid: 12 });
    expect(raiders(w)).toHaveLength(0);
  });

  it('loses the feeder when the workers are left exposed and clears an abandoned fight on reload', async () => {
    const w = await start();
    guard(w);
    move(w, blackout(w).feeder);
    w.tick(440);
    expect(raiders(w)).toHaveLength(2);
    expect(blackout(w).state.danger.some((p) => p > 0)).toBe(true);
    const reopened = await reload(w);
    expect(blackout(reopened).state).toMatchObject({ phase: 'idle', last: 'abandoned', paid: 0 });
    expect(raiders(reopened)).toHaveLength(0);
    w.tick(450);
    expect(blackout(w).state).toMatchObject({ phase: 'idle', last: 'failed', paid: 0 });
    expect(raiders(w)).toHaveLength(0);
  });
});
