import { afterEach, expect, it, vi } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { Arc, MAGAZINE } from '../../src/bow/arc';
import { bowHands, bowLens, bowMode } from '../../src/bow/play';
import { Kit } from '../../src/combat/kit';
import { Input } from '../../src/core/input';
import { BARE } from '../../src/game/items';
import type { Key } from '../../src/menu/data';
import { keysPage } from '../../src/menu/pages/settings';
import { M } from '../../src/metrics';
import { MOST, Thumbs, thumbLayout } from '../../src/ui/thumbs';
import { ring } from '../combat/ring';

afterEach(() => vi.unstubAllGlobals());

async function play() {
  const r = await ring({ level: 6 }), { fight, fighter } = r;
  const canvas = new EventTarget(), win = new EventTarget(), buttons = Array.from({ length: 16 }, () => ({ pressed: false }));
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', Object.assign(new EventTarget(), { hidden: false, pointerLockElement: canvas }));
  vi.stubGlobal('navigator', { getGamepads: () => [{ connected: true, index: 0, buttons, axes: [] }] });
  const input = new Input(canvas as HTMLElement);
  document.dispatchEvent(new Event('pointerlockchange'));
  const g = { fight, hero: { people: [], swordFree: true }, rides: { carrying: null as { onTop: boolean } | null }, armed: true, cam: new SpringCamera(fight.phys) };
  const act = (type: string, props: object) => (type === 'mousedown' ? canvas : win).dispatchEvent(Object.assign(new Event(type), props));
  const key = (code: string) => { act('keydown', { code }); act('keyup', { code }); };
  const arc = fighter.arc = new Arc(fight, { rounds: MAGAZINE }, () => {});
  fighter.worn = { ...BARE, fit: 'arc' };
  const run = (s: number, hands: 'all' | 'walk' | 'none' = 'all') => {
    for (let t = 0; t < s; t += M.tick) {
      input.update(input.now + M.tick);
      fight.shield = hands !== 'all';
      bowHands(g, input, hands); fight.tick(input, g.cam); bowMode(g, input);
    }
  };
  return { r, g, input, arc, key, act, run, buttons, fighter, kit: new Kit(fight, true) };
}

it('uses the real mouse, mapped keys, sight, pad, and the same camera after stow', async () => {
  const { r, g, input, arc, key, act, run, buttons, fighter } = await play();
  const lens = () => bowLens(arc, r.hero.pos, g.cam);
  key('Digit5'); run(.2); expect(lens()).toBeNull();
  key('KeyF'); run(.26);
  expect(lens()).toMatchObject({ hero: false, eye: fighter.eye, look: g.cam, fov: 66 });
  act('mousedown', { button: 2 }); act('mouseup', { button: 2 }); run(.3);
  expect(lens()?.fov).toBe(44);
  act('mousedown', { button: 0 }); act('mouseup', { button: 0 }); run(.5);
  expect(r.of('fire')).toHaveLength(1);
  key('KeyR'); run(.1); expect(fighter.reloading).toBeGreaterThan(0);
  buttons[5].pressed = true; run(.2); buttons[5].pressed = false; run(.1);
  expect([arc.drawn, g.cam.aims, input.rangedMode, fighter.reloading, lens()]).toEqual([false, false, false, 0, null]);
  act('mousedown', { button: 2 }); expect(input.consume('heavy')).toBe(true);
  act('mouseup', { button: 2 }); key('KeyF'); run(.3); key('KeyV'); run(.3); key('KeyC'); run(.25);
  expect([fighter.aiming, r.of('fire').length]).toEqual([true, 2]);
});

it('returns the previous view without releasing a shot after focus loss, a conversation or a ride', async () => {
  const { r, g, input, arc, key, act, run } = await play();
  for (const cause of ['blur', 'resize', 'talk', 'car', 'film', 'leave'] as const) {
    key('KeyF'); run(.3); expect(arc.drawn, cause).toBe(true);
    act('mousedown', { button: 0 }); run(.8); expect(arc.tension).toBe(1);
    if (cause === 'blur') act('blur', {});
    if (cause === 'resize') input.letGo();
    if (cause === 'talk') run(.2, 'none');
    if (cause === 'car') g.rides.carrying = { onTop: false };
    if (cause === 'leave') g.hero.swordFree = false;
    if (cause === 'film') {
      const scene = { eye: r.hero.pos, look: r.look, fov: 38 };
      expect(bowLens(arc, r.hero.pos, g.cam, scene)).toBe(scene);
    }
    run(.2); act('mouseup', { button: 0 });
    expect([r.of('fire').length, input.rangedMode, g.cam.aims, arc.tension]).toEqual([0, false, false, 0]);
    g.hero.swordFree = true; g.rides.carrying = null; run(.1);
  }
});

it('shows the live binding without exposing the unused weapon cycle', () => {
  const keys = keysPage(true).rows().filter((r): r is Key => 'key' in r);
  expect(keys.find(k => k.get() === 'F')?.key).toMatch(/stow Arc/);
  expect(keys.find(k => k.get() === 'R')?.key).toMatch(/Reload/);
  expect(keys.find(k => k.get() === '5')).toBeUndefined();
});

for (const left of [true, false]) it('keeps a separate 44px draw, fire, hold-to-reload and technique on both axes, left=' + left, async () => {
  const { input, arc, kit, fighter, run } = await play();
  const t = new Thumbs(input, thumbLayout(402, 874, { left: 0, right: 0, top: 40, bottom: 20 }, left));
  const press = (name: 'draw' | 'fire' | 'aim', s = .01) => {
    const { x, y } = t.layout.buttons[name];
    t.down(1, x, y); run(s); t.up(1); run(.28);
  };
  for (const [w, h] of [[320, 568], [568, 320], [402, 874], [874, 402]]) {
    t.resize(thumbLayout(w, h, { left: 0, right: 0, top: 0, bottom: 12 }, left));
    const b = t.layout.buttons;
    t.show(kit.now().shown);
    expect(t.shown).toContain('draw');
    expect(t.shown).toContain('holster');
    expect(t.shown.length).toBeLessThanOrEqual(MOST);
    expect(b.draw.r * 2).toBeGreaterThanOrEqual(44);
    for (const a of t.shown) if (a !== 'draw') expect(Math.hypot(b.draw.x - b[a].x, b.draw.y - b[a].y)).toBeGreaterThan(b.draw.r + b[a].r);
    press('draw'); expect(arc.drawn).toBe(true);
    t.show(kit.now().shown);
    expect(kit.now().names?.draw).toBe('Blade');
    press('fire'); expect(fighter.ammo).toBe(MAGAZINE - 1);
    press('aim', .7); expect(fighter.reloading).toBeGreaterThan(0); run(1.4);
    expect(fighter.ammo).toBe(MAGAZINE);
    press('draw'); expect(arc.drawn).toBe(false);
  }
});
