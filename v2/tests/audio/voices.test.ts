import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AudioEngine } from '../../src/audio/engine';
import { linesAhead, linesIn } from '../../src/audio/voices/ahead';
import { files, lengthOf, recorded, wordsOf } from '../../src/audio/voices/files';
import { guessLength, line, LINES, spoken, SPEAKERS, subtitleOf, type LineId } from '../../src/audio/voices/lines';
import { Shelf } from '../../src/audio/voices/shelf';
import stamps from '../../src/audio/voices/stamps.json';
import { Teller } from '../../src/audio/voices/teller';

const ids = Object.keys(LINES) as LineId[];

describe('fetching the takes', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

  it('recovers a lost mouth request without changing its words or keyframes', async () => {
    const track = { length: 1, keys: [[0, 22, 0, 0, 0, 0, 0, 0, 0]], words: [.2] };
    const fetch = vi.fn<typeof globalThis.fetch>().mockRejectedValueOnce(new TypeError('network error')).mockResolvedValueOnce(Response.json(track));
    vi.stubGlobal('fetch', fetch);
    expect(await files.track('you.whole-day.1')).toEqual(track);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[0][0]).toMatch(/mouths\/[^/]+\/you\.whole-day\.1\.json$/);
    expect(fetch.mock.calls.map(([, init]) => init?.cache)).toEqual(['default', 'reload']);
  });

  it('cancels a mouth request without retrying after the line is dropped', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>((_, init) => new Promise((_, reject) => {
      const signal = init?.signal;
      signal?.addEventListener('abort', () => reject(signal.reason), { once: true });
    }));
    vi.stubGlobal('fetch', fetch);
    const stop = new AbortController(), result = files.track('you.whole-day.1', stop.signal);
    stop.abort(new Error('line dropped'));
    await expect(result).rejects.toThrow('line dropped');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('asks again after a 503 on a spoken line and retains its exact take', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValueOnce(new Response(null, { status:503 }))
      .mockResolvedValueOnce(new Response(new Uint8Array([7, 5, 6])));
    vi.stubGlobal('fetch', fetch);
    expect(new Uint8Array(await files.clip('shan.secret.1',new AbortController().signal))).toEqual(new Uint8Array([7, 5, 6]));
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[1][0]).toBe(fetch.mock.calls[0][0]);
    expect(fetch.mock.calls[1][1]?.cache).toBe('reload');
  });

  it('retires a stalled transfer and retries the voice file', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn<typeof globalThis.fetch>().mockImplementationOnce((_, init) => new Promise((_, reject) => {
      const signal = init?.signal;
      signal?.addEventListener('abort', () => reject(signal.reason), { once: true });
    })).mockResolvedValueOnce(new Response(new Uint8Array([1, 2, 3])));
    vi.stubGlobal('fetch', fetch);
    const result = files.clip('you.whole-day.1', new AbortController().signal);
    await vi.advanceTimersByTimeAsync(4000);
    expect(new Uint8Array(await result)).toEqual(new Uint8Array([1, 2, 3]));
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

describe('the lines', () => {
  it('every one has a speaker, two takes, and both are recorded, timed and stamped', () => {
    for (const id of ids) {
      const l = line(id);
      expect(SPEAKERS[l.who], id).toBeDefined();
      expect(l.takes.length, id).toBe(2);
      if (!recorded(id)) { expect(guessLength(l), id).toBeGreaterThan(1); continue; }
      for (const take of [1, 2]) {
        const secs = lengthOf(id, take), words = l.lang === 'en' ? spoken(l.text).match(/[A-Za-z][A-Za-z']*/g)!.length : wordsOf(`${id}.${take}`).length;
        expect(secs, `${id}.${take}`).toBeGreaterThan(0.5);
        expect(secs, `${id}.${take}`).toBeLessThan(16);
        expect(wordsOf(`${id}.${take}`), `${id}.${take}`).toHaveLength(words);
        expect(stamps, `${id}.${take}`).toHaveProperty([`${id}.${take}`]);
      }
    }
  });
  it('lines may wait for their recording, and this says how many do', () => {
    const silent = ids.filter((id) => !recorded(id));
    // (not console: vitest keeps that back when all is well)
    process.stderr.write(`${silent.length ? `${silent.length} of ${ids.length} lines have no recording yet: ${silent.slice(0, 6).join(' ')}${silent.length > 6 ? ' ...' : ''}` : `all ${ids.length} lines are recorded`}\n`);
    expect(ids.length - silent.length).toBeGreaterThan(100);
  });
  it('the failing announcement is the old one, and stops inside its last word', () => {
    expect(line('ma.please').takes).toEqual(line('ma.walk').takes);
    expect(subtitleOf(line('ma.please'))).toMatch(/w\.\.\.$/);
    for (const take of [1, 2]) {
      const last = wordsOf(`ma.walk.${take}`).at(-1)!, cut = lengthOf('ma.please', take);
      expect(cut).toBeGreaterThan(last + 0.05);
      expect(cut).toBeLessThan(last + 0.2);
      expect(lengthOf('ma.walk', take)).toBeGreaterThan(cut + 0.1);
    }
  });
});

describe('what to have at hand', () => {
  const quests = [
    { id: 'one', steps: [{ text: 'Walk in', goal: { do: 'scene', say: ['ma.morning', 'ma.walk'] } }, { text: 'Ask', goal: { do: 'talk', say: ['seven.weather', { choose: [{ say: 'courier.level', then: ['seven.level'] }, { say: 'courier.maker' }] }] }, end: ['ling.train'], start: ['ling.hook'] }] },
    { id: 'two', after: ['one'], steps: [{ goal: { say: ['pang.mind'] } }, {}, {}, { goal: { say: ['pang.three'] } }] },
    { id: 'three', after: ['two'], steps: [{ goal: { say: ['yee.row'] } }] },
  ];
  it('finds lines wherever quest data names them, both answers of a choice too', () => { expect(linesIn(quests[0].steps[1].goal)).toEqual(['seven.weather', 'courier.level', 'seven.level', 'courier.maker']); });
  it('this step first, in the order it is lived, then the quest, then the start of the next', () => {
    expect(linesAhead(quests, [{ id: 'one', step: 1 }])).toEqual(['ling.hook', 'seven.weather', 'courier.level', 'seven.level', 'courier.maker', 'ling.train', 'pang.mind']);
    expect(linesAhead(quests, [{ id: 'two', step: 3 }], ['one'])).toEqual(['pang.three', 'yee.row']);
  });
});

describe('the teller', () => {
  const shelf = () => new Shelf({ clip: async () => new ArrayBuffer(4), track: async () => { throw new Error('none'); } }, async () => ({ duration: 2, sampleRate: 8000, getChannelData: () => new Float32Array(16000) }) as unknown as AudioBuffer);
  it('says a line for as long as it takes, in the voice and through what it should, and the other take next time', async () => {
    const t = new Teller(shelf()), secs = t.say('ma.walk', { x: 1, y: 2, z: 3 });
    await new Promise((r) => setTimeout(r));
    expect(t.speaking()[0]).toMatchObject({ through: 'speaker', main: true, at: { x: 1, y: 2, z: 3 }, buf: { duration: 2 } } satisfies Partial<Record<keyof Parameters<AudioEngine['speech']>[0][number], unknown>>);
    const first = t.now!.key;
    t.tick(secs - 0.01); expect(t.now).not.toBeNull();
    t.tick(0.02); expect([t.now, t.speaking()]).toEqual([null, []]);
    t.say('ma.walk');
    expect(t.now!.key).not.toBe(first);
    t.hush(); expect(t.speaking()).toEqual([]);
  });
  it('with no clip at all the line still takes its time, and the jaw still goes', async () => {
    const t = new Teller(new Shelf({ clip: async () => { throw new Error('404'); }, track: async () => { throw new Error('404'); } }, async () => null as never));
    expect(t.say('courier.go')).toBeGreaterThan(0.5);
    await new Promise((r) => setTimeout(r));
    expect(t.speaking()[0].buf).toBeNull();
    expect(t.mouth({})).toBeGreaterThan(0);
  });
});
