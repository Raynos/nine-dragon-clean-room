// Only for tools/look/bake-towers.mjs and its test: builds the gorge's houses with the tower kit and packs them for the graphics chip. No page loads this.
import { pack, type Packed } from '../look/towers/mesh';
import type { Spot } from '../look/towers/clothe';
import { outline, realCity, signLamps, wayPast } from './cable-gorge';
import { fronts } from './gorge-fronts';

/** the smallest of what the plan paints there stay out, or it is more than a laptop draws */
const LEAVE = 32150;
/** so many blocks at most stand in one group, and a group that is out of view isn't drawn */
const GROUP = 3500;
/** each place's half sizes and turns are in the bytes; signs, glows and the places for balconies are few and stay readable */
export function bake() {
  const s0: Spot[] = [], s1: Spot[] = [], round = outline('gorge', true, s0), real = realCity(fronts(LEAVE), s1), all: Packed[] = [], short = (_: string, v: unknown): unknown => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v;
  const side = (o: { blocks: Parameters<typeof pack>[0]; signs: typeof round.signs; glows?: typeof real.glows }, spots: Spot[], isReal: boolean) => { const packs = pack(o.blocks, wayPast(isReal), signLamps(o.signs), GROUP); all.push(...packs); return { packs: packs.map(({ n, span, wide, round: r, ball }) => ({ n, span, wide, round: r, ball })), ...JSON.parse(JSON.stringify({ signs: o.signs, glows: o.glows ?? [], spots }, short)) as { signs: unknown[]; glows: unknown[]; spots: unknown[] } }; };
  const list = { round: side(round, s0, false), real: side(real, s1, true) }, bytes = new Uint8Array(all.reduce((n, p) => n + p.bytes.byteLength, 0)); let at = 0; for (const p of all) { bytes.set(new Uint8Array(p.bytes), at); at += p.bytes.byteLength; }
  return { bytes, list, blocks: { round: round.blocks, real: real.blocks } };
}
