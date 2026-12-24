// Tao's blood is written into the shaders of his own body, and until those are made anew he is not drawn. In the middle of the talk with Zhen he was gone for a moment, but for his
// head and hat (23 December 2026). So it is done once, as the city opens, and whoever asks for it later changes nothing any more.
import { Texture, type Mesh, type Object3D } from 'three/webgpu';
import { expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { bleeds } from '../../src/kit/bled';
import { story } from '../../src/one/stories/city/one-hand';
import type { Tools } from '../../src/zone/stories/story';

const body = () => create(HIM.params, HIM.seed, 'heroPhone', { face: new Texture() });
const versions = (o: Object3D): number[] => { const all: number[] = []; o.traverse((q) => { const { material: m } = q as Mesh; if ((q as Mesh).isMesh && m) for (const one of [m].flat()) all.push(one.version); }); return all; };
it('is written once, and asked for again it changes no material', () => {
  const him = body(), was = versions(him.group), blood = bleeds(him), now = versions(him.group); expect(now).not.toEqual(was); expect(blood.value).toBe(0);
  expect(bleeds(him)).toBe(blood); expect(versions(him.group)).toEqual(now);
});
it('is there before anything else of the first mission, and not for whoever has it behind him', () => {
  // (only its first line is asked: what comes after it wants a whole city. And his own body is asked, not the shaders: two bodies share their materials, and the test above has written into them)
  const begins = (done: boolean): boolean => { const him = body(); try { void story.begin!({ o: { game: { him }, visit: { quests: { done: () => done } } } } as unknown as Tools); } catch { /* no city here */ } let has = false; him.group.traverse((o) => { has ||= !!o.userData.blood; }); return has; };
  expect(begins(false)).toBe(true); expect(begins(true)).toBe(false);
});
