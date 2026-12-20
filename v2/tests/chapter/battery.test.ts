import { expect, it } from 'vitest';
import { BATTERY } from '../../src/chapter/battery';
import type { Vec } from '../../src/core/hook';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { M } from '../../src/metrics';
import { walk } from './walk';

type Play = Awaited<ReturnType<typeof walk>>;

async function start() {
  await walk('ward battery plan');
  const save = freshSave();
  save.quests.done.push('dead-drop', 'price-on-your-arm', 'red-pole', 'eighteen-down');
  save.quests.flags.push('bounty', 'market-open', 'steps-open', 'ward-open');
  save.spot = { at: BATTERY.source, on: 'taiping-ward:battery' };
  save.seconds = 125;
  const s = await walk('ward battery blackout', save);
  s.tick(12);
  return s;
}

function place(s: Play, at: Vec): void {
  expect(s.nav.nearest(at, .85), JSON.stringify(at)).toBeTruthy();
  s.hero.teleport({ ...at, y: at.y + .12 });
  s.tick(12);
}
function use(s: Play, text: string, hold = 0): void {
  s.tick(2);
  expect(s.game.prompt?.text, JSON.stringify(s.hero.pos)).toContain(text);
  if (!hold) { s.hand.tap('interact'); s.tick(); return; }
  s.hand.press('interact'); s.tick(hold); s.hand.release('interact');
}
function until(s: Play, seconds: number, condition: () => boolean): void {
  for (let i = 0; i < seconds / M.tick && !condition(); i++) s.tick();
  expect(condition()).toBe(true);
}
function go(s: Play, at: Vec): void {
  const path = s.nav.path(s.hero.pos, at, 2400);
  expect(path, JSON.stringify(at)).toBeTruthy();
  s.look.yaw = 0;
  for (const to of path!) {
    until(s, 8, () => {
      const h = s.hero.pos, dx = to.x - h.x, dz = to.z - h.z, d = Math.hypot(dx, dz);
      const k = Math.min(.65, .7 * d) / Math.max(d, .001);
      s.hand.move.x = dx * k; s.hand.move.y = -dz * k;
      return d < .45;
    });
  }
  s.hand.move.x = s.hand.move.y = 0;
  s.tick(8);
}

it.each(['lift', 'theatre'] as const)('changes the route to %s and saves the selected mechanical repair', async (power) => {
  const s = await start(), b = s.game.chapter!.battery;
  expect(b.state.phase).toBe('blackout');
  expect(b.state.liftReady || b.state.theatreLit).toBe(false);
  const lift = power === 'lift';
  place(s, lift ? BATTERY.theatreLead : BATTERY.liftLead);
  use(s, lift ? 'Send power to the theatre' : 'Send power to the evacuation lift');
  const remaining = b.state.seconds;
  place(s, lift ? BATTERY.liftLead : BATTERY.theatreLead);
  use(s, lift ? 'Send power to the evacuation lift' : 'Send power to the theatre');
  expect(b.state.power).toBe(power);
  expect(b.state.seconds).toBeLessThan(remaining);
  expect(b.state.liftReady).toBe(lift);
  expect(b.state.theatreLit).toBe(!lift);
  const saved = read(write(s.game.kept()));
  if (!saved || saved === 'newer') throw Error('lost battery route');
  const next = await walk('battery repair restored', saved.save), resumed = next.game.chapter!.battery;
  expect(resumed.state.power).toBe(power);
  expect(resumed.state.at).toEqual(lift ? BATTERY.crank : BATTERY.brake);
  go(next, lift ? BATTERY.crank : BATTERY.brake);
  use(next, lift ? 'Crank the theatre' : 'Hand-release the evacuation lift', lift ? 94 : 82);
  expect(resumed.state.liftReady && resumed.state.theatreLit).toBe(true);
  go(next, BATTERY.source);
  use(next, 'Latch the restored battery', 39);
  expect(resumed.state.phase).toBe('restored');
  expect(next.game.log.flag(`battery-${power}`)).toBe(true);
}, 30000);

it('pauses the deadline during a directed scene, then allows another attempt after a miss', async () => {
  const s = await start(), b = s.game.chapter!.battery;
  const before = b.state.seconds;
  s.game.framed = true;
  s.tick(180);
  expect(b.state.seconds).toBeCloseTo(before);
  expect(b.objective).toBeNull();
  s.game.framed = false;
  until(s, 45, () => b.state.phase === 'idle');
  expect(b.state.liftReady && b.state.theatreLit).toBe(true);
  until(s, 185, () => b.state.phase === 'blackout');
  expect(b.state.power).toBeNull();
}, 30000);
