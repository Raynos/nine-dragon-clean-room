// Where the voices are: each take its own file, fetched when the game nears it. A few demo clips are in the repo; all the
// others are beside the page under voices/ (tools/voice/ship.ts puts them there) or wherever VITE_VOICES says. Also the
// lengths of all takes and when their words start, which a scene's clock needs before anything is loaded.
import type { MouthTrack } from '../../scene/mouth';
import lengths from './lengths.json';
import stamps from './stamps.json';
import { line, LINES, type LineId } from './lines';
import type { TakeKey, VoiceSource } from './shelf';

const clips = import.meta.glob<string>('./clips/*.m4a', { query: '?url', import: 'default', eager: true });
const tracks = import.meta.glob<MouthTrack>('./tracks/*.json', { import: 'default' });

export const files: VoiceSource = {
  async clip(key, stop) {
    const stamp = (stamps as Record<string, string>)[key], url = clips[`./clips/${key}.m4a`] ?? (stamp && `${import.meta.env.VITE_VOICES ?? `${import.meta.env.BASE_URL}voices/`}${key}.${stamp}.m4a`);
    if (!url) throw new Error('no recording');
    const r = await fetch(url, { signal: stop });
    if (!r.ok) throw new Error(`${r.status}`);
    // (a server that answers every path with its page)
    if (/html/.test(r.headers.get('content-type') ?? '')) throw new Error('not there');
    return r.arrayBuffer();
  },
  async track(key) {
    const get = tracks[`./tracks/${key}.json`];
    if (!get) throw new Error('no track in this build');
    return get();
  },
};
/** the mouth track of a take: `await mouthTrack('yeung.up-there', 1)`. Takes count from 1. */
export const mouthTrack = (id: LineId, take: number): Promise<MouthTrack> => files.track(`${id}.${take}`);

/** has anybody said it yet? A line may be in the game before its recording: silent, and written for as long as it would take */
export const recorded = (id: LineId): boolean => `${id}.1` in stamps;
export const takesOf = (id: LineId): number => LINES[id].takes.length;
const timed = lengths as Record<string, readonly number[]>;
/** a line that breaks off does so this far (s) into its last word */
const BREAK = 0.11;
/** seconds; 0 when it has no recording */
export const lengthOf = (id: LineId, take: number): number => { const t = timed[`${id}.${take}`]; return !t ? 0 : line(id).breaks && t.length > 1 ? t.at(-1)! + BREAK : t[0]; };
/** when each of its words starts (s) */
export const wordsOf = (key: TakeKey): readonly number[] => timed[key]?.slice(1) ?? [];

let unpacker: OfflineAudioContext | null = null;
/** no need for the player's leave: a clip can be ready before the first touch */
export const unpack = (b: ArrayBuffer): Promise<AudioBuffer> => (unpacker ??= new OfflineAudioContext(1, 1, 44100)).decodeAudioData(b);
