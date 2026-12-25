// Every sound file there is, found by folder: src/sound/files/{loops,effects,auditions}. Nothing is listed by hand.
import { clip, Loops, type Loop } from './loops';

const LOOPS = import.meta.glob<Loop>('./files/loops/*.json', { eager: true, import: 'default' });
const URLS = import.meta.glob<string>('./files/**/*.m4a', { eager: true, query: '?url', import: 'default' });

export const loopNames = (): string[] => Object.keys(LOOPS).map((p) => p.split('/').at(-1)!.slice(0, -5)).sort();
/** a loop's layers, fetched and decoded */
export async function loopClips(ctx: BaseAudioContext, name: string): Promise<{ loop: Loop; clips: ReadonlyMap<string, AudioBuffer> }> {
  const loop = LOOPS[`./files/loops/${name}.json`];
  if (!loop) throw new Error(`there is no loop called ${name}`);
  return { loop, clips: new Map(await Promise.all(loop.layers.map(async (l) => [l, await clip(ctx, URLS[`./files/loops/${name}.${l}.m4a`], true)] as const))) };
}
export async function openLoop(ctx: AudioContext, name: string, out: AudioNode): Promise<Loops> {
  const { loop, clips } = await loopClips(ctx, name);
  return new Loops(ctx, loop, clips, out);
}

/** the takes of a sound, best first */
export function takes(folder: 'effects' | 'auditions', name: string): string[] {
  const all: string[] = [];
  for (let i = 1; ; i++) { const url = URLS[`./files/${folder}/${name}.${i}.m4a`]; if (!url) return all; all.push(url); }
}
