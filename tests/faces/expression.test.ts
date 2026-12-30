import { readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import { atOnce } from '../../src/core/breath';
import { geometry, geometryAhead, type Head, type HeadFile } from '../../src/faces/file';
import { arrays, expression, unfold, type Expression } from '../../src/faces/expression';
import { listMoves } from '../../src/faces/list';
import { preparedSkin } from '../../src/faces/preparation';
import { Tailoring, tailoring } from '../../src/town/tailoring';

function head(): Head {
  const read = (name: string) => readFileSync(new URL('../../src/faces/heads/ho/' + name, import.meta.url));
  const file = JSON.parse(read('head.json').toString()) as HeadFile;
  const bin = (name: string) => new Uint8Array(read(name + '.bin')).buffer;
  return {file, data: {play: bin('play'), close: bin('close'), hair: bin('hair')}, diction: true} as unknown as Head;
}

test('the hair follows the separate close file and transfers only the finished arrays', () => {
  const person = head(), job = expression(person, 'hair', false, false);
  expect(Object.keys(job.head.data).sort()).toEqual(['close', 'hair']);
  const skin = atOnce(unfold(structuredClone(job))), send = arrays(skin);
  const got = structuredClone(skin, {transfer: send});
  expect(send.every(b => b.byteLength === 0)).toBe(true);
  expect(person.data.close.byteLength).toBeGreaterThan(0);
  expect(person.data.hair.byteLength).toBeGreaterThan(0);
  expect(got.by.length).toBe(person.file.moves.length + 6);
  expect(got.place.length).toBe(person.file.parts.hair.points * 3);
  expect(got.tilt).toBeUndefined();
});

test('a body worker handles overlapping heads and returns exact half floats', async () => {
  const done: ((fail?: boolean) => void)[] = [];
  let stopped = 0;
  class StandIn {
    onmessage?: (e: unknown) => void;
    postMessage({id, job}: {id: number; job: Expression}) {
      done.push(fail => {
        if (fail) return this.onmessage?.({data: {id}});
        const skin = preparedSkin(structuredClone(job));
        this.onmessage?.({data: {id, skin: structuredClone(skin,{transfer:arrays(skin)})}});
      });
    }
    terminate() { stopped++; }
  }
  try {
    vi.useFakeTimers();
    vi.stubGlobal('Worker', StandIn);
    const tailor = new Tailoring(), person = head();
    const keys = ['close','play','hair play'];
    const requests = keys.map(key => tailor.skin(expression(person,key,true,true)));
    expect(done.length).toBe(3);
    // One missing answer should not strand the other faces.
    done[1](true);
    done[0]();
    vi.advanceTimersByTime(16000);
    expect(stopped).toBe(1);
    done[2]();
    const [first,failed,late] = await Promise.all(requests);
    expect(failed).toBeUndefined();
    expect(late).toBeUndefined();
    const now = geometry(person,'close',true,true);
    const expected = atOnce(listMoves(now));
    expect(first?.listed?.count).toEqual(expected.count);
    expect(Buffer.compare(Buffer.from(first!.listed!.data.buffer), Buffer.from(expected.data.buffer))).toBe(0);
    now.dispose();
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

test('the same wearer arriving through two paths asks for a single expression and keeps the local fallback', async () => {
  try {
    const person = head(), worker = tailoring();
    const skin = vi.spyOn(worker,'skin').mockImplementation(async job => preparedSkin(job));
    vi.stubGlobal('Worker', class {});
    vi.stubGlobal('document',{documentElement: {dataset: {shown: 'yes'}}});
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => queueMicrotask(() => f(performance.now())));
    await Promise.all([geometryAhead(person,'play',true,true),geometryAhead(person,'play',true,true)]);
    expect(skin).toHaveBeenCalledOnce();
    const first = geometry(person,'play',true,true);
    expect(first.userData.listed.count).toBe(person.file.moves.length + 6);
    skin.mockImplementationOnce(() => { throw new Error('worker unavailable'); });
    await geometryAhead(person,'play',true,true);
    const fallback = geometry(person,'play',true,true);
    expect(fallback).not.toBe(first);
    expect(Buffer.compare(Buffer.from(first.userData.listed.data.buffer),Buffer.from(fallback.userData.listed.data.buffer))).toBe(0);
    first.dispose();
    fallback.dispose();
  } finally {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  }
});
