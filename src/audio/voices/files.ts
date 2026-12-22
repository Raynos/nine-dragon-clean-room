/// <reference path="./mouth-file.d.ts" />
// Where the voices are: each take its own file, fetched when the game nears it. A few demo clips are in the repo; all the
// others are beside the page under voices/ (tools/voice/ship.ts puts them there) or wherever VITE_VOICES says. Also the
// lengths of all takes and when their words start, which a scene's clock needs before anything is loaded.
import type { MouthTrack } from '../../scene/mouth';
import mouths from 'virtual:voice-mouths';
import lengths from './lengths.json';
import stamps from './stamps.json';
import { setScript } from '../../scene/script';
import { line, LINES, SPEAKERS, type LineId } from './lines';
import type { TakeKey, VoiceSource } from './shelf';

const clips = import.meta.glob<string>('./clips/*.m4a', { query: '?url', import: 'default', eager: true });
const timed = lengths as Record<string, readonly number[]>;
const ASSET_DEADLINE = 4000;

/** A failed transfer gets one fresh HTTP request. A scene that moved on can stop either attempt. */
async function media<T>(url: string, body: (r: Response) => Promise<T>, stop?: AbortSignal): Promise<T> {
  for (let again = false; ; again = true) {
    if (stop?.aborted) throw stop.reason;
    const request = new AbortController();
    const cancel = () => request.abort(stop?.reason);
    const deadline = setTimeout(() => request.abort(new Error('voice request timed out')), ASSET_DEADLINE);
    stop?.addEventListener('abort', cancel, { once: true });
    try {
      const r = await fetch(url, { signal: request.signal, cache: again ? 'reload' : 'default' });
      if (!r.ok) throw new Error(`${r.status}`);
      if (/html/i.test(r.headers.get('content-type') ?? '')) throw new Error('voice asset missing');
      return await body(r);
    } catch (error) {
      if (again || stop?.aborted) throw error;
    } finally {
      clearTimeout(deadline);
      stop?.removeEventListener('abort', cancel);
    }
  }
}

export const files: VoiceSource = {
  async clip(key, stop) {
    const stamp = (stamps as Record<string, string>)[key], url = clips[`./clips/${key}.m4a`] ?? (stamp && `${import.meta.env.VITE_VOICES ?? `${import.meta.env.BASE_URL}voices/`}${key}.${stamp}.m4a`);
    if (!url) throw new Error('no recording');
    return media(url, r => r.arrayBuffer(), stop);
  },
  async track(key, stop) {
    if (!Object.hasOwn(timed, key)) throw new Error('no track in this build');
    return media(`${import.meta.env.BASE_URL}${mouths}${key}.json`, async r => {
      const track = await r.json() as MouthTrack;
      if (!Number.isFinite(track?.length) || !Array.isArray(track.keys) || !Array.isArray(track.words)) throw new Error('invalid mouth track');
      return track;
    }, stop);
  },
};
/** the mouth track of a take: `await mouthTrack('yeung.up-there', 1)`. Takes count from 1. */
export const mouthTrack = (id: LineId, take: number): Promise<MouthTrack> => files.track(`${id}.${take}`);

/** has anybody said it yet? A line may be in the game before its recording: silent, and written for as long as it would take */
export const recorded = (id: LineId): boolean => `${id}.1` in stamps;
export const takesOf = (id: LineId): number => LINES[id].takes.length;
/** a line that breaks off does so this far (s) into its last word */
const BREAK = 0.11;
/** seconds; 0 when it has no recording */
export const lengthOf = (id: LineId, take: number): number => { const t = timed[`${id}.${take}`]; return !t ? 0 : line(id).breaks && t.length > 1 ? t.at(-1)! + BREAK : t[0]; };
/** when each of its words starts (s) */
export const wordsOf = (key: TakeKey): readonly number[] => timed[key]?.slice(1) ?? [];

// the scene player reads this script, wherever these recordings are used
setScript({
  has: (id) => Object.hasOwn(LINES, id), line: (id) => line(id as LineId), name: (who) => SPEAKERS[who as keyof typeof SPEAKERS]?.name ?? who,
  takesOf: (id) => takesOf(id as LineId), lengthOf: (id, take) => lengthOf(id as LineId, take), wordsOf: (key) => wordsOf(key as TakeKey),
});

let unpacker: OfflineAudioContext | null = null;
/** no need for the player's leave: a clip can be ready before the first touch */
export const unpack = (b: ArrayBuffer): Promise<AudioBuffer> => (unpacker ??= new OfflineAudioContext(1, 1, 44100)).decodeAudioData(b);
