import { describe, expect, it } from 'vitest';
import m6 from '../../story/lines/m6.json';
import { NOTHING } from '../../src/talk/talk';
import { AFTER, BACK, CALM, LEFT, Moving, readFor, type Around } from '../../src/talk/moving';
import type { LinesData, OutsideStep, Scene } from '../../src/talk/lines';

const line = (id: string, more = {}): OutsideStep => ({ id, who: 'zhen', how: 'moving', text: `This is what she says, ${id}.`, ...more });
/** a walk whose clock moves by hand. `heard`: every line that began, and * after one that was cut */
function walk(lines: readonly OutsideStep[], known = NOTHING, before: readonly string[] = []) {
  const heard: string[] = [], a = { fight: false, busy: false, m: 1 };
  const around: Around = { get fight() { return a.fight; }, get busy() { return a.busy; }, far: () => a.m };
  const m = new Moving('m1', { id: 'way', from: '', lines } as Scene, known, { line: (c) => heard.push(c.said.voice.split('.')[1]), hush: (cut) => { if (cut) heard.push(`${heard.pop()}*`); } }, before);
  const wait = (s: number): void => { for (let t = 0; t < s; t += 1 / 60) m.tick(1 / 60, around); };
  return { m, a, heard, wait };
}

describe('a talk on the move', () => {
  it('goes on by itself, one line after the other', () => {
    const w = walk([line('one'), line('two')]);
    w.wait(1);
    expect(w.heard).toEqual(['one']);
    w.wait(12);
    expect(w.heard).toEqual(['one', 'two']);
    expect(w.m.quiet).toBe(true);
  });
  it('is stopped by a fight on the word, and goes on after it with the line that was cut', () => {
    const w = walk([line('one'), line('two'), line('three')]);
    w.wait(readFor('This is what she says, one.') + 1);
    expect(w.heard).toEqual(['one', 'two']);
    w.a.fight = true; w.wait(1 / 60);
    expect(w.m.caption).toBeNull();
    w.wait(30);
    expect(w.heard).toEqual(['one', 'two*']);
    expect(w.m.waits).toBe('fight');
    w.a.fight = false; w.wait(CALM - 0.2);
    expect(w.heard).toEqual(['one', 'two*']);
    w.wait(0.4);
    expect(w.heard).toEqual(['one', 'two*', 'two']);
    w.wait(20);
    expect(w.heard).toEqual(['one', 'two*', 'two', 'three']);
  });
  it('does not begin between two fights that follow close on each other', () => {
    const w = walk([line('one')]);
    w.a.fight = true; w.wait(1);
    for (let i = 0; i < 5; i++) { w.a.fight = false; w.wait(CALM - 0.3); w.a.fight = true; w.wait(1); }
    expect(w.heard).toEqual([]);
    w.a.fight = false; w.wait(CALM + 0.1);
    expect(w.heard).toEqual(['one']);
  });
  it('does not say again what he had nearly all of', () => {
    const w = walk([line('one'), line('two')]);
    w.wait(readFor('This is what she says, one.') * 0.9);
    w.a.fight = true; w.wait(5); w.a.fight = false; w.wait(20);
    expect(w.heard).toEqual(['one*', 'two']);
  });
  it('says in the fight what belongs to the fight, and then goes back to the talk', () => {
    const w = walk([line('one'), line('two'), line('hip', { cue: 'fighting' })]);
    w.wait(1); w.a.fight = true; w.wait(1); w.m.cue('fighting'); w.wait(0.1);
    expect(w.heard).toEqual(['one*', 'hip']);
    w.wait(10); w.a.fight = false; w.wait(20);
    expect(w.heard).toEqual(['one*', 'hip', 'one', 'two']);
  });
  it('lets a shout go first', () => {
    const w = walk([line('one'), line('look-out', { how: 'shout', cue: 'falls' })]);
    w.wait(1); w.m.cue('falls'); w.wait(0.1);
    expect(w.heard).toEqual(['one*', 'look-out']);
    w.wait(20);
    expect(w.heard).toEqual(['one*', 'look-out', 'one']);
  });
  it('gives way to a talk box, and waits for him when he walks off', () => {
    const w = walk([line('one'), line('two')]);
    w.wait(1); w.a.busy = true; w.wait(5);
    expect(w.heard).toEqual(['one*']);
    w.a.busy = false; w.wait(AFTER + 0.1);
    expect(w.heard).toEqual(['one*', 'one']);
    w.a.m = LEFT + 1; w.wait(5);
    expect([w.heard.at(-1), w.m.waits]).toEqual(['one*', 'far']);
    w.a.m = (LEFT + BACK) / 2; w.wait(5);
    expect(w.heard.at(-1)).toBe('one*');
    w.a.m = BACK - 1; w.wait(20);
    expect(w.heard).toEqual(['one*', 'one*', 'one', 'two']);
  });
  it('waits for the voice when it takes longer than reading', () => {
    const w = walk([line('one'), line('two')]);
    w.wait(0.1); w.m.lasts(9); w.wait(8);
    expect(w.heard).toEqual(['one']);
    w.wait(2);
    expect(w.heard).toEqual(['one', 'two']);
  });
  it('says nothing twice, not even when the place is built again', () => {
    const lines = [line('one'), line('two', { cue: 'door' })], w = walk(lines);
    w.wait(8); w.m.cue('door'); w.m.cue('door'); w.wait(20); w.m.cue('door'); w.wait(20);
    expect(w.heard).toEqual(['one', 'two']);
    const again = walk(lines, NOTHING, w.m.said);
    again.m.cue('door'); again.wait(20);
    expect(again.heard).toEqual([]);
  });
  it('knows what he chose: the stair in the falling block', () => {
    const fall = (m6 as LinesData).scenes.find((s) => s.id === 'fall')!;
    for (const [chose, id] of [['clear', 'four'], ['blocked', 'sixteen']]) {
      const w = walk(fall.lines, { ...NOTHING, chose: (_q, c) => (c === 'stair' ? chose : null) });
      w.wait(40); w.m.cue('open-room'); w.wait(20);
      expect(w.heard.filter((h) => h === 'four' || h === 'sixteen')).toEqual([id]);
    }
  });
});
