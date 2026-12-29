import { expect, test } from 'vitest';
import type { Zone } from '../../src/zone/open';
import { atHand, Instrument, type Tool } from '../../src/zone/neighbourhood/hands';
import { take, settle, turn, type Work } from '../../src/zone/neighbourhood/work';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

function handTool(kind: Tool['kind']) {
  const tool = new Instrument('wash', { kind, stops: ['tin', 'reed', 'moth', 'spool'], aim: 2, do: 'Raise the pawl' });
  const visit = new SaveShelf().visit(), move = { x: 0, y: 0 }, sounds: string[] = [];
  let held = true, pressed = true;
  const zone = { visit, game: { sound: (id: string) => sounds.push(id) }, near: () => true,
    input: { move, consume: () => { const was = pressed; pressed = false; return was; }, isHeld: () => held, letGo: () => { held = false; } },
  } as unknown as Zone;
  const play = tool.use(zone, { x: 1, y: 2, z: 3 });
  const advance = (time: number) => {
    for (let f = 0; f < Math.ceil(time * 60); f++) if (play.tick(1 / 60) !== 'on') return true;
    return false;
  };
  return { visit, move, tool, play, sounds, advance, release() { held = false; }, press() { held = pressed = true; } };
}

test('one tilt advances one notch, continuous pressure waits at the catch and the original press cannot confirm it', () => {
  const h = handTool('dial');
  h.move.x = 1;
  expect(h.advance(.3)).toBe(false);
  expect(atHand(h.visit, 'wash')?.tick).toBe(1);
  expect(h.advance(4)).toBe(false);
  expect(h.tool.tick).toBe(2);
  expect(h.play.prompt?.text).toContain('moth');
  expect(h.tool.done).toBe(false);
  h.release(); h.advance(.1); h.press();
  expect(h.advance(.1)).toBe(true);
  expect(h.tool.done).toBe(true);
  h.play.stop();
  expect(atHand(h.visit, 'wash')).toBeUndefined();
});

test.each(['dial', 'bell'] as const)('a phone keeps its stick and can leave a %s before confirming', kind => {
  const h = handTool(kind);
  expect(h.play.lens).toBeUndefined();
  h.release();
  expect(h.advance(.25)).toBe(false);
  expect(h.play.prompt?.text).toContain('back to leave');
  h.move.y = -1;
  expect(h.advance(.1)).toBe(true);
  h.play.stop();
  expect(h.tool.done).toBe(false);
  expect(atHand(h.visit, 'wash')).toBeUndefined();
});

test('a wrong setting makes a sound but does not end the task, pulling away leaves the order where it was', () => {
  const h = handTool('dial'); h.release(); h.advance(.5); h.press();
  expect(h.advance(.1)).toBe(false);
  expect(h.sounds).toContain('hit_metal');
  h.move.y = -1;
  expect(h.advance(.1)).toBe(true);
  expect(h.tool.done).toBe(false);
  h.play.stop();
  expect(atHand(h.visit, 'wash')).toBeUndefined();
});

test('a player can hold a bell through its passage and need never catch a single frame', () => {
  const h = handTool('bell');
  h.release(); h.advance(.5); h.press();
  expect(h.advance(.2)).toBe(false);
  expect(h.advance(2)).toBe(true);
  expect(h.tool.done).toBe(true);
  h.play.stop();
});

test('a different load, answer and destination on a second shift, with the first receipt kept until acceptance', () => {
  const life = streetLife(new SaveShelf().visit());
  const job: Work = { id: 'job/test/deliver', kind: 'job', name: 'Last basket', first: 'parcel', again: 50, turns: {
    parcel: { at: 'post', word: 'Sort', hint: 'Tea', acts: [{ label: 'Tea', load: 'chest', next: 'go' }],
      later: [{ hint: 'Peaches', acts: [{ label: 'Peaches', load: 'basket', next: 'go' }] }] },
    go: { at: 'mill', word: 'Leave', hint: 'Mill', acts: [{ label: 'Mill', choice: 'mill', reply: 'Ground.' }],
      later: [{ at: 'garden', hint: 'Garden', acts: [{ label: 'Garden', choice: 'fruit', reply: 'Delivered.' }] }] },
  } };
  const now = () => turn(life, job, 1e8)!;
  for (const fruit of [false, true, false]) {
    const t = now();
    if (fruit) expect(life.read(job.id)?.choice).toBe('mill');
    expect(t.hint).toBe(fruit ? 'Peaches' : 'Tea');
    expect(take(life, job, t, 0, 1e8)?.reply).toBe(fruit ? 'Garden' : 'Mill');
    expect(life.read(job.id)?.load).toBe(fruit ? 'basket' : 'chest');
    expect(life.read(job.id)?.where).toBe(fruit ? 'garden' : 'mill');
    expect(take(life, job, now(), 0, 1e8)?.changed).toBe(true);
    expect(life.read(job.id)?.choice).toBe(fruit ? 'fruit' : 'mill');
    expect(settle(life, job, () => {})).toBe(true);
    expect(settle(life, job, () => {})).toBe(false);
  }
});
