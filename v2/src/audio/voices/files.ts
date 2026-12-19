// The clips and tracks that ship with the game, each its own file, fetched when a scene nears it. Also the lengths
// of all takes, which a scene's clock needs before anything is loaded.
import type { MouthTrack } from '../../scene/mouth';
import lengths from './lengths.json';
import { LINES, type LineId } from './lines';
import type { VoiceSource } from './shelf';

const clips = import.meta.glob<string>('./clips/*.m4a', { query: '?url', import: 'default', eager: true });
const tracks = import.meta.glob<MouthTrack>('./tracks/*.json', { import: 'default' });

export const files: VoiceSource = {
  async clip(key, stop) {
    const url = clips[`./clips/${key}.m4a`];
    if (!url) throw new Error('no clip in this build');
    const r = await fetch(url, { signal: stop });
    if (!r.ok) throw new Error(`${r.status}`);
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

export const takesOf = (id: LineId): number => LINES[id].takes.length;
/** seconds */
export const lengthOf = (id: LineId, take: number): number => (lengths as Record<string, number>)[`${id}.${take}`] ?? 0;

let unpacker: OfflineAudioContext | null = null;
/** no need for the player's leave: a clip can be ready before the first touch */
export const unpack = (b: ArrayBuffer): Promise<AudioBuffer> => (unpacker ??= new OfflineAudioContext(1, 1, 44100)).decodeAudioData(b);
