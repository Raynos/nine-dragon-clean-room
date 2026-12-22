// Subtitles: big enough, inside the safe area, never over a thumb, under the faces; and who gets one.
import { describe, expect, it } from 'vitest';
import { spoken, type Words as Line } from '../../src/audio/voices/line';
import type { Said } from '../../src/scene/player';
import { edges, frameShot, SUBS_TOP } from '../../src/scene/shot';
import { pages, SIZES, STREET, subtitleBox, subtitles, written, type SubSize } from '../../src/scene/subtitles';
import { SPRINT_R, thumbLayout, type Insets } from '../../src/ui/thumbs';

const files = import.meta.glob<{ scenes: { lines: { text?: string }[] }[] }>('../../story/lines/*.json', { eager: true, import: 'default' });
const LINES = Object.values(files).flatMap((f) => f.scenes).flatMap((s) => s.lines).flatMap((l) => (l.text ? [{ text: l.text }] : []));

const TALL: Insets = { top: 62, right: 0, bottom: 34, left: 0 }, WIDE: Insets = { top: 0, right: 62, bottom: 21, left: 62 };
const SCREENS: [string, number, number, Insets][] = [['tall phone', 402, 874, TALL], ['wide phone', 874, 402, WIDE], ['small tall', 375, 667, { top: 20, right: 0, bottom: 0, left: 0 }], ['small wide', 667, 375, { top: 0, right: 0, bottom: 0, left: 0 }], ['desktop', 1440, 900, { top: 0, right: 0, bottom: 0, left: 0 }]];

describe.each(SCREENS)('on a %s screen', (_, w, h, safe) => {
  it.each((Object.keys(SIZES) as SubSize[]).flatMap((s) => [[s, false], [s, true]] as const))('size %s is in the safe area and off every thumb, left-handed %s', (size, left) => {
    const thumbs = thumbLayout(w, h, safe, left);
    const b = subtitleBox(w, h, safe, thumbs, SPRINT_R, size), top = b.bottom - b.h;
    expect(b.x).toBeGreaterThanOrEqual(safe.left); expect(b.x + b.w).toBeLessThanOrEqual(w - safe.right);
    expect(top).toBeGreaterThan(safe.top); expect(b.bottom).toBeLessThanOrEqual(h - safe.bottom);
    for (const d of [{ ...thumbs.rest, r: SPRINT_R }, ...Object.values(thumbs.buttons)]) {
      const x = Math.max(b.x, Math.min(d.x, b.x + b.w)), y = Math.max(top, Math.min(d.y, b.bottom));
      expect(Math.hypot(d.x - x, d.y - y)).toBeGreaterThan(d.r);
    }
    expect(b.px).toBeGreaterThanOrEqual(14);
    expect(b.across).toBeGreaterThanOrEqual(20);
  });
  it('keeps the face above the actual subtitle band on every type size', () => {
    const face = { at: { x: 0, y: 1.53, z: 0 }, r: .19, face: true };
    for (const size of Object.keys(SIZES) as SubSize[]) {
      const b = subtitleBox(w, h, safe, thumbLayout(w, h, safe), SPRINT_R, size);
      const over = 1 - (2 * (b.bottom - b.h)) / h;
      // Larger screens also have to fit the authoring guide. The small
      // phones report their tighter crop to ScenePlayer on each resize.
      if (!_.startsWith('small') && size === 'normal')
        expect(over).toBeLessThanOrEqual((w < h ? SUBS_TOP.tall : SUBS_TOP.wide) + 1e-6);
      const { pose } = frameShot([face], {az:.4,el:.05,fov:25,fill:.34,push:1,lead:[0,-.25]}, w/h, over);
      const e = edges(pose, face, w/h);
      expect(e.low, size).toBeGreaterThanOrEqual(over - 1e-6);
      expect(e.high, size).toBeLessThanOrEqual(1);
    }
  });
});

describe('pages', () => {
  it('says every word once, in order, two lines at a time, for every line of the game', () => {
    expect(LINES.length).toBeGreaterThan(500);
    for (const l of LINES) for (const across of [22, 30, 38, 52]) {
      const text = spoken(l.text), list = pages(text, across);
      expect(list.map((p) => p.text).join(' ')).toBe(text);
      for (const p of list) expect(p.text.length).toBeLessThanOrEqual(across * 2 + 1);
    }
  });
  it('turns where a thought ends', () => {
    expect(pages("Grandpa, they're new here. It's fine. I've got them. Come on, keep up!", 26).map((p) => p.text)).toEqual(["Grandpa, they're new here. It's fine. I've got them.", 'Come on, keep up!']);
  });
});

describe('who is written', () => {
  const said = (id: string, kind: Line['kind'], far: number, matters = false, sub?: string): Said => {
    const line: Line = { who: 'hawker', lang: kind === 'street' ? 'cmn' : 'en', kind, text: '魚蛋！新鮮熱辣的魚蛋！', sub, matters };
    return { id, far, t: 0.2, words: [], s: { id, who: 'a', name: 'Hawker', line, key: 'yeung.stairs.1', t: 0, end: 2 } };
  };
  const ids = (l: Said[]) => written(l).map((x) => x.id);
  it('the story always, from any distance, and then nobody else', () => { expect(ids([said('a', 'street', 1), said('b', 'story', 90)])).toEqual(['b']); });
  it('of a crowd, only the nearest near enough', () => {
    const crowd = Array.from({ length: 12 }, (_, i) => said(`c${i}`, 'street', 12 - i));
    expect(ids(crowd)).toEqual(['c11']);
    expect(ids(crowd.filter((c) => c.far > STREET.near))).toEqual([]);
  });
  it('one that matters from farther off, and first', () => { expect(ids([said('near', 'street', 2), said('warning', 'street', 15, true)])).toEqual(['warning']); });
  it('in English, with the speaker named', () => { expect(subtitles([said('a', 'street', 2, false, 'Fish balls! Fresh and hot!')], 40)).toEqual([{ id: 'a', name: 'Hawker', text: 'Fish balls! Fresh and hot!', street: true }]); });
});
